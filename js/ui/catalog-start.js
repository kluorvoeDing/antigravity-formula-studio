// 目錄頁的起點步驟：現成配方、靈感骰子與專案簡述表單。
import { h } from "./dom.js";
import { iconApply } from "./icons.js";

function enlarge(image, title) {
  const dialog = h("dialog", { class: "result-view", "aria-label": title },
    h("header", {}, h("strong", {}, title),
      h("button", { type: "button", class: "ghost", on: { click: () => dialog.close() } }, "關閉")),
    image.cloneNode(),
  );
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
}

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
      { class: "catalog-head start-head" },
      h("p", { class: "catalog-step" }, "步驟 0"),
      h("h1", {}, "起點", h("span", { class: "en", lang: "en" }, "Start")),
      h("p", { class: "intro" }, ctx.domain.tagline),
      h("button", { type: "button", class: "brief-jump", on: { click: () => {
        const first = document.querySelector("#brief-form input, #brief-form textarea");
        first?.focus({ preventScroll: true });
        first?.scrollIntoView({ block: "center" });
      } } }, "填寫簡述 ↓"),
    ),
    ctx.domain.id === "dashboard" && h("button", {
      type: "button", class: "research-link", on: { click: () => ctx.actions.goStep("charts") },
    }, "科研繪圖圖鑑", h("span", {}, "43 種互動範例　→")),
    h(
      "section",
      { class: "category" },
      h("header", { class: "category-head" }, h("h2", {}, "從現成配方開始"), h("p", {}, "套用會替換已選模組，保留簡述。")),
      h(
        "details",
        { class: "dice", open: ctx.diceOpen, on: { toggle: event => {
          if (event.target.isConnected) ctx.diceOpen = event.target.open;
        } } },
        h("summary", {}, "靈感骰子", h("span", {}, "隨機搭配模組")),
        h("div", {}, h("p", {}, "隨機組合相容的模組，保留簡述與個人風格。")),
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
        [...ctx.domain.presets].sort((a, b) => Number(a.preview ?? false) - Number(b.preview ?? false)).map((preset) =>
          h(
            "article",
            { class: "preset" },
            preset.result &&
              h(
                "figure",
                { class: "preset-shot" },
                h("img", { src: `assets/results/${ctx.domain.id}-${preset.id}.webp`, alt: preset.result, width: "768", height: "480", loading: "lazy", decoding: "async" }),
                h("figcaption", {}, h("a", {
                  href: `./assets/results/${ctx.domain.id}-${preset.id}.webp`,
                  "aria-label": `放大${preset.preview ? "示意圖" : " AI 成品"}：${preset.zh}`,
                  on: { click: event => {
                    event.preventDefault();
                    enlarge(event.currentTarget.closest("figure").querySelector("img"), preset.zh);
                  } },
                }, preset.preview ? "放大示意圖 ↗" : "放大 AI 成品 ↗")),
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
                  class: "solid apply-preset",
                  "aria-label": `套用配方：${preset.zh}`,
                  title: "套用這個配方",
                  on: { click: () => ctx.actions.usePreset(preset.id) },
                },
                "套用", iconApply(),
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
        { class: "form", id: "brief-form" },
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
