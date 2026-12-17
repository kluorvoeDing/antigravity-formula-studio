// 儀表板專屬互動沙盒引擎：依「定位版型 × KPI × 統計圖表 × 統計標註 × 探索明細 × 質感色階 × 個人風格」合成可互動儀表板預覽。
import { analysisWorkbench, markChangedValues } from "./analysis-workbench.js";
import { h } from "../ui/dom.js";
import { DASHBOARD_DATASETS } from "./dashboard-model.js";
import { renderInteractiveTracks, renderChartCard, renderKpis } from "./dashboard-parts.js";

export { buildDashboardModel, DASHBOARD_DATASETS } from "./dashboard-model.js";

/** 繪製儀表板預覽或完整互動沙盒。 */
export function renderDashboardPreview(model, opts = {}) {
  const compact = Boolean(opts.compact);
  const stageCls = ["db-stage", `db-style-${model.styleSlug}`, `db-layout-${model.layoutSlug}`, compact ? "is-compact" : "is-fullpage", opts.viewport === "mobile" && "is-mobile"].filter(Boolean).join(" ");

  const session = opts.workbenchState ?? {};
  const analysis = analysisWorkbench(model.dataset, model.layoutSlug, model.styleSlug, session);
  const periodLayout = ["period-compare", "overview-focus"].includes(model.layoutSlug);
  const kpiCards = renderKpis(model, compact);
  if (model.motion.includes("value-change")) session.kpis = markChangedValues(kpiCards, session.kpis);
  else session.kpis = null;
  if (compact) {
    const miniTrack = (all = false) => renderInteractiveTracks(model, opts, all ? null : 1);
    const kpiBoxes = kpiCards;

    let compactBody;
    if (periodLayout) {
      compactBody = h("div", { class: "db-compact-kpis" }, kpiBoxes);
    } else if (model.layoutSlug === "master-detail") {
      compactBody = h(
        "div",
        { class: "db-compact-split is-md" },
        h("div", { class: "db-compact-side" }, model.dataset.rows.slice(0, 4).map((r, i) => h("span", { class: i === 0 ? "is-on" : "" }, r.id))),
        h("div", { class: "db-compact-main" }, h("div", { class: "db-compact-kpis" }, kpiBoxes), miniTrack()),
      );
    } else if (model.layoutSlug === "two-to-one") {
      compactBody = h(
        "div",
        { class: "db-compact-split is-21" },
        h("div", { class: "db-compact-main" }, h("div", { class: "db-compact-kpis" }, kpiBoxes), miniTrack()),
        h("div", { class: "db-compact-side" }, model.dataset.events.slice(0, 3).map((e) => h("span", { class: `is-${e.level}` }, e.time))),
      );
    } else if (model.layoutSlug === "multi-channel") {
      compactBody = h(
        "div",
        { class: "db-compact-tracks" },
        miniTrack(true),
      );
    } else if (model.layoutSlug === "modular-bento") {
      compactBody = h(
        "div",
        { class: "db-compact-split is-bento" },
        h("div", { class: "db-compact-main" }, miniTrack()),
        h("div", { class: "db-compact-bento-kpis" }, kpiBoxes),
      );
    } else if (model.layoutSlug === "three-tier-tabs") {
      compactBody = [
        h("div", { class: "db-compact-tabs" }, h("span", { class: "is-on" }, "總覽"), h("span", {}, "圖譜"), h("span", {}, "明細")),
        miniTrack(),
      ];
    } else if (model.layoutSlug === "single-viewport-wall") {
      compactBody = [
        h("div", { class: "db-compact-wall" }, h("div", { class: "db-compact-cell" }, miniTrack()), h("div", { class: "db-compact-cell" }, kpiBoxes), h("div", { class: "db-compact-cell" }, h("span", {}, "告警"), h("strong", {}, `${model.dataset.events.length} 筆`))),
      ];
    } else {
      compactBody = [h("div", { class: "db-compact-kpis" }, kpiBoxes), miniTrack()];
    }

    return h(
      "div",
      { class: stageCls, style: model.cssVars },
      h("div", { class: "db-compact-top" }, h("span", { class: "db-badge is-sample" }, model.labels.layout), h("strong", { class: "db-compact-title" }, model.title)),
      compactBody,
      analysis,
      model.motion.includes("value-change") && h("button", { type: "button", class: "db-ctrl-btn", on: { click: () => {
        const keys = Object.keys(DASHBOARD_DATASETS);
        opts.onSwitchDataset?.(keys[(keys.indexOf(model.datasetKey) + 1) % keys.length]);
      } } }, "切換示意資料"),
      model.motion.includes("detail-expand") && model.tables.includes("row-expand") && h("details", {}, h("summary", {}, model.dataset.rows[0].id), h("p", { class: "aw-detail" }, model.dataset.rows[0].note)),
      model.styleSlug === "ledger" && h("small", {}, `樣本小計　${model.dataset.rows.length} 筆`),
      ["three-tier-tabs", "multi-channel"].includes(model.layoutSlug) && h("div", { class: "db-compact-kpis" }, kpiBoxes),
      model.charts.length > 0 && h("div", { class: "db-compact-charts", "aria-label": "已選統計圖表" },
        model.charts.map(c => renderChartCard(c, model.seriesColors))),
      h("div", { class: "db-compact-foot" }, h("span", {}, `${model.labels.style}`), h("span", {}, `${model.charts.length} 張圖表`)),
    );
  }

  const ds = model.dataset;
  const anomalyOnly = model.tables.includes("anomaly-filter") && opts.anomalyOnly;
  const sortField = opts.sortField || "metric";
  const sortDir = opts.sortDir || "desc";
  const selectedRowId = opts.selectedRowId || null;
  const activeTierTab = opts.activeTierTab ?? 0;

  let filteredRows = anomalyOnly ? ds.rows.filter((r) => r.status !== "ok") : [...ds.rows];
  if (model.tables.includes("sticky-sort")) filteredRows.sort((a, b) => {
    const va = a[sortField];
    const vb = b[sortField];
    if (typeof va === "number" && typeof vb === "number") return sortDir === "asc" ? va - vb : vb - va;
    return sortDir === "asc" ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
  });
  const canDrillDown = model.explores.includes("detail-drawer") || model.layoutSlug === "master-detail";
  const detailRow = canDrillDown && selectedRowId ? ds.rows.find((r) => r.id === selectedRowId) : null;


  const chartsList = model.charts.length
    ? model.charts
    : [
        { id: "fallback-1", zh: "批次分佈與離群點", type: ds.key === "portfolio-quant" ? "drawdown" : ds.key === "project-capacity" ? "burndown" : "box-plot", readTip: "快速檢視分佈變異與極端異常點" },
        { id: "fallback-2", zh: "合規或失效分析", type: ds.key === "portfolio-quant" ? "waterfall" : ds.key === "project-capacity" ? "gantt" : "compliance-matrix", readTip: "同時核對關鍵測項通過情況" },
      ];

  const featuredCount = { "single-viewport-wall": 2, "modular-bento": 1, "f-hierarchy": 1 }[model.layoutSlug] ?? 0;
  const extraCharts = chartsList.slice(featuredCount);
  const extraChartsSection = extraCharts.length > 0 && h(
    "section",
    { class: "db-charts-grid" },
    extraCharts.map((c) => renderChartCard(c, model.seriesColors)),
  );

  const eventsFeed = h(
    "aside",
    { class: "db-panel db-events-rail" },
    h("div", { class: "db-panel-head" }, h("h3", {}, "關鍵事件與告警流"), h("span", { class: "db-badge" }, `${ds.events.length} 筆`)),
    h(
      "ul",
      { class: "db-event-list" },
      ds.events.map((ev) => h("li", { class: `is-${ev.level}` }, h("time", {}, ev.time), h("span", {}, ev.msg))),
    ),
  );

  const tableSection = h(
    "section",
    { class: "db-panel db-table-panel" },
    h(
      "div",
      { class: "db-panel-head" },
      h("h3", {}, `樣本與項目明細（${filteredRows.length} / ${ds.rows.length}）`),
      model.tables.includes("anomaly-filter") && h(
        "button",
        { type: "button", class: ["db-ctrl-btn", anomalyOnly && "is-on"], on: { click: () => opts.onToggleAnomaly?.() } },
        anomalyOnly ? "顯示全部樣本" : "僅看異常／超標",
      ),
    ),
    h(
      "div",
      { class: "db-table-wrap" },
      h(
        "table",
        { class: "db-table" },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("th", {}, !model.tables.includes("sticky-sort") ? "編號" : h("button", { type: "button", class: "db-th-btn", on: { click: () => opts.onSort?.("id") } }, `編號 ${sortField === "id" ? (sortDir === "asc" ? "↑" : "↓") : ""}`)),
            h("th", {}, "分組／測項"),
            h("th", { class: "is-num" }, !model.tables.includes("sticky-sort") ? "實測極值" : h("button", { type: "button", class: "db-th-btn", on: { click: () => opts.onSort?.("metric") } }, `實測極值 ${sortField === "metric" ? (sortDir === "asc" ? "↑" : "↓") : ""}`)),
            h("th", { class: "is-num" }, "輔助指標"),
            h("th", {}, "規格基準"),
            h("th", {}, "判定"),
          ),
        ),
        h(
          "tbody",
          {},
          filteredRows.map((r) => [
            h(
              "tr",
              {
                class: [selectedRowId === r.id && "is-selected", (canDrillDown || model.tables.includes("row-expand")) && "db-tr-clickable"],
                on: (canDrillDown || model.tables.includes("row-expand")) && { click: () => opts.onSelectRow?.(selectedRowId === r.id ? null : r.id) },
              },
              h("td", { class: "db-mono" }, model.tables.includes("row-expand")
                ? h("button", { type: "button", "aria-expanded": String(r.id === selectedRowId) }, r.id) : r.id),
              h("td", {}, r.group),
              h("td", { class: ["is-num db-mono", model.tables.includes("conditional-cells") && `db-cell-${r.status}`] }, `${r.metric} ${r.unit}`),
              h("td", { class: "is-num db-mono" }, r.secondary),
              h("td", { class: "db-mono" }, r.limit),
              h("td", {}, h("span", { class: `db-state-dot is-${r.status}` }, r.status === "fail" ? "✕ 超標" : r.status === "warn" ? "⚠ 預警" : "✓ 合格")),
            ),
            model.tables.includes("row-expand") && r.id === selectedRowId && h("tr", {}, h("td", { colspan: 6 }, h("div", { class: model.motion.includes("detail-expand") && "aw-detail" }, r.note))),
          ]),
        ),
        model.styleSlug === "ledger" && h("tfoot", {}, h("tr", {}, h("td", { colspan: 6 }, `樣本小計　${filteredRows.length} 筆`))),
      ),
    ),
  );

  const drilldownDrawer = detailRow &&
    h(
      "aside",
      { class: "db-panel db-drawer", "aria-label": "樣本診斷詳情" },
      h(
        "div",
        { class: "db-panel-head" },
        h("strong", {}, `診斷下鑽 · ${detailRow.id}`),
        h("button", { type: "button", class: "db-ctrl-btn", on: { click: () => opts.onSelectRow?.(null) } }, "關閉"),
      ),
      h("p", { class: "db-drawer-sub" }, `${detailRow.group} · 判定：${detailRow.status.toUpperCase()}`),
      h("p", { class: "db-drawer-metric" }, `實測 ${detailRow.metric} ${detailRow.unit}（基準 ${detailRow.limit}）｜${detailRow.secondary}`),
      h("p", { class: "db-drawer-note" }, detailRow.note),
    );

  const masterList =
    model.layoutSlug === "master-detail" &&
    h(
      "aside",
      { class: "db-panel db-master-list" },
      h("h3", {}, "批次與樣本清單"),
      ds.rows.map((r) =>
        h(
          "button",
          {
            type: "button",
            class: ["db-master-item", (selectedRowId || ds.rows[0].id) === r.id && "is-on"],
            on: { click: () => opts.onSelectRow?.(r.id) },
          },
          h("span", { class: "db-mono" }, r.id),
          h("span", { class: `db-state-dot is-${r.status}` }, `${r.metric}${r.unit}`),
        ),
      ),
    );

  const strip = ["multi-channel", "single-viewport-wall"].includes(model.layoutSlug);
  const kpiRow = h("section", { class: strip ? "db-kpi-strip" : "db-kpi-grid" }, kpiCards);
  const mainTracks = renderInteractiveTracks(model, opts);
  const singleLeadTrack = renderInteractiveTracks(model, opts, 1);

  let workspace;
  if (periodLayout) {
    workspace = [kpiRow, analysis, mainTracks, extraChartsSection, tableSection];
  } else if (model.layoutSlug === "two-to-one") {
    workspace = [kpiRow, h("div", { class: "db-split-21" }, h("div", { class: "db-col-main" }, mainTracks, extraChartsSection), eventsFeed), tableSection];
  } else if (model.layoutSlug === "master-detail") {
    workspace = [h("div", { class: "db-split-md" }, masterList, h("div", { class: "db-col-main" }, kpiRow, singleLeadTrack, extraChartsSection, tableSection))];
  } else if (model.layoutSlug === "three-tier-tabs") {
    workspace = [
      h(
        "div",
        { class: "db-tier-tabs" },
        ["1. 核心總覽", "2. 深度統計圖譜", "3. 樣本明細表"].map((label, idx) =>
          h("button", { type: "button", class: ["db-ctrl-btn", activeTierTab === idx && "is-on"], on: { click: () => opts.onTierTab?.(idx) } }, label),
        ),
      ),
      activeTierTab === 0 && [kpiRow, singleLeadTrack, eventsFeed],
      activeTierTab === 1 && [mainTracks, extraChartsSection],
      activeTierTab === 2 && [tableSection],
    ];
  } else if (model.layoutSlug === "multi-channel") {
    workspace = [kpiRow, h("div", { class: "db-tracks-compact" }, mainTracks), extraChartsSection, tableSection];
  } else if (model.layoutSlug === "modular-bento") {
    workspace = [
      h("div", { class: "db-bento-top" }, singleLeadTrack, h("div", { class: "db-bento-kpis" }, kpiCards)),
      h("div", { class: "db-bento-mid" }, renderChartCard(chartsList[0], model.seriesColors), eventsFeed),
      extraChartsSection,
      tableSection,
    ];
  } else if (model.layoutSlug === "single-viewport-wall") {
    workspace = [
      kpiRow,
      h(
        "div",
        { class: "db-wall-grid" },
        h("div", { class: "db-col-main" }, singleLeadTrack),
        h("div", { class: "db-col-main" }, renderChartCard(chartsList[0], model.seriesColors), chartsList[1] && renderChartCard(chartsList[1], model.seriesColors)),
        h("div", { class: "db-col-main" }, eventsFeed, tableSection),
      ),
      extraChartsSection,
    ];
  } else {
    // f-hierarchy：F 型總覽（頂排 4 KPI -> 中層 7:3 主趨勢配焦點圖 -> 底層其餘圖與明細）
    workspace = [
      kpiRow,
      h("div", { class: "db-f-hero" }, singleLeadTrack, renderChartCard(chartsList[0], model.seriesColors)),
      extraChartsSection,
      tableSection,
    ];
  }

  return h(
    "div",
    { class: stageCls, style: model.cssVars },
    h(
      "div",
      { class: "db-banner" },
      h(
        "div",
        { class: "db-banner-left" },
        h("span", { class: "db-badge is-sample" }, "示意數據"),
        h("strong", {}, model.title),
        h("span", { class: "db-banner-sub" }, model.tagline),
      ),
      h(
        "div",
        { class: "db-ds-switcher" },
        Object.values(DASHBOARD_DATASETS).map((d) =>
          h(
            "button",
            { type: "button", class: ["db-ctrl-btn", model.datasetKey === d.key && "is-on"], on: { click: () => opts.onSwitchDataset?.(d.key) } },
            d.label,
          ),
        ),
      ),
    ),
    h(
      "div",
      { class: "db-toolbar" },
      h("span", { class: "db-layout-pill" }, `骨架：${model.labels.layout}`),
      h("button", { type: "button", class: ["db-ctrl-btn", opts.showThreshold !== false && "is-on"], on: { click: () => opts.onToggleThreshold?.() } }, "警戒門檻帶"),
      h("button", { type: "button", class: ["db-ctrl-btn", opts.normalizeT0 && "is-on"], on: { click: () => opts.onToggleNormalize?.() } }, "T=0 差值對齊"),
      model.explores.includes("brush-zoom") && h("button", { type: "button", class: ["db-ctrl-btn", opts.zoomWindow && "is-on"], on: { click: () => opts.onToggleZoom?.() } }, opts.zoomWindow ? "重設全景" : "聚焦事件窗口"),
      h("span", { class: "db-toolbar-hint" }, `${model.labels.style} · ${model.labels.color}`),
    ),
    !periodLayout && analysis,
    workspace,
    drilldownDrawer,
  );
}
