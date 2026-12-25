import { inks } from "../../data/dashboard/inks.js";
import { researchPlot } from "./research-plot.js";
// 統計與分析圖表卡片預覽（純 SVG，零外部依賴，嚴格遵守 CSP）。
import { h, svg } from "../ui/dom.js";

const DEFAULT_PAL = inks[0].colors.map(c => c.hex);
const INK = "#1F2937";
const MUTED = "#6B7280";
const GRID = "#E5E7EB";


const el = (tag, attrs, ...children) => svg(tag, attrs, children);
const txt = (x, y, text, extra = {}) =>
  el("text", { x, y, fill: MUTED, "font-size": "8", "font-family": "ui-monospace, SFMono-Regular, Menlo, monospace", ...extra }, text);

function hGrid(yList, x1 = 18, x2 = 248) {
  return yList.map((y) => el("line", { x1, y1: y, x2, y2: y, stroke: GRID, "stroke-width": "0.8" }));
}

function pts(coords) {
  return coords.map(([x, y]) => `${x},${y}`).join(" ");
}

function renderChartSvg(spec) {
  const pal = Array.isArray(spec.palette) && spec.palette.length >= 2 ? spec.palette : DEFAULT_PAL;
  const monochrome = pal[0] === "#313441";
  const RED = monochrome ? "#464646" : "#BD5065";
  const GREEN = monochrome ? "#878787" : "#578C83";
  const AMBER = monochrome ? "#656565" : "#AC7747";
  const c0 = pal[0];
  const c1 = pal[1];
  const c2 = pal[2] ?? AMBER;
  const c3 = pal[3] ?? RED;
  const nodes = [];

  switch (spec.type) {
    case "multi-line-sync": {
      const ys = [36, 70, 104];
      const tracks = [
        [[24, 34], [64, 30], [102, 24], [136, 20], [176, 16], [216, 15], [244, 17]],
        [[24, 66], [64, 64], [102, 58], [136, 56], [176, 48], [216, 52], [244, 54]],
        [[24, 82], [64, 82], [102, 83], [136, 98], [176, 102], [216, 103], [244, 103]],
      ];
      const labels = ["°C", "MPa", "V"];
      tracks.forEach((t, idx) => {
        nodes.push(el("line", { x1: 22, y1: ys[idx], x2: 246, y2: ys[idx], stroke: GRID, "stroke-width": "0.9" }));
        nodes.push(txt(6, ys[idx] - 10, labels[idx], { "font-size": "7.5", fill: pal[idx % pal.length], "font-weight": "700" }));
        nodes.push(el("polyline", { fill: "none", stroke: pal[idx % pal.length], "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round", points: pts(t) }));
        nodes.push(el("circle", { cx: t[3][0], cy: t[3][1], r: 2.6, fill: pal[idx % pal.length], stroke: "#FFFFFF", "stroke-width": "1" }));
      });
      nodes.push(el("line", { x1: 136, y1: 10, x2: 136, y2: 112, stroke: RED, "stroke-width": "1.1", "stroke-dasharray": "3 2" }));
      nodes.push(txt(139, 16, "t=0 事件", { fill: RED, "font-size": "7.5", "font-weight": "700" }));
      break;
    }
    case "threshold-band": {
      nodes.push(el("rect", { x: 20, y: 12, width: 228, height: 30, fill: monochrome ? "#eeeeee" : "#FEE2E2", opacity: "0.8" }));
      nodes.push(...hGrid([42, 74, 106], 20, 248));
      nodes.push(el("line", { x1: 20, y1: 42, x2: 248, y2: 42, stroke: RED, "stroke-width": "1.1", "stroke-dasharray": "4 2.5" }));
      nodes.push(txt(24, 24, "危險區 > 130°C", { fill: RED, "font-size": "7.5", "font-weight": "700" }));
      const curve = [[22, 98], [58, 92], [94, 80], [130, 56], [156, 34], [182, 20], [208, 28], [244, 50]];
      nodes.push(el("polyline", { fill: "none", stroke: c0, "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", points: pts(curve) }));
      nodes.push(el("circle", { cx: 182, cy: 20, r: 3.5, fill: RED, stroke: "#FFFFFF", "stroke-width": "1.2" }));
      nodes.push(txt(188, 23, "164°C", { fill: RED, "font-size": "7.5", "font-weight": "700" }));
      break;
    }
    case "drawdown": {
      nodes.push(el("line", { x1: 20, y1: 68, x2: 248, y2: 68, stroke: INK, "stroke-width": "1", opacity: "0.35" }));
      nodes.push(...hGrid([24, 46, 92, 112], 20, 248));
      const nav = [[22, 56], [56, 48], [92, 30], [126, 44], [160, 52], [198, 26], [244, 16]];
      nodes.push(el("polyline", { fill: "none", stroke: c0, "stroke-width": "1.9", points: pts(nav) }));
      const dd = "22,68 92,68 126,90 160,108 184,82 198,68 244,68";
      nodes.push(el("polygon", { fill: RED, opacity: "0.22", points: dd }));
      nodes.push(el("polyline", { fill: "none", stroke: RED, "stroke-width": "1.4", points: "22,68 92,68 126,90 160,108 184,82 198,68 244,68" }));
      nodes.push(txt(142, 118, "最大回撤 -18.4%", { fill: RED, "font-size": "7.5", "font-weight": "700" }));
      break;
    }
    case "small-multiples": {
      const cells = [
        { x: 14, y: 10, label: "CH-01", pts: [[20, 48], [46, 42], [74, 30], [102, 22], [116, 20]], color: c0 },
        { x: 136, y: 10, label: "CH-02", pts: [[142, 48], [168, 45], [196, 36], [224, 28], [238, 24]], color: c1 },
        { x: 14, y: 66, label: "CH-03", pts: [[20, 104], [46, 100], [74, 78], [102, 74], [116, 76]], color: RED },
        { x: 136, y: 66, label: "CH-04", pts: [[142, 104], [168, 102], [196, 94], [224, 88], [238, 84]], color: c0 },
      ];
      cells.forEach((cell) => {
        nodes.push(el("rect", { x: cell.x, y: cell.y, width: 110, height: 48, rx: 4, fill: "#F9FAFB", stroke: GRID, "stroke-width": "1" }));
        nodes.push(txt(cell.x + 6, cell.y + 11, cell.label, { fill: INK, "font-size": "7.5", "font-weight": "700" }));
        nodes.push(el("polyline", { fill: "none", stroke: cell.color, "stroke-width": "1.7", points: pts(cell.pts) }));
      });
      break;
    }
    case "box-plot": {
      nodes.push(...hGrid([22, 52, 82, 108], 22, 244));
      const boxes = [
        { x: 52, min: 98, q1: 82, med: 68, q3: 54, max: 36, out: [] },
        { x: 104, min: 102, q1: 88, med: 74, q3: 60, max: 42, out: [20] },
        { x: 156, min: 92, q1: 72, med: 56, q3: 40, max: 24, out: [] },
        { x: 208, min: 96, q1: 80, med: 64, q3: 48, max: 30, out: [14, 18] },
      ];
      boxes.forEach((b, i) => {
        const col = i === 3 ? c2 : c0;
        nodes.push(el("line", { x1: b.x, y1: b.max, x2: b.x, y2: b.min, stroke: INK, "stroke-width": "1.2" }));
        nodes.push(el("line", { x1: b.x - 8, y1: b.max, x2: b.x + 8, y2: b.max, stroke: INK, "stroke-width": "1.2" }));
        nodes.push(el("line", { x1: b.x - 8, y1: b.min, x2: b.x + 8, y2: b.min, stroke: INK, "stroke-width": "1.2" }));
        nodes.push(el("rect", { x: b.x - 12, y: b.q3, width: 24, height: b.q1 - b.q3, fill: col, opacity: "0.24", stroke: col, "stroke-width": "1.4" }));
        nodes.push(el("line", { x1: b.x - 12, y1: b.med, x2: b.x + 12, y2: b.med, stroke: INK, "stroke-width": "2" }));
        b.out.forEach((oy) => nodes.push(el("circle", { cx: b.x, cy: oy, r: 2.8, fill: RED })));
        nodes.push(txt(b.x, 121, `B${i + 1}`, { "text-anchor": "middle", "font-size": "7.5" }));
      });
      break;
    }
    case "histogram": {
      nodes.push(...hGrid([28, 66, 104], 20, 246));
      const bars = [14, 24, 44, 68, 78, 62, 40, 22, 12];
      bars.forEach((bh, i) => {
        nodes.push(el("rect", { x: 26 + i * 24, y: 104 - bh, width: 20, height: bh, rx: 1.5, fill: c0, opacity: i === 4 ? "0.85" : "0.35" }));
      });
      const kde = [[26, 98], [52, 84], [84, 56], [116, 28], [134, 24], [156, 38], [186, 68], [216, 90], [242, 98]];
      nodes.push(el("polyline", { fill: "none", stroke: INK, "stroke-width": "1.7", points: pts(kde) }));
      nodes.push(el("line", { x1: 134, y1: 14, x2: 134, y2: 108, stroke: RED, "stroke-width": "1.1", "stroke-dasharray": "3 2" }));
      nodes.push(txt(138, 20, "μ 均值", { fill: RED, "font-size": "7.5", "font-weight": "700" }));
      break;
    }
    case "spc-control": {
      nodes.push(el("line", { x1: 20, y1: 24, x2: 246, y2: 24, stroke: RED, "stroke-width": "1.1", "stroke-dasharray": "4 2" }));
      nodes.push(el("line", { x1: 20, y1: 62, x2: 246, y2: 62, stroke: c1, "stroke-width": "1.1" }));
      nodes.push(el("line", { x1: 20, y1: 100, x2: 246, y2: 100, stroke: RED, "stroke-width": "1.1", "stroke-dasharray": "4 2" }));
      nodes.push(txt(22, 20, "UCL +3σ", { fill: RED, "font-size": "7" }));
      nodes.push(txt(22, 58, "CL", { fill: c1, "font-size": "7" }));
      nodes.push(txt(22, 111, "LCL -3σ", { fill: RED, "font-size": "7" }));
      const ptsSpc = [[34, 68], [58, 52], [82, 58], [106, 46], [130, 74], [154, 60], [178, 16], [202, 50], [226, 64]];
      nodes.push(el("polyline", { fill: "none", stroke: c0, "stroke-width": "1.6", points: pts(ptsSpc) }));
      ptsSpc.forEach(([x, y]) => {
        const out = y < 24;
        nodes.push(el("circle", { cx: x, cy: y, r: out ? 3.4 : 2.3, fill: out ? RED : c0, stroke: "#FFFFFF", "stroke-width": "0.8" }));
      });
      break;
    }
    case "percentile-fan": {
      nodes.push(...hGrid([30, 64, 98], 20, 246));
      nodes.push(el("polygon", { fill: c0, opacity: "0.14", points: "24,96 76,78 134,54 192,36 244,16 244,88 192,94 134,98 76,102 24,104" }));
      nodes.push(el("polygon", { fill: c0, opacity: "0.26", points: "24,98 76,84 134,68 192,52 244,36 244,74 192,82 134,88 76,94 24,102" }));
      const med = [[24, 100], [76, 89], [134, 78], [192, 68], [244, 56]];
      nodes.push(el("polyline", { fill: "none", stroke: c0, "stroke-width": "2.2", points: pts(med) }));
      nodes.push(txt(214, 22, "P99", { fill: c0, "font-size": "7.5", "font-weight": "700" }));
      nodes.push(txt(214, 42, "P95", { fill: c0, "font-size": "7.5" }));
      nodes.push(txt(214, 62, "P50", { fill: INK, "font-size": "7.5", "font-weight": "700" }));
      break;
    }
    case "hbar": {
      const rows = [
        { label: "熱失控", w: 162, val: "42", col: RED },
        { label: "封裝洩漏", w: 122, val: "31", col: c0 },
        { label: "過充保護", w: 86, val: "22", col: c0 },
        { label: "端子虛焊", w: 48, val: "12", col: c1 },
      ];
      rows.forEach((r, i) => {
        const y = 20 + i * 25;
        nodes.push(txt(12, y + 11, r.label, { fill: INK, "font-size": "8" }));
        nodes.push(el("rect", { x: 56, y, width: r.w, height: 14, rx: 2.5, fill: r.col }));
        nodes.push(txt(56 + r.w + 6, y + 10.5, r.val, { fill: INK, "font-size": "8", "font-weight": "700" }));
      });
      break;
    }
    case "waterfall": {
      nodes.push(el("line", { x1: 16, y1: 104, x2: 246, y2: 104, stroke: INK, "stroke-width": "1", opacity: "0.35" }));
      const steps = [
        { x: 24, y: 46, h: 58, col: INK, label: "期初" },
        { x: 68, y: 26, h: 20, col: GREEN, label: "+收入" },
        { x: 112, y: 26, h: 14, col: RED, label: "-費用" },
        { x: 156, y: 40, h: 18, col: RED, label: "-稅額" },
        { x: 200, y: 58, h: 46, col: c0, label: "淨值" },
      ];
      const links = [[54, 68, 46], [98, 112, 26], [142, 156, 40], [186, 200, 58]];
      links.forEach(([x1, x2, y]) => nodes.push(el("line", { x1, y1: y, x2, y2: y, stroke: MUTED, "stroke-width": "0.9", "stroke-dasharray": "2 2" })));
      steps.forEach((s) => {
        nodes.push(el("rect", { x: s.x, y: s.y, width: 30, height: s.h, rx: 2, fill: s.col }));
        nodes.push(txt(s.x + 15, 117, s.label, { "text-anchor": "middle", "font-size": "7.5" }));
      });
      break;
    }
    case "pareto": {
      nodes.push(...hGrid([28, 66, 104], 20, 240));
      const vals = [78, 50, 28, 16, 8];
      vals.forEach((h, i) => {
        nodes.push(el("rect", { x: 28 + i * 40, y: 104 - h, width: 26, height: h, rx: 2, fill: i < 2 ? c0 : "#9CA3AF" }));
      });
      nodes.push(el("line", { x1: 20, y1: 36, x2: 240, y2: 36, stroke: RED, "stroke-width": "1", "stroke-dasharray": "3 2" }));
      nodes.push(txt(242, 39, "80%", { fill: RED, "font-size": "7" }));
      const cum = [[41, 68], [81, 40], [121, 26], [161, 20], [201, 17]];
      nodes.push(el("polyline", { fill: "none", stroke: AMBER, "stroke-width": "1.9", points: pts(cum) }));
      cum.forEach(([cx, cy]) => nodes.push(el("circle", { cx, cy, r: 2.3, fill: AMBER })));
      break;
    }
    case "bullet": {
      const items = [
        { y: 24, label: "通過率", w: 152, target: 164 },
        { y: 58, label: "尖峰溫", w: 120, target: 140 },
        { y: 92, label: "循環數", w: 168, target: 150 },
      ];
      items.forEach((it) => {
        nodes.push(txt(12, it.y + 9, it.label, { fill: INK, "font-size": "7.5" }));
        nodes.push(el("rect", { x: 56, y: it.y - 4, width: 184, height: 18, rx: 2, fill: "#F3F4F6" }));
        nodes.push(el("rect", { x: 56, y: it.y - 4, width: 138, height: 18, rx: 2, fill: "#E5E7EB" }));
        nodes.push(el("rect", { x: 56, y: it.y - 4, width: 88, height: 18, rx: 2, fill: "#D1D5DB" }));
        nodes.push(el("rect", { x: 56, y: it.y + 1, width: it.w, height: 8, rx: 1, fill: c0 }));
        nodes.push(el("line", { x1: 56 + it.target, y1: it.y - 6, x2: 56 + it.target, y2: it.y + 16, stroke: RED, "stroke-width": "2" }));
      });
      break;
    }
    case "scatter": {
      nodes.push(...hGrid([28, 66, 104], 24, 244));
      nodes.push(el("line", { x1: 24, y1: 16, x2: 24, y2: 104, stroke: GRID, "stroke-width": "1" }));
      nodes.push(el("polygon", { fill: c0, opacity: "0.14", points: "32,88 236,16 236,38 32,102" }));
      nodes.push(el("line", { x1: 32, y1: 95, x2: 236, y2: 27, stroke: c0, "stroke-width": "1.6", "stroke-dasharray": "4 2" }));
      const dots = [[42, 92], [58, 80], [74, 84], [92, 68], [108, 72], [126, 62], [142, 52], [160, 54], [178, 42], [198, 40], [218, 28], [230, 34]];
      dots.forEach(([cx, cy]) => nodes.push(el("circle", { cx, cy, r: 2.8, fill: c0 })));
      nodes.push(el("circle", { cx: 112, cy: 24, r: 3.6, fill: RED }));
      nodes.push(txt(118, 26, "離群", { fill: RED, "font-size": "7.5", "font-weight": "700" }));
      break;
    }
    case "heatmap": {
      const shades = [
        [0.9, 0.75, 0.4, 0.2, -0.3],
        [0.75, 0.9, 0.65, 0.1, -0.2],
        [0.4, 0.65, 0.9, -0.45, -0.6],
        [0.2, 0.1, -0.45, 0.9, 0.55],
        [-0.3, -0.2, -0.6, 0.55, 0.9],
      ];
      shades.forEach((row, r) => {
        row.forEach((v, c) => {
          const fill = v >= 0 ? c0 : c1;
          const op = r === c ? 1 : Math.abs(v);
          nodes.push(el("rect", { x: 42 + c * 32, y: 12 + r * 20, width: 29, height: 17, rx: 2, fill, opacity: op.toFixed(2) }));
        });
      });
      nodes.push(txt(12, 23, "V1", { "font-size": "7" }), txt(12, 43, "V2", { "font-size": "7" }), txt(12, 63, "T1", { "font-size": "7" }), txt(12, 83, "P", { "font-size": "7" }), txt(12, 103, "dT", { "font-size": "7" }));
      nodes.push(el("rect", { x: 218, y: 18, width: 10, height: 42, fill: c0, opacity: "0.8" }));
      nodes.push(el("rect", { x: 218, y: 60, width: 10, height: 42, fill: c1, opacity: "0.8" }));
      nodes.push(txt(232, 24, "+1", { "font-size": "7" }), txt(232, 100, "-1", { "font-size": "7" }));
      break;
    }
    case "batch-overlay": {
      nodes.push(...hGrid([30, 66, 102], 20, 246));
      const bgCurves = [
        [[22, 98], [74, 88], [130, 74], [186, 62], [242, 58]],
        [[22, 96], [74, 86], [130, 68], [186, 56], [242, 52]],
        [[22, 99], [74, 91], [130, 78], [186, 66], [242, 62]],
        [[22, 97], [74, 84], [130, 72], [186, 60], [242, 55]],
      ];
      bgCurves.forEach((c) => nodes.push(el("polyline", { fill: "none", stroke: "#9CA3AF", "stroke-width": "1.2", opacity: "0.65", points: pts(c) })));
      const target = [[22, 96], [74, 82], [130, 52], [186, 22], [242, 18]];
      nodes.push(el("polyline", { fill: "none", stroke: RED, "stroke-width": "2.4", "stroke-linecap": "round", points: pts(target) }));
      nodes.push(txt(154, 16, "目標樣品 #24", { fill: RED, "font-size": "7.5", "font-weight": "700" }));
      break;
    }
    case "stacked-bar": {
      const bars = [
        { label: "Q1", segs: [64, 52, 34, 24] },
        { label: "Q2", segs: [72, 46, 36, 20] },
        { label: "Q3", segs: [52, 62, 40, 20] },
        { label: "Q4", segs: [84, 48, 26, 16] },
      ];
      bars.forEach((b, r) => {
        const y = 18 + r * 25;
        nodes.push(txt(14, y + 11, b.label, { fill: INK, "font-size": "8" }));
        let x = 42;
        b.segs.forEach((w, idx) => {
          nodes.push(el("rect", { x, y, width: w, height: 14, fill: pal[idx % pal.length], stroke: "#FFFFFF", "stroke-width": "1" }));
          x += w;
        });
      });
      break;
    }
    case "treemap": {
      const rects = [
        { x: 16, y: 12, w: 120, h: 66, fill: c0, label: "ETF 46%" },
        { x: 138, y: 12, w: 106, h: 42, fill: c1, label: "科技股 24%" },
        { x: 138, y: 56, w: 58, h: 60, fill: c2, label: "債券 14%" },
        { x: 198, y: 56, w: 46, h: 36, fill: "#4B5563", label: "現金" },
        { x: 198, y: 94, w: 46, h: 22, fill: c3, label: "避險" },
        { x: 16, y: 80, w: 120, h: 36, fill: pal[4] ?? c1, label: "核心配置 16%" },
      ];
      rects.forEach((r) => {
        nodes.push(el("rect", { x: r.x, y: r.y, width: r.w, height: r.h, rx: 2, fill: r.fill, stroke: "#FFFFFF", "stroke-width": "1.5" }));
        nodes.push(txt(r.x + 5, r.y + 13, r.label, { fill: "#FFFFFF", "font-size": "7.5", "font-weight": "700" }));
      });
      break;
    }
    case "sankey": {
      const flows = [
        { d: "M 28,22 C 80,22 80,26 124,26 L 124,52 C 80,52 80,48 28,48 Z", col: c0 },
        { d: "M 28,50 C 80,50 80,76 124,76 L 124,96 C 80,96 80,72 28,72 Z", col: c1 },
        { d: "M 134,26 C 180,26 180,22 226,22 L 226,42 C 180,42 180,44 134,44 Z", col: GREEN },
        { d: "M 134,44 C 180,44 180,72 226,72 L 226,104 C 180,104 180,96 134,96 Z", col: c2 },
      ];
      flows.forEach((f) => nodes.push(el("path", { d: f.d, fill: f.col, opacity: "0.35" })));
      [
        [18, 20, 10, 56, c0],
        [124, 24, 10, 74, INK],
        [226, 20, 10, 24, GREEN],
        [226, 70, 10, 36, c2],
      ].forEach(([x, y, w, h, fill]) => nodes.push(el("rect", { x, y, width: w, height: h, rx: 2, fill })));
      break;
    }
    case "compliance-matrix": {
      const cols = ["過充", "針刺", "熱箱", "擠壓", "短路"];
      const mat = [
        ["pass", "pass", "pass", "pass", "pass"],
        ["pass", "fail", "pass", "pass", "pass"],
        ["pass", "pass", "warn", "pass", "pass"],
        ["pass", "pass", "pass", "pass", "fail"],
      ];
      cols.forEach((name, c) => nodes.push(txt(64 + c * 36, 18, name, { "text-anchor": "middle", fill: INK, "font-size": "7.5" })));
      mat.forEach((row, r) => {
        const y = 26 + r * 22;
        nodes.push(txt(12, y + 12, `Cell-${r + 1}`, { fill: INK, "font-size": "7.5" }));
        row.forEach((st, c) => {
          const x = 50 + c * 36;
          const col = st === "pass" ? GREEN : st === "fail" ? RED : AMBER;
          const mark = st === "pass" ? "✓" : st === "fail" ? "✕" : "…";
          nodes.push(el("rect", { x, y, width: 28, height: 17, rx: 3, fill: col, opacity: "0.2", stroke: col, "stroke-width": "1" }));
          nodes.push(txt(x + 14, y + 11.5, mark, { "text-anchor": "middle", fill: col, "font-size": "8.5", "font-weight": "700" }));
        });
      });
      break;
    }
    case "burndown": {
      nodes.push(...hGrid([24, 62, 102], 22, 244));
      nodes.push(el("line", { x1: 24, y1: 20, x2: 242, y2: 102, stroke: MUTED, "stroke-width": "1.2", "stroke-dasharray": "4 2.5" }));
      const actual = [[24, 20], [56, 28], [88, 28], [120, 48], [152, 42], [184, 66], [216, 76], [242, 82]];
      nodes.push(el("polyline", { fill: "none", stroke: c0, "stroke-width": "2.2", points: pts(actual) }));
      nodes.push(el("line", { x1: 184, y1: 14, x2: 184, y2: 106, stroke: AMBER, "stroke-width": "1", "stroke-dasharray": "2 2" }));
      nodes.push(txt(188, 20, "今日", { fill: AMBER, "font-size": "7.5", "font-weight": "700" }));
      break;
    }
    case "gantt": {
      const tasks = [
        { label: "準備", x: 54, w: 54, col: c0 },
        { label: "測試", x: 94, w: 88, col: c1 },
        { label: "驗證", x: 158, w: 68, col: c2 },
        { label: "結案", x: 214, w: 28, col: GREEN },
      ];
      nodes.push(...hGrid([38, 62, 86], 50, 246));
      tasks.forEach((t, i) => {
        const y = 20 + i * 24;
        nodes.push(txt(12, y + 10, t.label, { fill: INK, "font-size": "7.5" }));
        nodes.push(el("rect", { x: t.x, y, width: t.w, height: 13, rx: 6, fill: t.col }));
      });
      nodes.push(el("line", { x1: 164, y1: 12, x2: 164, y2: 112, stroke: RED, "stroke-width": "1.1", "stroke-dasharray": "3 2" }));
      nodes.push(el("polygon", { points: "182,42 187,47 182,52 177,47", fill: RED }));
      break;
    }
    case "calendar-heatmap": {
      const levels = [0.08, 0.2, 0.45, 0.72, 0.95];
      for (let c = 0; c < 14; c++) {
        for (let r = 0; r < 6; r++) {
          const idx = (c * 3 + r * 5 + (c % 2)) % levels.length;
          nodes.push(el("rect", { x: 20 + c * 16, y: 16 + r * 16, width: 13, height: 13, rx: 2, fill: c1, opacity: levels[idx].toFixed(2) }));
        }
      }
      break;
    }
  }

  return h(
    "div",
    { class: "pv pv-chart" },
    svg("svg", { viewBox: "0 0 260 128", class: "pv-chart-svg", "aria-hidden": "true" }, nodes),
    spec.label && h("span", { class: "pv-chart-label" }, spec.label),
  );
}

export function renderChart(spec) {
  const plot = researchPlot(spec.type, false, null, spec.figurePalette ?? DEFAULT_PAL);
  return plot ? h("div", { class: "pv pv-chart research-figure" }, plot) : renderChartSvg(spec);
}
