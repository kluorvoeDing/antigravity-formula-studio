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

test("科研圖表離線匯出保留互動範例與模擬資料標示", async () => {
  const page = await chrome.newPage({ width: 375 });
  const recipe = defaultRecipe(dashboard);
  recipe.picks.chart = ["dashboard.chart.ecdf", "dashboard.chart.roc"];
  const file = join(outDir, "research.html");
  writeFileSync(file, buildDashboardPrototypeHtml(dashboard, recipe));
  await page.goto(pathToFileURL(file).href);
  await page.waitFor(() => document.querySelectorAll("#research-examples svg").length === 2);
  const outcome = await page.eval(() => {
    const section = document.querySelector("#research-examples");
    const select = section.querySelector("select");
    const before = section.innerText.includes("8 筆不超過");
    select.selectedIndex = 1;
    select.dispatchEvent(new Event("change"));
    return before && section.innerText.includes("5 筆不超過") && section.innerText.includes("教學模擬資料")
      && document.documentElement.scrollWidth <= innerWidth;
  });
  assert.ok(outcome);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("科研案例的門檻、偏差、失效與分類數值可由範例表重算", async () => {
  const page = await chrome.newPage();
  await page.goto(site.url + "/#dashboard/charts");
  await page.waitFor(() => document.querySelector(".research-card"));
  const data = await page.eval(async () => {
    const { researchPlot } = await import(new URL("/js/preview/research-plot.js", location.origin).href);
    return [false, true].map(alt => {
      const values = type => {
        const rows = [];
        researchPlot(type, alt, rows);
        return rows.slice(1);
      };
      const d = values("bland-altman");
      return {
        fast: values("ecdf").filter(r => r[1] <= 60).length,
        bias: d.reduce((s,r) => s + r[0] - r[1], 0) / d.length,
        bounds: values("contour").every(r => r[2] >= 0 && r[2] <= 100),
        survival: values("kaplan-meier").find(r => r[0] === 40)[4],
        failure: values("weibull-cdf").find(r => r[0] === 50)[3],
        detection: Math.max(...values("roc").filter(r => r[2] <= 0.1).map(r => r[3])),
      };
    });
  });
  assert.deepEqual(data.map(d => d.fast), [8, 5]);
  assert.ok(data.every(d => Math.abs(d.bias-0.5) < 1e-8 && d.bounds));
  assert.deepEqual(data.map(d => d.survival), [75, 65.625]);
  assert.deepEqual(data.map(d => Math.round(d.failure)), [46, 12]);
  assert.deepEqual(data.map(d => d.detection), [0.8, 0.4]);
  await page.close();
});

test("所有 22 種重繪圖表與原科研圖可混選離線輸出，兩案例均有對照表",async()=>{
  const page=await chrome.newPage({width:390});
  const chart=dashboard.categories.find(c=>c.id==="chart");
  const old=chart.modules.slice(0,22);
  for(const offset of [0,2]) {
    const recipe=defaultRecipe(dashboard);
    recipe.picks.chart=["dashboard.chart.joint",...chart.groups.flatMap(g=>old.filter(m=>m.group===g.id).slice(offset,offset+2).map(m=>m.id))];
    const file=join(outDir,"mixed-"+offset+".html");
    writeFileSync(file,buildDashboardPrototypeHtml(dashboard,recipe));
    await page.goto(pathToFileURL(file).href);
    await page.waitFor(()=>document.querySelector("#research-examples article svg"));
    const result=await page.eval(()=>[...document.querySelectorAll("#research-examples article")].map(a=>{
      const content=()=>a.querySelector("tbody").textContent;
      const before=content();
      const select=a.querySelector("select");
      select.selectedIndex=1;select.dispatchEvent(new Event("change"));
      return before.length && content()!==before && !/NaN|Infinity|undefined/.test(a.innerText) && a.querySelector("svg").getAttribute("viewBox")==="0 0 440 266"
        ? a.querySelector("h3").textContent : "異常";
    }));
    assert.deepEqual(result,recipe.picks.chart.map(id=>chart.modules.find(m=>m.id===id).zh));
  }
  assert.deepEqual(page.errors,[]);
  await page.close();
});

test("示例資料可重算門檻、總和、流量與相關方向",async()=>{
  const page=await chrome.newPage();
  await page.goto(site.url+"/#dashboard/charts");
  await page.waitFor(()=>document.querySelector("#c-chart"));
  const both=await page.eval(async()=>{
    const {researchPlot}=await import(new URL("/js/preview/research-plot.js",location.origin).href);
    return [false,true].map(alt=>{
      const data=type=>{
        const rows=[];
        researchPlot(type,alt,rows);
        return rows.slice(1);
      };
      const sum=a=>a.reduce((s,v)=>s+v,0);
      const temp=data("threshold-band");
      const flow=data("sankey");
      const values=data("heatmap");
      const x=values.map(v=>v[1]),y=values.map(v=>v[2]);
      return [
        temp.find(v=>v[2]==="是")?.[0]??null,Math.max(...temp.map(v=>v[1])),
        Math.min(...data("drawdown").map(v=>v[3])),
        data("waterfall").at(-1)[3],data("pareto").findIndex(v=>v[2]>=80)+1,
        data("stacked-bar").every(v=>sum(v.slice(1))===100),
        sum(data("treemap").map(v=>v[3])),
        sum(flow.filter(v=>v[1]==="放行").map(v=>v[2])),
        Math.sign(sum(x.map((v,i)=>v*y[i]))-sum(x)*sum(y)/x.length),
        data("calendar-heatmap").length,
      ];
    });
  });
  assert.deepEqual(both,[[15,164,-20,112,3,true,100,94,1,112],[null,118,-20,88,5,true,100,84,-1,112]]);
  await page.close();
});
