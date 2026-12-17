// 即時合成預覽引擎：把已選的「版型 × 頁面區塊順序 × 風格 × 具體配色 × 字體 × 形狀 × 動效 × 元件 × 個人風格」合成為可互動預覽舞台。
import { h } from "../ui/dom.js";
import { taskWorkbench } from "./task-workbench.js";
import { renderComponents } from "./components.js";
import { renderSection } from "./composite-sections.js";
import { DEFAULT_SANDBOX_SECTIONS } from "./composite-model.js";

export { buildCompositeModel, DEFAULT_SANDBOX_SECTIONS } from "./composite-model.js";

/**
 * 渲染可互動的即時合成網頁舞台（純 h() 建立 DOM，無任何行內腳本或 innerHTML）。
 */
export function renderCompositePreview(
  model,
  {
    compact = false,
    viewport = "desktop",
    activeTab = 0,
    expanded = false,
    workbenchState = {},
    yearlyBilling = false,
    openFaq = 0,
    megaOpen = false,
    cmdOpen = false,
    toastText = "",
    onTabChange = () => {},
    onToggleExpand = () => {},
    onToggleBilling = () => {},
    onToggleFaq = () => {},
    onToggleMega = () => {},
    onToggleCmd = () => {},
    onTriggerToast = () => {},
    onToggleTheme = () => {},
    onMoveSection = null,
    onRemoveSection = null,
  } = {},
) {
  const fx = new Set(model.motionEffects);
  const compSet = new Set(model.components ?? []);
  const hasFx = (name) => model.motionIntensity !== "none" && fx.has(name);
  const hasComp = (name) => compSet.has(name);

  const stageClasses = [
    "cp-stage",
    compact ? "is-compact" : "is-fullpage",
    viewport === "mobile" && "is-mobile",
    `cp-layout-${model.layoutSlug}`,
    `cp-style-${model.styleSlug}`,
    `cp-mode-${model.colorMode}`,
    model.highContrast && "is-hc",
    `cp-int-${model.motionIntensity}`,
    ...(model.motionIntensity === "none" ? [] : model.motionEffects.map(s => `cp-fx-${s}`)),
    ...(model.typeDetails ?? []).map((s) => `cp-type-${s}`),
    ...(model.shapeSlugs ?? []).map((s) => `cp-shape-${s}`),
    ...(model.mediaSlugs ?? []).map((s) => `cp-media-${s}`),
  ];

  const tracksPointer = hasFx("spotlight-border") || hasFx("cursor-follower");
  const onPointerMove = tracksPointer
    ? (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--cp-mx", `${Math.round(e.clientX - rect.left)}px`);
        e.currentTarget.style.setProperty("--cp-my", `${Math.round(e.clientY - rect.top)}px`);
      }
    : null;

  const onScroll = hasFx("scroll-progress")
    ? (e) => {
        const el = e.currentTarget;
        const max = Math.max(1, el.scrollHeight - el.clientHeight);
        el.style.setProperty("--cp-scroll", `${Math.min(100, Math.round((el.scrollTop / max) * 100))}%`);
      }
    : null;

  const sidebar = ["sidebar-shell", "sticky-sidebar", "holy-grail", "master-detail"].includes(model.layoutSlug)
    ? model.layoutSlug === "sticky-sidebar"
      ? h("aside", { class: "cp-side cp-side-toc" }, h("span", { class: "cp-chip" }, "文章目錄"), h("span", { class: "cp-side-item is-on" }, "01 概述與背景"), h("span", { class: "cp-side-item" }, "02 核心規格"), h("span", { class: "cp-side-item" }, "03 實作與驗收"))
      : model.layoutSlug === "master-detail"
        ? h("aside", { class: "cp-side cp-side-master" }, h("span", { class: "cp-chip" }, "主項目清單"), h("span", { class: "cp-side-item is-on" }, "#01 主工作項目 ▸"), h("span", { class: "cp-side-item" }, "#02 次要分支"), h("span", { class: "cp-side-item" }, "#03 歷史歸檔"))
        : h("aside", { class: "cp-side cp-side-app" }, h("span", { class: "cp-side-item is-on" }, "01 總覽"), h("span", { class: "cp-side-item" }, "02 區塊"), h("span", { class: "cp-side-item" }, "03 設定"))
    : null;

  const rightRail = ["holy-grail", "command-center"].includes(model.layoutSlug)
    ? h("aside", { class: ["cp-rail", model.layoutSlug === "command-center" && "is-wide"] }, h("span", { class: "cp-chip" }, model.layoutSlug === "command-center" ? "COMMAND INSPECTOR" : "LIVE OUTPUT"), h("p", { class: "cp-rail-note" }, model.layoutSlug === "command-center" ? "雙欄即時預覽與參數屬性調整" : "設定與區塊順序調整會即時反映於頁面"))
    : null;

  const layoutHeadStrip =
    model.layoutSlug === "canvas-workspace"
      ? h("div", { class: "cp-canvas-bar" }, h("span", { class: "cp-chip" }, "CANVAS TOOLBOX"), h("span", {}, "選取 / 畫筆 / 縮放 100% / 圖層樹"))
      : model.layoutSlug === "scrollytelling"
        ? h("div", { class: "cp-scrolly-bar" }, h("span", { class: "cp-chip" }, "SCROLLY NARRATIVE"), h("span", {}, "章節進度：1 / 3（左側故事推進 × 右側固定視窗）"))
        : null;

  const marqueeStrip = hasFx("marquee")
    ? h("div", { class: "cp-marquee", "aria-hidden": "true" }, h("div", { class: "cp-marquee-track" }, "SWISS GRID · DOUBLE BEZEL · 60FPS MOTION · ZERO DEPENDENCY · SWISS GRID · DOUBLE BEZEL · "))
    : null;

  const stageEvents = {};
  if (onPointerMove) stageEvents.pointermove = onPointerMove;
  if (onScroll) stageEvents.scroll = onScroll;

  const ctx = { model, hasFx, activeTab, yearlyBilling, openFaq, megaOpen, onTabChange, onToggleBilling, onToggleFaq, onToggleMega, onTriggerToast };
  const displaySections = model.usingDefaultSections ? DEFAULT_SANDBOX_SECTIONS : model.sections;

  const sectionNodes = displaySections.map((sec, idx) => {
    const content = renderSection(sec.slug, ctx);
    if (model.usingDefaultSections) {
      if (model.styleSlug === "wayfinding") content.classList.add("cp-default-zone");
      return content;
    }
    return h(
      "div",
      { class: "cp-sec-wrap", "data-section": sec.id },
      h(
        "div",
        { class: "cp-sec-ctrl" },
        h("span", { class: "cp-sec-tag" }, `#${idx + 1} ${sec.zh}`),
        h(
          "span",
          { class: "cp-sec-btns" },
          onMoveSection && h("button", { type: "button", title: "上移區塊", "aria-label": `${sec.zh} 上移`, disabled: idx === 0, on: { click: () => onMoveSection(idx, idx - 1) } }, "↑"),
          onMoveSection && h("button", { type: "button", title: "下移區塊", "aria-label": `${sec.zh} 下移`, disabled: idx === displaySections.length - 1, on: { click: () => onMoveSection(idx, idx + 1) } }, "↓"),
          onRemoveSection && h("button", { type: "button", title: "移除區塊", "aria-label": `移除 ${sec.zh}`, on: { click: () => onRemoveSection(sec.id) } }, "×"),
        ),
      ),
      content,
    );
  });

  const springDemo = hasFx("spring-expand")
    ? h(
        "div",
        { class: ["cp-spring-panel", expanded && "is-open"] },
        h("button", { type: "button", class: "cp-spring-trigger", "aria-expanded": String(expanded), on: { click: onToggleExpand } }, expanded ? "收合彈簧展開示範 ▴" : "點我測試物理彈簧展開 ▾"),
        h("div", { class: "cp-spring-body" }, h("p", {}, "展開與收合套用 cubic-bezier(0.34, 1.56, 0.64, 1) 微過衝回彈，並只驅動 transform 與 opacity。")),
      )
    : null;

  const utilBar =
    hasComp("command-palette") || model.hasDarkToggle || hasComp("breadcrumb")
      ? h(
          "div",
          { class: "cp-util-bar" },
          hasComp("breadcrumb") ? h("span", { class: "cp-crumb" }, "首頁 / 模組配方 / 即時沙盒") : h("span", { class: "cp-crumb" }, `${model.labels.style} · ${model.labels.color}`),
          h(
            "div",
            { class: "cp-util-btns" },
            hasComp("command-palette") && h("button", { type: "button", class: "cp-util-btn", on: { click: onToggleCmd } }, "⌘K 快速指令"),
            model.hasDarkToggle && h("button", { type: "button", class: "cp-util-btn", on: { click: onToggleTheme } }, model.colorMode === "dark" ? "☀ 預覽淺色" : "☾ 預覽深色"),
          ),
        )
      : null;

  const dockBar =
    hasComp("toast") || hasComp("back-to-top") || hasComp("sticky-cta")
      ? h(
          "div",
          { class: "cp-sandbox-dock" },
          hasComp("sticky-cta") && h("span", { class: "cp-chip" }, "STICKY CTA · 準備好套用這份原型了嗎？"),
          h(
            "div",
            { class: "cp-util-btns" },
            hasComp("toast") && h("button", { type: "button", class: "cp-util-btn", on: { click: () => onTriggerToast("操作已儲存：通知元件示範") } }, "測試 Toast 通知"),
            hasComp("back-to-top") &&
              h(
                "button",
                {
                  type: "button",
                  class: "cp-util-btn",
                  on: {
                    click: (e) => e.currentTarget.closest(".cp-stage")?.scrollTo({ top: 0, behavior: "smooth" }),
                  },
                },
                "↑ 回到頂端",
              ),
          ),
        )
      : null;

  return h(
    "div",
    { class: stageClasses, style: model.cssVars, on: Object.keys(stageEvents).length ? stageEvents : null },
    hasFx("scroll-progress") && h("div", { class: "cp-progress", "aria-hidden": "true" }),
    hasFx("cursor-follower") && h("span", { class: "cp-cursor-dot", "aria-hidden": "true" }),
    model.usingDefaultSections && !compact && h("div", { class: "cp-default-banner" }, "尚未於「步驟 3 區塊」勾選區塊，目前以預設 6 區塊骨架示範；勾選後會依你的順序即時排列。"),
    hasComp("alert-banner") && h("div", { class: "cp-alert" }, "⚠ 警示橫幅示範：已選「警示橫幅」元件，此區用於顯示系統公告或重要提示。"),
    hasComp("progress-bar") && h("div", { class: "cp-meter", "aria-label": "步驟進度示範 72%" }, h("span", {}, "進度條元件 72%"), h("i", { class: "cp-meter-track" }, h("b", {}))),
    utilBar,
    hasComp("command-palette") && cmdOpen &&
      h(
        "div",
        { class: "cp-cmd-overlay", role: "dialog", "aria-label": "指令面板示範" },
        h("div", { class: "cp-cmd-box" }, h("strong", {}, "⌘K 指令面板示範"), h("span", {}, "快速跳轉到步驟、搜尋模組或套用預設配色"), h("button", { type: "button", class: "cp-util-btn", on: { click: onToggleCmd } }, "關閉 Esc")),
      ),
    h("div", { class: "cp-body" }, sidebar, h("div", { class: "cp-main cp-sections" }, layoutHeadStrip, marqueeStrip, taskWorkbench(model.layoutSlug, model.motionEffects.filter(hasFx), workbenchState), renderComponents(model.componentExamples), sectionNodes, springDemo), rightRail),
    dockBar,
    toastText && h("div", { class: "cp-toast", role: "status" }, toastText),
  );
}
