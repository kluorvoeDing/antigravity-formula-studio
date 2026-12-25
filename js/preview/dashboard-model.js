import { figureColors } from "../../data/dashboard/inks.js";
// 儀表板資料模型：集中定義風格色票、示意資料集，以及依配方與個人風格組出儀表板模型的 buildDashboardModel。
import { indexDomain } from "../engine/domain.js";
import { getPalettes, parseColorPalette } from "./palettes.js";

const DASH_STYLE_TOKENS = {
  ledger: { bg: "#f6f4ed", surface: "#fffef8", fg: "#252820", muted: "#555c4a", accent: "#45644b", radius: "0px", dark: false },
  "lab-notebook": { bg: "#faf6e9", surface: "#fffdf4", fg: "#302e24", muted: "#655d4a", accent: "#795126", radius: "2px", dark: false },
  "minimal-precision-light": { bg: "#F6F8FB", surface: "#FFFFFF", fg: "#0F172A", muted: "#475569", accent: "#2563EB", radius: "8px", border: "1px solid #E2E8F0", dark: false },
  "minimal-precision-dark": { bg: "#0B0F17", surface: "#121826", fg: "#E2E8F0", muted: "#94A3B8", accent: "#38BDF8", radius: "8px", border: "1px solid rgba(255,255,255,0.12)", dark: true },
  "terminal-pro": { bg: "#0A0E14", surface: "#111722", fg: "#E5E7EB", muted: "#94A3B8", accent: "#F59E0B", radius: "3px", border: "1px solid rgba(255,255,255,0.16)", dark: true },
  "editorial-report": { bg: "#FAF8F3", surface: "#FFFFFF", fg: "#1D1D1B", muted: "#5C5852", accent: "#990F3D", radius: "2px", border: "1px solid #D6D1C4", dark: false },
  "industrial-hud": { bg: "#070D14", surface: "#0E1722", fg: "#E0F2FE", muted: "#7DD3FC", accent: "#06B6D4", radius: "0px", border: "1px solid rgba(6,182,212,0.42)", dark: true },
  "swiss-analytics": { bg: "#FFFFFF", surface: "#F5F5F4", fg: "#111111", muted: "#52525B", accent: "#DC2626", radius: "0px", border: "1.5px solid #111111", dark: false },
};

const PURPOSE_DATASET = {
  "lab-safety": "lab-safety",
  "ad-hoc-explorer": "lab-safety",
  "portfolio-quant": "portfolio-quant",
  "executive-kpi": "portfolio-quant",
  "realtime-warroom": "realtime-warroom",
  "project-capacity": "project-capacity",
};

export const DASHBOARD_DATASETS = {
  "lab-safety": {
    key: "lab-safety",
    label: "電池安全測試",
    title: "LFP 21700 針刺與過充濫用測試分析（示意）",
    subtitle: "多通道感測同步 10 Hz 降採樣 · n=24 組電芯樣本 · 法規上限 130.0 °C",
    kpis: [
      { label: "尖峰表面溫度", value: "164.2", unit: "°C", delta: "+34.2 °C 超出 130°C 上限", state: "fail", pct: 96, spark: [26, 28, 35, 62, 118, 164, 152, 134] },
      { label: "最大升溫斜率 dT/dt", value: "2.85", unit: "°C/s", delta: "安全基準 < 1.00 °C/s", state: "warn", pct: 84, spark: [0.1, 0.2, 0.4, 1.8, 2.85, 1.4, 0.4, -0.3] },
      { label: "全項測試通過率", value: "83.3", unit: "%", delta: "20 / 24 通過（4 組警示/失效）", state: "ok", pct: 83, spark: [92, 88, 90, 86, 83, 83, 83, 83] },
      { label: "P95 膨脹應力峰值", value: "1.42", unit: "MPa", delta: "餘裕 11.2% · 上限 1.60 MPa", state: "ok", pct: 78, spark: [0.18, 0.22, 0.45, 0.92, 1.42, 1.38, 1.2, 1.1] },
    ],
    times: ["0s", "10s", "20s", "30s", "40s", "50s", "60s", "70s", "80s", "90s", "100s", "110s"],
    eventIdx: 3,
    eventLabel: "T0=30s 針刺貫穿",
    tracks: [
      { id: "temp", name: "表面溫度", unit: "°C", threshold: 130, thresholdKind: "upper-danger", thresholdLabel: "危險上限 130°C", min: 20, max: 180, values: [25.4, 26.1, 27.8, 42.5, 98.4, 148.2, 164.2, 156.8, 141.0, 124.5, 108.2, 95.6] },
      { id: "volt", name: "開路電壓", unit: "V", threshold: null, thresholdKind: null, thresholdLabel: "", min: 0, max: 4.5, values: [4.18, 4.17, 4.16, 3.82, 1.45, 0.62, 0.24, 0.18, 0.16, 0.15, 0.15, 0.14] },
      { id: "press", name: "殼體壓力", unit: "MPa", threshold: 1.3, thresholdKind: "upper-danger", thresholdLabel: "上限 1.3 MPa", min: 0, max: 1.7, values: [0.12, 0.13, 0.15, 0.34, 0.92, 1.38, 1.42, 1.31, 1.14, 0.95, 0.82, 0.74] },
    ],
    events: [
      { time: "T+00:40", msg: "CELL-B04 針刺後溫升 dT/dt 達 2.85°C/s", level: "fail" },
      { time: "T+00:52", msg: "表面溫度突破 130.0°C 紅線（實測 164.2°C）", level: "fail" },
      { time: "T+01:05", msg: "Batch-B 電芯洩壓閥如期開啟無破裂", level: "warn" },
      { time: "T+01:30", msg: "Batch-A 20 顆樣本維持 112.4°C 安全區內", level: "ok" },
    ],
    rows: [
      { id: "CELL-B04", group: "Batch-B · 針刺", metric: 164.2, unit: "°C", secondary: "2.85 °C/s", limit: "≤ 130.0 °C", status: "fail", note: "超標 +34.2°C，針刺點熱集中明顯" },
      { id: "CELL-B09", group: "Batch-B · 過充 1.5C", metric: 138.6, unit: "°C", secondary: "1.64 °C/s", limit: "≤ 130.0 °C", status: "fail", note: "CID 切斷前短暫衝過紅線" },
      { id: "CELL-C02", group: "Batch-C · 熱箱 130°C", metric: 126.4, unit: "°C", secondary: "0.72 °C/s", limit: "≤ 130.0 °C", status: "warn", note: "距離上限餘裕僅 2.8%，建議複驗" },
      { id: "CELL-A11", group: "Batch-A · 針刺", metric: 112.4, unit: "°C", secondary: "0.48 °C/s", limit: "≤ 130.0 °C", status: "ok", note: "電壓降後溫度平滑回落，合格" },
      { id: "CELL-A03", group: "Batch-A · 擠壓", metric: 94.8, unit: "°C", secondary: "0.31 °C/s", limit: "≤ 130.0 °C", status: "ok", note: "變形 18% 未短路，正常" },
      { id: "CELL-A18", group: "Batch-A · 短路", metric: 88.2, unit: "°C", secondary: "0.24 °C/s", limit: "≤ 130.0 °C", status: "ok", note: "保護片 14ms 內熔斷合格" },
    ],
  },
  "portfolio-quant": {
    key: "portfolio-quant",
    label: "投資與回撤",
    title: "個人多資產投組與最大回撤風險分析（示意）",
    subtitle: "週度淨值回測 · n=52 週樣本 · 台股＋美股 ETF 部位（基期 100.0）",
    kpis: [
      { label: "投組總淨值", value: "384.6", unit: "萬", delta: "YoY +18.4%（基準 +12.1%）", state: "ok", pct: 86, spark: [310, 324, 318, 342, 331, 355, 372, 384] },
      { label: "最大水下回撤 MDD", value: "-14.2", unit: "%", delta: "風險警戒上限 -18.0%", state: "warn", pct: 79, spark: [-2, -4, -9, -14.2, -11, -7, -4, -1.8] },
      { label: "年化夏普值 Sharpe", value: "1.68", unit: "", delta: "較去年 +0.32 · 風險報酬優異", state: "ok", pct: 84, spark: [1.1, 1.2, 1.3, 1.4, 1.5, 1.58, 1.64, 1.68] },
      { label: "高風險部位佔比", value: "36.0", unit: "%", delta: "單一類股上限 40.0%", state: "ok", pct: 72, spark: [32, 34, 38, 39, 37, 36, 35, 36] },
    ],
    times: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
    eventIdx: 5,
    eventLabel: "6月 季末再平衡",
    tracks: [
      { id: "nav", name: "累計淨值指數", unit: "pts", threshold: 135, thresholdKind: "target", thresholdLabel: "年度目標 135pts", min: 95, max: 145, values: [100.0, 104.2, 108.6, 102.4, 96.8, 105.1, 114.6, 119.2, 116.4, 124.8, 131.5, 138.4] },
      { id: "dd", name: "水下回撤幅度", unit: "%", threshold: -10, thresholdKind: "lower-danger", thresholdLabel: "回撤警戒 -10%", min: -16, max: 0, values: [0, 0, 0, -5.7, -14.2, -6.4, 0, 0, -2.3, 0, 0, 0] },
    ],
    events: [
      { time: "5月", msg: "科技權重過高觸發單月 -14.2% 回撤", level: "fail" },
      { time: "6月", msg: "執行股債再平衡降低高波動敞口 8%", level: "warn" },
      { time: "7月", msg: "淨值創新高（恢復天數 46 天）", level: "ok" },
      { time: "12月", msg: "現金股利入帳 +6.8 萬納入再投資", level: "ok" },
    ],
    rows: [
      { id: "NVDA / 科技", group: "美股成長", metric: -16.8, unit: "%", secondary: "+41.2% 年報酬", limit: "單標回撤 ≤ 15%", status: "fail", note: "波動貢獻占投組風險 44%，超標警示" },
      { id: "0050 / 台股", group: "核心大盤", metric: -11.4, unit: "%", secondary: "+19.6% 年報酬", limit: "回撤 ≤ 15%", status: "warn", note: "權重 28%，貼近上限閾值" },
      { id: "VT / 全球", group: "核心配置", metric: -7.2, unit: "%", secondary: "+14.8% 年報酬", limit: "回撤 ≤ 15%", status: "ok", note: "主要分散波動核心部位" },
      { id: "BND / 投資債", group: "防禦收益", metric: -3.1, unit: "%", secondary: "+4.9% 配息", limit: "回撤 ≤ 8%", status: "ok", note: "五月回跌期間成功緩衝 3.4%" },
      { id: "SGOV / 短期債", group: "現金部位", metric: -0.2, unit: "%", secondary: "+5.1% 利率", limit: "回撤 ≤ 2%", status: "ok", note: "隨時可投入再平衡預備金" },
    ],
  },
  "realtime-warroom": {
    key: "realtime-warroom",
    label: "即時戰情",
    title: "AI 推論閘道與代理任務即時戰情室（示意）",
    subtitle: "近 60 分鐘遙測流 · 250ms 節流刷新 · n=148,200 次呼叫 · SLA < 500 ms",
    kpis: [
      { label: "P95 回應延遲", value: "412", unit: "ms", delta: "SLA 上限 500 ms（餘裕 17.6%）", state: "warn", pct: 82, spark: [210, 224, 240, 310, 485, 412, 360, 290] },
      { label: "5xx 錯誤率", value: "1.84", unit: "%", delta: "告警門檻 > 1.00%（超標）", state: "fail", pct: 92, spark: [0.2, 0.2, 0.3, 0.9, 2.4, 1.84, 1.2, 0.5] },
      { label: "吞吐速率 QPS", value: "1,420", unit: "req/s", delta: "vs 上時段 +18.2%", state: "ok", pct: 74, spark: [1080, 1150, 1210, 1340, 1480, 1420, 1390, 1360] },
      { label: "Token 預算剩餘", value: "64.5", unit: "%", delta: "今日額度正常 · 心跳 2s 前", state: "ok", pct: 65, spark: [82, 79, 76, 73, 70, 68, 66, 64] },
    ],
    times: ["-55m", "-50m", "-45m", "-40m", "-35m", "-30m", "-25m", "-20m", "-15m", "-10m", "-5m", "Now"],
    eventIdx: 7,
    eventLabel: "v2.8.4 模型權重切換",
    tracks: [
      { id: "p95", name: "P95 延遲", unit: "ms", threshold: 500, thresholdKind: "upper-danger", thresholdLabel: "SLA 上限 500ms", min: 150, max: 650, values: [220, 235, 248, 290, 340, 420, 565, 610, 480, 435, 412, 368] },
      { id: "err", name: "錯誤率", unit: "%", threshold: 1.0, thresholdKind: "upper-danger", thresholdLabel: "告警 1.0%", min: 0, max: 3.0, values: [0.18, 0.21, 0.24, 0.45, 0.85, 1.42, 2.58, 2.40, 1.84, 1.12, 0.72, 0.48] },
    ],
    events: [
      { time: "2m 前", msg: "agent-planner 觸發逾時重試（504 Gateway）", level: "fail" },
      { time: "8m 前", msg: "Worker Pool-2 佇列積壓 > 300 筆自動擴容", level: "warn" },
      { time: "20m 前", msg: "完成切換 v2.8.4 權重後延遲緩步下降", level: "ok" },
      { time: "38m 前", msg: "主節點心跳連續 99.98% 穩定回應", level: "ok" },
    ],
    rows: [
      { id: "svc-planner", group: "推論編排", metric: 610, unit: "ms", secondary: "2.40% 錯", limit: "≤ 500 ms", status: "fail", note: "長上下文檢索觸發 P99 尖峰" },
      { id: "svc-embed", group: "向量檢索", metric: 485, unit: "ms", secondary: "1.12% 錯", limit: "≤ 500 ms", status: "warn", note: "索引合併中造成讀寫輕微競爭" },
      { id: "svc-gateway", group: "API 閘道", metric: 112, unit: "ms", secondary: "0.08% 錯", limit: "≤ 250 ms", status: "ok", note: "負載均衡正常" },
      { id: "svc-storage", group: "狀態快取", metric: 24, unit: "ms", secondary: "0.00% 錯", limit: "≤ 80 ms", status: "ok", note: "命中率 97.4%" },
    ],
  },
  "project-capacity": {
    key: "project-capacity",
    label: "專案排程",
    title: "LFP 新世代電芯驗證與產能衝刺追蹤（示意）",
    subtitle: "Q4 認證衝刺 · 4 組跨部門團隊 · n=68 項測試任務",
    kpis: [
      { label: "里程碑準時率", value: "88.2", unit: "%", delta: "60 / 68 項準時達成", state: "ok", pct: 88, spark: [76, 80, 82, 84, 85, 87, 88, 88] },
      { label: "逾期高風險任務", value: "5", unit: "項", delta: "熱箱／安規報告待簽核", state: "fail", pct: 74, spark: [8, 7, 6, 7, 6, 5, 5, 5] },
      { label: "實驗室設備負荷", value: "91.5", unit: "%", delta: "警示上限 90.0%（接近滿載）", state: "warn", pct: 92, spark: [72, 78, 84, 88, 90, 91, 92, 91] },
      { label: "剩餘衝刺故事點", value: "24", unit: "pts", delta: "落後理想線 6 pts（2 天）", state: "warn", pct: 68, spark: [96, 82, 70, 58, 48, 38, 30, 24] },
    ],
    times: ["D1", "D2", "D3", "D4", "D5", "D6", "D7", "D8", "D9", "D10", "D11", "D12"],
    eventIdx: 8,
    eventLabel: "今日進度檢查點",
    tracks: [
      { id: "rem", name: "實際剩餘點數", unit: "pts", threshold: 36, thresholdKind: "upper-danger", thresholdLabel: "警戒 36pts", min: 0, max: 105, values: [100, 94, 88, 78, 70, 66, 54, 48, 42, 34, 28, 24] },
      { id: "ideal", name: "理想基準線", unit: "pts", threshold: null, thresholdKind: null, thresholdLabel: "", min: 0, max: 105, values: [100, 91, 82, 73, 64, 55, 45, 36, 27, 18, 9, 0] },
    ],
    events: [
      { time: "D9 · 今日", msg: "過充測試排隊堵塞導致剩餘點高於理想線 6 pts", level: "fail" },
      { time: "D8", msg: "熱箱設備負荷達 91.5%，排程組已調整夜班測試", level: "warn" },
      { time: "D6", msg: "針刺 20 顆樣本報告簽審提前一天完成", level: "ok" },
    ],
    rows: [
      { id: "TASK-402", group: "安全驗證組", metric: 96, unit: "%負荷", secondary: "逾期 2 天", limit: "≤ 85% 負荷", status: "fail", note: "需等待防爆箱排隊騰空" },
      { id: "TASK-408", group: "機構測試組", metric: 88, unit: "%負荷", secondary: "剩 1 天到期", limit: "≤ 85% 負荷", status: "warn", note: "等待樣品夾具到貨" },
      { id: "TASK-395", group: "數據自動組", metric: 74, unit: "%負荷", secondary: "準時進行中", limit: "≤ 85% 負荷", status: "ok", note: "CSV 解析腳本交付完成" },
      { id: "TASK-412", group: "品質保證組", metric: 62, unit: "%負荷", secondary: "提前 1 天", limit: "≤ 85% 負荷", status: "ok", note: "UN38.3 文件初審通過" },
    ],
  },
};

const slugOf = (id, prefix) => (id?.startsWith(prefix) ? id.slice(prefix.length) : null);

function isDarkHex(hex) {
  if (typeof hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(hex)) return false;
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.35;
}

/** 純函式：由 dashboard 配方與個人風格推算沙盒模型與色階 tokens。 */
export function buildDashboardModel(domain, recipe, personalStyle = null, { themeOverride = null, datasetOverride = null } = {}) {
  const ix = indexDomain(domain);
  const nameOf = (id) => ix.modules.get(id)?.module.zh ?? null;

  const purposeId = recipe.picks.purpose?.[0] ?? "dashboard.purpose.lab-safety";
  const layoutId = recipe.picks.layout?.[0] ?? "dashboard.layout.two-to-one";
  const styleId = recipe.picks.style?.[0] ?? "dashboard.style.minimal-precision-light";
  const colorId = recipe.picks.color?.[0] ?? "dashboard.color.semantic-safety";
  const typeIds = recipe.picks.typography ?? [];
  const kpiIds = recipe.picks.kpi ?? [];
  const chartIds = recipe.picks.chart ?? [];
  const analyticsIds = recipe.picks.analytics ?? [];
  const exploreIds = recipe.picks.explore ?? [];
  const tableIds = recipe.picks.table ?? [];

  const purposeSlug = slugOf(purposeId, "dashboard.purpose.") || "lab-safety";
  const datasetKey = datasetOverride && DASHBOARD_DATASETS[datasetOverride] ? datasetOverride : (PURPOSE_DATASET[purposeSlug] ?? "lab-safety");
  const dataset = DASHBOARD_DATASETS[datasetKey];
  const layoutSlug = slugOf(layoutId, "dashboard.layout.") || "two-to-one";
  const styleSlug = slugOf(styleId, "dashboard.style.") || "minimal-precision-light";
  const colorSlug = slugOf(colorId, "dashboard.color.") || "semantic-safety";

  const baseStyle = DASH_STYLE_TOKENS[styleSlug] ?? DASH_STYLE_TOKENS["minimal-precision-light"];
  const chosenPal = parseColorPalette(recipe.colorPalette);
  const validChosen = chosenPal && chosenPal.moduleId === colorId ? chosenPal.palette : getPalettes(colorId)?.[0] ?? null;

  let bg = baseStyle.bg;
  let surface = baseStyle.surface;
  let fg = baseStyle.fg;
  let muted = baseStyle.muted;
  let accent = baseStyle.accent;
  let dark = baseStyle.dark;

  if (validChosen?.tokens) {
    // 若使用者明確點選色票，同步套用色票色調但維持所選流派之邊框與圓角幾何特性
    accent = validChosen.tokens.accent;
    if (chosenPal && chosenPal.moduleId === colorId) {
      bg = validChosen.tokens.bg;
      surface = validChosen.tokens.surface;
      fg = validChosen.tokens.fg;
      muted = validChosen.tokens.muted;
      dark = isDarkHex(bg);
    }
  }

  const overridden = new Set(personalStyle?.overrides ?? []);
  if (personalStyle && overridden.has("color")) {
    bg = personalStyle.colors?.bg || bg;
    surface = personalStyle.colors?.surface || surface;
    fg = personalStyle.colors?.fg || fg;
    muted = personalStyle.colors?.muted || muted;
    accent = personalStyle.colors?.accent || accent;
    dark = isDarkHex(bg);
  }

  if (themeOverride === "dark" && !dark) {
    bg = "#0B0F17";
    surface = "#121826";
    fg = "#E2E8F0";
    muted = "#94A3B8";
    dark = true;
  } else if (themeOverride === "light" && dark) {
    bg = "#F6F8FB";
    surface = "#FFFFFF";
    fg = "#0F172A";
    muted = "#475569";
    dark = false;
  }

  const editorialHead = typeIds.includes("dashboard.typography.editorial-serif-metrics") || ["editorial-report", "lab-notebook"].includes(styleSlug);
  const monoFirst = typeIds.includes("dashboard.typography.mono-telemetry") || ["terminal-pro", "industrial-hud", "ledger"].includes(styleSlug);
  const fontHead = personalStyle && overridden.has("typography") && personalStyle.fonts?.display
    ? personalStyle.fonts.display
    : editorialHead
      ? '"Noto Serif TC", Georgia, serif'
      : '"Bricolage Grotesque", "Noto Sans TC", sans-serif';
  const fontBody = personalStyle && overridden.has("typography") && personalStyle.fonts?.body
    ? personalStyle.fonts.body
    : '"Noto Sans TC", system-ui, sans-serif';
  const fontMono = personalStyle && overridden.has("typography") && personalStyle.fonts?.mono
    ? personalStyle.fonts.mono
    : 'ui-monospace, "SF Mono", Menlo, monospace';

  const seriesColors = validChosen?.colors?.map((c) => c.hex) ?? [accent, "#0EA5E9", "#D97706", "#DC2626"];
  const borderColor = dark ? "rgba(255,255,255,0.14)" : styleSlug === "swiss-analytics" ? "#111111" : "#CBD5E1";

  return {
    title: recipe.brief?.name?.trim() || dataset.title,
    tagline: recipe.brief?.oneLiner?.trim() || dataset.subtitle,
    purposeSlug,
    datasetKey,
    dataset,
    layoutSlug,
    styleSlug,
    colorSlug,
    colorMode: dark ? "dark" : "light",
    seriesColors,
    analytics: analyticsIds.map((id) => slugOf(id, "dashboard.analytics.")).filter(Boolean),
    explores: exploreIds.map((id) => slugOf(id, "dashboard.explore.")).filter(Boolean),
    motion: (recipe.picks.motion ?? []).map(id => slugOf(id, "dashboard.motion.")),
    tables: tableIds.map((id) => slugOf(id, "dashboard.table.")).filter(Boolean),
    kpis: kpiIds.map((id) => slugOf(id, "dashboard.kpi.")).filter(Boolean),
    charts: chartIds
      .map((id) => {
        const mod = ix.modules.get(id)?.module;
        const chartType = mod?.preview?.type ?? slugOf(id, "dashboard.chart.");
        return mod && chartType ? { id, zh: mod.zh, type: chartType, readTip: mod.readTip, lesson: mod.lesson, figurePalette: figureColors(recipe) } : null;
      })
      .filter(Boolean),
    cssVars: {
      "--db-bg": bg,
      "--db-surface": surface,
      "--db-fg": fg,
      "--db-muted": muted,
      "--db-accent": accent,
      "--db-border-col": borderColor,
      "--db-border": styleSlug === "swiss-analytics" ? `1.5px solid ${borderColor}` : `1px solid ${borderColor}`,
      "--db-radius": baseStyle.radius,
      "--db-font-head": fontHead,
      "--db-font-body": fontBody,
      "--db-font-mono": monoFirst ? fontMono : fontBody,
      "--db-danger": dark ? "#F87171" : "#DC2626",
      "--db-warn": dark ? "#FBBF24" : "#D97706",
      "--db-ok": dark ? "#34D399" : "#059669",
    },
    labels: {
      purpose: nameOf(purposeId) ?? "工程實驗分析",
      layout: nameOf(layoutId) ?? "2:1 主圖戰情",
      style: personalStyle && overridden.has("style") ? `個人風格（${personalStyle.name}）` : nameOf(styleId) ?? "極簡精工",
      color: validChosen ? `${nameOf(colorId)} · ${validChosen.name}` : nameOf(colorId) ?? "警戒信號色階",
      chartCount: chartIds.length,
    },
  };
}
