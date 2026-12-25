// 每個案例對應 analyticalPlot 的同名資料產生器。教學數字不會進入配方。
const area="https://plotly.com/javascript/filled-area-plots/";
const grid="https://plotly.com/javascript/heatmaps/";
const bars="https://plotly.com/javascript/horizontal-bar-charts/";
const nist="https://www.itl.nist.gov/div898/handbook/";
const examples={
  "multi-line-sync":{
    question:"事件後最先反應的是電壓還是溫度？",
    cases:[["電壓先降","事件後，電壓約在 10.5 秒降到變化幅度的一半，溫度約在 12 秒才達到一半。"],["電壓延後","電壓轉折延至 13 秒。壓力約在 11.5 秒先上升，接著是溫度。"]],
    quiz:"可以直接比較三條線的斜率大小嗎？",answer:"各軌的單位和縱軸範圍不同。共用時間軸適合比較先後，變化速率要分別帶入物理單位。",source:area
  },
  "threshold-band":{
    question:"升溫曲線何時越過示例門檻？",
    cases:[["越過門檻","第 15 秒首次量到高於 130°C 的讀值，第 18 秒達 164°C，高出 34°C。"],["未越過","峰值只有 118°C，與示例門檻仍相差 12°C。這個門檻只用於練習。"]],
    quiz:"可以確定剛好第 15 秒才穿越門檻嗎？",answer:"每秒取樣一次，只能確定第 14 秒到第 15 秒之間出現穿越。",source:area
  },
  drawdown:{
    question:"從高點下跌後，多久才收復？",
    cases:[["回到前高","第 6 日淨值 120，至第 9 日降到 96，回撤 20%。第 14 日重返前高以上。"],["尚未收復","最大回撤仍為 20%，但到第 18 日淨值只有 118，仍低於前高。"]],
    quiz:"從 96 回到 120 也只需上漲 20% 嗎？",answer:"需要上漲 25%。回升以 96 為分母，回撤以 120 為分母。",source:area
  },
  "small-multiples":{
    question:"哪一片的升溫時間特別早？",
    cases:[["同步","六個小圖的快速升溫都出現在 11 分鐘附近，可直接對照曲線轉折。"],["提前","試片 05 在約第 5 分鐘就開始快速上升，其餘試片仍在低溫區。"]],
    quiz:"為什麼每格要用相同軸範圍？",answer:"獨立縮放會讓不同幅度看起來相似。固定時間和溫度範圍，才能橫向比較。",source:"https://matplotlib.org/stable/api/_as_gen/matplotlib.figure.SubFigure.subplots.html"
  },
  "box-plot":{
    question:"是個別厚度異常，還是整批變得分散？",
    cases:[["單點偏高","第 3 批有一片達 68 μm。先看箱體與其他批次的重疊程度，再查單點。"],["整批分散","第 3 批仍有 68 μm 的試片，但箱體明顯拉長，中間一半的波動也增加了。"]],
    quiz:"箱體兩端一定是最大值和最小值嗎？",answer:"箱體兩端是第 25 與 75 百分位。鬚線延伸至 1.5 倍四分位距規則內的最遠樣本。",source:nist+"eda/section3/boxplot.htm"
  },
  histogram:{
    question:"兩群材料混在一起，厚度分布會怎樣？",
    cases:[["單峰","分布集中在 50 μm 附近，直方柱和密度線大致只有一個主峰。"],["雙峰","兩個峰約在 44 與 56 μm，中間反而較少。回查批號或機台，再分組繪製。"]],
    quiz:"兩個峰就能證明混料嗎？",answer:"只能提出線索。組距和密度頻寬也會改變外觀，應與原始數據及來源紀錄交叉核對。",source:nist+"eda/section3/eda33d4.htm"
  },
  "spc-control":{
    question:"某次直徑量測是否超出製程基準？",
    cases:[["界限內","使用既定基準平均 50 mm、標準差 2 mm，這組讀值都落在 44 至 56 mm 內。"],["單點越界","第 21 筆為 57 mm，超出上管制界限 1 mm，應核查該時段的量測與製程條件。"]],
    quiz:"超出管制界限就等於產品不合格嗎？",answer:"管制界限描述製程變異。判定產品是否合格，另須對照產品規格。",source:nist+"toolaids/pff/E-Handbook.pdf#page=1755"
  },
  "percentile-fan":{
    question:"中位數相近時，慢速請求是否增加？",
    cases:[["波動穩定","外帶表示 P10 至 P90。大部分時段的帶寬相近。"],["上尾升高","第 16 小時附近，P90 明顯上升，中位線變化較小。優先檢查慢速請求。"]],
    quiz:"外帶可視為平均值的信賴區間嗎？",answer:"這是每個時段 100 筆觀測的分位範圍，描述請求之間的差異。",source:area
  },
  hbar:{
    question:"缺陷最多的是哪一類？與第二名差多少？",
    cases:[["刮傷集中","刮傷 42 件，凹痕 26 件，兩類相差 16 件。"],["差距縮小","裂紋 24 件，凹痕 21 件，差距只有 3 件。"]],
    quiz:"件數最多就要優先改善嗎？",answer:"還要衡量每種缺陷的嚴重度、修復成本與各自的生產量。",source:bars
  },
  waterfall:{
    question:"哪些項目讓期末金額由增加轉為減少？",
    cases:[["小額退貨","期初 100 萬元，合計淨增 12 萬元，期末為 112 萬元。"],["退貨增加","退貨從 8 萬元增加至 32 萬元，其他項目不變，期末降至 88 萬元。"]],
    quiz:"為何中間柱沒有從零起算？",answer:"浮動柱從上一步的累計值開始，高度表示該項增減。期初和期末才從零起算。",source:"https://plotly.com/javascript/waterfall-charts/"
  },
  pareto:{
    question:"至少要處理幾類缺陷才涵蓋八成？",
    cases:[["集中","前三類累計為 42、68、82 件，第三類讓累積占比首次超過 80%。"],["分散","前四類只有 79 件，加入第五類才達 91 件。"]],
    quiz:"80% 一定由前 20% 的類別造成嗎？",answer:"這是一種常見的集中現象，不是必須成立的比例。要以累積線的實際交點判讀。",source:"https://asq.org/-/media/Images/gift/e1361---Lean-Six-Sigma-for-the-Healthcare-Practice.pdf#page=161"
  },
  bullet:{
    question:"哪一組最接近目標，卻仍未達標？",
    cases:[["大多達標","E 組達 90%，低於自己的 92% 目標 2 個百分點。"],["多組落後","B、C、D、E 都未達標。E 只差 2 個百分點，D 則差 9 個百分點。"]],
    quiz:"實績相同，達標判斷一定相同嗎？",answer:"各組使用自己的目標刻線。第一組案例中，B 與 E 同為 90%，只有 B 達標。",source:"https://plotly.com/javascript/bullet-charts/"
  },
  scatter:{
    question:"一個偏離趨勢的點會怎樣改變擬合？",
    cases:[["原始樣本","逐片核對塗布量與膜厚。虛線為最小平方法擬合，陰影為平均反應的 95% 信賴帶。"],["第 19 片偏高","只將第 19 片的厚度增加 23 μm。比較 R² 的變化並查看殘差欄，再確認原始紀錄。"]],
    quiz:"所有樣本都應落在平均反應的信賴帶內嗎？",answer:"單筆觀測的變異通常大於平均值估計的不確定性。單一新樣本要另看預測區間。",source:nist+"pmd/section5/pmd511.htm"
  },
  heatmap:{
    question:"厚度和重量的線性關係有沒有反轉？",
    cases:[["同向","先看厚度列與重量欄的交會格，係數為正。兩個欄位來自同一組 80 件試片。"],["反向","改變模擬重量與厚度的關係後，交會格轉為負值。對稱的兩格表示同一對變數。"]],
    quiz:"為什麼不能只找最深的格子？",answer:"對角線是變數與自身的相關，固定為 1。比較不同變數要排除對角線，再核對正負號。",source:"https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.pearsonr.html"
  },
  "batch-overlay":{
    question:"本批升溫過程何時偏離歷史範圍？",
    cases:[["接近歷史","對照 12 條歷史軌跡，本批曲線大致沿著歷史中心升溫。"],["中段偏高","第 13 分鐘附近，本批溫度明顯高於歷史最高值。可從表格查出差距。"]],
    quiz:"超過歷史最高值就代表超出規格嗎？",answer:"歷史範圍是這 12 批的觀測結果，規格需要另外定義。",source:area
  },
  "stacked-bar":{
    question:"烘乾用電占比如何隨月份改變？",
    cases:[["緩慢增加","烘乾由 36% 升至 44%，五個月增加 8 個百分點。"],["快速增加","烘乾由 36% 升至 60%，其餘三類合計占比降至 40%。"]],
    quiz:"占比提高就表示耗電量一定增加嗎？",answer:"總用電量也會改變。要比較實際耗電量，還要知道每個月的總 kWh。",source:bars
  },
  treemap:{
    question:"耗電是否集中在單一部門或設備？",
    cases:[["分散","生產部門占一半，其中 A1 單機占全廠 28%。"],["集中","生產部門升到 72%，其中 A1 已占全廠 52%。"]],
    quiz:"A1 的百分比是以部門還是全廠為分母？",answer:"這裡採全廠 1,000 kWh 作分母。若要看部門內占比，要用 A1 除以 A1 加 A2。",source:"https://plotly.com/javascript/treemaps/"
  },
  sankey:{
    question:"初測合格率下降，複驗能挽回多少？",
    cases:[["初測穩定","100 件中 82 件初測合格，18 件進入複驗，其中 12 件通過，最後放行 94 件。"],["複驗增加","初測合格 65 件，複驗挽回 19 件，最後放行 84 件、淘汰 16 件。"]],
    quiz:"能將初測與複驗的流量全部相加當作投入嗎？",answer:"同一件可能先後經過多個節點。檢查單一節點流入與流出是否守恆。",source:"https://plotly.com/javascript/reference/sankey/"
  },
  "compliance-matrix":{
    question:"未通過是單一批次問題，還是同一測項集中發生？",
    cases:[["單批未過","B02 的阻值未過，B06 的容量仍待測。"],["同項集中","前五批的阻值都未過，值得先排查共用量測設備和檢查條件。"]],
    quiz:"待測可以當作通過嗎？",answer:"待測代表尚無判斷依據，統計時要獨立列出，說明通過率的分母。",source:grid
  },
  burndown:{
    question:"專案目前還剩多少工作，距計畫有多遠？",
    cases:[["符合進度","第 11 日計畫剩 21 點，實際剩 20 點，比計畫少 1 點。"],["工作量回升","第 7 日剩餘點數突然增加，到第 11 日仍有 51 點，比計畫多 30 點。"]],
    quiz:"剩餘點數上升代表團隊效率下降嗎？",answer:"也可能是新增範圍或重新估點，需要查變更紀錄。",source:"https://www.atlassian.com/agile/tutorials/burndown-charts"
  },
  gantt:{
    question:"哪些任務已經超過預定完成日？",
    cases:[["如期完成","今天為第 12 日，試製已完成。驗證尚在排程內，完成 33%。"],["試製逾期","試製預計第 11 日結束，目前只完成 60%，應先檢查對驗證的影響。"]],
    quiz:"未達 100% 的任務都算逾期嗎？",answer:"要先對照今日線與任務結束日。報告尚未排到，零進度仍可能正常。",source:"https://www.atlassian.com/agile/project-management/gantt-chart/"
  },
  "calendar-heatmap":{
    question:"告警集中在每週同一天，還是某一整週？",
    cases:[["每週重複","每週三的顏色較深。先查固定週期的維護或排程。"],["單週集中","第 11 週整欄偏深，對應 4 月 13 至 19 日，可回查當週事件。"]],
    quiz:"淺色格就一定代表沒有資料嗎？",answer:"本例每天都有記錄，淺色表示次數少。真實資料應另標缺值，避免與零混淆。",source:grid
  }
};
export default examples;
