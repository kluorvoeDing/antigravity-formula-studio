// 圖版上的案例與配方文字分開，避免把示範結論寫進使用者的分析。
export const plateGroups = [
  ["density", "分布與密度", "哪一批的形狀變了？"],
  ["field", "矩陣與曲面", "變化集中在哪裡？"],
  ["compare", "模型比較", "哪個因素值得優先檢查？"],
];

export const plates = [
  {
    group: "density", type: "ridge", zh: "堆疊山脊密度圖", en: "Ridgeline Density", aka: ["山巒圖","Ridge plot","KDE"],
    what: "沿相同的數值軸排列各批次的平滑密度，觀察分布中心、寬度與峰數。",
    dataShape: "批次、試片編號、厚度（μm），每批 80 筆",
    readTip: "逐排追蹤中位線。雲峰往右移表示厚度增加，峰變寬則要留意批內波動。",
    pitfall: "每批密度面積都歸一化，峰高無法代表樣本總量。",
    when: ["追蹤連續生產批次的厚度漂移"], avoid: ["每批僅兩三筆資料，宜直接畫點"],
    prompt: "按批次順序繪製山脊密度圖，所有批次共用數值軸、核頻寬與密度比例。以細短線標示各批中位數，列明樣本數。",
    accept: "各批採相同量尺與平滑條件，標出中位數。",
    lesson: {
      question: "膜厚是逐批漂移，還是單批混料？",
      cases: [["逐批漂移","從 01 到 07，中心逐步向右移。先查設定值是否隨批次累積偏移。"],["單批雙峰","04 批出現兩個峰，回查試片是否來自不同機台，再看其他批次。"]],
      quiz: "最高的峰就是產量最大的一批嗎？", answer: "不能這樣判讀。這裡每批都是 80 件，厚度越集中，密度峰可能越高。",
      source: "https://seaborn.pydata.org/examples/kde_ridgeplot"
    }
  },
  {
    group: "density", type: "violins", zh: "分組小提琴圖", en: "Grouped Violin Plot", aka: ["Violin","提琴圖"],
    what: "在每個溫度水準下並排三組對稱密度圖，對照分布中心與變異。",
    dataShape: "溫度、配方、剝離強度（N/mm），每格 36 筆",
    readTip: "白點是中位數，深色線是中間一半的範圍。橫向越寬，該高度附近的觀測越集中。",
    pitfall: "密度輪廓會受頻寬影響，輪廓末端可能超出實測極值。",
    when: ["同一實驗條件下比較多種配方"], avoid: ["只有組別平均數，缺少原始分布"],
    prompt: "按實驗水準並排各組小提琴圖，共用反應軸、密度尺度與頻寬，標出中位數和四分位距，圖例順序與排列一致。",
    accept: "各組可核對中位數、四分位距和樣本數。",
    lesson: {
      question: "高溫下哪一種配方的強度最不穩定？",
      cases: [["波動相近","同一溫度下三組的四分位距相近，先比較白點的高度。"],["高溫分散","80°C 的 B 組變得細長，四分位距增大。應回看該組低強度樣本。"]],
      quiz: "細長的輪廓代表樣本少嗎？", answer: "每組都有 36 筆。數值分散在更寬的縱軸範圍，單一位置的密度就會下降。",
      source: "https://seaborn.pydata.org/generated/seaborn.violinplot.html"
    }
  },
  {
    group: "density", type: "joint", zh: "迴歸散點與邊際密度", en: "Joint Regression & Marginals", aka: ["Jointplot","散佈圖","邊際分布"],
    what: "中央散點描述兩變數的關係，上方和右側分別顯示各變數的密度。",
    dataShape: "同一試片的塗布量（g/m²）與厚度（μm）",
    readTip: "先看兩側密度是否有多峰，再看點雲是否沿迴歸線排列。",
    pitfall: "多群資料合併的斜率未必代表任一群內的關係。",
    when: ["同時檢查量測分布和線性趨勢"], avoid: ["兩個變數來自不同試片且無法配對"],
    prompt: "以配對數值繪中央散點與最小平方法直線，上方和右側繪對齊各軸的核密度。列出有效樣本數與 Pearson r，註明單位。",
    accept: "邊際曲線和中央散點取自同一批完整配對。",
    lesson: {
      question: "塗布量增加時，膜厚是否跟著增加？",
      cases: [["同向","迴歸線上升，塗布量高的試片通常較厚。上方與右側可分別查看兩個欄位的分布。"],["弱關聯","上方分布保持不變，散點卻更分散。只看塗布量直方圖無法判斷兩者關係。"]],
      quiz: "為什麼需要中央的點雲？", answer: "兩側密度只描述各自的分布，中央保留每一對觀測的對應關係。",
      source: "https://seaborn.pydata.org/generated/seaborn.jointplot.html"
    }
  },
  {
    group: "field", type: "corr-grid", zh: "Pearson 關係矩陣", en: "Pairs & Pearson Matrix", aka: ["相關矩陣","散點矩陣","Pairplot"],
    what: "對角線顯示各欄分布，下三角呈現配對散點，上三角標出線性相關係數。",
    dataShape: "每列一件試片，四欄為標準化量測值 X1 至 X4",
    readTip: "先在上三角找接近 ±1 的格子，再去對稱位置核對點雲形狀。",
    pitfall: "相關係數接近零仍可能有明顯曲線關係。",
    when: ["初步探索多個連續量測特徵"], avoid: ["拿無序類別代碼直接計算相關"],
    prompt: "以相同完整觀測繪製成對關係矩陣。對角繪直方，下三角繪散點，上三角以零為中點的發散色階呈現 Pearson r，標明欄位名稱。",
    accept: "係數與對稱位置的散點使用相同資料。",
    lesson: {
      question: "相關係數接近零，就看不到規律嗎？",
      cases: [["線性","X1 和 X2 的點雲呈上升斜帶，對應的 r 為正。"],["曲線","X2 隨 X1 形成 U 形，線性相關下降。回到散點才能辨識兩端升高的趨勢。"]],
      quiz: "哪一格可以核對 X1 和 X2 的分布？", answer: "看前兩格對角直方圖。左下散點顯示配對，右上數值只描述線性關聯。",
      source: "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.pearsonr.html"
    }
  },
  {
    group: "field", type: "surface", zh: "三維反應曲面與等高線", en: "Surface & Projected Contours", aka: ["3D","曲面圖","三維曲面"],
    what: "用曲面高度與顏色表示兩因子下的模型反應，將相同反應值投影到水平面。",
    dataShape: "編碼因子 X、Y 與模擬反應 Z，31 × 31 格點",
    readTip: "先看高點數量，再看底面投影。中性淺色代表接近零，兩端顏色對應正負值。",
    pitfall: "視角可能遮住背面的峰，應同時看投影並核對格點表。",
    when: ["理解二維參數搜尋中的局部峰值"], avoid: ["稀疏量測點沒有可用的曲面模型"],
    prompt: "將雙因子模型反應繪成三維曲面，底部附同座標等值線投影。固定各案例的視角、Z 範圍與色軸，區分模型格點和實測資料。",
    accept: "曲面與底面等值線採同一組模型輸出。",
    lesson: {
      question: "從不同起點搜尋，可能得到不同的峰嗎？",
      cases: [["雙峰","底部投影分出兩處正峰，沿坡上升可能停在不同位置。"],["單峰","次峰消失。沿原來次峰附近的格點比較 Z 值，確認高度已下降。"]],
      quiz: "最高的格點就是連續曲面的最優點嗎？", answer: "格點之間仍可能更高。要細化搜尋並實際驗證。",
      source: "https://matplotlib.org/stable/gallery/mplot3d/surface3d_2.html"
    }
  },
  {
    group: "field", type: "radial-map", zh: "週期環形熱圖", en: "Radial Heatmap", aka: ["極座標","環狀熱力圖"],
    what: "以角度表示一天的時段，以不同半徑的環帶表示月份，用色彩標記偏離基準的幅度。",
    dataShape: "月份、整點時段、相對基準的溫差（°C）",
    readTip: "沿同一環看一天，沿同一條半徑看跨月變化。由內至外為一至十二月。",
    pitfall: "外圈面積較大不代表權重較高，各格都代表一個月的一個時段。",
    when: ["檢查日內熱點與季節偏移"], avoid: ["時段間隔不規則而未先分箱"],
    prompt: "繪製以時段為角度、月份為半徑的環形熱圖，標出起點、方向、內外圈次序與溫差色條，固定零值中心，缺值獨立標記。",
    accept: "任一格都能回查月份、時段和帶正負號的數值。",
    lesson: {
      question: "最暖的時段會隨月份移動嗎？",
      cases: [["固定高峰","各圈的暖色帶集中在 14 時附近。"],["逐月延後","暖色帶向外逐步轉向傍晚，最暖時段由 14 時移至約 19 時。"]],
      quiz: "沿同一個角度往外讀，什麼固定不變？", answer: "時段固定，月份改變。比較同一時間的顏色即可追蹤跨月溫差。",
      source: "https://community.plotly.com/t/heatmap-in-polar-coordinates/10258"
    }
  },
  {
    group: "compare", type: "tornado", zh: "參數敏感度龍捲風圖", en: "Tornado Diagram", aka: ["敏感性分析","單因子"],
    what: "一次只改變一個輸入，將低值與高值情境造成的輸出變化排在基準兩側。",
    dataShape: "參數、輸入調低與調高時的輸出相對變化（%）",
    readTip: "看水平跨度最大的參數，再核對兩端變動是否對稱。",
    pitfall: "排名會受所選擾動範圍影響，逐一變動也看不到交互作用。",
    when: ["決定優先校準哪個模型參數"], avoid: ["輸入必須共同變動才能符合物理限制"],
    prompt: "各輸入分別調低和調高同一比例，以基準輸出變動率繪雙向條形圖，依跨度排序，標出兩端數值與零線。避免把輸入方向和輸出正負混淆。",
    accept: "每列標示擾動範圍及輸出變化百分比。",
    lesson: {
      question: "先校準溫度，還是先校準壓力？",
      cases: [["條件一","相同的 ±10% 輸入擾動下，溫度對輸出的影響跨度最大。"],["條件二","換了基準工況後，壓力成為最敏感的參數。"]],
      quiz: "可以由圖推論兩個因子一起調高的結果嗎？", answer: "這裡只改變單一因子。若有交互作用，不能直接相加。",
      source: "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=935437"
    }
  },
  {
    group: "compare", type: "confusion", zh: "分類混淆矩陣", en: "Confusion Matrix", aka: ["分類錯誤","召回率"],
    what: "每列固定真實類別，查看模型把這些樣本分到各預測類別的比例。",
    dataShape: "實際類別、預測類別與件數，每個真實類別各 100 件",
    readTip: "每列加總為 100%。對角線看各類召回率，其他格子找最常混淆的方向。",
    pitfall: "按列正規化的對角值是召回率，不能直接當作精確率。",
    when: ["比較多類別瑕疵檢測的錯判方向"], avoid: ["只有總準確率而缺少各類預測紀錄"],
    prompt: "以真實類別為列、預測類別為欄，逐列正規化呈現混淆矩陣。每格標示比例，附樣本數及 0 至 100% 的連續色條。",
    accept: "有觀測的每列百分比合計為 100%。",
    lesson: {
      question: "刮傷最容易被判成哪一類？",
      cases: [["一般光源","100 件刮傷中有 7 件誤判成裂紋，85 件正確辨識。"],["弱光","有 31 件刮傷被判成裂紋。優先回看這組誤判影像。"]],
      quiz: "對角線的 85% 代表什麼？", answer: "在一般光源下，實際為刮傷的 100 件裡，模型找出其中 85 件。",
      source: "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.confusion_matrix.html"
    }
  },
  {
    group: "compare", type: "radar", zh: "歸一化多指標雷達圖", en: "Normalized Radar", aka: ["蛛網圖","Radar Chart"],
    what: "將多項指標轉換為同方向的分數，沿固定輻射軸對照不同方案的強項和弱項。",
    dataShape: "方案、指標、0 到 1 分數，越高越好",
    readTip: "在同一條軸上比距離，找出不同方案之間落差最大的指標。",
    pitfall: "調換軸順序會改變多邊形面積，面積不適合當作總分。",
    when: ["少數方案的多項性能折衷"], avoid: ["需要精準比較許多方案的細微差距"],
    prompt: "繪製六軸雷達圖，所有指標統一轉為越高越好的 0 到 1 分數。固定軸序，標出分數刻度，以細線與半透明填色疊加不同方案。",
    accept: "原始指標的正負方向與轉換方式可追溯。",
    lesson: {
      question: "方案 A 的速度優勢是否犧牲了精度？",
      cases: [["均衡","A 的精度與速度皆高於 B。沿兩條軸分別比較端點。"],["追求速度","A 的速度分數升到 0.98，精度卻降至 0.61，低於 B。"]],
      quiz: "多邊形面積較大就應該選它嗎？", answer: "先訂定不可妥協的最低分數，再按用途設定權重。面積會隨軸排列而改變。",
      source: "https://matplotlib.org/stable/gallery/specialty_plots/radar_chart.html"
    }
  },
];
