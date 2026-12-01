import { h, svg } from "../ui/dom.js";

// 此函式亦內嵌於離線原型。資料一律經由文字節點呈現。
export function analysisWorkbench(dataset, layout, style, state = {}) {
  const compare = layout === "period-compare";
  const focus = layout === "overview-focus";
  const notebook = style === "lab-notebook";
  if (!compare && !focus && !notebook) return null;
  const series = dataset.analysisSeries ?? dataset.tracks[0];
  const values = series.values;
  const times = series.times ?? dataset.times;
  const n = values.length;
  const last = n - 1;
  const unit = series.unit || "原始欄位單位未提供";
  const label = i => String(times[i] ?? i + 1);
  const host = h("section", { class: "aw", "aria-label": "時段分析" });
  const bounds = (start, end) => {
    let min = Infinity, max = -Infinity;
    for (let i = start; i <= end; i++) {
      if (!Number.isFinite(values[i])) continue;
      min = Math.min(min, values[i]);
      max = Math.max(max, values[i]);
    }
    return { min, max };
  };
  const scale = bounds(0, last);
  function chart(title, start, end, axis, windowRange) {
    const caption = h("strong", {}, title);
    const region = h("figure", { class: "aw-chart" }, caption);
    if (end < start || !Number.isFinite(bounds(start, end).min)) {
      region.append(h("p", {}, end < start ? "此時段沒有取樣記錄。" : `${label(start)} 至 ${label(end)} 沒有有效數值。`));
      return region;
    }
    const x = i => 8 + 304 * (i - start) / Math.max(1, end - start);
    const y = v => axis.max === axis.min ? 46 : 80 - 68 * (v - axis.min) / (axis.max - axis.min);
    const plot = svg("svg", { viewBox: "0 0 320 92", role: "img", preserveAspectRatio: "none", "aria-label": `${title}，${series.name}` });
    if (windowRange) plot.append(svg("rect", { x: x(windowRange[0]), y: 4, width: Math.max(2, x(windowRange[1]) - x(windowRange[0])), height: 80, fill: "currentColor", opacity: .12 }));
    // 分桶保留極值，空值中斷曲線；縮圖與離線大檔共用相同尺度。
    const step = Math.max(1, Math.ceil((end - start + 1) / 320));
    let path = "", penDown = false;
    for (let i = start; i <= end;) {
      if (!Number.isFinite(values[i])) { penDown = false; i++; continue; }
      let lo = i, hi = i, j = i + 1;
      for (; j <= end && j < i + step && Number.isFinite(values[j]); j++) {
        if (values[j] < values[lo]) lo = j;
        if (values[j] > values[hi]) hi = j;
      }
      for (const k of new Set([i, Math.min(lo, hi), Math.max(lo, hi), j - 1])) {
        path += `${penDown ? "L" : "M"}${x(k).toFixed(2)} ${y(values[k]).toFixed(2)} `;
        if (!penDown) path += "l0.1 0 ";
        penDown = true;
      }
      i = j;
    }
    plot.append(svg("path", { d: path, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round" }));
    region.append(plot, h("figcaption", {}, `${label(start)} – ${label(end)} ｜ 縱軸 ${axis.min} 至 ${axis.max}（${unit}）`));
    return region;
  }
  if (compare) {
    const mid = Math.ceil(n / 2);
    host.append(h("h3", {}, `並排比較台 · ${series.name}`), h("div", { class: "aw-compare" },
      chart("前期", 0, mid - 1, scale), chart("後期", mid, last, scale)));
  }
  if (focus && n) {
    if (state.source !== dataset) Object.assign(state, { source: dataset, start: 0, end: Math.floor(last / 2) });
    const overview = h("div"), detail = h("div");
    const draw = () => {
      overview.replaceChildren(chart("全程總覽", 0, last, scale, [state.start, state.end]));
      detail.replaceChildren(chart("焦點區間", state.start, state.end, bounds(state.start, state.end)));
    };
    const range = (key, title) => {
      const input = h("input", { type: "range", min: 0, max: last, value: state[key], disabled: n < 2 });
      input.addEventListener("input", () => {
        state[key] = key === "start" ? Math.min(+input.value, state.end) : Math.max(+input.value, state.start);
        input.value = state[key];
        draw();
      });
      return h("label", {}, title, input);
    };
    host.append(h("h3", {}, `總覽與焦點圖 · ${series.name}`), overview, h("div", { class: "aw-ranges" }, range("start", "起點"), range("end", "終點")), detail);
    draw();
  }
  if (notebook) {
    const indices = [...new Set([0, dataset.eventIdx ?? Math.floor(last / 2), last])].filter(i => i >= 0 && i < n).sort((a,b) => a-b);
    host.append(h("h3", {}, "觀測紀錄"), h("dl", { class: "aw-log" }, indices.map(i => [
      h("dt", {}, `測次 ${i + 1} · ${label(i)}`),
      h("dd", {}, `${series.name}　${values[i] ?? "缺值"} ${series.unit}`, i === dataset.eventIdx && dataset.eventLabel ? ` ｜ ${dataset.eventLabel}` : ""),
    ])));
  }
  return host;
}

export function markChangedValues(nodes, previous) {
  const next = new Map();
  for (const node of nodes) {
    const key = node.dataset.kpi;
    const value = node.querySelector("strong")?.textContent;
    if (previous?.has(key) && previous.get(key) !== value) node.classList.add("aw-value-change");
    next.set(key, value);
  }
  return next;
}

export const analysisCss = `
.aw { container-type:inline-size; min-width:0; display:grid; gap:8px; }
.aw-compare,.aw-ranges { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
.aw-chart,.aw-log { margin:0; padding:9px; border:1px solid currentColor; }
.aw-chart svg { display:block; width:100%; height:clamp(70px,12vw,140px); }
.aw-chart figcaption,.aw-log,.aw-ranges { font-size:12px; overflow-wrap:anywhere; }
.aw-ranges label,.aw-ranges input { display:block; width:100%; }
.aw-log dt { font-weight:700; } .aw-log dd { margin:0 0 6px; }
.db-stage.is-mobile .aw-compare { grid-template-columns:1fr; }
@container(max-width:400px){.aw-compare{grid-template-columns:1fr;}}
@media(max-width:600px){.aw-compare{grid-template-columns:1fr;}}
.db-style-ledger :is(td,th) { border-inline-end:1px solid currentColor; font-variant-numeric:tabular-nums; }
.db-style-ledger tfoot td { text-align:right; border-top:3px double currentColor; }
.db-style-ledger .db-kpi-mini,.db-style-ledger .db-kpi-card,.db-style-ledger #kpi-grid article { border-radius:0; border-bottom:3px double currentColor; }
.db-style-lab-notebook .aw-log { border-inline-start:4px solid currentColor; background:repeating-linear-gradient(transparent 0 21px,rgba(100,110,105,.12) 21px 22px); }
@media(prefers-reduced-motion:no-preference){
.aw-value-change strong { animation:aw-highlight .65s ease-out; }
.aw-detail { animation:aw-expand .18s ease-out; }
@keyframes aw-highlight { from{background:#ffe394;color:#251d0b} }
@keyframes aw-expand { from{opacity:0;transform:translateY(-4px)} }
}`;
