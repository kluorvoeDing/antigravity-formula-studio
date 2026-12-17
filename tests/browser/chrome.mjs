// 零相依的無頭 Chrome 工具：用 Node 內建的 WebSocket 講 DevTools 協定。
// 只提供測試需要的動作：開頁、執行程式、設定視窗大小、截圖、收集錯誤。
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, normalize, sep } from "node:path";

const CANDIDATES = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

export const findChrome = () => CANDIDATES.find((p) => p && existsSync(p)) ?? null;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

/** 提供某個資料夾的靜態伺服器（隨機埠）。 */
export async function serve(root) {
  const base = normalize(root.endsWith(sep) ? root : root + sep);
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    const file = normalize(join(base, path));
    if (!file.startsWith(base)) return res.writeHead(403).end();
    try {
      const body = await readFile(file);
      res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => {
      server.closeAllConnections();
      return new Promise((resolve) => server.close(resolve));
    },
  };
}

export async function launch() {
  const bin = findChrome();
  if (!bin) throw new Error("找不到 Chrome，請用 CHROME_PATH 指定執行檔路徑");
  const profile = mkdtempSync(join(tmpdir(), "pfg-chrome-"));
  const flags = ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--hide-scrollbars", "--mute-audio", "--autoplay-policy=no-user-gesture-required"];
  if (process.env.CI) flags.push("--no-sandbox", "--disable-dev-shm-usage");
  const proc = spawn(bin, [...flags, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  // 測試中途當掉時也要收掉瀏覽器。
  process.once("exit", () => proc.kill("SIGKILL"));
  const endpoint = await new Promise((resolve, reject) => {
    let log = "";
    const timer = setTimeout(() => reject(new Error(`Chrome 啟動逾時：${log}`)), 30_000);
    proc.stderr.on("data", (chunk) => {
      log += chunk;
      const hit = log.match(/DevTools listening on (ws:\S+)/);
      if (hit) {
        clearTimeout(timer);
        resolve(hit[1]);
      }
    });
    proc.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome 結束（${code}）：${log}`));
    });
  });

  const socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error("連不上 Chrome"));
  });
  let nextId = 0;
  const waiting = new Map();
  const sessions = new Map();
  socket.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id) {
      const job = waiting.get(msg.id);
      waiting.delete(msg.id);
      if (msg.error) job?.reject(new Error(msg.error.message));
      else job?.resolve(msg.result);
    } else sessions.get(msg.sessionId)?.(msg.method, msg.params);
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      waiting.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });

  /** 開一個獨立的分頁（各自的 localStorage）。 */
  async function newPage({ width = 1280, height = 800, media = {} } = {}) {
    const { browserContextId } = await send("Target.createBrowserContext");
    const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    const errors = [];
    let loaded = () => {};
    sessions.set(sessionId, (method, p) => {
      if (method === "Page.loadEventFired") loaded();
      if (method === "Runtime.exceptionThrown") errors.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
      if (method === "Runtime.consoleAPICalled" && p.type === "error") errors.push(p.args.map((a) => a.value ?? a.description).join(" "));
      if (method === "Log.entryAdded" && p.entry.level === "error") errors.push(`${p.entry.text} ${p.entry.url ?? ""}`.trim());
      // 自動接受 confirm()，否則頁面會停住。
      if (method === "Page.javascriptDialogOpening") call("Page.handleJavaScriptDialog", { accept: true });
    });
    await Promise.all([call("Page.enable"), call("Runtime.enable"), call("Log.enable")]);

    const page = {
      errors,
      call,
      async resize(w, h = 800) {
        await call("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      },
      async media(features) {
        await call("Emulation.setEmulatedMedia", { features: Object.entries(features).map(([name, value]) => ({ name, value })) });
      },
      async goto(url) {
        const wait = (target) =>
          new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error(`載入逾時：${target}`)), 30_000);
            loaded = () => {
              clearTimeout(timer);
              resolve();
            };
          });
        const done = wait("about:blank");
        // 同一個網址只差 # 時瀏覽器不會重新載入，所以先離開再前往。
        await call("Page.navigate", { url: "about:blank" });
        await done;
        const arrived = wait(url);
        const { errorText } = await call("Page.navigate", { url });
        if (errorText) throw new Error(`${errorText}：${url}`);
        await arrived;
      },
      /** 在頁面中執行函式（可為 async），回傳可序列化的結果。 */
      async eval(fn, ...args) {
        const { result, exceptionDetails } = await call("Runtime.evaluate", {
          expression: `(${fn})(...${JSON.stringify(args)})`,
          awaitPromise: true,
          returnByValue: true,
          userGesture: true,
        });
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
        return result.value;
      },
      async waitFor(fn, ...args) {
        const until = Date.now() + 10_000;
        while (Date.now() < until) {
          const value = await page.eval(fn, ...args);
          if (value) return value;
          await new Promise((r) => setTimeout(r, 50));
        }
        throw new Error(`等待逾時：${fn}`);
      },
      async screenshot({ full = false, format = "png", quality, scale = 1 } = {}) {
        const options = { format, quality, captureBeyondViewport: full };
        const { cssContentSize: size, cssLayoutViewport: view } = await call("Page.getLayoutMetrics");
        options.clip = { x: full ? 0 : view.pageX, y: full ? 0 : view.pageY, width: view.clientWidth, height: full ? Math.min(size.height, 12_000) : view.clientHeight, scale };
        const { data } = await call("Page.captureScreenshot", options);
        return Buffer.from(data, "base64");
      },
      async close() {
        sessions.delete(sessionId);
        await send("Target.disposeBrowserContext", { browserContextId });
      },
    };
    await page.resize(width, height);
    if (Object.keys(media).length) await page.media(media);
    return page;
  }

  return {
    newPage,
    async close() {
      const gone = new Promise((resolve) => proc.once("exit", resolve));
      await send("Browser.close").catch(() => {});
      socket.close();
      const timer = setTimeout(() => proc.kill("SIGKILL"), 3000);
      await gone;
      clearTimeout(timer);
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    },
  };
}
