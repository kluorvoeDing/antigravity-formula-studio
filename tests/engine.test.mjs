import { test } from "node:test";
import assert from "node:assert/strict";
import { makeDomain, style } from "./fixture.mjs";
import { defaultRecipe, emptyRecipe } from "../js/engine/domain.js";
import { toggle, reorder, applyPreset, sanitize } from "../js/engine/select.js";
import { check, stepStatus, capabilities } from "../js/engine/check.js";
import { assemble } from "../js/engine/assemble.js";
import { rerollCategories } from "../js/engine/random.js";
import { buildCompositeModel } from "../js/preview/composite.js";
import { buildPrototypeHtml } from "../js/preview/export-html.js";
import { buildDashboardModel, DASHBOARD_DATASETS } from "../js/preview/dashboard-sandbox.js";
import { buildDashboardPrototypeHtml } from "../js/preview/export-dashboard-html.js";
import { createActions } from "../js/state.js";
import { restore, encodeShare, decodeShare } from "../js/persist.js";
import { createStore } from "../js/store.js";
import { SNIPPETS, getSnippet } from "../js/preview/snippets.js";
import { COLOR_PALETTES, parseColorPalette } from "../js/preview/palettes.js";
import web from "../data/web/index.js";
import dashboard from "../data/dashboard/index.js";

const domain = makeDomain();
const pick = (recipe, ...ids) => ids.reduce((r, id) => toggle(domain, r, id).recipe, recipe);

test("新配方套用各組的預選", () => {
  assert.deepEqual(defaultRecipe(domain).picks, { color: ["t.color.x1"] });
});

test("單選組：選第二個會取代第一個", () => {
  const first = toggle(domain, emptyRecipe(domain), "t.kind.a");
  const second = toggle(domain, first.recipe, "t.kind.b");
  assert.deepEqual(second.recipe.picks.kind, ["t.kind.b"]);
  assert.deepEqual(second.replaced, ["t.kind.a"]);
});

test("再點一次會取消選取，空類別不留鍵", () => {
  const r = pick(emptyRecipe(domain), "t.kind.a", "t.kind.a");
  assert.deepEqual(r.picks, {});
});

test("複選組達上限時拒絕加入", () => {
  const r = pick(emptyRecipe(domain), "t.part.p1", "t.part.p2", "t.part.p3");
  const res = toggle(domain, r, "t.part.p4");
  assert.equal(res.reason, "max");
  assert.equal(res.recipe, r);
});

test("同類別不同分組互不影響", () => {
  const r = pick(emptyRecipe(domain), "t.color.duo", "t.color.x1");
  assert.deepEqual(r.picks.color, ["t.color.duo", "t.color.x1"]);
  assert.deepEqual(pick(r, "t.color.mono").picks.color, ["t.color.x1", "t.color.mono"]);
});

test("衝突：未強制時不變並回報，強制時取代（雙向）", () => {
  const r = pick(emptyRecipe(domain), "t.color.x2");
  const blocked = toggle(domain, r, "t.color.mono");
  assert.equal(blocked.reason, "conflict");
  assert.deepEqual(blocked.blocked, ["t.color.x2"]);
  assert.equal(blocked.recipe, r);
  const forced = toggle(domain, r, "t.color.mono", { force: true });
  assert.deepEqual(forced.recipe.picks.color, ["t.color.mono"]);
  assert.deepEqual(forced.replaced, ["t.color.x2"]);

  const reverse = toggle(domain, pick(emptyRecipe(domain), "t.color.mono"), "t.color.x2");
  assert.equal(reverse.reason, "conflict");
});

test("未知模組不改變配方", () => {
  const r = emptyRecipe(domain);
  assert.equal(toggle(domain, r, "t.none.x").reason, "unknown");
});

test("reorder 移動順序，越界時不變", () => {
  const r = pick(emptyRecipe(domain), "t.part.p1", "t.part.p2", "t.part.p3");
  assert.deepEqual(reorder(r, "part", 0, 2).picks.part, ["t.part.p2", "t.part.p3", "t.part.p1"]);
  assert.equal(reorder(r, "part", 0, 9), r);
});

test("applyPreset 取代選取，但不覆蓋使用者已填的簡述", () => {
  const filled = { ...emptyRecipe(domain), brief: { ...emptyRecipe(domain).brief, name: "我的站" } };
  const r = applyPreset(domain, filled, "basic");
  assert.equal(r.brief.name, "我的站");
  assert.deepEqual(r.picks.part, ["t.part.p2", "t.part.p1"]);
  assert.equal(applyPreset(domain, emptyRecipe(domain), "basic").brief.name, "預設名稱");
});

test("sanitize 丟棄未知、放錯類別、重複與超量的選取", () => {
  const { recipe, dropped } = sanitize(domain, {
    brief: { name: "x".repeat(500), extra: 123, evil: "<img onerror=1>" },
    picks: {
      kind: ["t.kind.a", "t.kind.b", "t.part.p1", 42],
      part: ["t.part.p1", "t.part.p1", "t.part.p2", "t.part.p3", "t.part.p4"],
      bogus: ["x"],
      __proto__: ["y"],
    },
    styleId: { a: 1 },
    onUnclear: "whatever",
  });
  assert.deepEqual(recipe.picks, { kind: ["t.kind.a"], part: ["t.part.p1", "t.part.p2", "t.part.p3"] });
  assert.equal(recipe.brief.name.length, 80);
  assert.equal(recipe.brief.extra, "");
  assert.equal("evil" in recipe.brief, false);
  assert.equal(recipe.styleId, null);
  assert.equal(recipe.onUnclear, "assume");
  assert.ok(dropped.includes("t.kind.b") && dropped.includes("bogus") && dropped.includes("t.part.p4"));
});

test("sanitize 對非物件輸入回傳空配方", () => {
  for (const bad of [null, "str", 5, [], undefined]) {
    assert.deepEqual(sanitize(domain, bad).recipe.picks, {});
  }
});

test("check：必填、下限、衝突、相依", () => {
  const empty = check(domain, emptyRecipe(domain));
  assert.deepEqual(empty.map((i) => i.code), ["required", "required"]);

  const one = check(domain, pick(emptyRecipe(domain), "t.kind.a", "t.part.p1"));
  assert.deepEqual(one.map((i) => i.code), ["min"]);

  const form = check(domain, pick(emptyRecipe(domain), "t.kind.a", "t.part.p1", "t.part.p2", "t.tech.form"));
  assert.deepEqual(form.map((i) => i.code), ["requires"]);
  const ok = check(domain, pick(emptyRecipe(domain), "t.kind.a", "t.part.p1", "t.part.p2", "t.tech.form", "t.tech.server"));
  assert.deepEqual(ok, []);

  const clash = { ...emptyRecipe(domain), picks: { kind: ["t.kind.a"], part: ["t.part.p1", "t.part.p2"], color: ["t.color.mono", "t.color.x2"] } };
  assert.deepEqual(check(domain, clash).map((i) => i.code), ["conflict"]);
});

test("check：兩個模組對同一個面向要求不同時提醒；要求相同或被個人風格接管時不提醒", () => {
  const base = pick(emptyRecipe(domain), "t.kind.a", "t.part.p1", "t.part.p2");
  const clash = check(domain, pick(base, "t.color.mono", "t.tech.single"));
  assert.deepEqual(clash.map((i) => i.code), ["facet"]);
  assert.match(clash[0].msg, /陰影的要求互相矛盾：「名稱-mono」要不用陰影，「名稱-single」要不模糊的硬邊陰影/);
  assert.deepEqual(clash[0].ids, ["t.color.mono", "t.tech.single"]);

  assert.deepEqual(check(domain, pick(base, "t.color.x1", "t.tech.single")), []);
  assert.deepEqual(check(domain, pick(base, "t.color.mono", "t.tech.single"), style), []);
});

test("stepStatus 與 capabilities", () => {
  const r = pick(emptyRecipe(domain), "t.kind.a", "t.part.p1", "t.tech.server");
  assert.equal(stepStatus(domain, r, "kind"), "done");
  assert.equal(stepStatus(domain, r, "parts"), "partial");
  assert.equal(stepStatus(domain, emptyRecipe(domain), "parts"), "empty");
  assert.equal(stepStatus(domain, r, "start"), "empty");
  assert.equal(stepStatus(domain, pick(r, "t.tech.single", "t.tech.form"), "look"), "issue");
  assert.deepEqual(capabilities(domain, r), ["files", "shell"]);
});

test("assemble：空配方仍輸出任務、固定條款與驗收，必填缺漏有提示", () => {
  const { text, count } = assemble(domain, emptyRecipe(domain));
  assert.equal(count, 0);
  assert.match(text, /^# 任務\n製作一個東西。\n自行假設。/);
  assert.match(text, /## 定位\n- （未指定類型）/);
  assert.match(text, /## 技術\n- 固定交付條款。/);
  assert.match(text, /## 驗收\n- \[ \] 沒有錯誤。\n- \[ \] 附上假設清單。$/);
  assert.doesNotMatch(text, /## 結構|## 外觀|## 禁止|## 補充/);
});

test("assemble：行格式、順序、編號與驗收條件", () => {
  let r = pick(emptyRecipe(domain), "t.kind.b", "t.part.p3", "t.part.p1", "t.color.x1", "t.color.duo");
  r = { ...r, brief: { ...r.brief, name: "小站", extra: "第一行\n第二行" }, onUnclear: "ask" };
  const { text, blocks, count } = assemble(domain, r);
  assert.equal(count, 5);
  assert.match(text, /製作「小站」。\n先發問。/);
  assert.match(text, /- 類型：名稱-b（Name b）——做出 b。/);
  assert.match(text, /### 區塊\n1\. 名稱-p3（Name p3）：做出 p3。\n2\. 名稱-p1（Name p1）：做出 p1。/);
  // 非有序分組依資料檔順序：scheme 組在前
  assert.match(text, /### 色彩\n- 名稱-duo（Name duo）：做出 duo。\n- 名稱-x1（Name x1）：做出 x1。/);
  assert.match(text, /## 補充\n第一行\n第二行/);
  assert.match(text, /## 驗收\n- \[ \] p1 存在。\n- \[ \] 沒有錯誤。$/);
  const structure = blocks.find((b) => b.sectionId === "parts");
  assert.deepEqual(structure.lines.map((l) => l.moduleId), [undefined, "t.part.p3", "t.part.p1"]);
});

test("assemble：個人風格接管類別並輸出自己的行", () => {
  const r = pick(emptyRecipe(domain), "t.kind.a", "t.color.duo");
  const { text } = assemble(domain, r, style);
  assert.doesNotMatch(text, /### 色彩/);
  assert.match(text, /### 個人風格\n- 字體：標題用 Noto Serif TC；內文用 Noto Sans TC。\n- 色票（請原樣使用這些色碼）：背景 #FAF7F0、主要文字 #1A1A1A、強調色 #C2410C。/);
  assert.match(text, /- 招牌手法：標題左側加一條 2px 直線/);
  assert.match(text, /## 禁止\n- 不要使用漸層/);
});

test("assemble：輸出穩定，且不含 undefined 或空標題", () => {
  const r = pick(emptyRecipe(domain), "t.kind.a", "t.part.p1", "t.part.p2", "t.tech.single");
  const a = assemble(domain, r).text;
  assert.equal(a, assemble(domain, structuredClone(r)).text);
  assert.doesNotMatch(a, /undefined|\[object Object\]|##[^\n]*\n\n|##[^\n]*$/);
});

function pickWith(d, recipe, ...ids) {
  return ids.reduce((r, id) => toggle(d, r, id).recipe, recipe);
}

test("effectiveMin 依已選模組動態放寬下限（P6）", async () => {
  const web = (await import("../data/web/index.js")).default;
  const base = defaultRecipe(web);
  const dashOne = pickWith(web, toggle(web, base, "web.site-type.dashboard").recipe, "web.section.hero-split");
  assert.equal(check(web, dashOne).some((i) => i.categoryId === "section"), false);

  const saasOne = pickWith(web, toggle(web, base, "web.site-type.saas-landing").recipe, "web.section.hero-split");
  assert.equal(check(web, saasOne).some((i) => i.categoryId === "section" && i.code === "min"), true);

  const hc = toggle(web, toggle(web, base, "web.color.light-only").recipe, "web.color.high-contrast");
  assert.deepEqual(hc.replaced, []);
  assert.deepEqual(hc.blocked, []);
  assert.ok(hc.recipe.picks.color.includes("web.color.light-only"));
  assert.ok(hc.recipe.picks.color.includes("web.color.high-contrast"));
});

test("Flow shots 的 omitWhen 與單段 copyLabel（P6）", async () => {
  const flow = (await import("../data/flow/index.js")).default;
  const rBase = {
    ...defaultRecipe(flow),
    picks: {
      mode: ["flow.mode.frames-to-video"],
      shot: ["flow.shot.medium"],
      camera: ["flow.camera.dolly-in"],
      look: ["flow.look.cinematic-film", "flow.look.golden-hour"],
      sound: ["flow.sound.ambient"],
      avoid: ["flow.avoid.text-overlays"],
    },
    brief: {
      ...defaultRecipe(flow).brief,
      audience: "A woman in her 30s wearing a navy apron",
      goal: "A quiet wooden cafe at dawn",
      content: "She lifts the cup slowly.\nShe looks toward the door.",
    },
  };
  const out = assemble(flow, rBase);
  const shotsBlock = out.blocks.find((b) => b.sectionId === "shots");
  const shotLines = shotsBlock.lines.filter((l) => l.copyLabel);
  assert.equal(shotLines.length, 2);
  assert.equal(shotLines[0].copyLabel, "複製 Shot 1");
  assert.equal(shotLines[1].copyLabel, "複製 Shot 2");
  assert.doesNotMatch(shotLines[0].text, /navy apron|cafe at dawn|35mm film|Golden hour/i);
  assert.match(shotLines[0].text, /Medium shot.*dollies in.*She lifts the cup slowly\..*Ambient noise/i);

  const negBlock = out.blocks.find((b) => b.sectionId === "negative");
  assert.equal(negBlock.lines[0].copyLabel, "複製負面提示");

  const t2v = assemble(flow, { ...rBase, picks: { ...rBase.picks, mode: ["flow.mode.text-to-video"] } });
  const t2vShot = t2v.blocks.find((b) => b.sectionId === "shots").lines.find((l) => l.copyLabel);
  assert.match(t2vShot.text, /navy apron.*cafe at dawn.*35mm film.*Golden hour/i);
});

test("rerollCategories 只重抽指定維度並保留其餘類別與簡述", () => {
  const mulberry = (seed) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rng = mulberry(42);
  let base = applyPreset(web, emptyRecipe(web), "saas-landing");
  base = { ...base, brief: { ...base.brief, name: "Aurora Studio" } };

  const layoutBefore = base.picks.layout;
  const sectionBefore = base.picks.section;

  for (let i = 0; i < 100; i++) {
    const next = rerollCategories(web, base, ["style", "color", "typography", "shape"], rng, 40, null);
    assert.deepEqual(next.picks.layout, layoutBefore);
    assert.deepEqual(next.picks.section, sectionBefore);
    assert.equal(next.brief.name, "Aurora Studio");
    assert.equal(check(web, next, null).length, 0);
    base = next;
  }
  const rerolledLayout = rerollCategories(web, base, ["layout"], rng, 40, null);
  assert.deepEqual(rerolledLayout.picks.style, base.picks.style);
  assert.equal(check(web, rerolledLayout, null).length, 0);
  assert.equal(base.picks.style?.length, 1);
});

test("buildCompositeModel 正確推導版型、風格、深色高對比、動效與個人風格覆寫", () => {
  const recipe = {
    ...defaultRecipe(web),
    brief: { name: "Synth Lab", oneLiner: "音訊工具", audience: "", pages: "" },
    picks: {
      "site-type": ["web.site-type.web-tool"],
      layout: ["web.layout.command-center"],
      style: ["web.style.tactile-hardware"],
      color: ["web.color.dark-only", "web.color.high-contrast"],
      typography: ["web.typography.mono-accents"],
      shape: ["web.shape.pill-shapes"],
      motion: ["web.motion.expressive", "web.motion.spotlight-border", "web.motion.shared-pill"],
    },
  };
  const model = buildCompositeModel(web, recipe, null);
  assert.equal(model.title, "Synth Lab");
  assert.equal(model.layoutSlug, "command-center");
  assert.equal(model.styleSlug, "tactile-hardware");
  assert.equal(model.colorMode, "dark");
  assert.equal(model.highContrast, true);
  assert.equal(model.motionIntensity, "expressive");
  assert.deepEqual(model.motionEffects, ["spotlight-border", "shared-pill"]);
  assert.equal(model.cssVars["--cp-bg"], "#000000");
  assert.equal(model.cssVars["--cp-radius"], "20px");

  const customStyle = {
    id: "custom-1",
    name: "奶油工作室",
    overrides: ["color", "typography"],
    colors: { bg: "#fdfaf3", surface: "#ffffff", fg: "#181818", muted: "#666666", accent: "#d946ef" },
    fonts: { display: "Georgia, serif", body: "system-ui, sans-serif", mono: "Menlo, monospace" },
  };
  const overridden = buildCompositeModel(web, recipe, customStyle);
  assert.equal(overridden.cssVars["--cp-bg"], "#fdfaf3");
  assert.equal(overridden.cssVars["--cp-accent"], "#d946ef");
  assert.equal(overridden.cssVars["--cp-font-display"], "Georgia, serif");
  assert.match(overridden.labels.style, /奶油工作室/);
});

test("buildCompositeModel 回傳依順序排列的頁面區塊", () => {
  const recipe = {
    ...defaultRecipe(web),
    picks: {
      section: ["web.section.navbar-sticky", "web.section.hero-split", "web.section.pricing-table", "web.section.faq-accordion"],
    },
  };
  const model = buildCompositeModel(web, recipe, null);
  assert.equal(model.usingDefaultSections, false);
  assert.deepEqual(
    model.sections.map((s) => s.slug),
    ["navbar-sticky", "hero-split", "pricing-table", "faq-accordion"],
  );
});

test("buildPrototypeHtml 產生完整單檔 HTML 骨架且嚴格跳脫輸入字串", () => {
  const recipe = {
    ...defaultRecipe(web),
    brief: { name: "<script>alert(1)</script>工坊", oneLiner: '測試 "引號" & 跳脫', audience: "", pages: "" },
    picks: {
      layout: ["web.layout.bento-grid"],
      style: ["web.style.double-bezel"],
      section: ["web.section.announcement-bar", "web.section.hero-centered", "web.section.faq-accordion", "web.section.footer-columns"],
    },
  };
  const customStyle = {
    id: "c-html",
    name: "測試風格",
    overrides: ["color"],
    colors: { bg: "#121318", surface: "#1c1e26", fg: "#f1f3f8", muted: "#9ca3af", accent: "#22d3ee" },
    fonts: {},
  };
  const html = buildPrototypeHtml(web, recipe, customStyle);
  assert.ok(html.startsWith("<!doctype html>"));
  assert.ok(!html.includes("<script>alert(1)</script>"));
  assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;工坊"));
  assert.ok(html.includes("--bg: #121318;"));
  assert.ok(html.includes("--accent: #22d3ee;"));

  const i1 = html.indexOf('data-module="web.section.announcement-bar"');
  const i2 = html.indexOf('data-module="web.section.hero-centered"');
  const i3 = html.indexOf('data-module="web.section.faq-accordion"');
  const i4 = html.indexOf('data-module="web.section.footer-columns"');
  assert.ok(i1 > 0 && i2 > i1 && i3 > i2 && i4 > i3);
});

test("SNIPPETS 完整對應真實模組 id 且具備必要欄位", () => {
  const validIds = new Set(web.categories.flatMap((c) => c.modules.map((m) => m.id)));
  const keys = Object.keys(SNIPPETS);
  assert.ok(keys.length >= 30);
  for (const id of keys) {
    assert.ok(validIds.has(id), `Snippet key ${id} 不存在於 web 模組庫`);
    const item = SNIPPETS[id];
    assert.ok(typeof item.title === "string" && item.title.length > 0);
    assert.ok(typeof item.lang === "string" && item.lang.length > 0);
    assert.ok(typeof item.summary === "string" && item.summary.length > 0);
    assert.ok(typeof item.code === "string" && item.code.length > 0);
  }
  assert.equal(getSnippet("web.style.double-bezel")?.lang, "CSS");
  assert.equal(getSnippet("web.motion.spotlight-border")?.lang, "CSS + JS");
  assert.equal(getSnippet("web.not.exist"), null);
});

test("COLOR_PALETTES 涵蓋全部 10 個色彩策略且每個皆有 4 組有效色票", () => {
  const colorCat = web.categories.find((c) => c.id === "color");
  const schemeIds = colorCat.modules.filter((m) => (m.group ?? "scheme") === "scheme").map((m) => m.id);
  assert.equal(schemeIds.length, 10);
  for (const id of schemeIds) {
    const list = COLOR_PALETTES[id];
    assert.ok(Array.isArray(list) && list.length === 4, `${id} 應有 4 組建議配色`);
    for (const p of list) {
      assert.ok(p.id && p.name && p.tokens?.bg && p.tokens?.fg && p.tokens?.accent);
      assert.ok(Array.isArray(p.colors) && p.colors.length >= 3);
      for (const c of p.colors) assert.match(c.hex, /^#[0-9a-fA-F]{6}$/);
    }
  }
  assert.equal(parseColorPalette("web.color.analogous:amber-sunset")?.palette.name, "暖陽琥珀（紅／橘／金）");
  assert.equal(parseColorPalette("invalid"), null);
});

test("具體建議配色會寫入提示詞與即時合成預覽並於切換策略時清除", () => {
  let r = defaultRecipe(web);
  r = { ...r, picks: { ...r.picks, color: ["web.color.analogous"] }, colorPalette: "web.color.analogous:amber-sunset" };
  const out = assemble(web, r);
  assert.match(out.text, /暖陽琥珀.*#FFFDF7.*#B45309/);
  const model = buildCompositeModel(web, r, null);
  assert.equal(model.cssVars["--cp-accent"], "#B45309");
  assert.equal(model.cssVars["--cp-bg"], "#FFFDF7");

  // 切換至不同色彩策略或移除策略時，舊的具體配色應自動重設
  const switched = toggle(web, r, "web.color.duotone", { force: true }).recipe;
  assert.equal(switched.colorPalette, null);
  const removed = toggle(web, r, "web.color.analogous").recipe;
  assert.equal(removed.colorPalette, null);
});

test("高對比模式具備 4 組 AAA 建議配色，且不覆蓋已選色彩策略的色調", () => {
  const hcList = COLOR_PALETTES["web.color.high-contrast"];
  assert.ok(Array.isArray(hcList) && hcList.length === 4);
  for (const p of hcList) {
    assert.ok(p.tokens?.bg && p.tokens?.fg && p.tokens?.accent);
    for (const c of p.colors) assert.match(c.hex, /^#[0-9a-fA-F]{6}$/);
  }

  // 同時啟用視覺風格、暖陽琥珀配色與高對比模式：應保留暖陽琥珀強調色與底色並強化框線，而不鎖死 #0000ee
  const combo = {
    ...defaultRecipe(web),
    picks: {
      style: ["web.style.bauhaus"],
      color: ["web.color.analogous", "web.color.high-contrast"],
      component: ["web.component.alert-banner", "web.component.command-palette"],
      shape: ["web.shape.generous-whitespace"],
      typography: ["web.typography.oversized-display"],
      media: ["web.media.grain-texture"],
    },
    colorPalette: "web.color.analogous:amber-sunset",
  };
  const m = buildCompositeModel(web, combo, null);
  assert.equal(m.highContrast, true);
  assert.equal(m.cssVars["--cp-accent"], "#B45309");
  assert.equal(m.cssVars["--cp-bg"], "#FFFDF7");
  assert.deepEqual(m.components, ["alert-banner", "command-palette"]);
  assert.deepEqual(m.shapeSlugs, ["generous-whitespace"]);
  assert.deepEqual(m.typeDetails, ["oversized-display"]);
  assert.deepEqual(m.mediaSlugs, ["grain-texture"]);

  // 若直接選擇高對比專用配色，則採用高對比專用色票
  const hcDirect = {
    ...defaultRecipe(web),
    picks: { color: ["web.color.high-contrast"] },
    colorPalette: "web.color.high-contrast:hc-black-cyan",
  };
  const mHc = buildCompositeModel(web, hcDirect, null);
  assert.equal(mHc.cssVars["--cp-bg"], "#000000");
  assert.equal(mHc.cssVars["--cp-accent"], "#00F0FF");
});

test("buildPrototypeHtml 依配方輸出完整樣式材質與零依賴動態效果", () => {
  const recipe = {
    ...defaultRecipe(web),
    brief: { name: "Kinetic Spec", oneLiner: "測試動效", audience: "", pages: "" },
    picks: {
      style: ["web.style.double-bezel"],
      layout: ["web.layout.bento-grid"],
      color: ["web.color.dark-toggle"],
      motion: [
        "web.motion.expressive",
        "web.motion.marquee",
        "web.motion.scroll-progress",
        "web.motion.scroll-reveal",
        "web.motion.spring-expand",
        "web.motion.spotlight-border",
        "web.motion.cursor-follower",
      ],
    },
  };
  const html = buildPrototypeHtml(web, recipe, null);
  assert.ok(!/\.innerHTML|\.outerHTML|insertAdjacentHTML|document\.write\(/.test(html));
  assert.match(html, /proto-marquee/);
  assert.match(html, /proto-progress/);
  assert.match(html, /proto-cursor/);
  assert.match(html, /spring-box/);
  assert.match(html, /IntersectionObserver/);
  assert.match(html, /box-shadow: inset 0 0 0 8px/);
});

test("dashboard 全部 5 組數據色階具備 4 組有效色票並可寫入提示詞與切換清除", () => {
  const colorCat = dashboard.categories.find((c) => c.id === "color");
  assert.equal(colorCat.modules.length, 5);
  for (const mod of colorCat.modules) {
    const list = COLOR_PALETTES[mod.id];
    assert.ok(Array.isArray(list) && list.length === 4, `${mod.id} 應有 4 組建議配色`);
    for (const p of list) {
      assert.ok(p.id && p.name && p.tokens?.bg && p.tokens?.fg && p.tokens?.accent);
      assert.ok(Array.isArray(p.colors) && p.colors.length >= 3);
      for (const c of p.colors) assert.match(c.hex, /^#[0-9a-fA-F]{6}$/);
    }
  }
  let r = {
    ...defaultRecipe(dashboard),
    picks: { ...defaultRecipe(dashboard).picks, color: ["dashboard.color.semantic-safety"] },
    colorPalette: "dashboard.color.semantic-safety:safe-lab-paper",
  };
  const out = assemble(dashboard, r);
  assert.match(out.text, /實驗白底＋紅線警戒.*#475569.*#DC2626/);
  const switched = toggle(dashboard, r, "dashboard.color.diverging", { force: true }).recipe;
  assert.equal(switched.colorPalette, null);
});

test("dashboard 全部 22 張統計圖表均具備 chart 預覽與資料／判讀／誤用知識", () => {
  const chartCat = dashboard.categories.find((c) => c.id === "chart");
  assert.equal(chartCat.modules.length, 22);
  for (const mod of chartCat.modules) {
    assert.equal(mod.preview?.kind, "chart", `${mod.id} 應採用 chart 預覽`);
    assert.ok(mod.dataShape && mod.readTip && mod.pitfall, `${mod.id} 必須含 dataShape/readTip/pitfall`);
  }
});

test("buildDashboardModel 正確推導版型、質感流派、數據色票與個人風格覆寫", () => {
  const recipe = applyPreset(dashboard, defaultRecipe(dashboard), "battery-abuse-test");
  const model = buildDashboardModel(dashboard, recipe, null);
  assert.equal(model.datasetKey, "lab-safety");
  assert.equal(model.layoutSlug, "multi-channel");
  assert.equal(model.styleSlug, "industrial-hud");
  assert.equal(model.colorMode, "dark");
  assert.equal(model.charts.length, 6);

  const palRecipe = {
    ...recipe,
    colorPalette: "dashboard.color.semantic-safety:safe-lab-paper",
  };
  const palModel = buildDashboardModel(dashboard, palRecipe, null);
  assert.equal(palModel.cssVars["--db-bg"], "#FAF9F6");
  assert.equal(palModel.cssVars["--db-accent"], "#DC2626");
  assert.equal(palModel.colorMode, "light");

  const custom = {
    id: "db-c1",
    name: "測試研究風格",
    overrides: ["color", "typography"],
    colors: { bg: "#10141C", surface: "#171D28", fg: "#E2E8F0", muted: "#94A3B8", accent: "#10B981" },
    fonts: { display: "Georgia, serif", body: "system-ui, sans-serif", mono: "Menlo, monospace" },
  };
  const over = buildDashboardModel(dashboard, recipe, custom);
  assert.equal(over.cssVars["--db-bg"], "#10141C");
  assert.equal(over.cssVars["--db-accent"], "#10B981");
  assert.equal(over.cssVars["--db-font-head"], "Georgia, serif");
});

test("buildDashboardPrototypeHtml 產生離線單檔 HTML 並支援嚴格跳脫與 CSV 降採樣", () => {
  const base = applyPreset(dashboard, defaultRecipe(dashboard), "portfolio-quant");
  const dirty = {
    ...base,
    brief: { ...base.brief, name: "<script>xss()</script>投組分析", oneLiner: "回撤 & 測試" },
  };
  const html = buildDashboardPrototypeHtml(dashboard, dirty, null);
  assert.ok(html.startsWith("<!doctype html>"));
  assert.ok(!html.includes("<script>xss()</script>"));
  assert.ok(html.includes("&lt;script&gt;xss()&lt;/script&gt;投組分析"));
  assert.ok(!/\.innerHTML|\.outerHTML|insertAdjacentHTML|document\.write\(/.test(html));
  assert.match(html, /downsampleMinMax/);
  assert.match(html, /parseCsvText/);
  assert.match(html, /@media print/);
});

test("rerollCategories 於 dashboard 維度重抽保持零衝突與零警告", () => {
  let seed = 77;
  const rng = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let base = applyPreset(dashboard, defaultRecipe(dashboard), "battery-abuse-test");
  for (let i = 0; i < 40; i++) {
    base = rerollCategories(dashboard, base, ["layout"], rng, 40, null);
    assert.equal(check(dashboard, base, null).length, 0);
    base = rerollCategories(dashboard, base, ["style", "color", "typography"], rng, 40, null);
    assert.equal(check(dashboard, base, null).length, 0);
    base = rerollCategories(dashboard, base, ["chart", "analytics"], rng, 40, null);
    assert.equal(check(dashboard, base, null).length, 0);
  }
});

test("版型輪換完整涵蓋目前圖鑑，每輪無重複且零衝突", () => {
  for (const [domain, preset] of [[dashboard, "battery-abuse-test"], [web, "saas-landing"]]) {
    const store = createStore({ domainId: domain.id, stepId: "start", recipe: applyPreset(domain, defaultRecipe(domain), preset), styles: [], manualText: null, savedRecipes: [], rev: 0, query: "" });
    const act = createActions(store, domain, { toast: () => {}, confirm: () => true });
    const layouts = domain.categories.find(category => category.id === "layout").modules;
    const seen = new Set();
    for (let i = 0; i < layouts.length; i++) {
      seen.add(act.rerollDimension(["layout"], "版型").pickedId);
      assert.equal(check(domain, store.get().recipe, null).length, 0);
    }
    assert.deepEqual(seen, new Set(layouts.map(module => module.id)));
  }
});

test("portfolio-quant 淨值目標線與回撤警戒區語意正確且 trimToLimit 支援 dashboard", () => {
  const port = DASHBOARD_DATASETS["portfolio-quant"];
  assert.equal(port.tracks[0].thresholdKind, "target");
  assert.equal(port.tracks[1].thresholdKind, "lower-danger");

  // 構造超過 35 個模組的 dashboard 配方並驗證 trimToLimit(35)
  let r = applyPreset(dashboard, defaultRecipe(dashboard), "battery-abuse-test");
  for (const id of [
    "dashboard.chart.waterfall",
    "dashboard.chart.heatmap",
    "dashboard.analytics.quantile-bands",
    "dashboard.analytics.baseline-norm",
    "dashboard.table.conditional-cells",
    "dashboard.table.row-expand",
  ]) {
    r = toggle(dashboard, r, id, { force: true }).recipe;
  }
  const store = createStore({ domainId: "dashboard", stepId: "start", recipe: r, styles: [], manualText: null, savedRecipes: [], rev: 0, query: "" });
  const act = createActions(store, dashboard, { toast: () => {}, confirm: () => true });
  assert.ok(act.trimToLimit(35) > 0);
  assert.equal(check(dashboard, store.get().recipe, null).length, 0);
});

test("儀表板動效可選、支援舊存檔與分享，列展開保留相依提示", () => {
  const base = applyPreset(dashboard, defaultRecipe(dashboard), "battery-abuse-test");
  for (const ids of [[], ["dashboard.motion.value-change", "dashboard.motion.detail-expand"]]) {
    const picks = { ...base.picks };
    if (ids.length) picks.motion = ids;
    const saved = { domainId: "dashboard", id: "saved", name: "舊配方", picks };
    const state = restore({ recipes: { dashboard: { ...base, picks } }, savedRecipes: [saved] }, dashboard, []);
    const shared = decodeShare(dashboard, encodeShare(dashboard, state.recipe));
    for (const restored of [state.recipe.picks, state.savedRecipes[0].picks, shared.picks]) {
      assert.deepEqual(restored.motion ?? [], ids);
    }
  }
  const recipe = { ...base, picks: { ...base.picks, motion: ["dashboard.motion.detail-expand"], table: [] } };
  assert.ok(check(dashboard, recipe).some(issue => issue.code === "requires" && issue.ids.includes("dashboard.table.row-expand")));
  assert.match(assemble(dashboard, recipe).text, /明細列展開（Row Expansion Transition）/);
});
