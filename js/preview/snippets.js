// 關鍵技術原理與可複製 CSS / HTML 片段（方向 A：邊找靈感邊學實作）。
// 注意：不可放入 data/ 檔案（validate.mjs 會禁止資料檔含 <tag>）；統一集中於此並以 moduleId 索引。

export const SNIPPETS = {
  // ── 整體版型 (Layout) ──────────────────────────────────────────────
  "web.layout.bento-grid": {
    title: "CSS Grid span 便當格",
    lang: "CSS",
    summary: "用 4～6 欄格線加上 grid-column / grid-row span 做出主次錯落的便當卡片牆，窄螢幕自動折為單欄。",
    code: `.bento {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}
.bento-lead { grid-column: span 2; grid-row: span 2; }
.bento-wide { grid-column: span 2; }
@media (max-width: 768px) {
  .bento { grid-template-columns: 1fr; }
  .bento-lead, .bento-wide { grid-column: auto; grid-row: auto; }
}`,
  },
  "web.layout.sidebar-shell": {
    title: "雙欄應用外殼",
    lang: "CSS",
    summary: "側欄用 100dvh + position: sticky 鎖住高度獨立捲動，右側主區用 minmax(0, 1fr) 防止寬表格撐爆版面。",
    code: `.app-shell {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  min-height: 100dvh;
}
.app-side {
  position: sticky; top: 0; height: 100dvh;
  overflow-y: auto; border-right: 1px solid var(--line);
}`,
  },
  "web.layout.split-screen": {
    title: "50 / 50 左右對分容器",
    lang: "CSS",
    summary: "桌機兩欄各佔一牛並讓視覺側貼齊視窗高，手機自然回歸單欄垂直堆疊。",
    code: `.split {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  min-height: 85vh;
}
@media (max-width: 768px) {
  .split { grid-template-columns: 1fr; min-height: auto; }
}`,
  },
  "web.layout.masonry": {
    title: "純 CSS 多欄瀑布流",
    lang: "CSS",
    summary: "不靠 JS 量測高度，直接用 CSS Multi-Column + break-inside: avoid 排出不等高作品牆。",
    code: `.masonry {
  columns: 3 280px;
  column-gap: 16px;
}
.masonry-item {
  break-inside: avoid;
  margin-bottom: 16px;
}`,
  },
  "web.layout.sticky-sidebar": {
    title: "固定目錄配長文雙欄",
    lang: "CSS",
    summary: "align-items: start 讓側欄維持自然高度，position: sticky 才會跟著閱讀位置懸停不漂走。",
    code: `.doc-layout {
  display: grid;
  grid-template-columns: 240px minmax(0, 68ch);
  align-items: start;
  gap: 32px;
}
.doc-toc { position: sticky; top: 72px; }`,
  },
  "web.layout.scrollytelling": {
    title: "固定圖表配敘事捲動軸",
    lang: "CSS + JS",
    summary: "左側圖片 sticky 佔住視窗，右側文字塊進場時用 IntersectionObserver 切換目前步驟索引。",
    code: `.scrolly { display: grid; grid-template-columns: 1fr 1fr; align-items: start; gap: 32px; }
.scrolly-stage { position: sticky; top: 12vh; height: 76vh; }
.scrolly-step { min-height: 60vh; }`,
  },
  "web.layout.horizontal-scroll": {
    title: "CSS Scroll Snap 橫向滑動列",
    lang: "CSS",
    summary: "單排彈性排列搭配 scroll-snap-type，滑動後自動對齊卡片邊緣並保留尾部半張暗示。",
    code: `.hscroll {
  display: flex; gap: 16px;
  overflow-x: auto; padding-inline: 16px;
  scroll-snap-type: x mandatory;
}
.hscroll-card { flex: 0 0 320px; scroll-snap-align: start; }`,
  },
  "web.layout.canvas-workspace": {
    title: "全螢幕舞台與四角浮動 HUD",
    lang: "CSS",
    summary: "舞台佔滿 100dvh 且不外溢，工具列透過 position: fixed + env(safe-area-inset) 輕量貼邊。",
    code: `.canvas-root { position: relative; width: 100%; height: 100dvh; overflow: hidden; }
.hud-top {
  position: fixed; top: max(16px, env(safe-area-inset-top)); left: 16px;
  display: flex; gap: 8px; padding: 6px 12px; border-radius: 999px;
}`,
  },
  "web.layout.master-detail": {
    title: "雙欄獨立捲動主從視圖",
    lang: "CSS",
    summary: "外層鎖定 100dvh，清單與明細各自設 overflow-y: auto，切換右側內容不重設左側捲動。",
    code: `.master-detail {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  height: 100dvh; overflow: hidden;
}
.master-list, .detail-pane { overflow-y: auto; padding: 16px; }`,
  },
  "web.layout.stacked-cards": {
    title: "Sticky 層疊簡報卡組",
    lang: "CSS",
    summary: "每張卡片以 CSS 自訂屬性 --i 遞增上緣定位，往下捲動時自然形成卡片依序覆蓋的景深。",
    code: `.stack-card {
  position: sticky;
  top: calc(72px + var(--i, 0) * 16px);
  border-radius: 20px;
}
@media (max-width: 768px) {
  .stack-card { position: static; margin-bottom: 16px; }
}`,
  },
  "web.layout.command-center": {
    title: "雙欄即時預覽工作台",
    lang: "CSS",
    summary: "左側 60% 捲動編輯，右側 sticky 鎖在視窗內即時輸出預覽，窄螢幕降回單欄。",
    code: `.workbench {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(360px, 0.9fr);
  align-items: start; gap: 24px;
}
.workbench-output { position: sticky; top: 16px; max-height: calc(100dvh - 32px); overflow: auto; }`,
  },

  // ── 視覺風格 (Style) ───────────────────────────────────────────────
  "web.style.double-bezel": {
    title: "雙層精工等差圓角",
    lang: "CSS",
    summary: "外殼圓角 = 內核圓角 + 外殼內距（R_outer = R_inner + pad），邊角弧度才會嚴絲合縫不歪斜。",
    code: `.bezel-outer {
  padding: 6px;
  border-radius: 24px;
  background: rgb(15 23 42 / 0.05);
  border: 1px solid rgb(15 23 42 / 0.1);
}
.bezel-inner {
  border-radius: 18px; /* 24px - 6px */
  background: #ffffff;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.9), 0 8px 20px rgb(15 23 42 / 0.06);
}`,
  },
  "web.style.tactile-hardware": {
    title: "實體機械按鍵下壓位移",
    lang: "CSS",
    summary: "平時用無模糊實色底部陰影撐出按鍵厚度，:active 時向下位移並縮短陰影模擬真正按鍵行程。",
    code: `.hw-btn {
  border: 1px solid #aeb3bd; border-radius: 8px;
  box-shadow: 0 3px 0 #8a909b;
  transition: transform 80ms ease, box-shadow 80ms ease;
}
.hw-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #8a909b; }`,
  },
  "web.style.glassmorphism": {
    title: "毛玻璃背景穿透與高光框",
    lang: "CSS",
    summary: "半透明底色需配 backdrop-filter: blur() 與淺半透明 1px 邊框，且後方要有明確色塊才看得出通透感。",
    code: `.glass-card {
  background: rgb(255 255 255 / 0.16);
  backdrop-filter: blur(14px) saturate(140%);
  -webkit-backdrop-filter: blur(14px) saturate(140%);
  border: 1px solid rgb(255 255 255 / 0.3);
}`,
  },
  "web.style.aurora-mesh": {
    title: "克制單焦點聚光極光背景",
    lang: "CSS",
    summary: "只在畫布頂緣放 1～2 團低透明度放射狀柔光，避免滿螢幕刺眼飽和霓虹搶走文字閱讀焦點。",
    code: `.aurora-bg {
  background-color: #090b12;
  background-image:
    radial-gradient(ellipse 65% 45% at 50% -10%, rgb(59 130 246 / 0.22), transparent 70%),
    radial-gradient(circle 280px at 80% 15%, rgb(16 185 129 / 0.14), transparent 75%);
}`,
  },
  "web.style.neo-brutalism": {
    title: "硬邊粗框配實色位移陰影",
    lang: "CSS",
    summary: "零模糊（blur = 0）實色陰影搭配 2.5px 黑框，懸停時卡片往左上抬或向右下按合，對比極強。",
    code: `.brutal-card {
  background: #ffffff;
  border: 2.5px solid #111111;
  box-shadow: 5px 5px 0 #111111;
  transition: transform 140ms ease, box-shadow 140ms ease;
}
.brutal-card:hover { transform: translate(-2px, -2px); box-shadow: 7px 7px 0 #111111; }`,
  },
  "web.style.paper-ink": {
    title: "象牙紙底配炭墨閱讀對比",
    lang: "CSS",
    summary: "用暖象牙白取代 #fff、用深暖炭取代 #000，降低螢幕眩光疲勞感並用左緣色條標記重點區塊。",
    code: `:root { --paper: #f8f6f1; --surface: #fffefb; --ink: #26231e; --rule: #e4dfd5; }
.callout {
  background: var(--surface);
  border-left: 3px solid #c2410c;
  padding: 12px 16px;
}`,
  },
  "web.style.kinetic-poster": {
    title: "飽和純色海報邊框格線",
    lang: "CSS",
    summary: "不靠陰影與漸層，直接以飽和純色色塊 + 2px 深框 + 大級距標題建立平面海報視覺張力。",
    code: `.poster-block {
  background: #ff9f0a; color: #161616;
  border: 2px solid #161616; border-radius: 12px;
}
.poster-h1 { font-size: clamp(2.2rem, 6vw, 4.5rem); font-weight: 900; line-height: 0.96; }`,
  },
  "web.style.dark-tech": {
    title: "深色技術網格線底板",
    lang: "CSS",
    summary: "用 4% 白線 repeating/background-size 畫出極細座標方格，搭 1px 半透明發絲線襯托卡片層次。",
    code: `.tech-canvas {
  background-color: #0a0a0f;
  background-image:
    linear-gradient(rgb(255 255 255 / 0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgb(255 255 255 / 0.04) 1px, transparent 1px);
  background-size: 24px 24px;
}`,
  },
  "web.style.swiss-minimal": {
    title: "瑞士極簡零裝飾格線",
    lang: "CSS",
    summary: "用 border-radius: 0 + 1px 隔線與字重級距拉出秩序，全站僅保留單一點綴色引導行動。",
    code: `.swiss-card {
  border-radius: 0; box-shadow: none;
  border-top: 1px solid #d4d4d0;
  padding-top: 16px;
}`,
  },
  "web.style.neumorphism": {
    title: "雙向柔光凹凸浮雕（新擬物）",
    lang: "CSS",
    summary: "元件與背景同色，只用左上白光 + 右下暗影撐出立體起伏，務必確認文字對比仍達 4.5:1。",
    code: `.neu-card {
  background: #e0e5ec; border-radius: 18px;
  box-shadow: 6px 6px 14px #b8bec8, -6px -6px 14px #ffffff;
}
.neu-card.is-pressed {
  box-shadow: inset 4px 4px 10px #b8bec8, inset -4px -4px 10px #ffffff;
}`,
  },
  "web.style.linear-obsidian": {
    title: "黑曜石微光頂線邊緣",
    lang: "CSS",
    summary: "深墨底配極細 1px 微亮頂線 inset box-shadow，模擬高階暗色開發工具的金屬切割反光。",
    code: `.obsidian-card {
  background: #13151c;
  border: 1px solid rgb(255 255 255 / 0.08);
  border-radius: 14px;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.14), 0 12px 28px rgb(0 0 0 / 0.45);
}`,
  },
  "web.style.risograph": {
    title: "孔版印刷專色微錯位疊印",
    lang: "CSS",
    summary: "用雙層高彩無模糊陰影與粗實線，在米白紙底上呈現兩色網版錯位印製的質感。",
    code: `.riso-card {
  background: #ffffff;
  border: 2px solid #1d3557;
  box-shadow: 4px 4px 0 rgb(255 77 109 / 0.72), -2px -2px 0 rgb(0 180 216 / 0.4);
}`,
  },
  "web.style.blueprint": {
    title: "工程藍圖方格與座標虛線框",
    lang: "CSS",
    summary: "疊加固定間距的半透明座標網格線與 1px 虛線標註框，建立精準製圖系統感。",
    code: `.blueprint-bg {
  background-color: #0b3c74;
  background-image:
    linear-gradient(rgb(255 255 255 / 0.14) 1px, transparent 1px),
    linear-gradient(90deg, rgb(255 255 255 / 0.14) 1px, transparent 1px);
  background-size: 20px 20px;
}
.bp-frame { border: 1px dashed rgb(255 255 255 / 0.6); }`,
  },
  "web.style.japanese-zen": {
    title: "和紙大留白與單點朱印對比",
    lang: "CSS",
    summary: "寬鬆的 padding-block 呼吸空間搭配極細墨線與低飽和朱紅點綴，避免繁複陰影。",
    code: `.zen-section {
  background: #f4f1ea; color: #1c1917;
  padding-block: clamp(56px, 9vw, 120px);
}
.zen-seal {
  display: inline-block; padding: 2px 8px;
  background: #b83b2a; color: #faf8f3; font-size: 12px;
}`,
  },
  "web.style.cyber-hud": {
    title: "科幻掃描線與發光遙測細框",
    lang: "CSS",
    summary: "repeating-linear-gradient 畫出低對比掃描線，加上外圍微光青色邊框營造儀表感。",
    code: `.hud-panel {
  background: repeating-linear-gradient(0deg, rgb(6 182 212 / 0.05) 0 1px, transparent 1px 6px), #0a1624;
  border: 1px solid rgb(6 182 212 / 0.65);
  box-shadow: inset 0 0 14px rgb(6 182 212 / 0.18);
}`,
  },

  // ── 動態效果 (Motion) ──────────────────────────────────────────────
  "web.motion.spotlight-border": {
    title: "指標座標驅動聚光邊框",
    lang: "CSS + JS",
    summary: "pointermove 僅更新容器的 --mx / --my 自訂屬性，偽元素用 radial-gradient 即時追光且零重排。",
    code: `.grid { --mx: -200px; --my: -200px; }
.spot-card { position: relative; }
.spot-card::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(180px circle at var(--mx) var(--my), rgb(59 130 246 / 0.22), transparent 70%);
}
/* JS: grid.onpointermove = e => { r = grid.getBoundingClientRect(); setProperty('--mx', e.clientX - r.left + 'px') } */`,
  },
  "web.motion.spring-expand": {
    title: "彈簧過衝回彈貝茲曲線",
    lang: "CSS",
    summary: "用 cubic-bezier(0.34, 1.56, 0.64, 1) 做出略微超過終點再回穩的手感，搭配 reduced-motion 關閉。",
    code: `.spring-box {
  transform: scale(0.94); opacity: 0;
  transition: transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 200ms ease;
}
.spring-box.is-open { transform: scale(1); opacity: 1; }`,
  },
  "web.motion.scroll-driven-css": {
    title: "零 JS 原生 CSS 捲動時間軸",
    lang: "CSS",
    summary: "瀏覽器原生 animation-timeline: view() 依卡片進入視口比例驅動動畫，在 compositor thread 順跑 60fps。",
    code: `@supports (animation-timeline: view()) {
  .reveal-card {
    animation: card-enter linear both;
    animation-timeline: view();
    animation-range: entry 0% cover 35%;
  }
}
@keyframes card-enter {
  from { opacity: 0.2; transform: translateY(20px) scale(0.96); }
  to { opacity: 1; transform: none; }
}`,
  },
  "web.motion.shared-pill": {
    title: "單一滑動選中膠囊指示",
    lang: "CSS",
    summary: "不重複在每個分頁上閃現底色，而是在後方放一顆單獨指示膠囊透過 translateX(--idx * 100%) 滑動切換。",
    code: `.seg { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); }
.seg-thumb {
  position: absolute; inset: 2px auto 2px 2px; width: calc(33.33% - 2px);
  border-radius: 99px; background: #fff;
  transform: translateX(calc(var(--idx, 0) * 100%));
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}`,
  },
  "web.motion.split-curtain": {
    title: "Clip-Path 幾何布幕揭示",
    lang: "CSS",
    summary: "透過 clip-path: inset() 從中線向兩側揭開圖片，不佔用額外元素也不改變周邊文字高度。",
    code: `@keyframes curtain-open {
  from { clip-path: inset(0 50% 0 50%); }
  to { clip-path: inset(0 0 0 0); }
}
.hero-curtain { animation: curtain-open 550ms cubic-bezier(0.16, 1, 0.3, 1) both; }`,
  },
  "web.motion.kinetic-type-hover": {
    title: "雙層文字滾動替換懸停",
    lang: "HTML + CSS",
    summary: "將同一行字疊放兩份（第二份標 aria-hidden），懸停時軌道整體上移 -50% 做出老虎機翻滾手感。",
    code: `/* HTML: <a class="klink"><span class="ktrack"><span>探索作品</span><span aria-hidden="true">探索作品</span></span></a> */
.klink { display: inline-block; height: 1.4em; line-height: 1.4em; overflow: hidden; }
.ktrack { display: flex; flex-direction: column; transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1); }
.klink:hover .ktrack { transform: translateY(-50%); }`,
  },
  "web.motion.hover-lift": {
    title: "懸停輕微浮起回饋",
    lang: "CSS",
    summary: "只動 transform 與 box-shadow，嚴禁在 hover 改 width / padding，才不會連帶推擠相鄰卡片。",
    code: `.card-lift { transition: transform 200ms ease, box-shadow 200ms ease; }
.card-lift:hover { transform: translateY(-4px); box-shadow: 0 12px 24px rgb(0 0 0 / 0.12); }`,
  },
  "web.motion.magnetic-button": {
    title: "精細指標磁吸微偏移",
    lang: "JS + CSS",
    summary: "限定 @media (pointer: fine) 與減少動態未開啟時才計算指標與中心點偏移量，移出立即歸零。",
    code: `/* pointermove: dx = (e.clientX - cx) * 0.25; btn.style.transform = \`translate(\${dx}px, \${dy}px)\` */
.mag-btn { transition: transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1); }
@media (prefers-reduced-motion: reduce) { .mag-btn { transform: none !important; } }`,
  },
  "web.motion.tilt-3d": {
    title: "Perspective 3D 卡片傾角",
    lang: "CSS",
    summary: "給予 perspective 景深與小角度 rotateX / rotateY（建議 6deg 以內），避免傾斜過度導致文字變糊。",
    code: `.tilt-card { transition: transform 220ms ease; transform-style: preserve-3d; }
.tilt-card:hover { transform: perspective(600px) rotateX(4deg) rotateY(-5deg); }`,
  },
  "web.motion.marquee": {
    title: "CSS 無縫雙份跑馬燈",
    lang: "CSS",
    summary: "軌道內重複放置兩遍相同內容並將動畫平移至 -50%，到達一半時無縫回到 0% 不會斷裂跳幀。",
    code: `.marquee { overflow: hidden; white-space: nowrap; }
.marquee-track { display: inline-flex; gap: 32px; animation: mq 18s linear infinite; }
.marquee:hover .marquee-track { animation-play-state: paused; }
@keyframes mq { to { transform: translateX(-50%); } }`,
  },
  "web.motion.scroll-progress": {
    title: "頂部捲動閱讀進度條",
    lang: "CSS",
    summary: "用 scaleX(var(--progress)) 搭配 transform-origin: left 繪製進度條，瀏覽器合成層效能最好。",
    code: `.scroll-bar {
  position: fixed; inset: 0 0 auto 0; height: 3px; z-index: 50;
  background: var(--accent); transform-origin: left;
  transform: scaleX(var(--progress, 0));
}`,
  },
  "web.motion.svg-line-drawing": {
    title: "SVG 描邊路徑繪製動畫",
    lang: "CSS",
    summary: "把 stroke-dasharray 設為路徑總長，再將 stroke-dashoffset 從總長動畫減回 0 即可沿線畫出。",
    code: `.svg-path {
  stroke-dasharray: 240;
  stroke-dashoffset: 240;
  animation: draw-line 1.2s ease-in-out forwards;
}
@keyframes draw-line { to { stroke-dashoffset: 0; } }`,
  },
  "web.motion.button-press": {
    title: "按壓即時縮放觸感",
    lang: "CSS",
    summary: "80ms 快速縮至 96%，放開後 150ms 回彈，觸控與桌面都能給出明確的按下確認感。",
    code: `.press-btn { transition: transform 150ms ease; }
.press-btn:active { transform: scale(0.96); transition-duration: 80ms; }`,
  },

  // ── 重要區塊與元件 (Section / Component) ───────────────────────────
  "web.section.faq-accordion": {
    title: "原生零 JS / 可及性摺疊清單",
    lang: "HTML + CSS",
    summary: "直接使用原生 <details>/<summary> 標籤就具備鍵盤操作、Enter 展開與無障礙語意。",
    code: `<details class="faq-item">
  <summary>可以自由更換版型與風格嗎？</summary>
  <p>可以，在配方工作台點選「只換風格」或手動挑選皆會保留其他步驟。</p>
</details>
<style>.faq-item[open] summary { color: var(--accent); }</style>`,
  },
  "web.section.pricing-table": {
    title: "月繳 / 年繳切換定價結構",
    lang: "HTML + CSS",
    summary: "方案欄保持 3 欄並標記最推薦方案的突出邊框，年繳切換用 data-billing 統一更新顯示數值。",
    code: `.pricing { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.plan.is-featured { border: 2px solid var(--accent); transform: translateY(-4px); }`,
  },
  "web.section.navbar-sticky": {
    title: "毛玻璃固定導覽列與錨點預留",
    lang: "CSS",
    summary: "搭配 scroll-padding-top 預留導覽列高度，點擊頁內錨點捲動過去時標題才不會被導覽列遮擋。",
    code: `html { scroll-padding-top: 72px; }
.sticky-nav {
  position: sticky; top: 0; z-index: 30;
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgb(0 0 0 / 0.08);
}`,
  },
  "web.component.command-palette": {
    title: "Ctrl/Cmd + K 指令面板快速鍵",
    lang: "JS + HTML",
    summary: "搭配原生 <dialog>.showModal()，天然自帶聚焦鎖定與 Esc 關閉，只要監聽 metaKey/ctrlKey + k 即可觸發。",
    code: `document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    document.getElementById("cmd-dialog").showModal();
  }
});`,
  },
};

export function getSnippet(moduleId) {
  return SNIPPETS[moduleId] ?? null;
}
