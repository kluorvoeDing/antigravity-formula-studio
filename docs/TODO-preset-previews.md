# 驗收紀錄｜補齊五個主題的配方卡示意圖

**2026-12-25 盤點，基準為 main 的 3d30e5b。** 32 張配方卡中，5 張已有成品截圖，27 張缺圖。

**53ae4e4 已完成 32/32。** 新增 27 張標為「放大示意圖」。網頁與儀表板採 Chrome 渲染的版面示例，影像採生成素材及排版，影片為靜態分鏡，未執行 Google Flow 或製作完整影片。原本 5 張保留「放大 AI 成品」。本機 Chrome 在 2400px、390px 逐一驗證 32 張縮圖、放大、關閉、套用提示及頁面寬度。

## 要處理的位置

五個主題的「步驟 0 → 從現成配方開始」。保留現有共用三欄、滿版寬度、卡片文字、套用動作、放大功能和既有 5 張成品圖。儀表板步驟 3 的 43 張科研圖表不在這次範圍內。

[起點元件](../js/ui/catalog-start.js) 原先會把有 `preset.result` 的卡片排到前面，且只有這些卡片才建立圖片。其餘卡片在 [共用樣式](../css/app.css) 的同列等高排列下出現大片空白。已實測正式站既有 5 張均能解碼。單改卡片高度或延遲載入無法補齊內容。

| 主題（正式站） | 總數 | 原有 | 本次新增 |
|---|---:|---:|---:|
| [網頁生成](https://antigravity-formula-studio.vercel.app/#web/start) | 16 | 3 | 13 |
| [儀表板](https://antigravity-formula-studio.vercel.app/#dashboard/start) | 5 | 1 | 4 |
| [動態影片](https://antigravity-formula-studio.vercel.app/#video/start) | 4 | 1 | 3 |
| [圖片生成](https://antigravity-formula-studio.vercel.app/#image/start) | 4 | 0 | 4 |
| [Flow 影片](https://antigravity-formula-studio.vercel.app/#flow/start) | 3 | 0 | 3 |

## 製作圖片與設定配方

1. 先對照 [專案交接文件](HANDOFF.md) 與各主題的配方定義。用配方 ID 找到對應的 `picks` 與 `what`。例如在專案根目錄執行 `node scripts/assemble.mjs web --preset portfolio` 可檢查提示詞。下方描述是構圖參考，替代文字須按最終成品撰寫。
2. 沿用現有實測成品慣例。網頁與儀表板取有代表性的實際頁面，影片取可讀的代表幀，圖片取成品。直式或方形成品可用留邊構圖保留主體，避免拉伸。每張使用對應配方的內容，勿重複套用通用圖。若只能產出示意稿，明確區分來源，勿把示意稿標為「AI 成品」。如有尚缺的實測素材，照實留待辦。
3. 將 **768 × 480 WebP** 放進 [assets/results/](../assets/results/)，檔名照下方清單。同時在對應的 `presets.js` 物件加入 `result`，值為 **10–60 字的繁中圖片替代文字**，不要填檔名。只新增檔案不會顯示圖片。沿用本機靜態資源，不加入遠端依賴。
4. 按 ID 核對圖、標題和放大視窗。補圖後排序可能改變，尤其儀表板原先排第一的「高階經營與財務總覽」在資料檔中排最後。不要用卡片位置配圖。保留使用者已選配方，避免變更提示詞內容。

## 逐張清單

下方檔名均相對於 `assets/results/`。勾選條件為圖檔、替代文字、縮圖與放大檢查均已完成。

### 網頁生成（已補 13 張）

[編輯配方定義](../data/web/presets.js)。保留既有[SaaS 產品落地頁](../assets/results/web-saas-landing.webp)、[線上小工具](../assets/results/web-web-tool.webp)、[在地店家](../assets/results/web-local-business.webp)。

- [x] **個人作品集** · `web-portfolio.webp` — 以作品大圖為主角的個人網站，風格大膽、動態明顯。
- [x] **文件網站** · `web-docs.webp` — 三欄式的說明文件：章節目錄、文章、本頁索引，安靜好讀。
- [x] **個人部落格** · `web-blog.webp` — 以長文閱讀為主的部落格：大字標題、文章列表、訂閱，排版像一本書。
- [x] **電商商品頁** · `web-ecommerce-product.webp` — 單一商品的銷售頁：商品大圖、賣點、評價、常見問題，手機上有固定的購買按鈕。
- [x] **資料儀表板** · `web-dashboard.webp` — 側欄加主畫面的後台：關鍵數字、趨勢圖、可排序的明細表，資訊密集但好掃讀。
- [x] **活動報名頁** · `web-event.webp` — 一場活動的專屬頁：首屏就有日期地點與報名鈕，其後是議程、講者、地圖。
- [x] **社群連結頁** · `web-link-in-bio.webp` — 從社群點進來的手機單欄頁：頭像、一句介紹、一排大按鈕連結。
- [x] **企業形象網站** · `web-company.webp` — 公司的門面：清楚的定位、成果數字、案例、團隊與聯絡表單，風格穩重。
- [x] **上線前等候頁** · `web-waitlist.webp` — 產品上線前收 Email 的單頁：一句標題、一個欄位，深色黑白、字很大。
- [x] **雙層圓角雙欄工具台** · `web-spatial-workbench.webp` — 左側設定牆配右側固定輸出欄，Double-Bezel 質感配彈簧展開與滑動膠囊。
- [x] **實體硬體感互動控台** · `web-tactile-console.webp` — 霧面鋁質底色配實體機械按鍵與訊號橘指示燈，全鍵盤即時回饋。
- [x] **極光發表與捲動敘事頁** · `web-scrolly-feature.webp` — 深色克制極光背景配堆疊抽換卡組、CSS 捲動驅動與游標聚光邊框。
- [x] **溫潤紙本雙欄知識庫** · `web-knowledge-reader.webp` — 主從雙欄檢視清單配溫潤象牙紙底與襯線標題，專為長時閱讀設計。

### 儀表板（已補 4 張）

[編輯配方定義](../data/dashboard/presets.js)。保留既有[高階經營與財務總覽](../assets/results/dashboard-executive-kpi.webp)。

- [x] **電池安全性濫用測試分析** · `dashboard-battery-abuse-test.webp` — 兼顧單次試驗三通道（溫／壓／電）同步曲線、熱失控門檻與多批次盒鬚／合規矩陣。
- [x] **個人投資與資產回撤追蹤** · `dashboard-portfolio-quant.webp` — 掌握累計報酬、水下回撤深度、增減瀑布拆解、持倉樹狀與長期行為行事曆。
- [x] **即時系統與 AI 代理戰情室** · `dashboard-ai-telemetry-warroom.webp` — 2:1 主圖配告警事件流，監控 P50/P95/P99 延遲扇形帶、心跳新鮮度與錯誤率脈衝。
- [x] **專案進度與團隊產能排程** · `dashboard-project-capacity.webp` — 非對稱網格並排燃盡曲線、關鍵里程碑甘特圖、目標子彈卡與瓶頸排行。

### 動態影片（已補 3 張）

[編輯配方定義](../data/video/presets.js)。保留既有[產品預告片](../assets/results/video-product-teaser.webp)。

- [x] **直式動態文字短片** · `video-kinetic-social.webp` — 15 秒直式：一句一句對拍跳出的大字，無聲也看得懂。
- [x] **數據動畫** · `video-data-story.webp` — 60 秒橫式：從問題到數字到結論，圖表一步步長出來，配旁白稿。
- [x] **插畫有聲故事** · `video-illustrated-story.webp` — 60 秒橫式：分幕插畫加慢速視差推移，配旁白與字幕，適合有聲書片段。

### 圖片生成（已補 4 張）

[編輯配方定義](../data/image/presets.js)。

- [x] **商品棚拍照** · `image-product-photo.webp` — 方形商品照：單一商品、乾淨背景、窗邊柔光，一側留白可放文字。
- [x] **孔版印刷海報** · `image-risograph-poster.webp` — 直式海報：孔版印刷質感、互補撞色，標題逐字照抄放在留白處。
- [x] **底片人像** · `image-film-portrait.webp` — 直式人像：底片顆粒、黃金時刻逆光、85mm 柔焦背景，不放任何文字。
- [x] **四格分鏡** · `image-comic-grid.webp` — 一張圖裡的 2×2 四格動畫風分鏡，同一個原創角色、粉彩配色。

### Flow 影片（已補 3 張）

[編輯配方定義](../data/flow/presets.js)。

- [x] **電影感短片** · `flow-cinematic-short.webp` — 橫式三個鏡頭：中景、緩慢推軌、底片質感與黃金時刻光線，配環境音。
- [x] **直式手持短片** · `flow-vertical-social.webp` — 9:16 直式：特寫、手持鏡頭、紀錄片質感與陰天柔光，適合社群短影音。
- [x] **角色一致的動畫** · `flow-consistent-character.webp` — 用參考素材固定角色：3D 動畫、跟拍鏡頭，角色會開口說話並有配樂。

## 接手及中途核對

在專案根目錄執行以下唯讀指令。它會從目前的配方定義重新列出缺圖或缺替代文字的項目，適合分批接手。交接時已有的 5 張 WebP 均實測為 768 × 480。指令只查檔案及欄位，圖像內容、尺寸和放大操作仍須另外驗收。

```sh
node --input-type=module <<'JS'
import registry from "./data/registry.js";
import { existsSync } from "node:fs";
for (const [id, load] of Object.entries(registry)) {
  const { presets } = (await load()).default;
  const pending = presets.filter(p => !p.result?.trim() ||
    !existsSync(`assets/results/${id}-${p.id}.webp`));
  console.log(id, presets.length - pending.length, "/", presets.length, pending.map(p => p.id));
}
JS
```

## 完成驗收

- [x] 修補 [資料檢查](../scripts/validate.mjs) 與 [瀏覽器測試](../tests/browser/app.test.mjs) 的漏檢。原本前者只檢查有 `result` 的配方，後者也先以 `filter(p => p.result)` 計算預期數。現以各主題的全部配方為分母，漏一張就能被偵測。
- [x] 依主題逐一驗證卡片總數、每張恰有一張相符的圖、非空替代文字、檔案可解碼且原始尺寸為 768 × 480。此版目標為 **32/32**，既有 5 張不退化。
- [x] 在專案根目錄執行下列檢查，確認全部通過。用 `npm run serve` 在本機開啟五個起點頁，按使用者截圖的 2400px 寬度及手機 390px 檢查首列與末列。逐一點開大圖、關閉、套用配方，確認無缺圖、錯圖、變形、遮擋或水平溢出。
- [x] 更新清單及交接進度，註明實際完成數、測試、未驗事項。若接手任務包含上線，按 [Git 與部署](HANDOFF.md#git-與部署) 執行一次並回查五個正式站頁面。GitHub 推送 main 已連動 Vercel，勿重複部署。

```sh
npm run validate
npm test
npm run test:browser
```
