// 右欄「即時合成預覽」區塊 ＋ 全螢幕整頁積木互動沙盒視窗。
import { h, mount } from "./dom.js";
import { buildCompositeModel, renderCompositePreview } from "../preview/composite.js";
import { buildDashboardModel, renderDashboardPreview } from "../preview/dashboard-sandbox.js";
import { renderModuleExample } from "../preview/module-example.js";
import { allPicked } from "../engine/domain.js";
import { currentStyle } from "../state.js";

export function createLivePreview(actions, { onExportHtml = null } = {}) {
  let open = true;
  let activeTab = 0;
  let expanded = false;
  let yearlyBilling = false;
  let openFaq = 0;
  let megaOpen = false;
  let cmdOpen = false;
  let toastText = "";
  let toastTimer = 0;
  let themeOverride = null;
  let modalViewport = "desktop";
  let lastDomain = null;
  let lastState = null;
  let feedbackTimer = 0;
  let resetScroll = false;

  // Dashboard 沙盒互動狀態
  let datasetOverride = null;
  let anomalyOnly = false;
  let showThreshold = null;
  let normalizeT0 = null;
  let zoomWindow = false;
  let sortField = "metric";
  let sortDir = "desc";
  let selectedRowId = null;
  let activeTierTab = 0;
  const taskSession = {};
  const dashboardSession = { compact: {}, full: {} };

  const modal = h("dialog", { class: "preview-modal", "aria-labelledby": "preview-modal-title" });
  const feedbackEl = h("div", { class: "pm-feedback", role: "status", hidden: true });
  document.body.append(modal);

  function showFeedback(msg) {
    feedbackEl.textContent = msg;
    feedbackEl.hidden = !msg;
    clearTimeout(feedbackTimer);
    if (msg) {
      feedbackTimer = setTimeout(() => {
        feedbackEl.hidden = true;
      }, 2400);
    }
  }

  function runReroll(cats, lbl, { resetTheme = false, toTop = false } = {}) {
    if (resetTheme) themeOverride = null;
    if (toTop) resetScroll = true;
    const info = actions.rerollDimension(cats, lbl);
    if (info?.message) showFeedback(info.message);
  }

  let focusedId = "";
  let drawPanel;
  function openModal() {
    renderModalContent();
    modal.showModal();
  }
  modal.addEventListener("close", () => {
    drawPanel?.();
    document.querySelector(".live-preview .lp-open")?.focus({ preventScroll: true });
  });

  function moduleExample() {
    return renderModuleExample(lastDomain, lastState.recipe, focusedId, id => { focusedId = id; });
  }

  function webStage(model, compact, redraw) {
    return renderCompositePreview(model, {
      compact,
      workbenchState: taskSession,
      viewport: compact ? "desktop" : modalViewport,
      activeTab,
      expanded,
      yearlyBilling,
      openFaq,
      megaOpen,
      cmdOpen,
      toastText,
      onTabChange: (idx) => {
        activeTab = idx;
        redraw();
      },
      onToggleExpand: () => {
        expanded = !expanded;
        redraw();
      },
      onToggleBilling: () => {
        yearlyBilling = !yearlyBilling;
        redraw();
      },
      onToggleFaq: (idx) => {
        openFaq = idx;
        redraw();
      },
      onToggleMega: () => {
        megaOpen = !megaOpen;
        redraw();
      },
      onToggleCmd: () => {
        cmdOpen = !cmdOpen;
        redraw();
      },
      onTriggerToast: (msg) => {
        toastText = msg || "已觸發頁面通知元件";
        redraw();
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          toastText = "";
          if (modal.open) renderModalContent();
          else drawPanel();
        }, 1800);
      },
      onToggleTheme: () => {
        themeOverride = (themeOverride ?? model.colorMode) === "dark" ? "light" : "dark";
        redraw();
      },
      onMoveSection: compact ? null : (from, to) => actions.movePick("section", from, to),
      onRemoveSection: compact ? null : (id) => actions.toggleModule(id),
    });
  }

  function renderModalContent() {
    if (!lastDomain || !lastState) return;
    if (lastDomain.id === "dashboard") {
      const prevScroll = modal.querySelector(".db-stage.is-fullpage")?.scrollTop ?? 0;
      const m = buildDashboardModel(lastDomain, lastState.recipe, currentStyle(lastState), { themeOverride, datasetOverride });
      const stage = renderDashboardPreview(m, {
        compact: false,
        workbenchState: dashboardSession.full,
        viewport: modalViewport,
        anomalyOnly,
        showThreshold: showThreshold ?? m.analytics.includes("threshold-zones"),
        normalizeT0: normalizeT0 ?? m.analytics.includes("baseline-norm"),
        zoomWindow,
        sortField,
        sortDir,
        selectedRowId,
        activeTierTab,
        onSwitchDataset: (key) => {
          datasetOverride = key;
          selectedRowId = null;
          renderModalContent();
        },
        onToggleAnomaly: () => {
          anomalyOnly = !anomalyOnly;
          renderModalContent();
        },
        onToggleThreshold: () => {
          showThreshold = !(showThreshold ?? m.analytics.includes("threshold-zones"));
          renderModalContent();
        },
        onToggleNormalize: () => {
          normalizeT0 = !(normalizeT0 ?? m.analytics.includes("baseline-norm"));
          renderModalContent();
        },
        onToggleZoom: () => {
          zoomWindow = !zoomWindow;
          renderModalContent();
        },
        onSort: (field) => {
          sortDir = sortField === field && sortDir === "desc" ? "asc" : "desc";
          sortField = field;
          renderModalContent();
        },
        onSelectRow: (id) => {
          selectedRowId = id;
          renderModalContent();
        },
        onTierTab: (idx) => {
          activeTierTab = idx;
          renderModalContent();
        },
      });
      const subText = `${m.labels.purpose} × ${m.labels.layout} × ${m.labels.style} × ${m.labels.color} · ${m.charts.length} 張圖表`;
      mount(
        modal,
        h(
          "div",
          { class: "pm-head" },
          h("div", { class: "pm-title-wrap" }, h("h2", { id: "preview-modal-title" }, "儀表板即時互動沙盒"), h("p", { class: "pm-sub", title: subText }, subText)),
          h(
            "div",
            { class: "pm-tools" },
            h("button", { type: "button", class: ["ghost", modalViewport === "desktop" && "is-active"], on: { click: () => { modalViewport = "desktop"; renderModalContent(); } } }, "桌面"),
            h("button", { type: "button", class: ["ghost", modalViewport === "mobile" && "is-active"], on: { click: () => { modalViewport = "mobile"; renderModalContent(); } } }, "手機"),
            h("button", { type: "button", class: "ghost", on: { click: () => runReroll(["layout"], "版型骨架", { toTop: true }) } }, "換版型"),
            h("button", { type: "button", class: "ghost", on: { click: () => runReroll(["style", "color", "typography"], "質感與色階", { resetTheme: true }) } }, "換風格"),
            h("button", { type: "button", class: "ghost", on: { click: () => runReroll(["chart", "analytics"], "統計圖表") } }, "換圖表"),
            h("button", { type: "button", class: "ghost", on: { click: () => { themeOverride = (themeOverride ?? m.colorMode) === "dark" ? "light" : "dark"; renderModalContent(); showFeedback(`已切換為${themeOverride === "dark" ? "深色" : "淺色"}模式預覽`); } } }, "切換亮暗"),
            onExportHtml && h("button", { type: "button", class: "ghost", on: { click: onExportHtml } }, "下載儀表板 HTML"),
            h("button", { type: "button", class: "solid", on: { click: () => { actions.saveBookmark(); showFeedback("已收藏目前配方至靈感夾"); } } }, "收藏靈感"),
            h("button", { type: "button", class: "ghost", on: { click: () => modal.close() } }, "關閉"),
          ),
        ),
        feedbackEl,
        h("div", { class: "pm-stage-wrap" }, moduleExample(), stage),
        h("p", { class: "pm-note" }, "註：沙盒即時反應版型骨架、質感流派、數據色階、圖表選型與統計標註；下載後的單檔 HTML 支援直接拖放本機 CSV／JSON 檔案分析與報表列印。"),
      );
      const nextStage = modal.querySelector(".db-stage.is-fullpage");
      if (nextStage) nextStage.scrollTop = resetScroll ? 0 : prevScroll;
      resetScroll = false;
      return;
    }

    const prevScroll = modal.querySelector(".cp-stage.is-fullpage")?.scrollTop ?? 0;
    const model = buildCompositeModel(lastDomain, lastState.recipe, currentStyle(lastState), { themeOverride });
    const stage = webStage(model, false, renderModalContent);
    const replay = () => renderModalContent();
    const secCount = model.sections.length || 6;
    const subText = `${model.labels.layout} × ${model.labels.style} × ${model.labels.color} × ${model.labels.motion} · ${secCount} 個區塊`;

    mount(
      modal,
      h(
        "div",
        { class: "pm-head" },
        h("div", { class: "pm-title-wrap" }, h("h2", { id: "preview-modal-title" }, "整頁積木互動沙盒"), h("p", { class: "pm-sub", title: subText }, subText)),
        h(
          "div",
          { class: "pm-tools" },
          h("button", { type: "button", class: ["ghost", modalViewport === "desktop" && "is-active"], on: { click: () => { modalViewport = "desktop"; renderModalContent(); } } }, "桌面"),
          h("button", { type: "button", class: ["ghost", modalViewport === "mobile" && "is-active"], on: { click: () => { modalViewport = "mobile"; renderModalContent(); } } }, "手機"),
          h("button", { type: "button", class: "ghost", on: { click: () => runReroll(["layout"], "版型", { toTop: true }) } }, "換版型"),
          h("button", { type: "button", class: "ghost", on: { click: () => runReroll(["style", "color", "typography", "shape"], "視覺風格", { resetTheme: true }) } }, "換風格"),
          h("button", { type: "button", class: "ghost", on: { click: () => runReroll(["motion"], "動態效果") } }, "換動效"),
          h("button", { type: "button", class: "ghost", on: { click: () => { replay(); showFeedback("已重播進場動畫"); } } }, "重播進場"),
          onExportHtml && h("button", { type: "button", class: "ghost", on: { click: onExportHtml } }, "下載 HTML 骨架"),
          h("button", { type: "button", class: "solid", on: { click: () => { actions.saveBookmark(); showFeedback("已收藏目前配方至靈感夾"); } } }, "收藏靈感"),
          h("button", { type: "button", class: "ghost", on: { click: () => modal.close() } }, "關閉"),
        ),
      ),
      feedbackEl,
      h("div", { class: "pm-stage-wrap" }, moduleExample(), stage),
      h("p", { class: "pm-note" }, "註：版型、頁面區塊順序、風格、具體配色、字體、形狀、動效與互動元件會即時反映於此；SEO、分析、後端框架與效能規範會寫入右欄提示詞。"),
    );
    const nextStage = modal.querySelector(".cp-stage.is-fullpage");
    if (nextStage) nextStage.scrollTop = resetScroll ? 0 : prevScroll;
    resetScroll = false;
  }

  function renderPanel(domain, state) {
    if (domain.id !== "web" && domain.id !== "dashboard") return null;
    const previous = lastState?.recipe;
    const recipe = state.recipe;
    if (previous && previous !== recipe) {
      const before = new Set(allPicked(previous));
      const picks = allPicked(recipe);
      const added = picks.filter(id => !before.has(id));
      if (added.length === 1) focusedId = added[0];
      else if (added.length || !picks.includes(focusedId)) focusedId = "";
      if (previous.picks.purpose?.[0] !== recipe.picks.purpose?.[0]) datasetOverride = null;
      if (previous.colorPalette !== recipe.colorPalette || previous.styleId !== recipe.styleId ||
          ["color", "style"].some(key => String(previous.picks[key]) !== String(recipe.picks[key]))) themeOverride = null;
      const changed = slug => before.has(slug) !== picks.includes(slug);
      if (changed("dashboard.analytics.threshold-zones")) showThreshold = null;
      if (changed("dashboard.analytics.baseline-norm")) normalizeT0 = null;
    }
    lastDomain = domain;
    lastState = state;

    const host = h("section", { class: "live-preview" });
    const draw = () => {
      const scrollTop = host.querySelector(".cp-stage")?.scrollTop ?? 0;
      if (lastDomain.id === "dashboard") {
        const m = buildDashboardModel(lastDomain, lastState.recipe, currentStyle(lastState), { themeOverride, datasetOverride });
        mount(
          host,
          h(
            "header",
            { class: "lp-head" },
            h("h3", {}, "即時合成預覽"),
            h(
              "span",
              { class: "lp-actions" },
              h("button", { type: "button", class: "text-button lp-open", on: { click: openModal } }, "放大體驗"),
              h("button", { type: "button", class: "text-button", on: { click: () => { open = !open; draw(); } } }, open ? "收合" : "展開"),
            ),
          ),
          open && [
            h(
              "div",
              { class: "lp-reroll" },
              h("button", { type: "button", class: "lp-chip-btn", on: { click: () => actions.rerollDimension(["layout"], "版型骨架") } }, "換版型"),
              h("button", { type: "button", class: "lp-chip-btn", on: { click: () => { themeOverride = null; actions.rerollDimension(["style", "color", "typography"], "質感與色階"); } } }, "換風格"),
              h("button", { type: "button", class: "lp-chip-btn", on: { click: () => actions.rerollDimension(["chart", "analytics"], "統計圖表") } }, "換圖表"),
              onExportHtml && h("button", { type: "button", class: "lp-chip-btn", on: { click: onExportHtml } }, "下載 HTML"),
            ),
            moduleExample(),
            renderDashboardPreview(m, { compact: true, viewport: "desktop", showThreshold, normalizeT0, zoomWindow,
              workbenchState: dashboardSession.compact,
              onSwitchDataset: key => { datasetOverride = key; selectedRowId = null; draw(); },
            }),
            h("p", { class: "lp-caption" }, `${m.labels.layout} × ${m.labels.style} × ${m.labels.color}`),
          ],
        );
        if (modal.open) renderModalContent();
        return;
      }

      const m = buildCompositeModel(lastDomain, lastState.recipe, currentStyle(lastState), { themeOverride });
      mount(
        host,
        h(
          "header",
          { class: "lp-head" },
          h("h3", {}, "即時合成預覽"),
          h(
            "span",
            { class: "lp-actions" },
            h("button", { type: "button", class: "text-button lp-open", on: { click: openModal } }, "放大體驗"),
            h("button", { type: "button", class: "text-button", on: { click: () => { open = !open; draw(); } } }, open ? "收合" : "展開"),
          ),
        ),
        open && [
          h(
            "div",
            { class: "lp-reroll" },
            h("button", { type: "button", class: "lp-chip-btn", on: { click: () => actions.rerollDimension(["layout"], "版型") } }, "換版型"),
            h("button", { type: "button", class: "lp-chip-btn", on: { click: () => { themeOverride = null; actions.rerollDimension(["style", "color", "typography", "shape"], "視覺風格"); } } }, "換風格"),
            h("button", { type: "button", class: "lp-chip-btn", on: { click: () => actions.rerollDimension(["motion"], "動態效果") } }, "換動效"),
            h("button", { type: "button", class: "lp-chip-btn", on: { click: draw } }, "重播"),
            onExportHtml && h("button", { type: "button", class: "lp-chip-btn", on: { click: onExportHtml } }, "下載 HTML"),
          ),
          moduleExample(),
          webStage(m, true, draw),
          h("p", { class: "lp-caption" }, `${m.labels.layout} × ${m.labels.style} × ${m.labels.color}`),
        ],
      );
      const stage = host.querySelector(".cp-stage");
      if (stage) stage.scrollTop = scrollTop;
      if (modal.open) renderModalContent();
    };
    drawPanel = draw;
    draw();
    return host;
  }

  return { renderPanel, syncModal: () => modal.open && renderModalContent() };
}
