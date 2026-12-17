// 在真正的瀏覽器裡走過主要流程。需要 Chrome；可用 CHROME_PATH 指定路徑。
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import registry from "../../data/registry.js";
import { launch, serve } from "./chrome.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
let chrome;
let site;

before(async () => {
  [chrome, site] = await Promise.all([launch(), serve(ROOT)]);
});
after(async () => {
  await chrome?.close();
  await site?.close();
});

/** 開一頁、跑完就關；外部字體載入失敗不算錯。 */
async function withPage(options, run) {
  const page = await chrome.newPage(options);
  try {
    await run(page);
    assert.deepEqual(page.errors.filter((e) => !/fonts\.(googleapis|gstatic)\.com/.test(e)), [], "主控台不應有錯誤");
  } finally {
    await page.close();
  }
}

const open = async (page, path) => {
  await page.goto(`${site.url}/${path}`);
  await page.waitFor(() => document.querySelector(".prompt-text") && document.querySelector("#catalog h1"));
};
const promptText = (page) => page.eval(() => document.querySelector(".prompt-text").innerText);
const applyFirstPreset = (page) => page.eval(() => document.querySelector(".preset button").click());

for (const [id, load] of Object.entries(registry)) {
  test(`[${id}] 每個步驟在手機與桌機都能開啟，沒有橫向捲軸`, async () => {
    const domain = (await load()).default;
    for (const width of [375, 1280]) {
      await withPage({ width }, async (page) => {
        await open(page, `#${id}/${domain.steps[0].id}`);
        for (const step of domain.steps) {
          await page.eval((hash) => { location.hash = hash; }, `#${id}/${step.id}`);
          await page.waitFor((zh) => document.querySelector("#catalog").innerText.includes(zh), step.categories ? domain.categories.find((c) => c.id === step.categories[0]).zh : step.zh);
          const overflow = await page.eval(() => document.documentElement.scrollWidth - innerWidth);
          assert.ok(overflow <= 0, `${step.id} 在 ${width}px 溢出 ${overflow}px`);
        }
      });
    }
  });
}

test("配方卡的成品截圖都載得到", async () => {
  for (const [id, load] of Object.entries(registry)) {
    const expected = (await load()).default.presets.filter((p) => p.result).length;
    await withPage({}, async (page) => {
      await open(page, `#${id}/start`);
      const widths = await page.eval(() => Promise.all([...document.querySelectorAll(".preset-shot img")].map(async (img) => { img.loading = "eager"; await img.decode(); return img.naturalWidth; })));
      assert.equal(widths.length, expected);
      assert.ok(widths.every((w) => w > 0));
    });
  }
});

test("套用配方、切換精簡版，重新整理後仍在", async () => {
  await withPage({}, async (page) => {
    await open(page, "#web/start");
    await applyFirstPreset(page);
    const full = await promptText(page);
    assert.match(full, /SaaS 產品行銷頁（SaaS Landing Page）/);
    const height = await page.eval(() => document.querySelector('[data-detail="lite"]').getBoundingClientRect().height);
    assert.ok(height >= 24, `切換鈕高度只有 ${height}px`);
    await page.eval(() => document.querySelector('[data-detail="lite"]').click());
    const lite = await promptText(page);
    assert.ok(lite.length < full.length * 0.75);
    assert.equal(await page.eval(() => document.activeElement.dataset.detail), "lite", "切換後焦點留在按鈕上");
    await new Promise((r) => setTimeout(r, 600));
    await open(page, "#web/start");
    assert.equal(await promptText(page), lite);
  });
});

test("圖片與 Flow 主題沒有精簡版切換", async () => {
  await withPage({}, async (page) => {
    for (const id of ["image", "flow"]) {
      await open(page, `?t=${id}#${id}/start`);
      assert.equal(await page.eval(() => document.querySelectorAll(".detail-switch").length), 0);
    }
  });
});

test("分享連結還原選取", async () => {
  await withPage({}, async (page) => {
    await open(page, `?r=${encodeURIComponent("site-type.saas-landing,section.hero-split")}#web/start`);
    const names = await page.eval(() => [...document.querySelectorAll(".picked-name")].map((b) => b.textContent));
    assert.deepEqual(names, ["SaaS 產品行銷頁", "左右分割主視覺"]);
  });
});

test("匯入惡意內容不會執行", async () => {
  await withPage({}, async (page) => {
    await open(page, "#web/start");
    await page.eval(() => {
      const bad = '<img src=x onerror="window.pwned=1">';
      const json = { kind: "prompt-field-guide", recipes: { web: { brief: { name: bad, extra: bad }, picks: { "site-type": [bad, "web.site-type.blog"] } } }, styles: [{ id: "x", name: bad }] };
      const files = new DataTransfer();
      files.items.add(new File([JSON.stringify(json)], "a.json", { type: "application/json" }));
      const input = document.querySelector('input[type="file"]');
      input.files = files.files;
      input.dispatchEvent(new Event("change"));
    });
    await page.waitFor(() => document.querySelector(".recipe-name").textContent.includes("<img"));
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(await page.eval(() => window.pwned ?? null), null);
  });
});
