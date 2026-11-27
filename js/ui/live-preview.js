// 右欄「即時合成預覽」區塊 ＋ 全螢幕互動放大預覽視窗。
import { h, mount } from "./dom.js";
import { buildCompositeModel, renderCompositePreview } from "../preview/composite.js";
import { currentStyle } from "../state.js";

export function createLivePreview(actions) {
  let open = true;
  let activeTab = 0;
  let expanded = false;
  let modalViewport = "desktop";
  let lastDomain = null;
  let lastState = null;

  const modal = h("dialog", { class: "preview-modal", "aria-labelledby": "preview-modal-title" });
  document.body.append(modal);

  function renderModalContent() {
    if (!lastDomain || !lastState) return;
    const model = buildCompositeModel(lastDomain, lastState.recipe, currentStyle(lastState));
    const stage = renderCompositePreview(model, {
      compact: false,
      viewport: modalViewport,
      activeTab,
      expanded,
      onTabChange: (idx) => {
        activeTab = idx;
        renderModalContent();
      },
      onToggleExpand: () => {
        expanded = !expanded;
        renderModalContent();
      },
    });
    const replay = () => renderModalContent();

    mount(
      modal,
      h(
        "div",
        { class: "pm-head" },
        h("div", { class: "pm-title-wrap" }, h("h2", { id: "preview-modal-title" }, "互動合成預覽"), h("p", { class: "pm-sub" }, `${model.labels.layout} × ${model.labels.style} × ${model.labels.motion}`)),
        h(
          "div",
          { class: "pm-tools" },
          h("button", { type: "button", class: ["ghost", modalViewport === "desktop" && "is-active"], on: { click: () => { modalViewport = "desktop"; renderModalContent(); } } }, "桌面"),
          h("button", { type: "button", class: ["ghost", modalViewport === "mobile" && "is-active"], on: { click: () => { modalViewport = "mobile"; renderModalContent(); } } }, "手機"),
          h("button", { type: "button", class: "ghost", on: { click: () => actions.rerollDimension(["layout"], "版型") } }, "換版型"),
          h("button", { type: "button", class: "ghost", on: { click: () => actions.rerollDimension(["style", "color", "typography", "shape"], "視覺風格") } }, "換風格"),
          h("button", { type: "button", class: "ghost", on: { click: () => actions.rerollDimension(["motion"], "動態效果") } }, "換動效"),
          h("button", { type: "button", class: "ghost", on: { click: replay } }, "重播進場"),
          h("button", { type: "button", class: "solid", on: { click: () => actions.saveBookmark() } }, "收藏靈感"),
          h("button", { type: "button", class: "ghost", on: { click: () => modal.close() } }, "關閉"),
        ),
      ),
      h("div", { class: "pm-stage-wrap" }, stage),
    );
  }

  function renderPanel(domain, state) {
    if (domain.id !== "web") return null;
    lastDomain = domain;
    lastState = state;
    const model = buildCompositeModel(domain, state.recipe, currentStyle(state));

    const host = h("section", { class: "live-preview" });
    const draw = () => {
      const m = buildCompositeModel(lastDomain, lastState.recipe, currentStyle(lastState));
      mount(
        host,
        h(
          "header",
          { class: "lp-head" },
          h("h3", {}, "即時合成預覽"),
          h(
            "span",
            { class: "lp-actions" },
            h("button", { type: "button", class: "text-button", on: { click: () => { renderModalContent(); modal.showModal(); } } }, "放大體驗"),
            h("button", { type: "button", class: "text-button", on: { click: () => { open = !open; draw(); } } }, open ? "收合" : "展開"),
          ),
        ),
        open && [
          h(
            "div",
            { class: "lp-reroll" },
            h("button", { type: "button", class: "lp-chip-btn", on: { click: () => actions.rerollDimension(["layout"], "版型") } }, "換版型"),
            h("button", { type: "button", class: "lp-chip-btn", on: { click: () => actions.rerollDimension(["style", "color", "typography", "shape"], "視覺風格") } }, "換風格"),
            h("button", { type: "button", class: "lp-chip-btn", on: { click: () => actions.rerollDimension(["motion"], "動態效果") } }, "換動效"),
            h("button", { type: "button", class: "lp-chip-btn", on: { click: draw } }, "重播"),
          ),
          renderCompositePreview(m, {
            compact: true,
            viewport: "desktop",
            activeTab,
            expanded,
            onTabChange: (idx) => {
              activeTab = idx;
              draw();
            },
            onToggleExpand: () => {
              expanded = !expanded;
              draw();
            },
          }),
          h("p", { class: "lp-caption" }, `${m.labels.layout} × ${m.labels.style} × ${m.labels.motion}`),
        ],
      );
      if (modal.open) renderModalContent();
    };
    draw();
    return host;
  }

  return { renderPanel, syncModal: () => modal.open && renderModalContent() };
}
