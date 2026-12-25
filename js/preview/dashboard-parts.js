// 儀表板預覽零件：迷你折線、同步多通道時序、統計圖表卡與 KPI 卡的繪製函式。
import { h, svg } from "../ui/dom.js";
import { renderChart } from "./charts.js";

function sparkPolyline(vals, stroke) {
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const pts = vals.map((v, i) => `${(4 + (i / Math.max(1, vals.length - 1)) * 72).toFixed(1)},${(20 - ((v - min) / span) * 16).toFixed(1)}`).join(" ");
  return svg("svg", { viewBox: "0 0 80 24", class: "db-spark", "aria-hidden": "true" }, [
    svg("polyline", { fill: "none", stroke, "stroke-width": "1.6", "stroke-linecap": "round", points: pts }),
  ]);
}

export function renderInteractiveTracks(model, opts, trackLimit = null) {
  const ds = model.dataset;
  const normalize = opts.normalizeT0 ?? model.analytics.includes("baseline-norm");
  const showThreshold = opts.showThreshold ?? model.analytics.includes("threshold-zones");
  const zoomWindow = model.explores.includes("brush-zoom") && opts.zoomWindow;
  const activeIdx = opts.activeIdx ?? ds.eventIdx;
  const startIdx = zoomWindow ? Math.max(0, ds.eventIdx - 2) : 0;
  const endIdx = zoomWindow ? Math.min(ds.times.length - 1, ds.eventIdx + 5) : ds.times.length - 1;
  const times = ds.times.slice(startIdx, endIdx + 1);
  const baseTracks = ds.tracks.length >= 2 ? ds.tracks : [ds.tracks[0]];
  const tracks = typeof trackLimit === "number" ? baseTracks.slice(0, trackLimit) : baseTracks;

  const readout = h("div", { class: "db-xhair-readout" });
  const xhairs = [];

  const updateCrosshair = (localIdx) => {
    const clamped = Math.max(0, Math.min(times.length - 1, localIdx));
    const globalIdx = startIdx + clamped;
    const x = 36 + (clamped / Math.max(1, times.length - 1)) * 392;
    for (const line of xhairs) {
      line.setAttribute("x1", x.toFixed(1));
      line.setAttribute("x2", x.toFixed(1));
    }
    const parts = tracks.map((t) => {
      const raw = t.values[globalIdx];
      const base = t.values[ds.eventIdx];
      const shown = normalize ? (raw - base).toFixed(2) : raw;
      const unit = normalize ? `Δ${t.unit}` : t.unit;
      return `${t.name} ${shown}${unit}`;
    });
    readout.textContent = `${ds.times[globalIdx]} ｜ ${parts.join(" · ")}`;
  };

  const trackCards = tracks.map((tr, tIdx) => {
    const color = model.seriesColors[tIdx % model.seriesColors.length] || "var(--db-accent)";
    const rawSlice = tr.values.slice(startIdx, endIdx + 1);
    const baseVal = tr.values[ds.eventIdx];
    const slice = normalize ? rawSlice.map((v) => +(v - baseVal).toFixed(2)) : rawSlice;
    const min = normalize ? Math.min(...slice, -1) : tr.min;
    const max = normalize ? Math.max(...slice, 1) : tr.max;
    const span = max - min || 1;
    const toY = (val) => 82 - ((val - min) / span) * 66;
    const coords = slice.map((val, i) => [36 + (i / Math.max(1, slice.length - 1)) * 392, toY(val)]);
    const pts = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    const thY = !normalize && tr.threshold !== null ? toY(tr.threshold) : null;
    const thKind = tr.thresholdKind || (tr.threshold !== null && tr.threshold < 0 ? "lower-danger" : "upper-danger");
    const thLabel = tr.thresholdLabel || `${thKind === "target" ? "目標" : "上限"} ${tr.threshold}${tr.unit}`;
    const evtLocal = ds.eventIdx - startIdx;
    const evtX = evtLocal >= 0 && evtLocal < slice.length ? 36 + (evtLocal / Math.max(1, slice.length - 1)) * 392 : null;
    const xhair = svg("line", { x1: 0, y1: 10, x2: 0, y2: 86, class: "db-xhair-line" });
    xhairs.push(xhair);

    const children = [
      svg("line", { x1: 36, y1: 82, x2: 428, y2: 82, class: "db-axis" }),
      svg("line", { x1: 36, y1: 49, x2: 428, y2: 49, class: "db-axis is-faint" }),
    ];
    if (showThreshold && thY !== null && thY >= 10 && thY <= 84) {
      if (thKind === "upper-danger") {
        children.push(svg("rect", { x: 36, y: 12, width: 392, height: Math.max(0, thY - 12), class: "db-danger-band" }));
        children.push(svg("line", { x1: 36, y1: thY.toFixed(1), x2: 428, y2: thY.toFixed(1), class: "db-th-line" }));
        children.push(svg("text", { x: 426, y: Math.max(20, thY - 3).toFixed(1), "text-anchor": "end", class: "db-svg-th" }, thLabel));
      } else if (thKind === "lower-danger") {
        children.push(svg("rect", { x: 36, y: thY.toFixed(1), width: 392, height: Math.max(0, 82 - thY), class: "db-danger-band" }));
        children.push(svg("line", { x1: 36, y1: thY.toFixed(1), x2: 428, y2: thY.toFixed(1), class: "db-th-line" }));
        children.push(svg("text", { x: 426, y: Math.max(20, thY - 3).toFixed(1), "text-anchor": "end", class: "db-svg-th" }, thLabel));
      } else if (thKind === "target") {
        children.push(svg("line", { x1: 36, y1: thY.toFixed(1), x2: 428, y2: thY.toFixed(1), class: "db-target-line" }));
        children.push(svg("text", { x: 426, y: Math.max(20, thY - 3).toFixed(1), "text-anchor": "end", class: "db-svg-target" }, thLabel));
      }
    }
    if (model.analytics.includes("event-markers") && evtX !== null) {
      children.push(svg("line", { x1: evtX.toFixed(1), y1: 12, x2: evtX.toFixed(1), y2: 84, class: "db-evt-line" }));
      if (tIdx === 0) children.push(svg("text", { x: (evtX + 4).toFixed(1), y: 20, class: "db-svg-evt" }, ds.eventLabel));
    }
    children.push(svg("polyline", { fill: "none", stroke: color, "stroke-width": "2.2", "stroke-linecap": "round", "stroke-linejoin": "round", points: pts }));
    if (model.analytics.includes("moving-average") && slice.length >= 3) {
      const means = slice.slice(2).map((v, i) => {
        const mean = (slice[i] + slice[i + 1] + v) / 3;
        return `${coords[i + 2][0].toFixed(1)},${toY(mean).toFixed(1)}`;
      });
      children.push(svg("polyline", { class: "db-moving-average", points: means.join(" "), fill: "none", stroke: "var(--db-fg)", "stroke-dasharray": "4 2" },
        svg("title", {}, "三點移動平均")));
    }
    coords.forEach(([cx, cy], i) => {
      const val = slice[i];
      const isDanger = showThreshold && !normalize && tr.threshold !== null && (
        (thKind === "upper-danger" && val > tr.threshold) ||
        (thKind === "lower-danger" && val < tr.threshold)
      );
      const isTargetHit = showThreshold && !normalize && tr.threshold !== null && thKind === "target" && val >= tr.threshold;
      const dotFill = isDanger ? "var(--db-danger)" : isTargetHit ? "var(--db-ok)" : color;
      children.push(svg("circle", { cx: cx.toFixed(1), cy: cy.toFixed(1), r: isDanger || isTargetHit ? "3.4" : "2.2", fill: dotFill }));
    });
    if (model.explores.includes("sync-crosshair")) children.push(xhair);
    children.push(svg("text", { x: 32, y: 20, "text-anchor": "end", class: "db-svg-tick" }, max.toFixed(0)));
    children.push(svg("text", { x: 32, y: 84, "text-anchor": "end", class: "db-svg-tick" }, min.toFixed(0)));
    if (tIdx === tracks.length - 1) {
      times.forEach((label, i) => {
        if (i % 2 === 0 || i === times.length - 1) {
          const tx = 36 + (i / Math.max(1, times.length - 1)) * 392;
          children.push(svg("text", { x: tx.toFixed(1), y: 97, "text-anchor": "middle", class: "db-svg-tick" }, label));
        }
      });
    }

    const svgEl = svg(
      "svg",
      {
        viewBox: "0 0 440 102",
        class: "db-track-svg",
      },
      children,
    );

    if (model.explores.includes("sync-crosshair")) {
      const readPoint = event => {
        // Convert pointer coordinates into SVG user units, including any letterboxing.
        const transform = svgEl.getScreenCTM();
        if (!transform) return;
        const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
        updateCrosshair(Math.round(((point.x - 36) / 392) * (times.length - 1)));
      };
      svgEl.addEventListener("pointermove", readPoint);
      svgEl.addEventListener("click", readPoint);
    }
    return h(
      "div",
      { class: "db-track-box" },
      h("div", { class: "db-track-head" }, h("strong", {}, `${tr.name}（${normalize ? `Δ${tr.unit}` : tr.unit}）`), h("span", { class: "db-meta-num" }, `n=${slice.length}`)),
      svgEl,
    );
  });

  updateCrosshair(activeIdx - startIdx);
  return h("section", { class: "db-panel db-tracks-panel" }, h("div", { class: "db-panel-head" }, h("h3", {}, "同步多通道時序診斷"), readout), h("div", { class: "db-tracks-list" }, trackCards));
}

export function renderChartCard(chart, palette) {
  const preview = renderChart({ kind: "chart", type: chart.type, palette, figurePalette: chart.figurePalette });
  return h(
    "article",
    { class: "db-panel db-chart-card" },
    h("div", { class: "db-panel-head" }, h("h4", {}, chart.zh), h("span", { class: "db-badge" }, "示意圖")),
    preview,
    chart.readTip && h("p", { class: "db-read-tip" }, `判讀：${chart.readTip}`),
  );
}

// 所有卡片的數字與比較基準都取自目前示意資料集。
export function renderKpis(model, compact) {
  const ds = model.dataset;
  const track = ds.tracks[0];
  const values = track.values;
  const last = values.at(-1);
  const format = n => Number(n.toFixed(2)).toLocaleString("zh-TW");
  const reading = n => `${format(n)} ${track.unit}`;
  const limit = ds.tracks.find(t => t.threshold !== null && t.thresholdKind !== "target") ?? ds.tracks.find(t => t.threshold !== null);
  const card = (slug, title, value, detail, extra) => h("article", {
    class: compact ? "db-kpi-mini" : "db-panel db-kpi-card", "data-kpi": slug
  }, h("span", { class: "db-kpi-label" }, title), h("strong", { class: "db-kpi-val" }, value),
  h("small", { class: "db-kpi-delta" }, detail), extra);
  return model.kpis.map(slug => {
    switch (slug) {
      case "delta-sparkline":
        return card(slug, track.name, reading(last), `較上一期 ${reading(last - values.at(-2))}`, sparkPolyline(values, "var(--db-accent)"));
      case "stat-quartet": {
        const sorted = [...values].sort((a, b) => a - b);
        const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
        return card(slug, `${track.name}・P95`, reading(sorted[Math.ceil(values.length * .95) - 1]),
          `最小 ${format(sorted[0])} ／ 平均 ${format(mean)} ／ 最大 ${format(sorted.at(-1))}（n＝${values.length}）`);
      }
      case "pass-rate": {
        const passed = ds.rows.filter(row => row.status === "ok").length;
        return card(slug, "明細樣本正常率", `${format(100 * passed / ds.rows.length)}%`, `${passed}／${ds.rows.length} 筆正常`);
      }
      case "heartbeat":
        return card(slug, "最近示意資料點", ds.times.at(-1), `${ds.times.length} 個時間點・${ds.tracks.length} 條序列`);
      case "multi-period":
        return card(slug, `${track.name}・多期比較`, reading(last),
          [0, ds.eventIdx, values.length - 2].map(i => `${ds.times[i]}：${reading(values[i])}`).join(" ／ "));
      case "safety-headroom":
      case "bullet": {
        if (!limit) return card(slug, "門檻比較", "未提供門檻", ds.label);
        const actual = limit.values.at(-1);
        const percent = Math.abs(actual / limit.threshold * 100);
        const margin = limit.thresholdKind === "upper-danger" ? limit.threshold - actual : actual - limit.threshold;
        return card(slug, `${limit.name}・${slug === "bullet" ? "門檻占比" : "門檻差額"}`,
          slug === "bullet" ? `${format(percent)}%` : `${format(margin)} ${limit.unit}`,
          `最新 ${format(actual)} ／ ${limit.thresholdLabel}`,
          h("div", { class: "db-meter" }, h("i", { style: { "--pct": `${Math.min(percent, 100)}%` } })));
      }
    }
  });
}
