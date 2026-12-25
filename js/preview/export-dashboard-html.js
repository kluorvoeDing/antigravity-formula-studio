import { downloadSvg } from "../ui/plate-export.js";
import { analyticalPlot } from "./analytical-plots.js";
import { renderPlate } from "./plates.js";
import { researchPlot } from "./research-plot.js";
// 零依賴單檔儀表板 HTML 原型產生器：內嵌設計變數、範例數據、多通道 SVG 同步準星圖、CSV/JSON 拖放解析、保峰降採樣與 @media print 列印樣式。
import { offlineDomSource } from "../ui/dom.js";
import { analysisWorkbench, analysisCss, markChangedValues } from "./analysis-workbench.js";
import { buildDashboardModel } from "./dashboard-sandbox.js";

function escHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeJsonEmbed(obj) {
  return JSON.stringify(obj).replaceAll("<", "\\u003c").replaceAll(">", "\\u003e").replaceAll("&", "\\u0026");
}

/**
 * 產生可雙擊離線執行之單檔儀表板原型（支援本機 CSV/JSON 拖放解析、峰值保留降採樣、同步十字準星與報表列印）。
 * 僅使用安全的 createElement / textContent / replaceChildren DOM API。
 */
export function buildDashboardPrototypeHtml(domain, recipe, personalStyle = null) {
  const model = buildDashboardModel(domain, recipe, personalStyle);
  const v = model.cssVars;
  const initData = {
    research: model.charts,
    title: model.title,
    tagline: model.tagline,
    dataset: model.dataset,
    seriesColors: model.seriesColors,
    labels: model.labels,
    layout: model.layoutSlug, style: model.styleSlug, motion: model.motion,
    expandRows: model.tables.includes("row-expand"),
  };

  const textureCss =
    model.styleSlug === "industrial-hud"
      ? "body { background-image: linear-gradient(rgba(6,182,212,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.06) 1px, transparent 1px); background-size: 20px 20px; }"
      : "";

  return `<!doctype html>
<html lang="zh-Hant">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escHtml(model.title)} · 離線數據分析儀表板</title>
  <style>
    :root {
      --bg: ${v["--db-bg"]};
      --surface: ${v["--db-surface"]};
      --fg: ${v["--db-fg"]};
      --muted: ${v["--db-muted"]};
      --accent: ${v["--db-accent"]};
      --border-col: ${v["--db-border-col"]};
      --border: ${v["--db-border"]};
      --radius: ${v["--db-radius"]};
      --font-head: ${v["--db-font-head"]};
      --font-body: ${v["--db-font-body"]};
      --font-mono: ${v["--db-font-mono"]};
      --danger: ${v["--db-danger"]};
      --warn: ${v["--db-warn"]};
      --ok: ${v["--db-ok"]};
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      background: var(--bg);
      color: var(--fg);
      font-family: var(--font-body);
      font-variant-numeric: tabular-nums;
      line-height: 1.5;
    }
    ${textureCss}
    .shell { max-width: 1280px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
    .panel { padding: 14px 16px; border: var(--border); border-radius: var(--radius); background: var(--surface); }
    .head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
    h1 { margin: 0; font-family: var(--font-head); font-size: clamp(20px, 2.4vw, 26px); font-weight: 900; }
    h2 { margin: 0; font-family: var(--font-head); font-size: 15px; font-weight: 800; }
    .muted { color: var(--muted); font-size: 13px; margin: 4px 0 0; }
    .badge { display: inline-flex; align-items: center; font-family: var(--font-mono); font-size: 11px; font-weight: 800; padding: 2px 9px; border-radius: 99px; border: 1px solid var(--accent); color: var(--accent); }
    .badge.is-local { background: var(--accent); color: #fff; }
    .tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .btn { padding: 6px 12px; border-radius: 99px; border: 1px solid var(--border-col); background: var(--surface); color: var(--fg); font: 700 12px var(--font-body); cursor: pointer; }
    .btn:hover { border-color: var(--accent); }
    .btn.is-on, .btn.is-primary { background: var(--accent); color: #fff; border-color: var(--accent); }
    .dropzone { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; border: 1.5px dashed var(--accent); border-radius: var(--radius); background: color-mix(in srgb, var(--accent) 8%, var(--surface)); font-size: 12.5px; }
    .dropzone.is-drag { background: color-mix(in srgb, var(--accent) 20%, var(--surface)); }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
    .kpi-label { font-size: 12px; color: var(--muted); font-weight: 700; }
    .kpi-val { font-family: var(--font-mono); font-size: 24px; font-weight: 900; display: block; margin: 4px 0; }
    .kpi-delta { font-size: 11.5px; color: var(--muted); }
    .stat-pill { font-size: 11px; font-weight: 800; padding: 1px 7px; border-radius: 99px; }
    .stat-pill.is-fail { color: var(--danger); background: color-mix(in srgb, var(--danger) 14%, transparent); }
    .stat-pill.is-warn { color: var(--warn); background: color-mix(in srgb, var(--warn) 16%, transparent); }
    .stat-pill.is-ok { color: var(--ok); background: color-mix(in srgb, var(--ok) 14%, transparent); }
    .tracks { display: flex; flex-direction: column; gap: 10px; }
    .track-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 12.5px; font-weight: 800; margin-bottom: 4px; }
    .track-svg { width: 100%; height: auto; display: block; cursor: crosshair; }
    .readout { font-family: var(--font-mono); font-size: 12px; font-weight: 700; color: var(--accent); }
    .th-ctrl { display: flex; align-items: center; gap: 6px; font-size: 12px; }
    .th-ctrl input { width: 78px; padding: 4px 7px; border: var(--border); border-radius: 6px; background: var(--bg); color: var(--fg); font-family: var(--font-mono); font-size: 12px; }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th, td { padding: 7px 10px; border-bottom: 1px solid var(--border-col); text-align: left; white-space: nowrap; }
    th.is-num, td.is-num { text-align: right; font-family: var(--font-mono); }
    th button { background: none; border: 0; padding: 0; font: 800 12.5px var(--font-body); color: inherit; cursor: pointer; }
    @media (max-width: 900px) { .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 520px) { body { padding: 12px; } .kpi-grid { grid-template-columns: 1fr; } }
    @media print {
      body { background: #ffffff !important; color: #111111 !important; padding: 0; }
      .dropzone, .no-print { display: none !important; }
      .panel { border: 1px solid #cbd5e1 !important; background: #ffffff !important; break-inside: avoid; }
    }
    ${analysisCss}
    #research-examples { display:grid; gap:16px; grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr)); }
    #research-examples article { min-width:0; break-inside:avoid; }
    #research-examples svg { display:block; width:100%; height:auto; background:white; margin:10px 0; }
    #research-examples article { display:flex; flex-direction:column; gap:8px; }
    #research-examples select { font:inherit; padding:6px; max-width:100%; }
    #research-examples summary { cursor:pointer; padding:5px 0; }
    #research-examples .table-wrap { max-height:210px; }
    #research-examples .btn { align-self:start; }
  </style>
</head>
<body class="db-style-${escHtml(model.styleSlug)}">
  <main class="shell">
    <header class="panel head">
      <div>
        <div class="tools" style="margin-bottom:4px">
          <span id="source-badge" class="badge">示意數據</span>
          <span class="muted">${escHtml(model.labels.style)} · ${escHtml(model.labels.layout)} · ${escHtml(model.labels.color)}</span>
        </div>
        <h1 id="page-title">${escHtml(model.title)}</h1>
        <p id="page-sub" class="muted">${escHtml(model.tagline)}</p>
      </div>
      <div class="tools no-print">
        <label class="th-ctrl">警戒線 <input id="th-input" type="number" step="any" /></label>
        <button id="btn-anomaly" type="button" class="btn">僅看異常</button>
        <button id="btn-csv-out" type="button" class="btn">匯出篩選 CSV</button>
        <button id="btn-print" type="button" class="btn is-primary">列印 / PDF 報告</button>
      </div>
    </header>

    <section id="csv-drop" class="dropzone no-print">
      <div>
        <strong>拖放本機 CSV / JSON 實驗或財務檔案至此</strong>
        <span class="muted">（全於瀏覽器本機解析，不上傳雲端；超過 1,500 筆自動執行峰值保留降採樣）</span>
      </div>
      <div class="tools">
        <input id="csv-file" type="file" accept=".csv,.tsv,.json,.txt" hidden />
        <button id="btn-pick-file" type="button" class="btn">選擇檔案…</button>
        <button id="btn-reset-sample" type="button" class="btn">還原示意數據</button>
      </div>
    </section>

    <p id="import-message" role="status" hidden></p>
    <div id="analysis-host"></div>
    <section id="kpi-grid" class="kpi-grid"></section>

    <section class="panel">
      <div class="head" style="margin-bottom:8px">
        <h2>多通道時序曲線與門檻警戒（移動滑鼠查看同步準星）</h2>
        <span id="xhair-readout" class="readout">準備就緒</span>
      </div>
      <div id="tracks-host" class="tracks"></div>
    </section>

    <section class="panel">
      <div class="head" style="margin-bottom:8px">
        <h2 id="table-title">樣本與項目明細</h2>
      </div>
      <div class="table-wrap">
        <table>
          <thead id="table-head"></thead>
          <tbody id="table-body"></tbody>
        </table>
      </div>
    </section>
    <section id="research-examples"></section>
  </main>

  <script>
    const INIT = ${safeJsonEmbed(initData)};
    ${offlineDomSource()}
    ${downloadSvg}
    ${analyticalPlot}
    ${renderPlate}
    ${researchPlot}
    const research = document.getElementById("research-examples");
    if (!INIT.research.length) research.remove();
    for (const chart of INIT.research) {
      const example = h("div");
      const select = h("select", { "aria-label": chart.zh + "案例" },
        chart.lesson.cases.map(([name], index) => h("option", { value: String(index) }, name)));
      const table = h("div", {class:"table-wrap", tabindex:"0"});
      const update = () => {
        const rows = [];
        const graphic = researchPlot(chart.type, select.selectedIndex === 1, rows, chart.figurePalette);
        const header = rows.shift();
        example.replaceChildren(graphic, h("p", {}, chart.lesson.cases[select.selectedIndex][1]));
        table.replaceChildren(h("table", {},
          h("thead", {}, h("tr", {}, header.map(c => h("th", {scope:"col"}, c)))),
          h("tbody", {}, rows.map(data => h("tr", {}, data.map(c => h("td", {}, String(c))))))));
        table.scrollTop = 0;
      };
      select.addEventListener("change", update);
      const download = h("button", {type:"button", class:"btn no-print"}, "下載示例 SVG");
      download.addEventListener("click", () => {
        const copy = example.querySelector("svg").cloneNode(true);
        copy.prepend(svg("rect",{width:440,height:266,fill:"white"}));
        copy.setAttribute("width",880);
        copy.setAttribute("height",532);
        downloadSvg(copy, chart.type + "-demo-" + (select.selectedIndex ? "B" : "A"));
      });
      research.append(h("article", {class:"panel"}, h("h3", {}, chart.zh),
        h("p", {class:"muted"}, "教學模擬資料 · 不隨匯入檔案變動"), h("p", {}, chart.lesson.question),
        select, example, h("p", {}, chart.readTip),
        h("details", {}, h("summary", {}, "對照範例資料表"), table),
        h("details", {}, h("summary", {}, chart.lesson.quiz), h("p", {}, chart.lesson.answer)), download));
      update();
    }
    ${analysisWorkbench}
    ${markChangedValues}
    const analysisState = {};
    let previousKpis, expandedRow = null;
    let analysisSource;


    function el(tag, attrs, kids) {
      const n = document.createElement(tag);
      if (attrs) {
        for (const [k, v] of Object.entries(attrs)) {
          if (v === null || v === undefined || v === false) continue;
          if (k === "on") for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
          else if (k === "text") n.textContent = String(v);
          else n.setAttribute(k, v === true ? "" : String(v));
        }
      }
      if (kids !== undefined) {
        const list = Array.isArray(kids) ? kids : [kids];
        for (const c of list) if (c !== null && c !== undefined && c !== false) n.append(c instanceof Node ? c : document.createTextNode(String(c)));
      }
      return n;
    }

    function svgEl(tag, attrs, kids) {
      const n = document.createElementNS(SVG_NS, tag);
      if (attrs) {
        for (const [k, v] of Object.entries(attrs)) {
          if (v !== null && v !== undefined && v !== false) n.setAttribute(k, String(v));
        }
      }
      if (kids !== undefined) {
        const list = Array.isArray(kids) ? kids : [kids];
        for (const c of list) if (c) n.append(c instanceof Node ? c : document.createTextNode(String(c)));
      }
      return n;
    }

    function downsampleMinMax(arr, times, maxPts) {
      if (arr.length <= maxPts) return { vals: arr, times };
      const step = Math.ceil(arr.length / (maxPts / 2));
      const vals = [];
      const tOut = [];
      for (let i = 0; i < arr.length; i += step) {
        const chunk = arr.slice(i, i + step);
        let minI = -1, maxI = -1, missing = -1;
        for (let j = 0; j < chunk.length; j++) {
          if (!Number.isFinite(chunk[j])) { if (missing < 0) missing = j; continue; }
          if (minI < 0 || chunk[j] < chunk[minI]) minI = j;
          if (maxI < 0 || chunk[j] > chunk[maxI]) maxI = j;
        }
        for (const j of [...new Set([minI, maxI, missing])].filter(j => j >= 0).sort((a,b) => a-b)) {
          vals.push(chunk[j]); tOut.push(times[i + j] ?? String(i + j));
        }
      }
      return { vals, times: tOut };
    }

    function pickTimeKey(headers, rows, numericCols) {
      const named = headers.find((h) => /^(time|t|ts|timestamp|date|sec|time_s|step|index|id|日期|時間|秒數|編號)/i.test(h));
      if (named) return named;
      return headers.find((h) => !numericCols.includes(h)) || headers[0];
    }

    function numericCell(value) {
      if ((typeof value !== "number" && typeof value !== "string") || String(value).trim() === "") return null;
      const n = Number(value);
      return Number.isFinite(n) ? n : null;
    }

    function parseCsvText(raw, fileName) {
      const clean = String(raw || "").trim();
      if (!clean) return null;
      if (clean.startsWith("[") || clean.startsWith("{")) {
        const parsed = JSON.parse(clean);
        const list = Array.isArray(parsed) ? parsed : (parsed.rows || parsed.data || []);
        if (!Array.isArray(list) || !list.length) return null;
        const keys = Object.keys(list[0]);
        const rawNum = keys.filter((k) => list.some(r => numericCell(r?.[k]) !== null));
        const timeKey = pickTimeKey(keys, list, rawNum);
        const numCols = rawNum.filter((k) => k !== timeKey);
        if (!numCols.length) return null;
        return buildLocalDataset(list, timeKey, numCols, fileName);
      }
      const lines = clean.split(/\\r?\\n/).filter(Boolean);
      if (lines.length < 2) return null;
      const sep = lines[0].includes("\\t") ? "\\t" : ",";
      const headers = lines[0].split(sep).map((s) => s.trim().replace(/^"|"$/g, ""));
      const records = lines.slice(1).map((line) => {
        const cells = line.split(sep).map((s) => s.trim().replace(/^"|"$/g, ""));
        const row = {};
        headers.forEach((h, i) => { row[h] = cells[i] ?? ""; });
        return row;
      });
      const rawNum = headers.filter((h) => records.some(r => numericCell(r[h]) !== null));
      const timeKey = pickTimeKey(headers, records, rawNum);
      const numCols = rawNum.filter((h) => h !== timeKey);
      if (!numCols.length) return null;
      return buildLocalDataset(records, timeKey, numCols, fileName);
    }

    function buildLocalDataset(records, timeKey, numCols, fileName) {
      const timesAll = records.map((r, i) => String(r[timeKey] ?? i));
      const col = numCols[0];
      const primary = records.map(r => numericCell(r[col]));
      const valsAll = primary.filter(Number.isFinite);
      const sorted = [...valsAll].sort((a, b) => a - b);
      const min = sorted[0] ?? 0;
      const max = sorted[sorted.length - 1] ?? 0;
      const avg = valsAll.reduce((s, v) => s + v, 0) / (valsAll.length || 1);
      const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? max;
      const defTh = Number((avg + (max - avg) * 0.75).toFixed(2));

      const tracks = numCols.slice(0, 3).map((c) => {
        const rawVals = c === col ? primary : records.map(r => numericCell(r[c]));
        const ds = downsampleMinMax(rawVals, timesAll, 600);
        const finite = rawVals.filter(Number.isFinite);
        const lo = finite.reduce((a,b) => Math.min(a,b), Infinity);
        const hi = finite.reduce((a,b) => Math.max(a,b), -Infinity);
        return { id: c, name: c, unit: "", threshold: c === col ? defTh : null, min: lo, max: hi === lo ? lo + 1 : hi, values: ds.vals, times: ds.times };
      });

      const rows = records.slice(0, 120).map((r, i) => {
        const val = primary[i];
        const status = val === null ? "missing" : val > defTh ? "fail" : val > defTh * 0.92 ? "warn" : "ok";
        return {
          id: String(r[timeKey] ?? "#" + (i + 1)),
          group: fileName,
          metric: val === null ? null : Number(val.toFixed(2)),
          unit: "",
          secondary: numCols[1] ? (numCols[1] + "=" + (r[numCols[1]] ?? "")) : ("#" + (i + 1)),
          limit: "<= " + defTh,
          status,
          note: "本機檔案匯入列",
        };
      });

      return {
        isLocal: true,
        fileName,
        mainCol: col,
        totalRows: records.length,
        analysisSeries: { name: col, unit: "", times: timesAll, values: primary },
        times: tracks[0].times,
        tracks,
        kpis: [
          { label: col + " 最小值 (Min)", value: min.toFixed(2), unit: "", delta: "樣本 n=" + valsAll.length, state: "ok" },
          { label: col + " 平均值 (Avg)", value: avg.toFixed(2), unit: "", delta: "實測算術平均", state: "ok" },
          { label: col + " 95 分位 (P95)", value: p95.toFixed(2), unit: "", delta: "尾端門檻基準 " + defTh, state: p95 > defTh ? "warn" : "ok" },
          { label: col + " 極大值 (Max)", value: max.toFixed(2), unit: "", delta: max > defTh ? "超過預設警戒 " + defTh : "處於安全範圍", state: max > defTh ? "fail" : "ok" },
        ],
        rows,
      };
    }

    let state = {
      ds: INIT.dataset,
      isLocal: false,
      fileName: "",
      totalRows: INIT.dataset.rows.length,
      threshold: INIT.dataset.tracks[0]?.threshold ?? "",
      anomalyOnly: false,
      sortField: "metric",
      sortDir: "desc",
    };

    const kpiHost = document.getElementById("kpi-grid");
    const tracksHost = document.getElementById("tracks-host");
    const readoutEl = document.getElementById("xhair-readout");
    const headEl = document.getElementById("table-head");
    const bodyEl = document.getElementById("table-body");
    const badgeEl = document.getElementById("source-badge");
    const pageTitleEl = document.getElementById("page-title");
    const pageSubEl = document.getElementById("page-sub");
    const thInput = document.getElementById("th-input");
    const titleEl = document.getElementById("table-title");

    function renderAll() {
      const ds = state.ds;
      badgeEl.textContent = state.isLocal ? ("本機檔案：" + state.fileName + "（" + state.totalRows + " 筆）") : "示意數據";
      badgeEl.className = state.isLocal ? "badge is-local" : "badge";
      pageTitleEl.textContent = state.isLocal ? state.fileName : INIT.title;
      pageSubEl.textContent = state.isLocal ? ("本機離線解析 · 共 " + state.totalRows + " 筆 · 主指標欄位：" + (ds.mainCol || "")) : INIT.tagline;

      if (analysisSource !== ds) {
        analysisSource = ds;
        expandedRow = null;
        const view = analysisWorkbench(ds, INIT.layout, INIT.style, analysisState);
        document.getElementById("analysis-host").replaceChildren(...(view ? [view] : []));
      }
      kpiHost.replaceChildren(...ds.kpis.map((k) =>
        el("article", { class: "panel" }, [
          el("div", { class: "head" }, [
            el("span", { class: "kpi-label", text: k.label }),
            el("span", { class: "stat-pill is-" + k.state, text: k.state === "fail" ? "超標" : k.state === "warn" ? "預警" : "正常" }),
          ]),
          el("strong", { class: "kpi-val", text: k.value + (k.unit ? " " + k.unit : "") }),
          el("span", { class: "kpi-delta", text: k.delta }),
        ])
      ));

      if (INIT.motion.includes("value-change")) {
        Array.from(kpiHost.children).forEach((card, index) => { card.dataset.kpi = ds.kpis[index].label; });
        previousKpis = markChangedValues(kpiHost.children, previousKpis);
      }
      const xhairs = [];
      const tracks = ds.tracks;
      const thOverride = thInput.value !== "" && Number.isFinite(Number(thInput.value)) ? Number(thInput.value) : null;

      function updateCrosshair(idx) {
        const times = tracks[0].times || ds.times;
        const ci = Math.max(0, Math.min(times.length - 1, idx));
        const x = 42 + (ci / Math.max(1, times.length - 1)) * 640;
        for (const l of xhairs) { l.setAttribute("x1", x.toFixed(1)); l.setAttribute("x2", x.toFixed(1)); }
        readoutEl.textContent = (times[ci] || "") + " ｜ " + tracks.map((t) => t.name + " " + (t.values[ci] ?? "缺值") + t.unit).join(" · ");
      }

      tracksHost.replaceChildren(...tracks.map((tr, tIdx) => {
        const color = INIT.seriesColors[tIdx % INIT.seriesColors.length] || "var(--accent)";
        const activeTh = tIdx === 0 && thOverride !== null ? thOverride : tr.threshold;
        const span = (tr.max - tr.min) || 1;
        const toY = (val) => 112 - ((val - tr.min) / span) * 92;
        const path = tr.values.map((v, i) => {
          if (!Number.isFinite(v)) return "";
          const start = !Number.isFinite(tr.values[i - 1]);
          return (start ? "M" : "L") + (42 + i / Math.max(1, tr.values.length - 1) * 640).toFixed(1) + " " + toY(v).toFixed(1) + (start ? "l0.1 0" : "");
        }).join(" ");
        const xhair = svgEl("line", { x1: 42, y1: 12, x2: 42, y2: 118, stroke: "var(--fg)", "stroke-width": 1, "stroke-dasharray": "3 2", opacity: 0.6 });
        xhairs.push(xhair);

        const kids = [
          svgEl("line", { x1: 42, y1: 112, x2: 682, y2: 112, stroke: "var(--border-col)", "stroke-width": 1 }),
          svgEl("line", { x1: 42, y1: 66, x2: 682, y2: 66, stroke: "var(--border-col)", "stroke-width": 0.8, "stroke-dasharray": "2 3" }),
        ];
        if (activeTh !== null && activeTh >= tr.min && activeTh <= tr.max) {
          const ty = toY(activeTh);
          const thKind = tr.thresholdKind || (activeTh < 0 ? "lower-danger" : "upper-danger");
          const thLbl = tr.thresholdLabel || ((thKind === "target" ? "目標 " : "警戒線 ") + activeTh + tr.unit);
          if (thKind === "upper-danger") {
            kids.push(svgEl("rect", { x: 42, y: 14, width: 640, height: Math.max(0, ty - 14), fill: "var(--danger)", opacity: 0.1 }));
            kids.push(svgEl("line", { x1: 42, y1: ty.toFixed(1), x2: 682, y2: ty.toFixed(1), stroke: "var(--danger)", "stroke-width": 1.3, "stroke-dasharray": "5 3" }));
            kids.push(svgEl("text", { x: 680, y: Math.max(22, ty - 4).toFixed(1), "text-anchor": "end", fill: "var(--danger)", "font-size": 10, "font-weight": 700 }, thLbl));
          } else if (thKind === "lower-danger") {
            kids.push(svgEl("rect", { x: 42, y: ty.toFixed(1), width: 640, height: Math.max(0, 112 - ty), fill: "var(--danger)", opacity: 0.1 }));
            kids.push(svgEl("line", { x1: 42, y1: ty.toFixed(1), x2: 682, y2: ty.toFixed(1), stroke: "var(--danger)", "stroke-width": 1.3, "stroke-dasharray": "5 3" }));
            kids.push(svgEl("text", { x: 680, y: Math.max(22, ty - 4).toFixed(1), "text-anchor": "end", fill: "var(--danger)", "font-size": 10, "font-weight": 700 }, thLbl));
          } else {
            kids.push(svgEl("line", { x1: 42, y1: ty.toFixed(1), x2: 682, y2: ty.toFixed(1), stroke: "var(--ok)", "stroke-width": 1.5, "stroke-dasharray": "6 3" }));
            kids.push(svgEl("text", { x: 680, y: Math.max(22, ty - 4).toFixed(1), "text-anchor": "end", fill: "var(--ok)", "font-size": 10, "font-weight": 700 }, thLbl));
          }
        }
        kids.push(svgEl("path", { fill: "none", stroke: color, "stroke-width": 2.2, "stroke-linecap": "round", d: path }));
        kids.push(xhair);
        kids.push(svgEl("text", { x: 36, y: 22, "text-anchor": "end", fill: "var(--muted)", "font-size": 9 }, tr.max.toFixed(1)));
        kids.push(svgEl("text", { x: 36, y: 114, "text-anchor": "end", fill: "var(--muted)", "font-size": 9 }, tr.min.toFixed(1)));

        const chartSvg = svgEl("svg", { viewBox: "0 0 700 128", class: "track-svg" }, kids);
        chartSvg.addEventListener("mousemove", (e) => {
          const rect = chartSvg.getBoundingClientRect();
          const len = (tracks[0].times || ds.times).length;
          const r = Math.max(0, Math.min(1, (((e.clientX - rect.left) / rect.width) * 700 - 42) / 640));
          updateCrosshair(Math.round(r * (len - 1)));
        });

        return el("div", null, [
          el("div", { class: "track-head" }, [
            el("span", { text: tr.name + (tr.unit ? "（" + tr.unit + "）" : "") }),
            el("span", { class: "muted", text: "顯示點數 n=" + tr.values.length }),
          ]),
          chartSvg,
        ]);
      }));
      updateCrosshair(Math.floor((tracks[0].values.length - 1) / 2));

      const rows = ds.rows.filter((r) => !state.anomalyOnly || r.status !== "ok").slice().sort((a, b) => {
        const va = a[state.sortField], vb = b[state.sortField];
        if (typeof va === "number" && typeof vb === "number") return state.sortDir === "asc" ? va - vb : vb - va;
        return state.sortDir === "asc" ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
      });
      titleEl.textContent = "樣本與項目明細（顯示 " + rows.length + " / " + ds.rows.length + " 筆）";

      headEl.replaceChildren(el("tr", null, [
        el("th", null, el("button", { type: "button", text: "編號", on: { click: () => toggleSort("id") } })),
        el("th", null, "群組／測項"),
        el("th", { class: "is-num" }, el("button", { type: "button", text: "實測值", on: { click: () => toggleSort("metric") } })),
        el("th", { class: "is-num" }, "輔助值"),
        el("th", null, "規格基準"),
        el("th", null, "判定"),
      ]));
      const table = bodyEl.closest("table");
      if (INIT.style === "ledger") table.createTFoot().replaceChildren(h("tr", {}, h("td", { colspan: 6 }, "樣本小計　" + rows.length + " 筆")));
      bodyEl.replaceChildren(...rows.flatMap(r => {
        const toggle = () => { expandedRow = expandedRow === r ? null : r; renderAll(); };
        const row = el("tr", INIT.expandRows ? { on: { click: toggle } } : null, [
          h("td", {}, INIT.expandRows ? h("button", { type: "button", "aria-expanded": String(expandedRow === r) }, r.id) : r.id),
          el("td", { text: r.group }),
          el("td", { class: "is-num", text: (r.metric ?? "缺值") + (r.unit ? " " + r.unit : "") }),
          el("td", { class: "is-num", text: r.secondary }),
          el("td", { style: "font-family:var(--font-mono)", text: r.limit }),
          el("td", null, el("span", { class: "stat-pill is-" + r.status, text: r.metric == null ? "缺值" : r.status === "fail" ? "✕ 超標" : r.status === "warn" ? "⚠ 預警" : "✓ 合格" })),
        ]);
        if (expandedRow !== r) return [row];
        return [row, h("tr", {}, h("td", { colspan: 6 }, h("div", { class: INIT.motion.includes("detail-expand") && "aw-detail" }, r.note)))];
      }));
    }

    function toggleSort(field) {
      state.sortDir = state.sortField === field && state.sortDir === "desc" ? "asc" : "desc";
      state.sortField = field;
      renderAll();
    }

    window.__loadCsvText = function (text, name) {
      const message = document.getElementById("import-message");
      let next;
      try { next = parseCsvText(text, name || "local.csv"); } catch { next = null; }
      message.hidden = Boolean(next);
      if (!next) {
        message.textContent = "未套用檔案：前後兩期需要時間欄與至少一筆有效數值。請檢查格式與缺值，目前仍顯示上一份資料。";
        return false;
      }
      state.ds = next;
      state.isLocal = true;
      state.fileName = next.fileName;
      state.totalRows = next.totalRows;
      thInput.value = next.tracks[0]?.threshold ?? "";
      renderAll();
      return true;
    };

    const fileInput = document.getElementById("csv-file");
    const dropEl = document.getElementById("csv-drop");
    document.getElementById("btn-pick-file").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async () => {
      const f = fileInput.files?.[0];
      if (!f) return;
      window.__loadCsvText(await f.text(), f.name);
      fileInput.value = "";
    });
    dropEl.addEventListener("dragover", (e) => { e.preventDefault(); dropEl.classList.add("is-drag"); });
    dropEl.addEventListener("dragleave", () => dropEl.classList.remove("is-drag"));
    dropEl.addEventListener("drop", async (e) => {
      e.preventDefault();
      dropEl.classList.remove("is-drag");
      const f = e.dataTransfer?.files?.[0];
      if (f) window.__loadCsvText(await f.text(), f.name);
    });
    document.getElementById("btn-reset-sample").addEventListener("click", () => {
      document.getElementById("import-message").hidden = true;
      state.ds = INIT.dataset; state.isLocal = false; state.fileName = ""; state.totalRows = INIT.dataset.rows.length;
      thInput.value = INIT.dataset.tracks[0]?.threshold ?? "";
      renderAll();
    });
    document.getElementById("btn-anomaly").addEventListener("click", (e) => {
      state.anomalyOnly = !state.anomalyOnly;
      e.currentTarget.classList.toggle("is-on", state.anomalyOnly);
      renderAll();
    });
    thInput.addEventListener("input", renderAll);
    document.getElementById("btn-print").addEventListener("click", () => window.print());
    document.getElementById("btn-csv-out").addEventListener("click", () => {
      const rows = state.ds.rows.filter((r) => !state.anomalyOnly || r.status !== "ok");
      const lines = ["id,group,metric,secondary,limit,status", ...rows.map((r) => [r.id, r.group, r.metric, r.secondary, r.limit, r.status].map((c) => '"' + String(c).replaceAll('"', '""') + '"').join(","))];
      const blob = new Blob(["\\uFEFF" + lines.join("\\n")], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "dashboard-filtered.csv";
      document.body.append(a);
      a.click();
      a.remove();
    });

    if (INIT.dataset.tracks[0]?.threshold !== null) thInput.value = INIT.dataset.tracks[0].threshold;
    renderAll();
  </script>
</body>
</html>`;
}
