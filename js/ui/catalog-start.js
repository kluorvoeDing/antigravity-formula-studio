// 目錄頁的起點步驟：現成配方、靈感骰子與專案簡述表單。
import { h } from "./dom.js";
import { iconApply } from "./icons.js";

function field(ctx, state, key, label, hint, { multiline = false, rows = 3, placeholder = "" } = {}) {
  const id = `brief-${key}`;
  const props = { id, placeholder, on: { input: (event) => ctx.actions.setBrief(key, event.target.value) } };
  const control = multiline ? h("textarea", { ...props, rows }) : h("input", { ...props, type: "text" });
  control.value = state.recipe.brief[key] ?? "";
  return h("div", { class: ["field", multiline && "is-wide"] }, h("label", { for: id }, label), hint && h("p", { class: "field-hint" }, hint), control);
}

export function renderStart(ctx, state, stepNav) {
  const brief = ctx.domain.brief;
  const unclear = (value, label, hint) => {
    const input = h("input", { type: "radio", name: "unclear", value, on: { change: () => ctx.actions.setUnclear(value) } });
    input.checked = state.recipe.onUnclear === value;
    return h("label", { class: "choice" }, input, h("span", {}, h("strong", {}, label), hint));
  };
  return [
    h(
      "header",
      { class: "catalog-head" },
      h("p", { class: "catalog-step" }, "步驟 0"),
      h("h1", {}, "起點", h("span", { class: "en", lang: "en" }, "Start")),
      h("p", { class: "intro" }, ctx.domain.tagline),
    ),
    h(
      "section",
      { class: "category" },
      h("header", { class: "category-head" }, h("h2", {}, "從現成配方開始"), h("p", {}, "先套用一組完整的選擇，再到各步驟替換成你要的。套用會取代目前已選的模組。")),
      h(
        "div",
        { class: "dice" },
        h("div", {}, h("h3", {}, "靈感骰子"), h("p", {}, "還沒有方向？隨機擲出一份符合規則、沒有衝突的配方，也可只重抽單一維度。簡述與個人風格會保留。")),
        h(
          "div",
          { class: "dice-actions" },
          ctx.domain.id === "web" && h("button", { type: "button", class: "ghost", on: { click: () => ctx.actions.rerollDimension(["layout"], "版型") } }, "只換版型"),
          ctx.domain.id === "web" && h("button", { type: "button", class: "ghost", on: { click: () => ctx.actions.rerollDimension(["style", "color", "typography", "shape"], "視覺風格") } }, "只換風格"),
          ctx.domain.id === "web" && h("button", { type: "button", class: "ghost", on: { click: () => ctx.actions.rerollDimension(["motion"], "動態效果") } }, "只換動效"),
          h("button", { type: "button", class: "solid", on: { click: () => ctx.actions.rollDice() } }, "整份擲一次"),
        ),
      ),
      h(
        "div",
        { class: "presets" },
        [...ctx.domain.presets].sort((a, b) => Boolean(b.result) - Boolean(a.result)).map((preset) =>
          h(
            "article",
            { class: "preset" },
            preset.result &&
              h(
                "figure",
                { class: "preset-shot" },
                h("img", { src: `assets/results/${ctx.domain.id}-${preset.id}.webp`, alt: preset.result, width: "768", height: "480", loading: "lazy", decoding: "async" }),
                h("figcaption", {}, "AI 照這份配方做出的成品"),
              ),
            h("h3", {}, preset.zh),
            h("p", {}, preset.what),
            h(
              "div",
              { class: "preset-foot" },
              h("p", { class: "preset-meta" }, `${Object.values(preset.picks).flat().length} 個模組`),
              h(
                "button",
                {
                  type: "button",
                  class: "solid is-icon",
                  "aria-label": `套用配方：${preset.zh}`,
                  title: "套用這個配方",
                  on: { click: () => ctx.actions.usePreset(preset.id) },
                },
                iconApply(),
              ),
            ),
          ),
        ),
      ),
    ),
    h(
      "section",
      { class: "category" },
      h("header", { class: "category-head" }, h("h2", {}, brief.title), h("p", {}, brief.intro)),
      h(
        "div",
        { class: "form" },
        brief.fields.map((f) => field(ctx, state, f.key, f.label, f.hint ?? "", { multiline: f.multiline, rows: f.rows, placeholder: f.placeholder ?? "" })),
        brief.unclear &&
        h(
          "fieldset",
          { class: "field is-wide" },
          h("legend", {}, "規格沒寫到的地方，AI 該怎麼辦"),
          unclear("assume", "直接做，最後列出假設", "適合想一次拿到成品的情況。"),
          unclear("ask", "先問我，再開始做", "適合方向還不確定、願意來回一次的情況。"),
        ),
      ),
    ),
    stepNav(state),
  ];
}
