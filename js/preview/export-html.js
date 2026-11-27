// 單檔 HTML 骨架原型產生器：把目前配方的設計變數、頁面區塊順序與基礎互動打包成獨立 .html 檔。
import { buildCompositeModel, DEFAULT_SANDBOX_SECTIONS } from "./composite.js";

function escHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderSectionHtml(slug, model) {
  const title = escHtml(model.title);
  const tagline = escHtml(model.tagline);
  const layoutLabel = escHtml(model.labels.layout);
  const styleLabel = escHtml(model.labels.style);
  const motionLabel = escHtml(model.labels.motion);

  switch (slug) {
    case "announcement-bar":
      return `<div class="announce" data-module="web.section.announcement-bar"><span>NEW · ${title} 原型已就緒</span><span>查看亮點 →</span></div>`;
    case "navbar-sticky":
    case "navbar-mega-menu":
      return `<header class="nav" data-module="web.section.${escHtml(slug)}"><strong>${title}</strong><nav><a href="#features">功能</a><a href="#pricing">方案</a><a href="#faq">問答</a></nav><button type="button" class="btn">開始體驗</button></header>`;
    case "hero-centered":
    case "hero-fullscreen-media":
    case "hero-typographic":
    case "hero-with-form":
      return `<section class="card hero center" data-module="web.section.${escHtml(slug)}"><p class="chip">${styleLabel}</p><h1>${title}</h1><p class="muted">${tagline}</p><div class="actions"><button type="button" class="btn">立即開始</button></div></section>`;
    case "hero-split":
    case "hero-product-screenshot":
      return `<section class="card hero split" data-module="web.section.${escHtml(slug)}"><div><p class="chip">${styleLabel}</p><h1>${title}</h1><p class="muted">${tagline}</p><div class="actions"><button type="button" class="btn">立即開始</button></div></div><div class="visual"><span>98.4%</span><small>${layoutLabel}</small></div></section>`;
    case "logo-cloud":
    case "press-mentions":
      return `<section class="card logos" data-module="web.section.${escHtml(slug)}"><p class="chip">TRUSTED PARTNERS</p><div class="logo-row"><span>STUDIO ONE</span><span>NORTHGATE</span><span>MODULAR</span><span>KINETIC</span></div></section>`;
    case "testimonial-single":
      return `<blockquote class="card quote" data-module="web.section.testimonial-single"><p>「結構清楚的頁面骨架，能讓風格與內容各自發揮最大張力。」</p><footer>— ${title} 使用見證</footer></blockquote>`;
    case "feature-tabs":
      return `<section id="features" class="card" data-module="web.section.feature-tabs"><div class="head"><h2>分頁式功能展示</h2><div class="tabs"><button type="button" class="tab is-on" data-tab="0">總覽</button><button type="button" class="tab" data-tab="1">規格</button><button type="button" class="tab" data-tab="2">動態</button></div></div><p class="tab-panel" data-panel="0">${layoutLabel} × ${styleLabel} 組合預覽。</p><p class="tab-panel" data-panel="1" hidden>目前設定為 ${model.colorMode === "dark" ? "深色模式" : "淺色模式"}，圓角 ${escHtml(model.cssVars["--cp-radius"])}。</p><p class="tab-panel" data-panel="2" hidden>動態設定：${motionLabel}。</p></section>`;
    case "pricing-table":
      return `<section id="pricing" class="card" data-module="web.section.pricing-table"><div class="head"><h2>方案定價</h2><button type="button" class="bill-toggle" data-yearly="0">切換年繳（省 20%）</button></div><div class="grid3"><div class="card"><strong>Starter</strong><h3 class="price" data-month="NT$ 0" data-year="NT$ 0">NT$ 0</h3><p class="muted">個人專案與骨架試作</p></div><div class="card featured"><strong>Pro · 推薦</strong><h3 class="price" data-month="NT$ 620/月" data-year="NT$ 490/月">NT$ 620/月</h3><p class="muted">完整風格與跨裝置預覽</p></div><div class="card"><strong>Studio</strong><h3 class="price" data-month="NT$ 1,590/月" data-year="NT$ 1,290/月">NT$ 1,590/月</h3><p class="muted">團隊設計規範共享</p></div></div></section>`;
    case "faq-accordion":
      return `<section id="faq" class="card" data-module="web.section.faq-accordion"><h2>常見問題</h2><details open class="faq"><summary>可以直接把這份 HTML 交給 AI 精修嗎？</summary><p>可以。檔案已標記好設計變數與各區塊 data-module 順序。</p></details><details class="faq"><summary>如何修改顏色與字體？</summary><p>直接調整頂部的 :root 自訂屬性即可全站連動。</p></details></section>`;
    case "cta-band":
    case "newsletter-signup":
    case "contact-form":
      return `<section class="card cta" data-module="web.section.${escHtml(slug)}"><div><h2>準備好啟動「${title}」了嗎？</h2><p class="muted">${tagline}</p></div><button type="button" class="btn">送出／開始</button></section>`;
    case "footer-columns":
    case "footer-minimal":
      return `<footer class="footer" data-module="web.section.${escHtml(slug)}"><span>© 2026 ${title}</span><span>${layoutLabel} · ${styleLabel}</span></footer>`;
    default:
      return `<section id="features" class="card" data-module="web.section.${escHtml(slug)}"><p class="chip">${escHtml(slug.toUpperCase())}</p><div class="grid3"><div class="card"><strong>版型骨架</strong><p class="muted">${layoutLabel}</p></div><div class="card"><strong>視覺風格</strong><p class="muted">${styleLabel}</p></div><div class="card"><strong>動態設定</strong><p class="muted">${motionLabel}</p></div></div></section>`;
  }
}

/**
 * 產生乾淨、零相依、可直接雙擊預覽或交由 AI 補完內容的單檔 .html 骨架原型。
 */
export function buildPrototypeHtml(domain, recipe, personalStyle = null) {
  const model = buildCompositeModel(domain, recipe, personalStyle);
  const displaySections = model.usingDefaultSections ? DEFAULT_SANDBOX_SECTIONS : model.sections;
  const v = model.cssVars;
  const sectionBody = displaySections.map((s) => renderSectionHtml(s.slug, model)).join("\n    ");
  const commentMeta = [
    `標題：${model.title}`,
    `版型：${model.labels.layout}`,
    `風格：${model.labels.style}`,
    `動態：${model.labels.motion}`,
    `區塊順序：${displaySections.map((s) => s.id).join(" -> ")}`,
  ].join("\n  ");

  const hasSidebar = ["sidebar-shell", "sticky-sidebar", "holy-grail", "master-detail"].includes(model.layoutSlug);
  const hasSpotlight = model.motionIntensity !== "none" && model.motionEffects.includes("spotlight-border");

  return `<!doctype html>
<html lang="zh-Hant">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escHtml(model.title)} — 網站骨架原型</title>
  <!--
  配方圖鑑（Prompt Field Guide）單檔骨架原型
  ${escHtml(commentMeta)}
  -->
  <style>
    :root {
      --bg: ${v["--cp-bg"]};
      --surface: ${v["--cp-surface"]};
      --fg: ${v["--cp-fg"]};
      --muted: ${v["--cp-muted"]};
      --accent: ${v["--cp-accent"]};
      --radius: ${v["--cp-radius"]};
      --border: ${v["--cp-border"]};
      --shadow: ${v["--cp-shadow"]};
      --font-display: ${v["--cp-font-display"]};
      --font-body: ${v["--cp-font-body"]};
    }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--fg); font-family: var(--font-body); line-height: 1.65; }
    .shell { max-width: 1120px; margin: 0 auto; padding: 24px 20px 64px; display: ${hasSidebar ? "grid" : "block"}; grid-template-columns: 220px minmax(0, 1fr); gap: 20px; }
    .side { position: sticky; top: 20px; align-self: start; padding: 14px; border: var(--border); border-radius: var(--radius); background: var(--surface); font-size: 14px; }
    .main { display: flex; flex-direction: column; gap: 20px; min-width: 0; }
    .nav, .announce, .card { border: var(--border); border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); padding: 18px 20px; position: relative; }
    .nav { position: sticky; top: 12px; z-index: 10; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; backdrop-filter: blur(8px); }
    .nav nav { display: flex; gap: 16px; }
    .nav a { color: inherit; text-decoration: none; font-weight: 700; }
    .announce { display: flex; justify-content: space-between; font-size: 14px; padding: 10px 16px; }
    .hero.split { display: grid; grid-template-columns: 1.3fr 0.7fr; gap: 20px; align-items: center; }
    .hero.center { text-align: center; }
    h1, h2, h3 { font-family: var(--font-display); margin: 0 0 8px; line-height: 1.2; }
    h1 { font-size: clamp(28px, 4vw, 44px); }
    .muted { color: var(--muted); margin: 0; }
    .chip { font-size: 12px; font-weight: 800; color: var(--accent); margin: 0 0 6px; letter-spacing: 0.04em; }
    .btn, .tab, .bill-toggle { cursor: pointer; font: inherit; font-weight: 700; padding: 8px 16px; border-radius: var(--radius); border: var(--border); background: var(--accent); color: var(--bg); }
    .tab, .bill-toggle { background: var(--bg); color: var(--fg); }
    .tab.is-on { background: var(--accent); color: var(--bg); }
    .actions { margin-top: 16px; }
    .visual { display: grid; place-items: center; min-height: 140px; border: var(--border); border-radius: var(--radius); font-size: 28px; font-weight: 900; }
    .grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
    .featured { outline: 2px solid var(--accent); }
    .head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
    .tabs { display: flex; gap: 6px; }
    .faq { border-top: 1px solid color-mix(in srgb, var(--fg) 15%, transparent); padding: 10px 0; }
    .faq summary { cursor: pointer; font-weight: 800; }
    .cta { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; }
    .logo-row { display: flex; flex-wrap: wrap; gap: 12px; font-weight: 800; opacity: 0.75; }
    .footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; font-size: 14px; color: var(--muted); padding-top: 16px; border-top: 1px solid color-mix(in srgb, var(--fg) 16%, transparent); }
    ${hasSpotlight ? ".card::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: radial-gradient(180px circle at var(--mx, -200px) var(--my, -200px), color-mix(in srgb, var(--accent) 18%, transparent), transparent 70%); }" : ""}
    @media (max-width: 768px) { .shell, .hero.split, .grid3 { grid-template-columns: 1fr; } .side { position: static; } }
    @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
  </style>
</head>
<body>
  <div class="shell">
    ${hasSidebar ? `<aside class="side"><strong>目錄導覽</strong><p class="muted">雙欄 / 側欄框架示意</p></aside>` : ""}
    <main class="main">
    ${sectionBody}
    </main>
  </div>
  <script>
    document.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const root = btn.closest("[data-module]");
        const idx = btn.getAttribute("data-tab");
        root.querySelectorAll(".tab").forEach((b) => b.classList.toggle("is-on", b === btn));
        root.querySelectorAll(".tab-panel").forEach((p) => { p.hidden = p.getAttribute("data-panel") !== idx; });
      });
    });
    document.querySelectorAll(".bill-toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        const yearly = btn.getAttribute("data-yearly") !== "1";
        btn.setAttribute("data-yearly", yearly ? "1" : "0");
        btn.textContent = yearly ? "切換回月繳" : "切換年繳（省 20%）";
        btn.closest("[data-module]").querySelectorAll(".price").forEach((p) => {
          p.textContent = p.getAttribute(yearly ? "data-year" : "data-month");
        });
      });
    });
    ${hasSpotlight ? `document.addEventListener("pointermove", (e) => { document.querySelectorAll(".card").forEach((c) => { const r = c.getBoundingClientRect(); c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px"); }); });` : ""}
  </script>
</body>
</html>
`;
}
