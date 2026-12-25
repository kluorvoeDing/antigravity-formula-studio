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

test("每張配方卡都有對應的 768 × 480 預覽圖與替代文字", async () => {
  for (const [id, load] of Object.entries(registry)) {
    const { presets } = (await load()).default;
    await withPage({}, async (page) => {
      await open(page, `#${id}/start`);
      const cards = await page.eval(() => Promise.all([...document.querySelectorAll(".preset")].map(async (card) => {
        const images = card.querySelectorAll(".preset-shot img");
        const img = images[0];
        if (images.length !== 1) throw Error(card.querySelector("h3").textContent);
        img.loading = "eager";
        await img.decode();
        return [card.querySelector("h3").textContent, img.getAttribute("src"), img.alt, img.naturalWidth, img.naturalHeight];
      })));
      assert.equal(cards.length, presets.length);
      for (const preset of presets) {
        assert.ok(preset.result?.trim());
        assert.deepEqual(cards.find(([title]) => title === preset.zh),
          [preset.zh, `assets/results/${id}-${preset.id}.webp`, preset.result, 768, 480]);
      }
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

test("配方復原與重做會更新提示詞，修改簡述後清掉重做分支", async () => {
  await withPage({ width: 1280 }, async (page) => {
    await open(page, "#web/start");
    const before = await promptText(page);
    await applyFirstPreset(page);
    const applied = await promptText(page);
    assert.notEqual(before, applied);
    const undo = () => page.eval(() => document.querySelector(".history-tools button").click());
    await undo();
    assert.equal(await promptText(page), before);
    await page.eval(() => document.querySelector(".history-tools button:last-child").click());
    assert.equal(await promptText(page), applied);
    await undo();
    await page.eval(() => {
      const name = document.querySelector("#brief-name");
      for (const value of ["測", "測試"]) {
        name.value = value;
        name.dispatchEvent(new Event("input"));
      }
    });
    assert.ok(await page.eval(() => document.querySelector(".history-tools button:last-child").disabled));
    await undo();
    assert.equal(await promptText(page), before);
  });
});

test("科研圖鑑 43 張圖都能切換兩組資料、查看判讀與練習，並從教學加入配方", async () => {
  await withPage({ width: 390 }, async (page) => {
    await open(page, "#dashboard/start");
    const results = await page.eval(() => {
      document.querySelector(".research-link").click();
      const list = [...document.querySelectorAll(".study")];
      const checked = list.map(button => {
        button.click();
        const modal = document.querySelector(".research-lesson");
        const svg = () => modal.querySelector(".research-svg").outerHTML;
        const rows = () => modal.querySelector("tbody").innerText;
        modal.querySelector(".lesson-data summary").click();
        const first = svg(), data = rows();
        modal.querySelector(".lesson-cases button:last-child").click();
        modal.querySelector(".lesson-quiz summary").click();
        const valid = first !== svg() && !/NaN|undefined|Infinity/.test(first + svg())
          && data.length > 0 && rows().length > 0 && data !== rows()
          && modal.querySelector(".lesson-quiz p").textContent.length > 5
          && modal.scrollWidth <= modal.clientWidth;
        modal.close();
        modal.remove();
        return valid;
      });
      document.getElementById("m-dashboard.chart.raincloud").querySelector(".study").click();
      document.querySelector(".research-lesson .solid").click();
      return { checked, added: document.querySelector(".prompt").textContent.includes("雨雲圖") };
    });
    assert.deepEqual(results.checked, Array(43).fill(true));
    assert.ok(results.added);
  });
});

test("科研圖版色票同步圖卡、教學、配方和重載，桌機配方欄常駐", async () => {
  await withPage({ width: 1440 }, async (page) => {
    await open(page, "#dashboard/charts");
    const applied = await page.eval(() => {
      const get = sel => document.querySelector(sel);
      get(".show-tools").click();
      get(".ink-options button:nth-of-type(2)").click();
      const card = document.getElementById("m-dashboard.chart.joint");
      card.querySelector(".card-figure").click();
      const state = [
        get(".export-sheet").options.length === 6,
        !!card.querySelector('[fill="#1F3B73"]'),
        !!get('.lesson-plot [fill="#1F3B73"]'),
        get(".prompt").textContent.includes("#1F3B73"),
      ];
      get(".research-lesson").close();
      state.push(get("#recipe").offsetWidth > 0 && !get("#recipe").inert && get(".recipe-bar").offsetWidth === 0);
      const original = document.getElementById("m-dashboard.chart.histogram");
      original.querySelector(".card-figure").click();
      state.push(get(".research-lesson[open] h2")?.textContent === "分佈直方與密度曲線圖");
      get(".research-lesson[open]").close();
      return state;
    });
    assert.deepEqual(applied, Array(6).fill(true));
    await page.eval(() => location.reload());
    await page.waitFor(() => document.querySelector('.ink-options [aria-pressed=true]')?.textContent.includes("靛藍"));
    await page.eval(() => document.querySelector('.step a[href="#dashboard/start"]').click());
    await page.waitFor(() => !document.body.classList.contains("atlas") && !document.getElementById("recipe").inert);
  });
});

test("研究問題和圖版互切，保留 B 案例與名額，指定替換可復原", async () => {
  await withPage({width:390},async page=>{
    await open(page,"#dashboard/charts");
    const checks=await page.eval(()=>{
      const get=s=>document.querySelector(s);
      const click=s=>get(s).click();
      const card=id=>document.getElementById("m-dashboard.chart."+id);
      const picked=id=>card(id).classList.contains("is-picked");
      const results=[];
      click('[data-mode="questions"]');
      results.push(get(".group .group-rule h2").innerText.includes("哪一批"));
      click(".show-tools");
      results.push(get(".export-sheet").offsetWidth>0);
      const select=get(".chart-jump");
      select.value="group:density";
      select.dispatchEvent(new Event("change"));
      results.push(document.querySelectorAll("#c-chart .card").length===3);
      card("joint").querySelector(".study").click();
      click(".lesson-cases button:last-child");
      get(".research-lesson").close();
      click('[data-mode="plates"]');
      card("joint").querySelector(".card-figure").click();
      results.push(get(".research-lesson[open] .lesson-cases button:last-child").getAttribute("aria-pressed")==="true");
      get(".research-lesson[open]").close();
      for(const id of ["ridge","violins","joint"])card(id).querySelector(".add").click();
      results.push(get(".chart-swap").open && get(".plate-limit").textContent.includes("2/2"));
      click(".chart-swap .ghost");
      results.push(picked("ridge") && picked("violins") && !picked("joint"));
      card("joint").querySelector(".add").click();
      click(".chart-swap[open] .swap-option:nth-of-type(2)");
      results.push(picked("ridge") && !picked("violins") && picked("joint"));
      click(".history-tools button");
      results.push(picked("ridge") && picked("violins") && !picked("joint"));
      click(".bar-toggle");
      results.push(get(".recipe").classList.contains("is-open") && !get(".recipe").inert && get(".recipe-bar").offsetHeight > 0);
      click(".bar-toggle");
      return results;
    });
    assert.deepEqual(checks,Array(9).fill(true));
  });
});

test("寬螢幕縮放時，左側步驟與右側配方貼齊頁首兩端", async () => {
  await withPage({ width: 2400 }, async page => {
    await open(page, "#dashboard/start");
    for (const width of [2400, 1920, 1921, 3440, 1440]) {
      await page.resize(width);
      const gaps = await page.eval(() => {
        const box = selector => document.querySelector(selector).getBoundingClientRect();
        const header = box(".top");
        return [box("#steps").left - header.left, header.right - box("#recipe").right,
          document.documentElement.scrollWidth - document.documentElement.clientWidth];
      });
      assert.deepEqual(gaps, [0, 0, 0], width + "px 左右留白與水平溢出");
      if (width >= 2400) {
        const gap = await page.eval(() => {
          const grid = document.querySelector(".presets");
          return grid.getBoundingClientRect().right - grid.lastElementChild.getBoundingClientRect().right;
        });
        assert.ok(Math.abs(gap) < 1, width + "px 配方列右側不留空欄");
      }
    }
  });
});

test("儀表板步驟 2 → 3（兩種模式）→ 4 共用導覽、配方、標題、圖卡和斷點", async () => {
  for (const width of [390, 1024, 1440, 1766]) {
    await withPage({width},async page=>{
      await open(page,"#dashboard/kpi");
      const frames=await page.eval(()=>{
        const get=sel=>document.querySelector(sel);
        const capture=()=>{
          const shape=sel=>{
            const item=get(sel);
            const css=getComputedStyle(item);
            const rect=item.getBoundingClientRect();
            // 圖名長短不同，只比較文字起點和字型。其他元件另比對實際寬度。
            const width=sel===".card-name .zh"?null:rect.width;
            return [css.display,rect.x,width,css.borderWidth,css.borderRadius,css.fontSize,css.fontWeight];
          };
          return {
            frame:[".top","#steps","#catalog",".catalog-head",".catalog-head h1",".recipe",".recipe-bar",".filter-chip",".card",".card-figure",".card-name .zh"].map(shape),
            color:getComputedStyle(get(".catalog-head")).backgroundColor,
            preview:getComputedStyle(get(".card-figure")).backgroundColor,
            nav:getComputedStyle(get(".step.is-current a")).backgroundColor,
            layout:getComputedStyle(get("#steps ol")).flexDirection,
            panel:!get("#recipe").inert && get("#recipe").offsetWidth>0,
            number:get(".card-no").textContent,
            overflow:document.documentElement.scrollWidth-innerWidth,
          };
        };
        const step=id=>get('.step a[href="#dashboard/'+id+'"]').click();
        const states=[capture()];
        step("charts");
        for(const mode of ["questions","plates"]) {
          get('[data-mode="'+mode+'"]').click();
          states.push(capture());
        }
        step("analytics");
        states.push(capture());
        return states;
      });
      for(const [i,state] of frames.entries()) {
        assert.deepEqual(state.frame,frames[0].frame, width+"px 第 "+i+" 次切換");
        assert.equal(state.nav,state.color);
        assert.equal(state.preview,state.color);
        assert.ok(state.overflow<=0);
        assert.equal(state.panel,width>820);
        assert.equal(state.layout,width>1240?"column":"row");
        assert.ok(state.number.startsWith([2,3,3,4][i]+"-"));
      }
    });
  }
});
