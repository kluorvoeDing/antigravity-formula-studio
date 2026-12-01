import motion from "./13-motion.js";
import purpose from "./01-purpose.js";
import layout from "./02-layout.js";
import kpi from "./03-kpi.js";
import chart from "./04-chart.js";
import analytics from "./05-analytics.js";
import explore from "./06-explore.js";
import table from "./07-table.js";
import style from "./08-style.js";
import typography from "./09-typography.js";
import color from "./10-color.js";
import delivery from "./11-delivery.js";
import antiSlop from "./12-anti-slop.js";
import presets from "./presets.js";
import template from "./template.js";

export default {
  id: "dashboard",
  zh: "儀表板",
  en: "Dashboard",
  untitled: "尚未命名的儀表板",
  tagline: "結合排版層級、統計圖表知識、數據色階與實驗防呆的模組化儀表板規格生成器。",
  personalStyle: true,
  brief: {
    title: "描述你的儀表板與數據問題",
    intro: "全部選填。寫清楚你手邊的資料欄位、核心門檻與決策重點，產出的結構會精準貼近分析場景。",
    unclear: true,
    fields: [
      { key: "name", label: "儀表板專案名稱", placeholder: "例如：LFP 21700 電池熱失控安全測試分析台" },
      { key: "oneLiner", label: "這張儀表板要回答的核心問題", placeholder: "例如：快速診斷單次試驗三通道溫壓時序與各批次安全餘裕" },
      { key: "audience", label: "誰會來看這座儀表板", hint: "實驗工程師、投資人、維運團隊或高階主管，決定資訊密度。", placeholder: "例如：電池可靠度與安規驗證工程師" },
      { key: "goal", label: "30 秒內希望看出的關鍵決策／紅線門檻", hint: "若有固定標準或警示閥值可直接註明。", placeholder: "例如：表面溫度是否超過 130°C、dT/dt > 1°C/s 發生時間與批次回撤風險" },
      { key: "content", label: "現有資料欄位格式或範例數據", hint: "貼上 CSV 表頭、感測通道名稱（如 time_s, temp_c, volt_v）或欄位清單。", multiline: true, rows: 5 },
      { key: "extra", label: "補充說明與特別要求", hint: "例如需處理 10 Hz 採樣五萬筆資料、想支援單檔本機開啟等。", multiline: true, rows: 3 },
      { key: "lang", label: "介面與圖表標註語言" },
    ],
  },
  steps: [
    { id: "start", zh: "起點", hint: "挑選場景配方，或寫下核心分析問題", kind: "start" },
    { id: "frame", zh: "定位版型", hint: "決策場景與高級排版骨架", categories: ["purpose", "layout"] },
    { id: "kpi", zh: "指標卡", hint: "帶比較基準與餘裕的 KPI", categories: ["kpi"] },
    { id: "charts", zh: "統計圖表", hint: "依 6 大分析目的選圖＋誤用指南", categories: ["chart"] },
    { id: "analytics", zh: "統計標註", hint: "門檻帶、微分斜率與分位異常", categories: ["analytics"] },
    { id: "explore", zh: "探索明細", hint: "同步準星、資料動效與明細表", categories: ["explore", "table", "motion"] },
    { id: "visual", zh: "質感色階", hint: "流派、等寬數字與數據色票", categories: ["style", "typography", "color"] },
    { id: "delivery", zh: "交付防呆", hint: "技術路線、效能與視覺防呆禁令", categories: ["delivery", "anti-slop"] },
  ],
  categories: [purpose, layout, kpi, chart, analytics, explore, table, motion, style, typography, color, delivery, antiSlop],
  presets,
  template,
};
