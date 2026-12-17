// 儀表板主題提示詞範本：固定文字遵守禁字規範，不可使用佔位語或任何產品品牌名。

const missing = (what) => `（未指定${what}：請依儀表板定位選擇資訊密度與判讀清晰度最佳的做法，並在「我的假設」中說明選擇理由。）`;

export default {
  id: "dashboard",
  kind: "build",
  sections: [
    {
      id: "task",
      title: "任務",
      parts: [
        { kind: "text", requires: ["name"], text: "請製作一個數據分析與可視化儀表板：「{name}」。", else: "請製作一個完整、可直接使用的數據分析儀表板。" },
        { kind: "text", requires: ["oneLiner"], text: "核心決策問題：{oneLiner}" },
        { kind: "fixed", format: "plain", lines: ["本文件是完整儀表板開發規格。請一次完成版面、KPI、所有圖表組件、統計計算與預設互動邏輯，不可僅輸出空殼或佔位方塊。"] },
        { kind: "unclear" },
        {
          kind: "fixed",
          format: "plain",
          lines: ["各項要求若互相牴觸，排在前面的優先：個人風格、禁止事項、儀表板情境、視覺質感與數據色階、字體精度規則、版面骨架與圖表選型。取捨結果一併列入「我的假設」。"],
        },
      ],
    },
    {
      id: "context",
      title: "儀表板定位與目標",
      parts: [
        { kind: "modules", category: "purpose", prefix: "儀表板類型", missing: missing("儀表板情境") },
        { kind: "brief", field: "audience", label: "主要使用者角色" },
        { kind: "brief", field: "goal", label: "30 秒內要看出的結論與安全門檻" },
      ],
    },
    {
      id: "structure",
      title: "版面骨架與關鍵指標",
      parts: [
        { kind: "modules", category: "layout", heading: "整體版面配置", missing: missing("版面骨架") },
        { kind: "modules", category: "kpi", heading: "首屏關鍵指標卡（KPI）", missing: missing("關鍵指標樣式") },
      ],
    },
    {
      id: "charts",
      title: "統計圖表與分析標註",
      parts: [
        { kind: "modules", category: "chart", heading: "核心統計圖表組件（嚴格遵守各自適用資料條件）" },
        { kind: "modules", category: "analytics", heading: "疊加統計層與異常標註" },
      ],
    },
    {
      id: "interaction",
      title: "互動探索與明細表",
      parts: [
        { kind: "modules", category: "motion", heading: "互動動效" },
        { kind: "modules", category: "explore", heading: "探索控制與聯動互動" },
        { kind: "modules", category: "table", heading: "明細表與資料帶走能力" },
      ],
    },
    {
      id: "visual",
      title: "視覺質感、數據字體與色階",
      parts: [
        { kind: "modules", category: "style", heading: "表面質感流派" },
        { kind: "modules", category: "typography", heading: "數據字體與精度規範" },
        { kind: "modules", category: "color", heading: "數據配色與語義色階" },
        { kind: "style", heading: "個人風格（與本段其餘項目衝突時，以此為準）" },
      ],
    },
    {
      id: "delivery",
      title: "技術交付與大資料效能",
      parts: [
        { kind: "modules", category: "delivery", keepFull: true, missing: missing("技術交付與資料接入形式") },
        {
          kind: "fixed",
          lines: [
            "交付方式：若能在工作目錄建立檔案請直接寫入完整檔案並說明啟動或瀏覽方式；若無建立檔案權限，請逐段完整輸出每個檔案程式碼，嚴禁以「…其餘略過」帶過。",
            "若指定的套件無法安裝或無法實際執行，請改用不需安裝、開啟就能運作的做法（例如以內嵌 SVG 或 Canvas 自行繪圖）完成同樣的圖表與互動，並在「我的假設」寫明。不要交付沒有執行過的成品；無法驗證的項目請明確列出。",
            "單一 HTML 檔的全部腳本包在立即執行函式裡，避免變數或函式名稱和瀏覽器內建的全域名稱（例如 top、name、status）衝突而整頁失效。",
          ],
        },
      ],
    },
    {
      id: "data",
      title: "資料欄位、素材與標示規範",
      parts: [
        { kind: "brief", field: "lang", label: "介面與標註語言" },
        { kind: "brief", field: "content", label: "原始資料格式、欄位或實測範例" },
        {
          kind: "fixed",
          lines: [
            "若尚未匯入使用者實際 CSV／JSON 檔或 API，必須生成逼真貼近領域物理範圍的預設測試陣列（例如合適單位、時間戳、多批次與含數筆故意異常點方便驗證），並於介面頂端明確標註「示意數據」且支援隨時匯入真實檔案立即替換。",
          ],
        },
      ],
    },
    {
      id: "avoid",
      title: "數據視覺化禁止事項",
      parts: [{ kind: "modules", category: "anti-slop" }, { kind: "style-avoid" }],
    },
    {
      id: "extra",
      title: "補充說明",
      parts: [{ kind: "freetext", field: "extra" }],
    },
    {
      id: "acceptance",
      title: "驗收清單",
      parts: [
        { kind: "fixed", format: "plain", lines: ["交付前請逐項檢查以下條件，全數成立才算完成："] },
        { kind: "accept" },
      ],
    },
  ],
  fixed: {
    unclear: {
      assume: "規格未明言的欄位名稱、門檻閥值與預設時間範圍，請依領域慣例合理設定，並在交付最後以「我的假設」清楚條列。",
      ask: "開始實作前，若資料結構、物理單位或警戒門檻會決定圖表設計，請先一次問出關鍵問題（最多 5 題）並等待確認；其餘細節自行決定並寫入「我的假設」。",
    },
    acceptance: [
      "畫面所有數字皆具備明確物理或貨幣單位、比較基準（如 vs 上期／上限）與統計樣本數 n=。",
      "圖表在不同螢幕寬度（375px、768px、1440px）縮放或調整面板時，文字標籤不互疊、不被截斷；包含單位與註解等小字，文字與底色的對比都至少 4.5:1。",
      "表格數值欄採用 tabular-nums 右對齊，懸停滑動圖表 tooltip 與準星操作流暢；主控台無報錯，也沒有載入失敗的檔案（網頁圖示也要附上，可用內嵌 SVG）。",
      { text: "所有「數據視覺化禁止事項」條款皆已被嚴格遵守。", ifSection: "avoid" },
    ],
    acceptanceAssume: "交付報告末尾附有完整「我的假設」與示意數據說明。",
  },
};
