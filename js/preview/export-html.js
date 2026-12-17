// 單檔 HTML 骨架原型產生器：把目前配方的設計變數、視覺材質、頁面區塊順序與動態特效打包成可立即體驗的獨立 .html 檔（零外部函式庫依賴）。
import { offlineDomSource } from "../ui/dom.js";
import { taskWorkbench, taskCss } from "./task-workbench.js";
import { buildCompositeModel, DEFAULT_SANDBOX_SECTIONS } from "./composite.js";

function escHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderSectionHtml(slug, model, hasFx) {
  const title = escHtml(model.title);
  const tagline = escHtml(model.tagline);
  const layoutLabel = escHtml(model.labels.layout);
  const styleLabel = escHtml(model.labels.style);
  const colorLabel = escHtml(model.labels.color);
  const motionLabel = escHtml(model.labels.motion);
  const ctaBtn = (label) =>
    hasFx("kinetic-type-hover")
      ? `<button type="button" class="btn kbtn"><span class="ktrack"><span>${label}</span><span aria-hidden="true">${label}</span></span></button>`
      : `<button type="button" class="btn">${label}</button>`;

  switch (slug) {
    case "announcement-bar":
      return `<div class="announce" data-module="web.section.announcement-bar"><span>NEW · ${title} 原型已就緒</span><span>查看亮點 →</span></div>`;
    case "navbar-sticky":
    case "navbar-mega-menu":
      return `<header class="nav" data-module="web.section.${escHtml(slug)}"><strong>${title}</strong><nav><a href="#features">功能</a><a href="#pricing">方案</a><a href="#faq">問答</a></nav>${ctaBtn("開始體驗")}</header>`;
    case "hero-centered":
    case "hero-fullscreen-media":
    case "hero-typographic":
    case "hero-with-form":
      return `<section class="card hero center reveal" data-module="web.section.${escHtml(slug)}"><p class="chip">${styleLabel} · ${colorLabel}</p><h1 class="hero-title">${title}</h1><p class="muted">${tagline}</p><div class="actions">${ctaBtn("立即開始")}</div></section>`;
    case "hero-split":
    case "hero-product-screenshot":
      return `<section class="card hero split reveal" data-module="web.section.${escHtml(slug)}"><div><p class="chip">${styleLabel} · ${colorLabel}</p><h1 class="hero-title">${title}</h1><p class="muted">${tagline}</p><div class="actions">${ctaBtn("立即開始")}</div></div><div class="visual curtain-box"><span class="count-num" data-target="98.4">98.4</span><small>${layoutLabel}</small></div></section>`;
    case "logo-cloud":
    case "press-mentions":
      return `<section class="card logos reveal" data-module="web.section.${escHtml(slug)}"><p class="chip">TRUSTED PARTNERS</p><div class="logo-row"><span>STUDIO ONE</span><span>NORTHGATE</span><span>MODULAR</span><span>KINETIC</span></div></section>`;
    case "testimonial-single":
      return `<blockquote class="card quote reveal" data-module="web.section.testimonial-single"><p>「結構清楚的頁面骨架，能讓風格、配色與動效各自發揮最大張力。」</p><footer>— ${title} 使用見證</footer></blockquote>`;
    case "feature-tabs":
      return `<section id="features" class="card reveal" data-module="web.section.feature-tabs"><div class="head"><h2>分頁式功能展示</h2><div class="tabs">${hasFx("shared-pill") ? '<i class="tab-thumb"></i>' : ""}<button type="button" class="tab is-on" data-tab="0">總覽</button><button type="button" class="tab" data-tab="1">規格</button><button type="button" class="tab" data-tab="2">動態</button></div></div><p class="tab-panel" data-panel="0">${layoutLabel} × ${styleLabel} × ${colorLabel} 組合預覽。</p><p class="tab-panel" data-panel="1" hidden>色彩模式：${model.colorMode === "dark" ? "深色" : "淺色"} · 圓角 ${escHtml(model.cssVars["--cp-radius"])}。</p><p class="tab-panel" data-panel="2" hidden>動態設定：${motionLabel}。</p></section>`;
    case "pricing-table":
      return `<section id="pricing" class="card reveal" data-module="web.section.pricing-table"><div class="head"><h2>方案定價</h2><button type="button" class="bill-toggle" data-yearly="0">切換年繳（省 20%）</button></div><div class="grid3"><div class="card inner-card"><strong>Starter</strong><h3 class="price" data-month="NT$ 0" data-year="NT$ 0">NT$ 0</h3><p class="muted">個人專案與骨架試作</p></div><div class="card inner-card featured"><strong>Pro · 推薦</strong><h3 class="price" data-month="NT$ 620/月" data-year="NT$ 490/月">NT$ 620/月</h3><p class="muted">完整風格與跨裝置預覽</p></div><div class="card inner-card"><strong>Studio</strong><h3 class="price" data-month="NT$ 1,590/月" data-year="NT$ 1,290/月">NT$ 1,590/月</h3><p class="muted">團隊設計規範共享</p></div></div></section>`;
    case "faq-accordion":
      return `<section id="faq" class="card reveal" data-module="web.section.faq-accordion"><h2>常見問題</h2><details open class="faq"><summary>可以直接把這份 HTML 交給 AI 精修嗎？</summary><p>可以。檔案已標記好設計變數與各區塊 data-module 順序，可直接接手補充真實內容。</p></details><details class="faq"><summary>如何調整顏色與字體？</summary><p>直接調整頂部的 :root 自訂屬性即可全站連動。</p></details></section>`;
    case "cta-band":
    case "newsletter-signup":
    case "contact-form":
      return `<section class="card cta reveal" data-module="web.section.${escHtml(slug)}"><div><h2>準備好啟動「${title}」了嗎？</h2><p class="muted">${tagline}</p></div>${ctaBtn("送出／開始")}</section>`;
    case "footer-columns":
    case "footer-minimal":
      return `<footer class="footer" data-module="web.section.${escHtml(slug)}"><span>© 2026 ${title}</span><span>${layoutLabel} · ${styleLabel} · ${colorLabel}</span></footer>`;
    default:
      return `<section id="features" class="card reveal" data-module="web.section.${escHtml(slug)}"><p class="chip">${escHtml(slug.toUpperCase())}</p><div class="grid3"><div class="card inner-card"><strong>版型骨架</strong><p class="muted">${layoutLabel}</p></div><div class="card inner-card"><strong>風格與配色</strong><p class="muted">${styleLabel} · ${colorLabel}</p></div><div class="card inner-card"><strong>動態設定</strong><p class="muted">${motionLabel}</p></div></div></section>`;
  }
}

/**
 * 產生乾淨、零外部依賴、具備完整視覺材質與原生動效的單檔 .html 骨架原型。
 */
export function buildPrototypeHtml(domain, recipe, personalStyle = null) {
  const model = buildCompositeModel(domain, recipe, personalStyle);
  const fx = new Set(model.motionEffects);
  const hasFx = (name) => model.motionIntensity !== "none" && fx.has(name);
  const displaySections = model.usingDefaultSections ? DEFAULT_SANDBOX_SECTIONS : model.sections;
  const v = model.cssVars;
  const workbenchEffects = ["list-reorder", "completion-feedback"].filter(hasFx);
  const taskLayout = ["kanban", "step-workbench"].includes(model.layoutSlug) ? model.layoutSlug : "";
  const hasWorkbench = taskLayout || workbenchEffects.length > 0;
  const sectionBody = displaySections.map((s) => renderSectionHtml(s.slug, model, hasFx)).join("\n    ");
  const commentMeta = [
    `標題：${model.title}`,
    `版型：${model.labels.layout}`,
    `風格：${model.labels.style}`,
    `配色：${model.labels.color}`,
    `動態：${model.labels.motion}`,
    `區塊順序：${displaySections.map((s) => s.id).join(" -> ")}`,
  ].join("\n  ");

  const hasSidebar = ["sidebar-shell", "sticky-sidebar", "holy-grail", "master-detail"].includes(model.layoutSlug);
  const hasRightRail = ["holy-grail", "command-center"].includes(model.layoutSlug);

  const styleTextures = {
    "double-bezel": `body { box-shadow: inset 0 0 0 8px color-mix(in srgb, var(--fg) 6%, var(--bg)); }`,
    "tactile-hardware": `.btn { box-shadow: 0 3px 0 color-mix(in srgb, var(--fg) 75%, transparent); }`,
    "aurora-mesh": `body { background-image: radial-gradient(ellipse 70% 45% at 50% -10%, color-mix(in srgb, var(--accent) 32%, transparent), transparent 65%); }`,
    glassmorphism: `body { background-image: radial-gradient(circle at 18% 20%, #ec4899 0, transparent 36%), radial-gradient(circle at 86% 78%, #06b6d4 0, transparent 38%); } .card { backdrop-filter: blur(12px); }`,
    "dark-tech": `body { background-image: linear-gradient(rgb(255 255 255 / 0.04) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.04) 1px, transparent 1px); background-size: 24px 24px; }`,
    "linear-obsidian": `body { background-image: radial-gradient(ellipse at 50% 0%, rgb(99 102 241 / 0.16), transparent 55%); }`,
    risograph: `body { background-image: radial-gradient(circle at 90% 10%, rgb(255 77 109 / 0.14) 0 80px, transparent 81px), radial-gradient(circle at 12% 85%, rgb(0 180 216 / 0.12) 0 90px, transparent 91px); }`,
    blueprint: `body { background-image: linear-gradient(rgb(255 255 255 / 0.12) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.12) 1px, transparent 1px); background-size: 20px 20px; }`,
    "cyber-hud": `body { background-image: repeating-linear-gradient(0deg, rgb(6 182 212 / 0.05) 0 1px, transparent 1px 6px); }`,
  }[model.styleSlug] ?? "";

  const motionCss = [
    hasFx("smooth-scroll") ? "html { scroll-behavior: smooth; }" : "",
    hasFx("hover-lift") ? ".inner-card, .card { transition: transform 0.22s ease, box-shadow 0.22s ease; } .inner-card:hover { transform: translateY(-4px); }" : "",
    hasFx("tilt-3d") ? ".inner-card:hover { transform: perspective(500px) rotateX(4deg) rotateY(-6deg); }" : "",
    hasFx("button-press") ? ".btn:active { transform: scale(0.95); }" : "",
    hasFx("kinetic-type-hover") ? ".kbtn { height: 38px; overflow: hidden; padding-block: 0; line-height: 38px; } .ktrack { display: flex; flex-direction: column; transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1); } .kbtn:hover .ktrack { transform: translateY(-50%); }" : "",
    hasFx("spotlight-border") ? ".card::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: radial-gradient(180px circle at var(--mx, -200px) var(--my, -200px), color-mix(in srgb, var(--accent) 18%, transparent), transparent 70%); }" : "",
    hasFx("text-reveal") ? "@keyframes riseIn { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } } .hero-title { animation: riseIn 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both; }" : "",
    hasFx("page-load-stagger") ? "@keyframes staggerFade { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } } .reveal { animation: staggerFade 0.5s ease-out both; }" : "",
    hasFx("split-curtain") ? "@keyframes curtainOpen { from { clip-path: inset(0 50% 0 50%); } to { clip-path: inset(0); } } .curtain-box { animation: curtainOpen 0.6s cubic-bezier(0.16, 1, 0.3, 1) both; }" : "",
    hasFx("image-hover-zoom") ? ".visual { transition: transform 0.35s ease; } .visual:hover { transform: scale(1.04); }" : "",
    hasFx("scroll-driven-css") ? "@supports (animation-timeline: view()) { .reveal { animation: staggerFade linear both; animation-timeline: view(); animation-range: entry 0% cover 32%; } }" : "",
    hasFx("scroll-reveal") ? ".reveal { opacity: 0; transform: translateY(14px); transition: opacity 0.45s ease, transform 0.45s ease; } .reveal.is-visible { opacity: 1; transform: none; }" : "",
    hasFx("shared-pill") ? ".tabs { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); background: color-mix(in srgb, var(--fg) 8%, transparent); padding: 3px; border-radius: 99px; } .tab { position: relative; z-index: 1; border: 0; background: transparent; } .tab-thumb { position: absolute; top: 3px; left: 3px; width: calc(33.33% - 2px); height: calc(100% - 6px); border-radius: 99px; background: var(--accent); opacity: 0.22; transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1); transform: translateX(calc(var(--idx, 0) * 100%)); }" : "",
    hasFx("marquee") ? ".proto-marquee { overflow: hidden; white-space: nowrap; font-weight: 800; font-size: 13px; color: var(--accent); padding: 8px 0; border-block: 1px solid color-mix(in srgb, var(--fg) 14%, transparent); } .proto-marquee-track { display: inline-block; animation: protoMq 14s linear infinite; } @keyframes protoMq { to { transform: translateX(-50%); } }" : "",
    hasFx("scroll-progress") ? ".proto-progress { position: fixed; top: 0; left: 0; right: 0; height: 3px; background: var(--accent); transform-origin: left; transform: scaleX(var(--scroll, 0)); z-index: 60; pointer-events: none; }" : "",
    hasFx("cursor-follower") ? ".proto-cursor { position: fixed; width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--accent); pointer-events: none; transform: translate(-50%, -50%); z-index: 70; left: -40px; top: -40px; }" : "",
    hasFx("spring-expand") ? ".spring-body { max-height: 0; overflow: hidden; opacity: 0; transition: all 0.34s cubic-bezier(0.34, 1.56, 0.64, 1); } .spring-box.is-open .spring-body { max-height: 80px; opacity: 1; margin-top: 8px; }" : "",
  ].filter(Boolean).join("\n    ");

  const marqueeHtml = hasFx("marquee") ? `<div class="proto-marquee" aria-hidden="true"><div class="proto-marquee-track">ZERO BUILD · NATIVE CSS MOTION · DESIGN TOKENS · SINGLE FILE PROTOTYPE · ZERO BUILD · NATIVE CSS MOTION · </div></div>` : "";
  const springHtml = hasFx("spring-expand") ? `<div class="card spring-box"><button type="button" class="bill-toggle spring-btn" aria-expanded="false">點此體驗物理彈簧展開 ▾</button><div class="spring-body"><p class="muted">套用 cubic-bezier(0.34, 1.56, 0.64, 1) 回彈曲線，無須依賴外部動畫庫。</p></div></div>` : "";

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
    body { margin: 0; background: var(--bg); color: var(--fg); font-family: var(--font-body); line-height: 1.65; min-height: 100vh; overflow-wrap: anywhere; }
    .shell { max-width: 1180px; margin: 0 auto; padding: 24px 20px 80px; display: ${hasSidebar || hasRightRail ? "grid" : "block"}; grid-template-columns: ${hasSidebar && hasRightRail ? "200px minmax(0, 1fr) 200px" : hasSidebar ? "220px minmax(0, 1fr)" : "minmax(0, 1fr) 220px"}; gap: 20px; }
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
    .grid3 { display: grid; grid-template-columns: ${model.layoutSlug === "bento-grid" ? "1.5fr 1fr 1fr" : "repeat(3, minmax(0, 1fr))"}; gap: 14px; }
    .featured { outline: 2px solid var(--accent); }
    .head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
    .tabs { display: flex; gap: 6px; }
    .faq { border-top: 1px solid color-mix(in srgb, var(--fg) 15%, transparent); padding: 10px 0; }
    .faq summary { cursor: pointer; font-weight: 800; }
    .cta { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; }
    .logo-row { display: flex; flex-wrap: wrap; gap: 12px; font-weight: 800; opacity: 0.75; }
    .footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; font-size: 14px; color: var(--muted); padding-top: 16px; border-top: 1px solid color-mix(in srgb, var(--fg) 16%, transparent); }
    .proto-hud { position: fixed; right: 16px; bottom: 16px; z-index: 50; display: flex; gap: 6px; padding: 6px 10px; border-radius: 99px; border: var(--border); background: var(--surface); box-shadow: 0 6px 18px rgb(0 0 0 / 0.16); font-size: 12px; }
    .proto-hud button { cursor: pointer; font: inherit; font-weight: 700; border: 1px solid color-mix(in srgb, var(--fg) 22%, transparent); background: var(--bg); color: var(--fg); border-radius: 99px; padding: 4px 10px; }
    ${styleTextures}
    ${taskCss}
    ${motionCss}
    @media (max-width: 768px) { .shell, .hero.split, .grid3 { grid-template-columns: 1fr; } .side { position: static; } }
    @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
  </style>
</head>
<body class="cp-style-${escHtml(model.styleSlug)}">
  ${hasFx("scroll-progress") ? '<div class="proto-progress" aria-hidden="true"></div>' : ""}
  ${hasFx("cursor-follower") ? '<div class="proto-cursor" aria-hidden="true"></div>' : ""}
  <div class="shell">
    ${hasSidebar ? `<aside class="side"><strong>目錄導覽</strong><p class="muted">雙欄 / 側欄框架示意</p></aside>` : ""}
    <main class="main">
    ${marqueeHtml}
    ${hasWorkbench ? '<div id="task-workbench"></div>' : ""}
    ${sectionBody}
    ${springHtml}
    </main>
    ${hasRightRail ? `<aside class="side"><strong>即時輸出</strong><p class="muted">右側雙欄預覽檢視區</p></aside>` : ""}
  </div>
  <div class="proto-hud"><button type="button" id="proto-replay">重播動效</button>${model.hasDarkToggle ? '<button type="button" id="proto-theme">切換深淺</button>' : ""}</div>
  <script>
    ${hasWorkbench ? `${offlineDomSource()}
    ${taskWorkbench}
    document.querySelector("#task-workbench").append(taskWorkbench(${JSON.stringify(taskLayout)}, ${JSON.stringify(workbenchEffects)}));` : ""}
    document.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const root = btn.closest("[data-module]");
        const idx = btn.getAttribute("data-tab");
        const thumb = root.querySelector(".tab-thumb");
        if (thumb) thumb.style.setProperty("--idx", idx);
        root.querySelectorAll(".tab").forEach((b) => b.classList.toggle("is-on", b === btn));
        root.querySelectorAll(".tab-panel").forEach((p) => { p.hidden = p.getAttribute("data-panel") !== idx; });
      });
    });
    document.querySelectorAll(".bill-toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.classList.contains("spring-btn")) {
          const box = btn.closest(".spring-box");
          const open = !box.classList.contains("is-open");
          box.classList.toggle("is-open", open);
          btn.setAttribute("aria-expanded", String(open));
          return;
        }
        const yearly = btn.getAttribute("data-yearly") !== "1";
        btn.setAttribute("data-yearly", yearly ? "1" : "0");
        btn.textContent = yearly ? "切換回月繳" : "切換年繳（省 20%）";
        btn.closest("[data-module]").querySelectorAll(".price").forEach((p) => {
          p.textContent = p.getAttribute(yearly ? "data-year" : "data-month");
        });
      });
    });
    document.getElementById("proto-replay")?.addEventListener("click", () => {
      document.querySelectorAll(".reveal, .hero-title, .curtain-box").forEach((el) => {
        el.style.animation = "none";
        void el.offsetHeight;
        el.style.animation = "";
      });
    });
    document.getElementById("proto-theme")?.addEventListener("click", () => {
      const root = document.documentElement.style;
      const isDark = root.getPropertyValue("--bg").trim() === "#121318";
      root.setProperty("--bg", isDark ? ${JSON.stringify(v["--cp-bg"])} : "#121318");
      root.setProperty("--surface", isDark ? ${JSON.stringify(v["--cp-surface"])} : "#1c1e26");
      root.setProperty("--fg", isDark ? ${JSON.stringify(v["--cp-fg"])} : "#f1f3f8");
    });
    ${hasFx("spotlight-border") ? `document.addEventListener("pointermove", (e) => { document.querySelectorAll(".card").forEach((c) => { const r = c.getBoundingClientRect(); c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px"); }); });` : ""}
    ${hasFx("cursor-follower") ? `document.addEventListener("pointermove", (e) => { const cur = document.querySelector(".proto-cursor"); if (cur) { cur.style.left = e.clientX + "px"; cur.style.top = e.clientY + "px"; } });` : ""}
    ${hasFx("magnetic-button") ? `document.querySelectorAll(".btn").forEach((b) => { b.addEventListener("pointermove", (e) => { const r = b.getBoundingClientRect(); b.style.transform = "translate(" + Math.round((e.clientX - r.left - r.width / 2) * 0.2) + "px," + Math.round((e.clientY - r.top - r.height / 2) * 0.2) + "px)"; }); b.addEventListener("pointerleave", () => { b.style.transform = ""; }); });` : ""}
    ${hasFx("scroll-progress") ? `window.addEventListener("scroll", () => { const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight); document.documentElement.style.setProperty("--scroll", String(Math.min(1, window.scrollY / max))); });` : ""}
    ${hasFx("scroll-reveal") ? `const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("is-visible"); }), { threshold: 0.08 }); document.querySelectorAll(".reveal").forEach((el) => io.observe(el));` : ""}
    ${hasFx("count-up") ? `document.querySelectorAll(".count-num").forEach((el) => { const target = parseFloat(el.dataset.target || "98.4"); let cur = 0; const step = target / 18; const t = setInterval(() => { cur += step; if (cur >= target) { el.textContent = target + "%"; clearInterval(t); } else { el.textContent = cur.toFixed(1) + "%"; } }, 28); });` : ""}
  </script>
</body>
</html>
`;
}
