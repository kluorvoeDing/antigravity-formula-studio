// 預覽舞台與匯出的 HTML：每個配方都要畫得出來、單獨開啟也能用。
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import web from "../../data/web/index.js";
import dashboard from "../../data/dashboard/index.js";
import { defaultRecipe } from "../../js/engine/domain.js";
import { applyPreset } from "../../js/engine/select.js";
import { buildPrototypeHtml } from "../../js/preview/export-html.js";
import { buildDashboardPrototypeHtml } from "../../js/preview/export-dashboard-html.js";
import { launch, serve } from "./chrome.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const outDir = mkdtempSync(join(tmpdir(), "pfg-export-"));
let chrome;
let site;

before(async () => {
  [chrome, site] = await Promise.all([launch(), serve(ROOT)]);
});
after(async () => {
  await chrome?.close();
  await site?.close();
  rmSync(outDir, { recursive: true, force: true });
});

test("沙盒互動回歸測試頁顯示「通過」", async () => {
  const page = await chrome.newPage();
  await page.goto(`${site.url}/tests/sandbox.browser.html`);
  const result = await page.waitFor(() => { const t = document.getElementById("result").textContent; return t === "測試中…" ? null : t; });
  assert.equal(result, "通過");
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("每個版型、風格、區塊與圖表都能畫進預覽舞台", async () => {
  const page = await chrome.newPage();
  await page.goto(`${site.url}/tests/sandbox.browser.html`);
  const { bad: failures, drawn } = await page.eval(async () => {
    const load = async (path) => import(new URL(path, location.origin).href);
    const { defaultRecipe } = await load("/js/engine/domain.js");
    const { buildCompositeModel, renderCompositePreview } = await load("/js/preview/composite.js");
    const { buildDashboardModel, renderDashboardPreview } = await load("/js/preview/dashboard-sandbox.js");
    const topics = [
      [(await load("/data/web/index.js")).default, buildCompositeModel, renderCompositePreview],
      [(await load("/data/dashboard/index.js")).default, buildDashboardModel, renderDashboardPreview],
    ];
    const bad = [];
    let drawn = 0;
    for (const [domain, build, render] of topics) {
      for (const category of domain.categories) {
        for (const module of category.modules) {
          const recipe = defaultRecipe(domain);
          recipe.picks[category.id] = [module.id];
          for (const compact of [true, false]) {
            try {
              const node = render(build(domain, recipe), { compact });
              drawn += 1;
              if (!node.textContent.trim() || /undefined|NaN|\[object/.test(node.textContent)) bad.push(`${module.id}（${compact ? "縮圖" : "全頁"}）內容破損`);
            } catch (error) {
              bad.push(`${module.id}：${error.message}`);
            }
          }
        }
      }
    }
    return { bad, drawn };
  });
  assert.deepEqual(failures, []);
  const modules = [web, dashboard].flatMap((d) => d.categories.flatMap((c) => c.modules)).length;
  assert.equal(drawn, modules * 2);
  await page.close();
});

for (const [domain, build] of [[web, buildPrototypeHtml], [dashboard, buildDashboardPrototypeHtml]]) {
  test(`[${domain.id}] 匯出的 HTML 直接用檔案開啟也能用`, async () => {
    for (const preset of domain.presets) {
      const recipe = applyPreset(domain, defaultRecipe(domain), preset.id);
      recipe.brief.name = '測試 <img src=x onerror="window.pwned=1">';
      const file = join(outDir, `${domain.id}-${preset.id}.html`);
      writeFileSync(file, build(domain, recipe));
      const page = await chrome.newPage();
      await page.goto(pathToFileURL(file).href);
      await new Promise((r) => setTimeout(r, 150));
      for (const width of [1280, 375]) {
        await page.resize(width);
        const state = await page.eval(() => ({ overflow: document.documentElement.scrollWidth - innerWidth, chars: document.body.innerText.trim().length, pwned: window.pwned ?? null }));
        assert.ok(state.overflow <= 0, `${preset.id} 在 ${width}px 溢出 ${state.overflow}px`);
        assert.ok(state.chars > 40, `${preset.id} 幾乎沒有內容`);
        assert.equal(state.pwned, null, `${preset.id} 執行了使用者輸入`);
      }
      const drawn = await page.eval(() => [...document.querySelectorAll("[data-module]")].map((el) => el.dataset.module));
      for (const id of recipe.picks.section ?? []) assert.ok(drawn.includes(id), `${preset.id} 少了區塊 ${id}`);
      assert.deepEqual(page.errors.filter((e) => !/fonts\.(googleapis|gstatic)\.com/.test(e)), [], preset.id);
      await page.close();
    }
  });
}
