import { h, svg } from "./dom.js";
import { inks, paperId } from "../../data/dashboard/inks.js";
import { sheetControl } from "./plate-export.js";
import { parseColorPalette } from "../preview/palettes.js";

function readMode() {
  try { return localStorage.getItem("atlas-view") === "plates" ? "plates" : "questions"; }
  catch { return "questions"; }
}

export function createAtlas() {
  return { mode: readMode(), cases: new Map(), tools: false };
}

export function atlasControls(ctx, state, chart, el) {
  const atlas = ctx.atlas;
  const applied = state.recipe.picks.color?.includes(paperId);
  const ink = applied && (parseColorPalette(state.recipe.colorPalette)?.palette.id ?? inks[0].id);
  const selectMode = (mode, label) => h("button", {
    type: "button", data: { mode }, "aria-pressed": String(atlas.mode === mode),
    on: { click: () => {
      atlas.mode = mode;
      try { localStorage.setItem("atlas-view", mode); } catch {}
      el.querySelector("#c-chart").dataset.view = mode;
      for (const btn of el.querySelectorAll(".atlas-modes button")) btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode));
    } },
  }, label);
  const filter = (value, focus) => {
    ctx.activeFilter = value;
    ctx.render(ctx.store.get());
    el.querySelector(focus)?.focus({ preventScroll: true });
  };
  const option = (value, label) => h("option", { value, selected: value === ctx.activeFilter }, label);
  const tags = new Set(chart.modules.flatMap(m => m.tags));
  const purposes = h("select", { class: "chart-jump", "aria-label": "依研究問題或標籤篩選", on: {
    change: e => filter(e.target.value, ".chart-jump"),
  } }, option("all", "全部研究問題 · " + chart.modules.length + " 張"),
    option("picked", "我的已選圖表"),
    h("optgroup", { label: "研究問題" }, chart.groups.map(g => option("group:" + g.id, g.zh.split(" · ").reverse().join("　")))),
    h("optgroup", { label: "應用標籤" }, [...tags].filter(t => t === ctx.activeFilter || !chart.groups.some(g => g.tag === t)).map(t => option(t, t))));
  const picked = ctx.activeFilter === "picked";
  const palette = h("div", { class: "ink-options", role: "group", "aria-label": "科研圖版配色" },
    h("small", {}, applied ? "配方色票" : "預覽玫瑰霧紫 · 選色套用至配方"),
    inks.map(p => h("button", {
      type: "button", "aria-pressed": String(p.id === ink),
      title: p.name + " · " + p.colors.map(c => c.hex).join(" "),
      on: { click: () => {
        ctx.actions.chooseColorPalette(paperId, p.id);
        el.querySelector(".ink-options [aria-pressed=true]")?.focus({preventScroll:true});
      } },
    }, h("span", {}, p.colors.map(c => svg("svg", { viewBox:"0 0 12 12", "aria-hidden":"true" }, svg("rect", { width:12, height:12, fill:c.hex })))), p.name)));
  const tools = h("div", { class:"atlas-tools", id:"atlas-tools", data:{open: String(atlas.tools)} },
    palette, sheetControl(ctx),
    h("button", { type:"button", class:"atlas-expand", on: { click: () => {
      ctx.allExpanded = !ctx.allExpanded;
      if (!ctx.allExpanded) ctx.expandedCards.clear();
      ctx.render(ctx.store.get());
      el.querySelector(".atlas-expand").focus({ preventScroll:true });
    } } }, ctx.allExpanded ? "收合說明" : "展開說明"));
  return [
    h("header", {class:"research-head"},
      h("h1", {}, chart.zh, h("span", {class:"en",lang:"en"},"Figure Atlas")),
      h("div",{ class:"atlas-modes", role:"group","aria-label":"瀏覽方式" },
        selectMode("questions","依研究問題"), selectMode("plates","圖版瀏覽"))),
    h("div",{class:"atlas-toolbar"},
      purposes,
      h("button", { type:"button", class:"atlas-picked", "aria-pressed":String(picked), on:{
        click:()=>filter(picked?"all":"picked",".atlas-picked")
      } }, "已選圖表"),
      h("button", {type:"button", class:"show-tools", "aria-controls":"atlas-tools","aria-expanded":String(atlas.tools), on:{
        click:e=>{
          atlas.tools=!atlas.tools;
          tools.dataset.open=String(atlas.tools);
          e.currentTarget.setAttribute("aria-expanded",String(atlas.tools));
        }
      }}, "配色與下載"), tools),
    h("div", {class:"selection-info"}),
    !ctx.cards.size && h("div", {class:"empty-filter"}, "目前沒有符合的圖表。 ",
      h("button",{ type:"button",class:"text-button",on:{click:()=>filter("all",".chart-jump")} },"顯示全部圖表")),
  ];
}

export function updateAtlas(el, ctx, state) {
  const selected = state.recipe.picks.chart ?? [];
  const control = el.querySelector(".atlas-picked");
  if (!control) return;
  control.textContent = "已選 " + selected.length + " 張";
  const preset = "dashboard.chart.threshold-band";
  const info = el.querySelector(".selection-info");
  const hasPreset = selected.includes(preset);
  if (info.dataset.hasPreset === String(hasPreset)) return;
  info.dataset.hasPreset = String(hasPreset);
  info.replaceChildren(h("span", {}, "點圖看模擬案例，每組限 2 張。"),
    ...(hasPreset ? [h("button", {type:"button",class:"text-button",
      on:{click:()=>ctx.actions.toggleModule(preset)}}, "移除預設圖 023")] : []));
}

// 已滿時由使用者指定移除哪張，整次替換只寫一次狀態，復原不會停在中間。
export function toggleChart(ctx, module, done = () => {}) {
  const group = ctx.ix.modules.get(module.id).group;
  const picks = () => ctx.store.get().recipe.picks.chart ?? [];
  const ids = picks().filter(id => ctx.ix.modules.get(id)?.group === group);
  if (ids.includes(module.id) || ids.length < group.max) {
    ctx.actions.toggleModule(module.id);
    if (picks().includes(module.id) !== ids.includes(module.id)) done();
    return;
  }
  const dialog = h("dialog", { class:"chart-swap", "aria-labelledby":"swap-title" },
    h("h2", {id:"swap-title"}, "要替換哪一張？"),
    h("p", {}, `「${group.tag}」已選滿 ${group.max} 張。選擇要移除的圖，就能加入「${module.zh}」。`),
    ids.map(id => h("button", { type:"button", class:"swap-option", on:{ click:()=>{
      ctx.actions.replaceChart(id,module.id);
      dialog.close();
      if (picks().includes(module.id)) done();
    }}},ctx.ix.modules.get(id).module.zh)),
    h("button", { type:"button", class:"ghost", autofocus:true, on:{click:()=>dialog.close()} },"保留原選擇"));
  dialog.addEventListener("close",()=>dialog.remove(),{once:true});
  document.body.append(dialog);
  dialog.showModal();
}
