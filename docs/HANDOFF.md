# 交接文件

給接手這個專案的人或 AI。讀完這份與 `docs/AUTHORING.md` 就能繼續做，不需要回頭翻對話紀錄。

最後更新：2026-12-25。更新這份文件時請同步改這一行與「目前進度」。

**下一位 agent 請先看 [補齊配方卡示意圖的交接待辦](TODO-preset-previews.md)**。五個主題的起點頁共 32 張卡，保留既有 5 張，逐項補齊另外 27 張。

## 這個專案是什麼

「配方圖鑑」：一個純靜態網站，讓使用者一步一步挑選模組，組出一份**任何 AI 都看得懂**的完整提示詞。每個模組同時是一張教學卡，教一個名詞。

使用者的動機（做決定時以此為準）：

1. 自己缺乏提示詞要點與靈感，想靠模組化補足。
2. 想藉此學會網頁技術的名詞與應用場景。
3. 想穩定產出自己的樣式與版型（所以有「個人風格」功能）。

使用者已確認的決定：

- 四個主題的優先順序：**網頁生成 > 動態影片 > ChatGPT 圖片生成 > Google Flow 影片生成**。
- 提示詞必須貼到 ChatGPT 網頁版、Codex、Claude Code、Antigravity 都能用。不輸出代號，不提任何 AI 產品名稱。
- 網頁主題只做「整站一次生成」，不做單一區塊追加。
- 操作流程是「步驟式圖鑑」：左欄步驟、中欄教學卡、右欄配方與提示詞。
- 外觀是「色票型錄」：每個步驟一個高飽和純色、黑字、2px 黑框、標題字很大很重。使用者明確討厭 Bento、膠囊分頁、藍紫漸層、點陣背景這類「AI 罐頭」外觀。
- 教學卡的內容份量（預覽、中英名詞、是什麼、何時用、何時別用）使用者說「剛好」，照現在的寫法即可。
- 所有給使用者看的文字用**繁體中文（台灣用語）、全形標點**。

## 硬性限制

- **零建置、零 npm 相依**。專案放在 iCloud Drive，不能有 `node_modules`。不要加 `build` script，也不要建立 `public/` 目錄（會改變 Vercel 的輸出判定）。
- **`js/` 內禁用 `innerHTML`、`outerHTML`、`insertAdjacentHTML`、`document.write`**。所有 DOM 都經 `js/ui/dom.js` 的 `h()` 建立。`validate.mjs` 會掃描。
- `index.html` 有嚴格的 CSP（`script-src 'self'`，樣式不允許行內 `style` 屬性）。動態樣式只能用 `el.style.setProperty`（`h()` 的 `style` 參數就是這樣做）。
- 資料檔是純資料：不含函式、不 import、字串不含 HTML。
- `showreel.html`、`render_video.mjs`、`generate_audio.py` 是另一條影片產製線，**不要動**。
- iCloud 可能產生衝突副本（檔名像 `xxx 2.js`）。一個檔同一時間只給一個代理寫。

## 怎麼跑

```bash
python3 -m http.server 4173        # 本機預覽，開 http://localhost:4173
node scripts/validate.mjs          # 資料與原始碼檢查，必須「檢查通過」
node --test "tests/*.test.mjs"     # 全部要過
npm run test:browser               # 真的開 Chrome 跑流程（零相依；可用 CHROME_PATH 指定路徑）
node scripts/assemble.mjs web --preset saas-landing --name "Tidepool"   # 印出提示詞
UPDATE_GOLDEN=1 node --test "tests/*.test.mjs"   # 模組或範本改動後更新 golden
```

本機預覽的坑：`python3 -m http.server` 不送快取標頭，瀏覽器會用舊的 CSS／JS。改完檔案要強制重新載入（或在主控台對改過的檔案 `fetch(url, { cache: "reload" })` 再 `location.reload()`）。

## Git 與部署

- `redesign` 已於 2026-11-16 合併回 `main`（快轉），兩者一致。之後直接在 `main` 開新分支工作即可。舊版保留在標籤 `v2.5`。
- **正式站跟隨 `main`**。本次交接的網站基準為 `3d30e5b`（2026-12-25，已調整超寬螢幕版面）。[開啟正式站](https://antigravity-formula-studio.vercel.app/)
- GitHub **已連動** Vercel（2026-12-18 確認）：推送到 `main` 就會自動部署正式站，不要再另外執行 `vercel deploy --prod`，否則會重複部署。
- **預設自動合併與部署正式站（2026-11-29 起使用者已核准）**：只要 `node scripts/validate.mjs`、`npm test` 與無頭瀏覽器實機視覺檢查全部通過（0 錯誤），預設直接快轉合併回 `main`、推送至 GitHub（`git push origin main`）（推送後 Vercel 自動上線），再做線上健康檢查，不需另行詢問。僅在驗證失敗、合併衝突、破壞性改動或使用者該次明確指示「先不要部署」時停下來回報。
- 退回舊版：`git checkout v2.5` 後 `vercel deploy --prod`，或在 Vercel 後台把上一個正式部署重新 promote。
- 部署後檢查：`/.env.local`、`/output/…`、`/scripts/…`、`/tests/…`、`/docs/…` 都應回 404（由 `.vercelignore` 控制）。
- commit 訊息用英文、祈使句，結尾加上當下模型的 `Co-Authored-By` 行。

## 架構

```
index.html              外殼：頁首、三欄容器、CSP
css/tokens.css          設計變數；[data-hue="0…9"] 是十個步驟的顏色
css/app.css             站台樣式
css/preview.css         預覽基元（.pv-*）；刻意中性，不跟站台外觀
data/schema.js          常數：TAGS、WIRE_PRIMS、PREVIEW_FONTS、MOTION_NAMES、LIMITS、BANNED、VAGUE
data/facets.js          面向（陰影、圓角、漸層、深淺色）與可用的值
data/registry.js        主題的動態載入表（web、dashboard、video、image、flow）
data/styles.js          內建的個人風格
data/web/index.js       步驟、類別順序
data/web/NN-<類別>.js   每類一檔
data/web/presets.js     現成配方
data/web/template.js    提示詞範本（段落結構與固定文字）
js/engine/domain.js     索引與配方基本操作
js/engine/select.js     toggle / reorder / applyPreset / sanitize
js/engine/check.js      必填、衝突、相依、能力
js/engine/assemble.js   配方 → 提示詞（回傳 text 與逐行的 moduleId）
js/preview/             wire.js（線框）、kinds.js（其餘八種）、index.js（分派）
js/ui/                  dom.js、steps.js、catalog.js、recipe.js、style-editor.js、toast.js
js/store.js, state.js   狀態容器與操作
js/persist.js           localStorage（key: ag_formula_hub_v4）、清理、v3 遷移、網址片段
js/main.js              啟動
scripts/validate.mjs    檢查；scripts/assemble.mjs 命令列組裝
tests/                  fixture.mjs 是測試用小主題；golden/ 是每個配方的提示詞快照；browser/ 是瀏覽器測試
```

資料流：使用者操作 → `state.js` 的 action → `engine` 純函式算出新配方 → `store.set` → 各個 view 訂閱後重繪。`catalog.js` 在配方變動時只修補卡片的選取狀態，換步驟才整個重繪，這樣焦點不會跑掉。

提示詞的每個模組輸出一行 `中文名（English）：指示句`。範本零件的種類見 `js/engine/assemble.js` 的 `renderPart`：`text`、`unclear`、`brief`、`freetext`、`fixed`、`modules`、`style`、`style-avoid`、`accept`。

## 目前進度

| 階段 | 狀態 |
|---|---|
| P0 資料契約、引擎、測試 | 完成 |
| P1 外觀方向 | 完成（使用者選 B 色票型錄） |
| P2 三欄介面、個人風格、保存、種子模組 | 完成，已上線 |
| P3 網頁資料庫擴充到 200+ | 完成（240 個模組、12 個配方）；剩餘的小議題見下 |
| P4 學習功能 | 完成（2026-11-17） |
| P5 其他三個主題 | 種子版完成（2026-11-17）：影片 54、圖片 49、Flow 43 個模組 |
| P6 邏輯修補與結構整理 | 完成（2026-11-27，合併回 `main` `64d6e4d` 並上線） |
| P7 網頁靈感引擎與即時合成預覽 | 完成（2026-11-27，合併回 `main` `4ab09c8` 並上線） |
| P8 整頁積木預覽、HTML 骨架匯出與 CSS 原理展開 | 完成（2026-11-27，合併回 `main` `5069ea6` 並上線） |
| P9 介面精簡、可摺疊卡片、風格擴充與具體配色選擇 | 完成（2026-11-27，合併回 `main` `5afd7f4` 並上線） |
| P10 預覽點擊摺疊、卡片高度排序對齊、沙盒與匯出完整對應與一鍵解衝突 | 完成（2026-11-27，合併回 `main` `03c9f1d` 並上線） |
| P11 Phase A 獨立頂層主題「儀表板」完整圖鑑與 SVG 圖表知識庫 | 完成（2026-11-29，合併回 `main` `bd958fa` 並上線） |
| P11 Phase B 儀表板專屬互動沙盒與可拖放本機 CSV 單檔 HTML 匯出 | 完成（2026-11-29，合併回 `main` `07c0758` 並上線） |
| P12 換版型輪換防重複、全版型骨架視覺差異補齊與門檻語意修正 | 完成（2026-11-29，分支 `p12-layout-parity-polish`） |
| 12/1 增補：任務板與步驟工作台、兩期比較與聚焦檢視、儀表板動態類別 | 完成（2026-12-01，`ab3c7af`、`e3b4e8c`、`e0b1ba5`） |
| P13 提示詞實測、精簡版、自動化瀏覽器測試與拆檔 | 完成（2026-12-18，分支 `p13-quality`） |
| 12/25 起點頁配方卡示意圖 | 已盤點，待補 27 張。[逐張檔名、製作與驗收清單](TODO-preset-previews.md) |

網頁主題目前的模組數請以 `node scripts/validate.mjs` 的輸出為準。完整的目標清單在 `docs/web-module-roster.md`，清單上標 ✅ 的已寫完。

## P3 收尾（2026-11-17 完成）

做了什麼：

- **逐類通讀**：14 類全部模組由 6 個 Sonnet 子代理逐一讀過、主代理抽查差異，約 90 處修正。重點是拿掉「替別的類別做決定」的句子（陰影、圓角、行寬、字級、動畫時長）、核對 ARIA 與 APG 鍵盤操作、框架與 Tailwind v4 的寫法、WCAG 與 Core Web Vitals 數值，以及把 `avoid` 改成真實的取捨情境。
- **跨類矛盾**：用 `scripts/assemble.mjs` 讀過 event、dashboard、saas-landing 三份完整提示詞。修了範本「虛構數字」與「禁止捏造」的矛盾（改為客戶、見證、成果數字一律標「示意」）、定價表寫死月繳年繳、緊湊密集指定字級、響應式要求所有目標 44px。
- **`sets`**：新增 `border`（none / hairline / thick）與 `glass`（limited / used）兩個面向；標註的模組從 20 個增加到 30 個（風格 18 個全標完、形狀、禁令）。`no-default-shadows` 刻意不標：它只禁擴散淡陰影，不禁硬陰影，現有面向表達不了。
- **`conflicts`**：`scroll-reveal` ↔ `no-fade-in-everything`、`theme-toggle` ↔ `light-only`／`dark-only`、`hero-centered` ↔ `no-generic-hero`。
- **跨類別 `related`**：加了 271 條（雙向，每個模組最多 5 條）。
- **配方**：3 → 12 個，每種網站類型一個，皆無面向衝突、不超過 35 個模組，golden 快照 12 份。12 份完整提示詞都從頭讀過一遍，挑選彼此打架的地方已換掉。
- **新模組** `web.section.link-list`（連結按鈕清單）：連結集合頁的核心內容原本沒有區塊可以表達。
- **範本**：優先順序條款加入「網站類型」（排在禁止事項之後、視覺風格之前），讓網站類型的要求能蓋過個別區塊的細節。
- **預覽**：新增 `progress`、`badge`、`toggle` 三個線框基元，進度條、徽章、開關三個元件改用它們。

子代理回報但**刻意沒處理**的議題（之後可再決定）：

1. `web.color.high-contrast` 在單選組 `mode` 裡，但它其實是「疊加」用的，選了會擠掉淺色／深色設定。要改組需要動 `groups`，會影響使用者存檔。
2. `web.section.gallery-grid`、`faq-accordion`、`feature-tabs` 自帶互動行為，和元件類的 `lightbox`、`accordion`、`tabs` 重複（不矛盾，只是重複）。
3. `web.anti-slop.no-uniform-cards` 限制「全頁最多一個等寬卡片網格」，同時選多個卡片區塊時會靠範本的優先順序條款取捨，沒有加 `conflicts`。
4. `web.component.sticky-cta` 與 `back-to-top` 同選時在手機上可能疊住；`alert-banner` 與 `announcement-bar` 同選時頂端兩條橫幅。
5. `web.tech.css-modules` 的 `requires` 包含 sveltekit，但 Svelte 慣用元件內建 scoped style。
6. `web.media.product-screenshot` 與 `device-mockups` 同選時會要求兩種外框。
7. 頁面區塊規定至少選 3 個，但儀表板這類應用型網站其實不需要行銷區塊。dashboard 配方目前用「數字成果列、時間軸（當作最近活動）、極簡頁尾」湊滿 3 個，是妥協。可考慮依網站類型放寬下限，但要動引擎的選擇規則。

其他項目：

- 禁令類上限是 8 個、現有 14 個可選；品質類上限 10。可視使用情況調整。
- 動態預覽「滑鼠移上去才播放」仍沒有逐一看過。

## 之後要再新增模組時

1. 開 `docs/web-module-roster.md`，挑一個還有未完成項目的類別。
2. 先讀 `docs/AUTHORING.md` 與該類別檔案裡已有的模組，照同樣的品質寫。
3. 把新模組加進 `data/web/NN-<類別>.js`。**既有模組的 `id` 不要改**（使用者的存檔與配方會參照）。
4. `node scripts/validate.mjs data/web/NN-<類別>.js` 到零錯誤，再跑一次不帶參數的完整檢查。
5. 在清單上把完成的項目標 ✅，commit（一個類別一個 commit）。
6. 全部類別寫完後：補跨檔的 `related`、把配方擴充到 8–12 個、跑 `UPDATE_GOLDEN=1` 更新快照。

內容品質的教訓（已寫進 `AUTHORING.md`，但值得再說一次）：

- **模組不要替別的類別做決定。** 實際發生過的矛盾：版型模組寫「內容區最大寬度 720px」卻和三欄卡片區塊衝突；截圖模組順手寫「加一層陰影」卻和「全站不用陰影」衝突；動態強度寫「所有過渡 250 毫秒內」卻和 500 毫秒的捲動淡入衝突。寫完一批後，請用 `scripts/assemble.mjs` 印出一份完整提示詞從頭讀一遍，找這種互相打架的句子。
- `en` 必須是真實存在、搜尋得到的業界術語。這是使用者學名詞的依據。
- `when` 與 `avoid` 要是能拿來做判斷的具體情境，不同模組不要套同一個句型。`avoid` 不可以只是 `when` 的反面。
- `what` 描述畫面上看得到什麼，不要用空泛形容詞。
- `prompt` 盡量量化，並交代窄螢幕時怎麼變。

`12-quality.js` 裡 `a11y-basics` 與 `semantic-html` 的 `avoid` 目前寫得很弱（「沒有不適用的情況」），擴充時請一併改寫。

若要平行交給子代理：一個子代理只寫一個檔；把 `docs/AUTHORING.md`、該檔現有內容、清單上該類的項目交給它；要求它回報前自己跑 validate。主代理收回後要抽查內容，不能只看 validate 通過。

需要新的預覽能力時：

- 新的線框基元：加進 `data/schema.js` 的 `WIRE_PRIMS`、`js/preview/wire.js` 的 `PRIMS`、`css/preview.css`。
- 新的動態預覽：加進 `MOTION_NAMES`、`js/preview/kinds.js` 的 `renderMotion`、`css/preview.css` 的 keyframes。動畫預設暫停，滑鼠移到卡片上才播放。
- 玻璃擬態這類靠變數分不出來的風格，可以在 `renderSpecimen` 用 `effect` 加一個具名效果。

## 提示詞互相矛盾：怎麼處理（不靠 AI）

使用者問過要不要串 AI API 來「優化」提示詞以消除矛盾。結論是不需要，改用三層確定性的做法：

1. **源頭**：模組不替別的類別做決定（見上方「內容品質的教訓」與 `AUTHORING.md`）。
2. **面向檢查**（`data/facets.js`、`js/engine/check.js`）：模組用 `sets` 宣告自己對整站面向的要求（目前有 `shadow`、`radius`、`gradient`、`theme`）。兩個已選模組對同一面向要求不同時，右欄會出現紅色提醒，點了跳到該步驟。被個人風格接管的類別不參與。`validate.mjs` 會檢查 `sets` 的鍵與值，配方（presets）若有面向衝突也會報錯。
3. **優先順序條款**（`data/web/template.js` 的「任務」段落）：提示詞明講牴觸時誰優先，並要求把取捨列入「我的假設」。收到提示詞的本來就是 AI，由它在執行時依規則取捨，不需要另一個 AI 先改寫。

**狀態**：視覺風格 18 個已全部標註；面向目前有 `shadow`、`radius`、`gradient`、`theme`、`border`、`glass`（見上方「P3 收尾」）。日後新增模組時，只有 `prompt` 明確規定該面向才標；需要新的面向就加進 `data/facets.js`。

若日後仍想提供「AI 潤稿」：做成選用功能，使用者自己貼金鑰、只存在瀏覽器本機；CSP 的 `connect-src` 要加上該 API 的網域。不要讓它成為產生提示詞的必要步驟。

## P4：學習功能（依建議順序）

1. ~~全站搜尋~~：**已完成**（`js/search.js`、頁首搜尋框、快速鍵 `/` 與 Esc）。
2. ~~相關名詞與別名~~：**已完成**（卡片顯示「又稱」與「相關」，點相關名詞會跳到該模組，由 `main.js` 的 `openModule` 處理）。
3. ~~點提示詞的行跳回模組~~：**已完成**。點提示詞中由模組產生的行會跳到該卡片（`recipe.js` 的 `is-linked` 行）；鍵盤使用者改由右欄「已選模組」的名稱按鈕跳轉，兩者都走 `main.js` 的 `openModule`。
4. ~~匯入匯出 JSON~~：**已完成**。右欄頂端「匯出／匯入」。檔案格式是 `snapshot()` 加上 `kind: "prompt-field-guide"`；匯入經 `persist.js` 的 `importData()`（內部用 `sanitize()`、`sanitizeStyle()`），同 id 的自訂風格以匯入為準，檔案上限 1 MB。
5. ~~分享連結~~：**已完成**。右欄「分享連結」複製 `?r=<模組 id 以逗號串接，省略 web. 前綴>#web/start`。載入時 `decodeShare()` 經 `sanitize()`，只取代選取（簡述、個人風格保留），有既有選取時先確認，套用後清掉網址參數。
6. ~~靈感骰子~~：**已完成**。起點頁「擲一次」。`js/engine/random.js`：Fisher–Yates 洗牌、逐組依規則挑選、用 `toggle()` 避開衝突，`check()` 有任何待處理事項就重擲（最多 40 次）。測試以固定種子擲 200 次真實資料，全部沒有待處理事項。
7. ~~深色模式~~：**已完成**。`tokens.css` 的深色變數（`data-theme` 或跟隨系統），`js/theme-init.js` 在繪製前套用避免閃爍，頁首「深色模式」按鈕切換並記在 `ag_theme`。色塊上的字用 `--on-hue`，永遠是深色；預覽線框維持淺色。
8. ~~行動版改良~~：**已完成**。寬度 ≤ 820px 時底部固定一條配方列（展開／複製），右欄變成底部抽屜（`js/ui/drawer.js`），收合時加 `inert`，Esc 關閉並把焦點還給按鈕。

## P5：其他三個主題（種子版完成，2026-11-17）

三個主題都搬進新架構，規模刻意控制在「種子版」，讓使用者先試用再決定要不要加深。**加深任何一個主題前，先和使用者討論範圍**（計畫約定）。

| 主題 | 模組 | 配方 | 範本形式 | 撰寫規範 | 模組清單 |
|---|---|---|---|---|---|
| 動態影片 `video` | 54 | 4 | 開發任務（同網頁）；預設單檔 HTML 動畫，MP4 匯出是進階選項（使用者已確認） | `docs/AUTHORING-video.md` | `docs/video-module-roster.md` |
| 圖片生成 `image` | 49 | 4 | 分行標籤，同標籤的短語用「；」合成一行 | `docs/AUTHORING-image.md` | `docs/image-module-roster.md` |
| Flow 影片 `flow` | 43 | 3 | 中文設定段＋每個鏡頭一段英文 | `docs/AUTHORING-flow.md` | `docs/flow-module-roster.md` |

架構（`0d60419` 起）：

- **切換主題**：`main.js` 依網址片段 `#<主題>/<步驟>` 決定主題；換主題時先立即存檔再重新載入。`persist.js` 的 `otherRecipes` 保留其他主題的配方（有測試）。
- **主題設定**：`data/<主題>/index.js` 的 `brief`（起點頁的欄位標籤、是否顯示「先問我」）、`personalStyle`（只有網頁為 true；個人風格的接管只在這個旗標為 true 時作用）、`limits`（覆寫 prompt／promptEn 的長度限制）。
- **新範本零件**（`assemble.js`）：`merged`（同標籤合成一行，可帶簡述欄位並加引號）、`shots`（每個鏡頭一段，順序 `before` 模組 → `lead` 欄位 → 鏡頭描述 → `fields` 欄位 → `categories` 模組）、`modules` 的 `lang: "zh"`（英文範本裡輸出中文說明）。範本 `lang: "en"` 時模組改用 `promptEn`；validate 依零件判斷哪些類別要 `promptEn`、哪些要 `prompt`。
- **新預覽** `frame`：畫面比例＋景別＋主體位置（靜態），合法值在 `schema.js` 的 `FRAME`。
- 圖片與 Flow 的寫法依據兩份官方文件查證（2026-11）：圖片官方建議用「主體／細節／限制」的標籤分段、畫面文字放引號、負面描述有效；Flow 的預設模型是 Omni Flash 1.2、Veo 的 Extend 已退役、官方公式「運鏡＋主體＋動作＋場景＋風格」、負面提示不寫 no。**Flow 改版很快，模組中的模型名稱與秒數之後要再查證**（細節在 `docs/AUTHORING-flow.md`）。

尚未做／待討論：

- 各主題的加深範圍（先讓使用者試用）。
- 影片與 Flow 的對白、聲音寫法官方文件互相矛盾，目前用保守寫法，需要實測。
- 圖片的「畫面文字」對中文的效果官方沒有說明，需要實測。
- 舊版這三個主題的選項（`git show v2.5:index.html` 第 2126–2293 行）已參考完，不需要再搬。

## 驗證過與沒驗證過的

- 30 項自動測試、資料檢查：通過。
- 瀏覽器實測（桌面 1440、手機 375）：套用配方、衝突時詢問取代、個人風格接管、重新整理後狀態仍在、輸入惡意字串不執行、無橫向捲軸、主控台無錯誤。
- 通用性：把 SaaS 配方的提示詞交給 Codex，沒有反問、產出單一 HTML、區塊順序正確、無漸層陰影表情符號、附假設清單。**只做了檔案內容檢查，沒有看實際畫面。**
- **沒驗證**：Antigravity（執行失敗、無產出）、ChatGPT 網頁版、Claude Code。使用者表示會自己從線上試用後回饋。
- **沒驗證**：純鍵盤走完整個流程、螢幕閱讀器、Safari 與 Firefox。

## P6 收尾（2026-11-27，分支 `p6-fixes`）

做了什麼：

- **Flow 條件式組裝與單段複製**：`assemble.js` 的 `shots` 零件新增 `omitWhen` 條件省略規則，`data/flow/template.js` 在選擇 `frames-to-video`、`first-last-frames`、`extend` 時自動省略角色描述、共同場景與風格光線，消除「首幀不重述圖片已有內容」的自相矛盾；每個鏡頭文字與負面提示加上 `copyLabel`，在右欄直接提供一鍵複製該段按鈕。
- **主題名稱與匯出檔名**：四個主題定義補上 `untitled`（如「尚未命名的圖片」「尚未命名的分鏡」），`recipe.js` 不再於非網頁主題顯示「尚未命名的網站」，匯出 JSON / TXT 改用專案名稱、一句話內容或主題名。
- **個人風格編輯器修復**：`style-editor.js` 補齊 `fonts.mono`（等寬字體）欄位避免儲存時洗掉，並於 `catalog.js` 字體摘要中顯示；選填色票未勾選時設為 `disabled` 與視覺淡化（`.color-field.is-off`）。
- **手動改寫防呆**：`main.js` 切換主題（點擊導覽列或變更 hash）前若處於手動編輯模式，先跳確認對話框，取消則保留在原主題與文字。
- **結構限制調整**：`domain.js` / `check.js` / `random.js` / `catalog.js` 支援 `group.minByPick`，`dashboard`、`web-tool`、`link-in-bio` 頁面區塊下限降為 1；`web.color.high-contrast` 獨立為 `contrast` 分組可與淺色／深色模式疊加；修正 `web.tech.css-modules` 的 `requires` 移除 `sveltekit`；右欄已選清單超過 6 個時可展開／收合；Flow 說明調整為 `Veo 3.1 Lite` 與 `Omni Flash 1.2`。

## P7 收尾（2026-11-27，分支 `p7-web-studio`）

做了什麼：

- **網頁模組擴充（240 → 255）與 4 組新配方**：`02-layout.js` 新增 `canvas-workspace`、`master-detail`、`stacked-cards`、`command-center`（18 種版型）；`05-style.js` 新增 `double-bezel`、`tactile-hardware`、`paper-ink`、`kinetic-poster`、`aurora-mesh`（23 種風格）並新增 `bezel`/`tactile`/`aurora` specimen 預覽特效；`09-motion.js` 新增 `spotlight-border`、`spring-expand`、`scroll-driven-css`、`shared-pill`、`split-curtain`、`kinetic-type-hover`（26 個動態項目）及對應動態預覽場景；`presets.js` 新增 `spatial-workbench`、`tactile-console`、`scrolly-feature`、`knowledge-reader`（共 16 組配方）與 golden 快照。
- **即時合成預覽舞台（`js/preview/composite.js`、`js/ui/live-preview.js`、`css/composite.css`）**：依當前 `layout × style × color × typography × shape × motion × personalStyle` 即時合成可互動網頁縮圖，支援展開／收合、右欄快速換版型／換風格／換動效，以及「放大體驗」全螢幕視窗（桌機／手機視口切換、分頁滑動指示、游標聚光邊框、展開回彈、重播進場與一鍵收藏）。
- **分維度重抽與步驟篩選（`js/engine/random.js`、`js/ui/catalog.js`）**：新增 `rerollCategories()`，起點頁與即時預覽提供只重抽「版型」「視覺風格」「動態效果」的按鈕而不覆蓋其他維度；步驟內新增篩選列（全部、已選、動態熱門標籤切換）與動態步驟「全部播放預覽」開關，卡片上的標籤改為點擊即可篩選。
- **跨主題靈感收藏夾（`js/persist.js`、`js/state.js`、`js/ui/recipe.js`）**：右欄新增「收藏 (N)」按鈕與彈窗（最多 30 筆、寫入 `localStorage` 與 JSON 匯出／匯入），可為整套配方命名收藏、預覽來源與標籤、一鍵載入套用或刪除。

## P8 收尾（2026-11-27，分支 `p8-sandbox-snippets`）

做了什麼：

- **整頁積木互動沙盒（`js/preview/composite.js`、`js/ui/live-preview.js`、`css/composite.css`）**：`buildCompositeModel` 回傳使用者選定的有序 `sections`，全螢幕「整頁積木互動沙盒」嚴格依照「步驟 3 區塊」順序完整渲染 38 個 `web.section.*` 模組，支援卡片右上角 `↑`／`↓`／`×` 即時排序移除並連動右欄提示詞，且支援真實點擊互動（定價月繳／年繳切換、FAQ 摺疊、Tabs 滑動指示、Mega Menu 與捲動進度條）。
- **單檔 HTML 骨架原型匯出（`js/preview/export-html.js`、`js/ui/recipe.js`）**：提供純函式 `buildPrototypeHtml()`，依設計變數與選定區塊順序產生可雙擊瀏覽的零相依 `.html` 骨架原型（含嚴格 HTML 跳脫與內嵌互動腳本），可從即時預覽欄「下載 HTML」或放大沙盒「下載 HTML 骨架」觸發下載。
- **模組關鍵 CSS／HTML 技術原理（`js/preview/snippets.js`、`js/ui/catalog.js`、`css/app.css`）**：為版型、視覺風格、動態效果與重點區塊共 38 個核心模組提供原生 `<details class="code-peek">` 技術片段展開與一鍵「複製片段」按鈕，並嚴格保留於 `js/preview/snippets.js` 以符合 `data/` 零標籤規範。

## P9 收尾（2026-11-27，分支 `p9-ux-styles-palettes`）

做了什麼：

- **靈感收藏可編輯名稱（`js/state.js`、`js/ui/recipe.js`、`css/composite.css`）**：新增 `renameBookmark()`，於靈感收藏清單每筆項目提供「改名」按鈕進行原地更名；未指定名稱收藏時亦自動依版型與風格名稱組合命名，並保留具體配色選擇（`colorPalette`）。
- **按鈕圖示化與可摺疊卡片（`js/ui/catalog.js`、`js/main.js`、`css/app.css`）**：卡片「加入／已加入／第 N 個」與起點「套用配方」按鈕改為輕巧 SVG 圖示；模組卡片預設收合細節（僅顯示預覽、中英文名、展開箭頭與加入圖示），提供「展開全部細節／收合全部細節」全區切換，並於搜尋跳轉時自動展開對應卡片。
- **互動沙盒彈窗加寬防換行（`css/composite.css`、`js/ui/live-preview.js`）**：加寬 `dialog.preview-modal` 至 `min(1240px, 96vw)`，次標題長文字自動單行省略並附完整 `title`，桌機尺寸下右側膠囊工具列固定單排不折行。
- **視覺風格擴充（23 → 30）**：`data/web/05-style.js` 新增 `bento-apple`、`linear-obsidian`、`risograph`、`blueprint`、`japanese-zen`、`cyber-hud`、`warm-saas` 共 7 種風格與專屬 specimen／沙盒材質及 CSS 原理片段。
- **色彩策略具體建議配色（`js/preview/palettes.js`、`js/engine/select.js`、`js/engine/assemble.js`）**：為 10 個色彩策略模組各設計 4 組具體色票組合（共 40 組）直接呈現在色彩策略卡片上；點選後即時預覽條與合成舞台連動套用，提示詞同步附上指定色碼。

## P10 收尾（2026-11-27，分支 `p10-sandbox-parity-ux`）

做了什麼：

- **點擊預覽圖展開／收合與卡片高度排序對齊（`js/ui/catalog.js`、`css/app.css`）**：移除小尺寸 `▾` 摺疊鈕，改為點擊整個 `.card-figure` 預覽圖或卡片標題即可展開／收合細節；色彩卡片配色改為 2×2 等寬格線；所有 `.cards` 網格在繪製後自動量測收合基準高度、由低至高排序並以該列最高高度對齊同列卡片。
- **高對比模式專用配色與色彩優先序修正（`js/preview/palettes.js`、`js/preview/composite.js`）**：補上 `web.color.high-contrast` 4 組 AAA 級具體色票；修正有選「視覺風格」或「高對比模式」時色彩策略／建議配色被蓋掉的問題（同時開高對比時僅強化邊框與字級對比並保留所選配色色調）。
- **整頁沙盒與單檔 `.html` 特效完整對應（`js/preview/composite.js`、`css/composite.css`、`js/preview/export-html.js`、`js/ui/live-preview.js`）**：沙盒補齊剩餘版型樣式、`alert-banner`／`breadcrumb`／`command-palette`／`theme-toggle`／`progress-bar`／`toast`／`sticky-cta`／`back-to-top` 等元件及進階動態；匯出的單檔 `.html` 骨架同步內建所選風格紋理與零依賴原生 CSS／JS 動效（`marquee`、`scroll-progress`、`scroll-reveal`、`spring-expand`、`spotlight-border`、`cursor-follower`、`magnetic-button`、`count-up` 等）。
- **一鍵解衝突／超額／滿組替換（`js/state.js`、`js/ui/recipe.js`、`js/engine/random.js`）**：`rerollCategories` 選填群組減為 1 項避免爆量；達上限時列出現已選清單並提供一鍵替換最早項目；右欄警示區對每筆衝突／矛盾／相依／超過 35 項提供「移除「…」」「補選「…」」「一鍵精簡至 35 項內」按鈕。

## P11 Phase A（2026-11-28，分支 `p11-dashboard-guide`）

做了什麼：

- **新增獨立頂層主題「儀表板」**（`data/dashboard/` 12 類別 96 個模組、8 步驟、5 套場景配方與專屬範本）：涵蓋「電池安全性濫用測試分析」「個人投資與資產回撤追蹤」「即時系統與 AI 代理戰情室」「專案進度與團隊產能排程」「高階經營與財務總覽」。
- **圖表選型知識引擎與原生 SVG 圖表渲染器**（`js/preview/charts.js`、`js/ui/catalog.js`）：實作 `chart` 預覽型別（22 種統計圖表原生 CSP 安全 SVG）、按 6 大分析目的分組，每張圖表卡均附「適用資料型態 / 統計判讀重點 / 常見誤用陷阱」（`.stat-guide`）。
- **數據專屬色階（20 組色票）**：`js/preview/palettes.js` 補齊 `dashboard.color.*` 五種策略（定性分類、單調連續、正負雙向發散、色盲友善科學色、工程安全警戒信號色）各 4 組具名色票，提示詞即時帶出指定色碼。
- **Phase B 預留規劃**：後續將專為 `dashboard` 實作「儀表板專屬即時合成互動沙盒（4 大場景擬真數據 + 懸停 Tooltip／警戒線）與單檔 CSV 可拖放 HTML 原型匯出」。

## P11 Phase B（2026-11-29，分支 `p11-dashboard-sandbox`）

做了什麼：

- **儀表板專屬互動沙盒（`js/preview/dashboard-sandbox.js`、`css/dashboard-sandbox.css`、`js/ui/live-preview.js`）**：內建 `電池安全測試`、`投資與回撤`、`即時戰情`、`專案排程` 4 大領域擬真範例數據，支援 6 大質感流派表面、20 組數據色票、7 種版型骨架（含多通道垂直同步曲線、2:1 主圖＋事件流、Master-Detail、三層分頁）、跨軌同步十字準星讀數、T=0 對齊、警戒門檻帶、時間窗聚焦、可排序明細表「僅看異常」及點擊列展開右側診斷下鑽抽屜。
- **可離線拖放本機 CSV / JSON 單檔儀表板匯出（`js/preview/export-dashboard-html.js`、`js/ui/recipe.js`）**：產出零外部依賴單檔 `.html` 原型（嚴格跳脫輸入、零 `innerHTML`），支援直接拖放本機 `.csv`／`.json` 測試記錄檔、超過 1,500 點自動執行峰值保留降採樣、重算 Min/Avg/P95/Max 與自訂警戒線、匯出篩選結果 UTF-8 BOM CSV 及 `@media print` 簡報級列印樣式。

## P12 收尾（2026-11-29，分支 `p12-layout-parity-polish`）

做了什麼：

- **無重複版型抽換與精簡優先序（`js/state.js`）**：`rerollDimension()` 對單一單選維度（`layout`）改採無放回洗牌牌組（`rerollDecks`），保證 `dashboard` 連續 7 次與 `web` 連續 18 次抽換皆一輪不重複且顯著切換名稱；`trimToLimit()` 補齊 `dashboard` 全部選填類別。
- **7 種儀表板版型與 18 種網頁版型全面實作結構差異（`js/preview/dashboard-sandbox.js`、`css/dashboard-sandbox.css`、`js/preview/composite.js`、`css/composite.css`）**：`dashboard` 全數 7 種骨架於全螢幕沙盒與右欄縮圖皆呈不同結構（`modular-bento` 8:4 拼格、`single-viewport-wall` 三欄單屏牆、`multi-channel` 遙測窄條＋垂直同步示波軌、`f-hierarchy` 7:3 焦點配置等）；`web` 區分 `sidebar-shell` / `sticky-sidebar` / `master-detail` / `command-center` / `scrollytelling` / `canvas-workspace` 等側欄與格線結構。
- **門檻圖例語意修正與彈窗內建回饋條（`js/preview/dashboard-sandbox.js`、`js/preview/export-dashboard-html.js`、`js/ui/live-preview.js`）**：區分 `upper-danger`（紅帶在上方）、`lower-danger`（紅帶在下方，如水下回撤）與 `target`（綠虛線目標值，如投組淨值 135pts 不再畫紅區）；彈窗頂層加入 `.pm-feedback` 即時切換通知條並於切換版型時捲軸回頂。

## 12/1 增補（補記）

- `js/preview/task-workbench.js`：可拖放的看板與三步驟工作台，對應 `web.layout.kanban`、`web.layout.step-workbench` 與 `list-reorder`、`completion-feedback` 兩個動態；即時預覽與匯出的 HTML 共用同一份程式與樣式。
- `js/preview/analysis-workbench.js`：兩期比較（兩張圖用相同縱軸尺度）、聚焦檢視；儀表板新增 `13-motion.js` 動態類別。
- 個人風格面板與篩選列分開排版（`css/app.css`）。

## P13 收尾（2026-12-18，分支 `p13-quality`）

### 提示詞實測

五份配方（SaaS 落地頁、在地店家、線上小工具、經營看板、產品預告片）各填入真實情境，交給 Codex（gpt-6.1-sol，中等思考）與全新的 Claude Sonnet 製作，再用無頭 Chrome 開啟成品、截圖並檢查 375／768／1280 三種寬度。沒有一份先反問，區塊順序都正確，也都附上「我的假設」。

| 發現 | 處理 |
|---|---|
| 看板配方預設用 React＋ECharts；Codex 的環境不能連網裝套件，交出沒執行過的程式，開啟後整頁空白 | `executive-kpi`、`project-capacity` 改用單檔離線；範本新增「套件裝不起來就改用免安裝做法，不要交付沒執行過的成品」 |
| 影片配方同時選「硬切」（不得有過渡）與「匹配剪接」（要形變），兩家都指出矛盾 | 四種轉場都改寫成各自適用的接點，可以同時選 |
| 開場段 3 秒放不下「進場＋停留 1.5 秒以上」 | 開場長度改以文字讀得完為準；遮罩文字的停留下限改為 1.5 秒 |
| 滿版照片的佔位說明壓在標題底下 | 兩個圖像模組改為把說明放角落 |
| 腳本的全域函式取名 `top`，撞到瀏覽器內建名稱，整支影片空白 | 三個開發型範本都要求把腳本包在立即執行函式裡 |
| 沒附網站圖示，主控台有 404；看板小字對比不到 4.5:1 | 寫進驗收清單 |

修正後重跑了看板與影片的完整版，以及五份精簡版，共 12 次，最後的版本都正常。**沒驗證**：Antigravity（橋接工具指定的 Gemini 3.8 Flash 已下架）、ChatGPT 網頁版、其餘 27 個配方。每份只跑一次，結果會有隨機性。

### 精簡版提示詞

- `recipe.detail`（`full`／`lite`），右欄「完整版／精簡版」切換，會存檔與匯出；分享連結不含這個設定。只有開發型主題（範本 `kind: "build"`）才有。
- 做法是確定性的：每個模組取開頭的完整句子（滿 30 字為止，`leadSentences()`），省略英文名與模組的逐項驗收；範本零件標 `keepFull: true` 的類別（交付技術）保留全文。**因此模組的第一句必須就是核心要求**（已寫進 `AUTHORING.md`）。
- 長度約為完整版的 55% 到 68%。實測 5 個情境都做得出完整成品；代價是細節變少，例如定價表不會一定有月繳年繳切換。

### 成品截圖

配方加上 `result: "替代文字"`，並放一張 `assets/results/<主題>-<配方>.webp`（768×480），起點頁的配方卡就會顯示。validate 會檢查檔案存在。目前 5 張，都是實測的真實產出。

### 測試與 CI

- `tests/browser/`：`chrome.mjs` 用 Node 內建 WebSocket 直接控制 Chrome，沒有任何套件。`app.test.mjs` 走主要流程，`preview.test.mjs` 把每個網頁與儀表板模組都畫一次、並開啟每個配方匯出的 HTML。
- `.github/workflows/check.yml`：推送與 PR 時跑資料檢查、單元測試與瀏覽器測試。

### 拆檔

`composite.js` → `composite-model.js`、`composite-sections.js`；`dashboard-sandbox.js` → `dashboard-model.js`、`dashboard-parts.js`；`catalog.js` → `catalog-start.js`、`catalog-card.js`、`icons.js`。原本的檔案仍匯出相同的名稱。拆檔前後比對過 846 份輸出（每個模組的預覽、匯出檔、每個步驟的頁面），完全相同。

### 待辦

- **匯出的網頁原型覆蓋不足**：38 種區塊裡只有一部分有專屬畫面，其餘用同一張通用卡片代替，元件也不會輸出。例如「實體硬體感互動控台」匯出後幾乎是空的。
- [其餘 27 張配方卡的實測、成品圖與完整性測試](TODO-preset-previews.md)。

## 已知的小問題

- 右欄「已選模組」清單預設上限 30vh，超過 6 個可點「展開已選清單」放大至 54vh。
- ~~個人風格編輯器的選填顏色（卡片底色、次要文字、點綴色）未勾選時仍顯示灰色色塊，容易誤會。~~ 已加上 `disabled` 與淡化樣式。
- 預覽的字體用系統字體堆疊，Windows 上的明體、圓體樣本會和 macOS 長得不一樣。
- 網站名稱「配方圖鑑／Prompt Field Guide」使用者已於 2026-11-16 確認。
- ~~視窗寬度約 1000px 時，頁首會撐出水平捲軸~~：已修正，頁首在任何寬度都可換行（實測 375、1009、1280、1440px 都沒有水平捲軸）。
