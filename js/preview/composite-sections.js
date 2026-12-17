// 即時合成預覽的區塊渲染：按鈕、分頁、裝飾線與各頁面區塊（renderSection）的 DOM 建立。
import { h, svg } from "../ui/dom.js";

function makeButton(label, hasKinetic) {
  return hasKinetic
    ? h("button", { type: "button", class: "cp-btn cp-kbtn" }, h("span", { class: "cp-ktrack" }, h("span", {}, label), h("span", { "aria-hidden": "true" }, label)))
    : h("button", { type: "button", class: "cp-btn" }, label);
}

function makeTabs(tabLabels, activeTab, hasSharedPill, onTabChange) {
  return h(
    "div",
    { class: "cp-seg", role: "tablist", "aria-label": "預覽內頁籤" },
    hasSharedPill && h("i", { class: "cp-seg-thumb", style: { "--tab-idx": activeTab, "--tab-count": tabLabels.length } }),
    tabLabels.map((lbl, idx) =>
      h(
        "button",
        {
          type: "button",
          role: "tab",
          class: ["cp-seg-btn", idx === activeTab && "is-on"],
          "aria-selected": String(idx === activeTab),
          on: { click: () => onTabChange(idx) },
        },
        lbl,
      ),
    ),
  );
}

function svgLineDecoration() {
  return svg(
    "svg",
    { class: "cp-svg-wave", viewBox: "0 0 120 28", width: "120", height: "28", fill: "none", "aria-hidden": "true" },
    svg("path", { d: "M4 22 C 28 4, 48 26, 72 10 S 102 6, 116 14", stroke: "currentColor", "stroke-width": "2.4", "stroke-linecap": "round" }),
  );
}

export function renderSection(slug, ctx) {
  const { model, hasFx, activeTab, yearlyBilling, openFaq, megaOpen, onTabChange, onToggleBilling, onToggleFaq, onToggleMega, onTriggerToast } = ctx;
  const cta = (label) => makeButton(label, hasFx("kinetic-type-hover"));
  const led = () => (model.styleSlug === "tactile-hardware" ? h("i", { class: "cp-led" }) : null);
  const miniCard = (kicker, title, desc, cls = "") =>
    h(
      "article",
      { class: ["cp-card", cls] },
      h("div", { class: "cp-card-top" }, h("span", { class: "cp-chip" }, kicker), led()),
      h("h4", { class: "cp-card-title" }, title),
      h("p", { class: "cp-card-desc" }, desc),
    );

  switch (slug) {
    case "announcement-bar":
      return h("div", { class: "cp-announce" }, h("span", { class: "cp-chip" }, "NEW"), h("span", {}, `${model.title} v2.0 現已開放體驗，支援即時匯出骨架原型`), h("span", { class: "cp-announce-link" }, "查看詳情 →"));

    case "navbar-sticky":
      return h(
        "header",
        { class: "cp-nav cp-nav-sticky" },
        h("span", { class: "cp-brand" }, h("i", { class: "cp-brand-dot" }), model.title),
        h("span", { class: "cp-nav-links" }, h("span", {}, "功能"), h("span", {}, "方案"), h("span", {}, "常見問題")),
        cta("開始體驗"),
      );

    case "navbar-mega-menu":
      return h(
        "div",
        { class: "cp-mega-wrap" },
        h(
          "header",
          { class: "cp-nav" },
          h("span", { class: "cp-brand" }, h("i", { class: "cp-brand-dot" }), model.title),
          h("button", { type: "button", class: ["cp-mega-trigger", megaOpen && "is-on"], "aria-expanded": String(megaOpen), on: { click: onToggleMega } }, megaOpen ? "產品功能 ▴" : "產品功能 ▾"),
          cta("預約示範"),
        ),
        megaOpen &&
          h(
            "div",
            { class: "cp-mega-panel" },
            miniCard("01", "版型系統", "支援 Bento、主從雙欄與畫布工作台"),
            miniCard("02", "視覺質感", "30 種極簡、硬體、藍圖與疊印風格"),
            miniCard("03", "匯出骨架", "一鍵輸出獨立 HTML5 + CSS 變數"),
          ),
      );

    case "hero-split":
      return h(
        "section",
        { class: "cp-hero cp-hero-split" },
        h("div", { class: "cp-hero-copy" }, h("span", { class: "cp-kicker" }, `${model.labels.style} · ${model.labels.color}`), h("h3", { class: "cp-h1" }, model.title), h("p", { class: "cp-lead" }, model.tagline), h("div", { class: "cp-hero-actions" }, cta("立即開始"), makeTabs(["總覽", "規格", "動態"], activeTab, hasFx("shared-pill"), onTabChange))),
        h("div", { class: "cp-hero-visual" }, hasFx("svg-line-drawing") ? svgLineDecoration() : h("span", { class: "cp-orb" }), h("span", { class: "cp-stat-num" }, "98.4%")),
      );

    case "hero-centered":
      return h(
        "section",
        { class: "cp-hero cp-hero-center" },
        h("span", { class: "cp-kicker" }, `${model.labels.style} · ${model.labels.color}`),
        h("h3", { class: "cp-h1" }, model.title),
        h("p", { class: "cp-lead" }, model.tagline),
        h("div", { class: "cp-hero-actions" }, cta("立即體驗"), h("button", { type: "button", class: "cp-btn-ghost", on: { click: () => onTriggerToast("已預覽次要行動按鈕") } }, "查看案例")),
      );

    case "hero-fullscreen-media":
      return h(
        "section",
        { class: "cp-hero cp-hero-media" },
        h("div", { class: "cp-hero-copy" }, h("span", { class: "cp-kicker" }, "FULL-BLEED MEDIA"), h("h3", { class: "cp-h1" }, model.title), h("p", { class: "cp-lead" }, model.tagline), h("div", { class: "cp-hero-actions" }, cta("進入互動舞台"))),
      );

    case "hero-typographic":
      return h(
        "section",
        { class: "cp-hero cp-hero-type" },
        h("span", { class: "cp-kicker" }, "ISSUE 2026 / EDITORIAL"),
        h("h3", { class: "cp-h1 cp-h1-xl" }, model.title),
        h("div", { class: "cp-hero-foot" }, h("p", { class: "cp-lead" }, model.tagline), cta("閱讀全文")),
      );

    case "hero-product-screenshot":
      return h(
        "section",
        { class: "cp-hero cp-hero-shot" },
        h("div", { class: "cp-hero-copy" }, h("span", { class: "cp-kicker" }, "WORKSPACE PREVIEW"), h("h3", { class: "cp-h1" }, model.title), h("p", { class: "cp-lead" }, model.tagline), h("div", { class: "cp-hero-actions" }, cta("免費試用"))),
        h("div", { class: "cp-shot-frame" }, h("div", { class: "cp-shot-dots" }, h("i"), h("i"), h("i")), h("div", { class: "cp-shot-body" }, h("span", { class: "cp-chip" }, "LIVE UI"), h("p", {}, "100% 依選定風格、配色與版型渲染之操作畫面示意"))),
      );

    case "hero-with-form":
      return h(
        "section",
        { class: "cp-hero cp-hero-center" },
        h("span", { class: "cp-kicker" }, "EARLY ACCESS"),
        h("h3", { class: "cp-h1" }, model.title),
        h("p", { class: "cp-lead" }, model.tagline),
        h("div", { class: "cp-inline-form" }, h("input", { type: "email", placeholder: "name@studio.tw", "aria-label": "電子信箱" }), cta("加入候補")),
      );

    case "logo-cloud":
      return h("section", { class: "cp-band cp-logos" }, h("span", { class: "cp-kicker" }, "TRUSTED BY TEAMS"), h("div", { class: "cp-logo-row" }, ["NORTHGATE", "KINETIC LAB", "MODULAR", "VECTRA", "ARC STUDIO"].map((n) => h("span", { class: "cp-logo-pill" }, n))));

    case "press-mentions":
      return h("section", { class: "cp-band cp-logos" }, h("span", { class: "cp-kicker" }, "FEATURED IN"), h("div", { class: "cp-logo-row" }, ["DESIGN WEEKLY", "TYPOGRAPHICA", "TECH REVIEW", "MAKER TIMES"].map((n) => h("span", { class: "cp-logo-pill" }, n))));

    case "stats-band":
      return h(
        "section",
        { class: "cp-grid" },
        miniCard("PERFORMANCE", "99 / 100", "Lighthouse 效能評分實測"),
        miniCard("ADOPTION", "14,200+", "設計師與獨立開發者收藏"),
        miniCard("DELIVERY", "1 份單檔", "零建置依賴雙擊即可預覽"),
      );

    case "testimonial-cards":
      return h(
        "section",
        { class: "cp-grid cp-grid-2" },
        miniCard("PRODUCT LEAD · LIN", "「終於不用靠猜詞寫規格」", "選好版型與材質直接點放大看整頁感覺，定稿速度比以往快三倍。"),
        miniCard("ENGINEER · CHEN", "「匯出的 HTML 骨架很乾淨」", "CSS 變數、配色與動效都已經準備好，接手後直接補內容。"),
      );

    case "testimonial-single":
      return h("blockquote", { class: "cp-quote" }, h("p", {}, "「好的設計工具不該給你更多雜訊，而是把結構、比例與互動回饋清楚擺在眼前。」"), h("footer", {}, "— 設計系統主理人 · Taipei Studio"));

    case "case-study-teaser":
      return h(
        "section",
        { class: "cp-split-block" },
        h("div", {}, h("span", { class: "cp-chip" }, "CASE STUDY"), h("h4", { class: "cp-sec-h" }, "從草圖到可展示產品頁的 48 小時"), h("p", { class: "cp-card-desc" }, "統一套用雙層圓角與聚光互動後，首屏轉換率提升 34%。")),
        miniCard("RESULT", "+34%", "首屏互動點擊率提升"),
      );

    case "feature-grid":
      return h(
        "section",
        { class: "cp-grid" },
        miniCard("01 / LAYOUT", "版型骨架", model.labels.layout, "cp-card-main"),
        miniCard("02 / STYLE", "表面與配色", `${model.labels.style} · ${model.labels.color}`, "cp-card-b"),
        miniCard("03 / MOTION", "互動回饋", model.labels.motion, "cp-card-c"),
      );

    case "bento-features":
      return h(
        "section",
        { class: "cp-grid cp-bento" },
        miniCard("LEAD MODULE", "即時合成整頁結構", `目前採「${model.labels.layout}」搭配「${model.labels.style}」與「${model.labels.color}」。`, "cp-bento-lead"),
        miniCard("TOKENS", "設計變數一致", "背景、前景、圓角與框線自動連動"),
        miniCard("EXPORT", "單檔原型下載", "內含完整動效與設計系統變數"),
      );

    case "feature-alternating":
      return h(
        "section",
        { class: "cp-alt" },
        h("div", { class: "cp-alt-row" }, h("div", {}, h("span", { class: "cp-chip" }, "STEP 01"), h("h4", { class: "cp-sec-h" }, "結構先行，不再盲目調色"), h("p", { class: "cp-card-desc" }, "先確定瀏覽動線與資訊比重，再套用材質和微互動。")), h("div", { class: "cp-alt-box" }, "WIREFRAME")),
        h("div", { class: "cp-alt-row is-rev" }, h("div", {}, h("span", { class: "cp-chip" }, "STEP 02"), h("h4", { class: "cp-sec-h" }, "把技術細節收進配方裡"), h("p", { class: "cp-card-desc" }, "無障礙對比、響應式斷點與減動效退場一併附在規格中。")), h("div", { class: "cp-alt-box" }, "TOKENS")),
      );

    case "feature-tabs": {
      const tabCopies = [
        ["總覽模式", `結合「${model.labels.layout}」結構與「${model.labels.style} · ${model.labels.color}」呈現。`],
        ["規格參數", `圓角 ${model.cssVars["--cp-radius"]} · 色彩模式 ${model.colorMode === "dark" ? "深色" : "淺色"} · 高對比 ${model.highContrast ? "開啟" : "標準"}。`],
        ["動態回饋", `目前設定「${model.labels.motion}」，捲動與點擊元件已套用對應動態。`],
      ];
      const [tTitle, tDesc] = tabCopies[activeTab] ?? tabCopies[0];
      return h(
        "section",
        { class: "cp-band" },
        h("div", { class: "cp-sec-head" }, h("h4", { class: "cp-sec-h" }, "分頁切換示範"), makeTabs(["總覽", "規格", "動態"], activeTab, hasFx("shared-pill"), onTabChange)),
        miniCard(`TAB 0${activeTab + 1}`, tTitle, tDesc),
      );
    }

    case "how-it-works":
      return h(
        "section",
        { class: "cp-grid" },
        miniCard("STEP 01", "挑出結構區塊", "依網站目標排出導覽、主視覺、功能與頁尾順序。"),
        miniCard("STEP 02", "預覽互動換皮", "在沙盒測試風格、配色、動效與桌機／手機響應。"),
        miniCard("STEP 03", "匯出交給 AI", "複製提示詞或下載單檔 HTML 骨架馬上開工。"),
      );

    case "comparison-table":
      return h(
        "section",
        { class: "cp-band" },
        h("h4", { class: "cp-sec-h" }, "規格對照表"),
        h(
          "div",
          { class: "cp-table-wrap" },
          h("div", { class: "cp-table-row is-head" }, h("span", {}, "能力項目"), h("span", {}, "罐頭模板"), h("span", {}, "配方圖鑑沙盒")),
          h("div", { class: "cp-table-row" }, h("span", {}, "依區塊順序組裝"), h("span", {}, "固定不可調"), h("span", {}, "即時重排連動")),
          h("div", { class: "cp-table-row" }, h("span", {}, "單檔 HTML 骨架"), h("span", {}, "無"), h("span", {}, "含動效一鍵下載")),
        ),
      );

    case "integrations-grid":
      return h(
        "section",
        { class: "cp-band" },
        h("span", { class: "cp-kicker" }, "ECOSYSTEM"),
        h("div", { class: "cp-grid" }, ["HTML5 原生", "Tailwind CSS", "React / Vite", "Next.js", "Astro", "Vercel 部署"].map((t) => h("div", { class: "cp-mini-pill" }, t))),
      );

    case "pricing-table": {
      const prices = yearlyBilling ? ["NT$ 0", "NT$ 490", "NT$ 1,290"] : ["NT$ 0", "NT$ 620", "NT$ 1,590"];
      const suffix = yearlyBilling ? " / 月（年繳 8 折）" : " / 月";
      return h(
        "section",
        { class: "cp-band" },
        h(
          "div",
          { class: "cp-sec-head" },
          h("h4", { class: "cp-sec-h" }, "方案定價"),
          h("button", { type: "button", class: ["cp-bill-btn", yearlyBilling && "is-on"], "aria-pressed": String(yearlyBilling), on: { click: onToggleBilling } }, yearlyBilling ? "目前：年繳（省 20%）· 切回月繳" : "目前：月繳 · 點擊切換年繳省 20%"),
        ),
        h(
          "div",
          { class: "cp-grid" },
          h("article", { class: "cp-card" }, h("span", { class: "cp-chip" }, "STARTER"), h("h4", { class: "cp-card-title" }, prices[0]), h("p", { class: "cp-card-desc" }, "單人離線配方與骨架匯出")),
          h("article", { class: "cp-card cp-plan-featured" }, h("span", { class: "cp-chip" }, "PRO · 推薦"), h("h4", { class: "cp-card-title" }, `${prices[1]}${suffix}`), h("p", { class: "cp-card-desc" }, "無限收藏組合與設計系統變數")),
          h("article", { class: "cp-card" }, h("span", { class: "cp-chip" }, "STUDIO"), h("h4", { class: "cp-card-title" }, `${prices[2]}${suffix}`), h("p", { class: "cp-card-desc" }, "多品牌風格與團隊分享連結")),
        ),
      );
    }

    case "cta-band":
      return h("section", { class: "cp-cta-band" }, h("div", {}, h("h4", { class: "cp-sec-h" }, `準備好開始打造「${model.title}」了嗎？`), h("p", { class: "cp-card-desc" }, "立即下載 HTML 骨架原型或複製完整提示詞規格。")), cta("立即啟動"));

    case "newsletter-signup":
      return h("section", { class: "cp-band cp-cta-band" }, h("div", {}, h("h4", { class: "cp-sec-h" }, "訂閱雙週版型靈感通訊"), h("p", { class: "cp-card-desc" }, "精選動效拆解與現代 CSS 寫法，無廣告。")), h("div", { class: "cp-inline-form" }, h("input", { type: "email", placeholder: "you@example.com", "aria-label": "訂閱信箱" }), cta("訂閱")));

    case "contact-form":
      return h(
        "section",
        { class: "cp-band" },
        h("h4", { class: "cp-sec-h" }, "聯絡與需求表單"),
        h("div", { class: "cp-form-mock" }, h("input", { type: "text", placeholder: "你的稱呼", "aria-label": "姓名" }), h("input", { type: "email", placeholder: "聯絡信箱", "aria-label": "信箱" }), cta("送出訊息")),
      );

    case "faq-accordion": {
      const items = [
        ["區塊順序怎麼調整？", "在每個區塊右上角按 ↑ 或 ↓ 即可即時調換前後位置，右欄提示詞也會同步重排。"],
        ["匯出的單檔 HTML 可以直接用嗎？", "可以，內含完整 :root 變數、區塊語意與零依賴互動動效腳本，雙擊即可預覽或給 AI 補充內容。"],
        ["套用個人風格會不會蓋掉顏色？", "當個人風格勾選接管色彩或字體時，預覽舞台與匯出變數會優先採用你的個人設定。"],
      ];
      return h(
        "section",
        { class: "cp-band" },
        h("h4", { class: "cp-sec-h" }, "常見問題"),
        h(
          "div",
          { class: "cp-faq-list" },
          items.map(([q, a], i) => {
            const isOpen = openFaq === i;
            return h("div", { class: ["cp-faq-item", isOpen && "is-open"] }, h("button", { type: "button", class: "cp-faq-q", "aria-expanded": String(isOpen), on: { click: () => onToggleFaq(isOpen ? -1 : i) } }, q, h("span", {}, isOpen ? "−" : "+")), isOpen && h("p", { class: "cp-faq-a" }, a));
          }),
        ),
      );
    }

    case "blog-list":
      return h(
        "section",
        { class: "cp-grid cp-grid-2" },
        miniCard("2026-11 · DESIGN", "如何用雙層圓角消除預設卡片的廉價感", "拆解外框內距與內核圓角的等差計算比例。"),
        miniCard("2026-11 · CSS", "用原生 view() 時間軸取代笨重捲動套件", "實測 60fps 進場動態與 prefers-reduced-motion 寫法。"),
      );

    case "gallery-grid":
      return h("section", { class: "cp-grid" }, ["視覺圖稿 01", "互動原型 02", "細節放大 03"].map((t, i) => h("div", { class: "cp-media-tile" }, h("span", { class: "cp-chip" }, `0${i + 1}`), h("strong", {}, t))));

    case "team-grid":
      return h("section", { class: "cp-grid" }, [["林設計師", "設計系統架構"], ["陳工程師", "前端動效與效能"], ["王研究員", "無障礙與可用性"]].map(([n, r]) => miniCard("TEAM", n, r)));

    case "timeline":
      return h("section", { class: "cp-band" }, h("h4", { class: "cp-sec-h" }, "演進時間軸"), h("ol", { class: "cp-timeline" }, [h("li", {}, "Phase 1：引擎驗證與跨主題資料檢查"), h("li", {}, "Phase 2：網頁模組擴充與即時合成預覽"), h("li", {}, "Phase 3：整頁積木沙盒與單檔 HTML 骨架匯出")]));

    case "about-story":
      return h("section", { class: "cp-band" }, h("span", { class: "cp-chip" }, "OUR STORY"), h("h4", { class: "cp-sec-h" }, `關於「${model.title}」`), h("p", { class: "cp-card-desc" }, "我們把網頁拆解成可學習、可組合的建築積木，讓缺乏技術背景的創作者也能穩健交付高質感網站。"));

    case "video-section":
      return h("section", { class: "cp-video-box" }, h("span", { class: "cp-play-dot" }, "▶"), h("div", {}, h("h4", { class: "cp-sec-h" }, "90 秒產品操作展示"), h("p", { class: "cp-card-desc" }, "示範如何挑選版型與風格，一鍵輸出單檔可執行原型。")));

    case "project-showcase":
      return h("section", { class: "cp-grid cp-grid-2" }, miniCard("PROJECT 01", "AI 音訊合成控台", "實體硬體風格 + 按壓 LED 指示回饋。"), miniCard("PROJECT 02", "知識筆記長文誌", "溫潤紙本底色 + 固定目錄側欄。"));

    case "map-location":
      return h("section", { class: "cp-split-block" }, h("div", {}, h("span", { class: "cp-chip" }, "STUDIO LOCATION"), h("h4", { class: "cp-sec-h" }, "台北市大安區創意工作室"), h("p", { class: "cp-card-desc" }, "週一至週五 10:00 – 18:00 開放預約實體交流。")), h("div", { class: "cp-media-tile" }, h("strong", {}, "📍 MAP VIEW")));

    case "link-list":
      return h("section", { class: "cp-link-stack" }, ["作品集主站 ↗", "設計系統文件 ↗", "聯絡合作信箱 ↗"].map((t) => h("button", { type: "button", class: "cp-link-row" }, t)));

    case "footer-columns":
      return h("footer", { class: "cp-footer cp-footer-cols" }, h("div", {}, h("strong", {}, model.title), h("p", { class: "cp-card-desc" }, "模組化網頁靈感與規格工坊")), h("div", {}, h("b", {}, "產品"), h("span", {}, "版型庫"), h("span", {}, "動效實驗")), h("div", {}, h("b", {}, "資源"), h("span", {}, "設計準則"), h("span", {}, "單檔匯出")));

    case "footer-minimal":
    default:
      return h("footer", { class: "cp-footer cp-footer-min" }, h("span", {}, `© 2026 ${model.title}`), h("span", {}, `${model.labels.layout} · ${model.labels.style} · ${model.labels.color}`));
  }
}
