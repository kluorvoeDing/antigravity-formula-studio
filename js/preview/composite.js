// 即時合成預覽引擎：把已選的「版型 × 頁面區塊順序 × 風格 × 具體配色 × 字體 × 形狀 × 動效 × 元件 × 個人風格」合成為可互動預覽舞台。
import { h, svg } from "../ui/dom.js";
import { indexDomain } from "../engine/domain.js";
import { getPalettes, parseColorPalette } from "./palettes.js";

const STYLE_TOKENS = {
  "swiss-minimal": { bg: "#ffffff", surface: "#f6f6f4", fg: "#111111", muted: "#5c5c5c", accent: "#e30613", radius: "0px", border: "1px solid #d4d4d0", shadow: "none" },
  "neo-brutalism": { bg: "#ffe45c", surface: "#ffffff", fg: "#111111", muted: "#333333", accent: "#ff5c8a", radius: "4px", border: "2.5px solid #111111", shadow: "4px 4px 0 #111111" },
  glassmorphism: { bg: "#1b285e", surface: "rgba(255,255,255,0.16)", fg: "#ffffff", muted: "#cbd5e1", accent: "#38bdf8", radius: "16px", border: "1px solid rgba(255,255,255,0.35)", shadow: "0 12px 30px rgba(0,0,0,0.28)" },
  editorial: { bg: "#f6f1e7", surface: "#fbf8f2", fg: "#1a1a1a", muted: "#6b655c", accent: "#b3261e", radius: "0px", border: "1px solid #d6cec0", shadow: "none" },
  "dark-tech": { bg: "#0a0a0f", surface: "#15151e", fg: "#e8e8ef", muted: "#8c8ea1", accent: "#3b82f6", radius: "12px", border: "1px solid rgba(255,255,255,0.12)", shadow: "0 8px 24px rgba(0,0,0,0.45)" },
  neumorphism: { bg: "#e0e5ec", surface: "#e0e5ec", fg: "#333d47", muted: "#64748b", accent: "#4f46e5", radius: "18px", border: "1px solid rgba(255,255,255,0.45)", shadow: "5px 5px 12px #b8bec8, -5px -5px 12px #ffffff" },
  claymorphism: { bg: "#fde8f0", surface: "#ffffff", fg: "#3a2e5c", muted: "#6d5f8f", accent: "#ff6b9d", radius: "22px", border: "1px solid rgba(255,255,255,0.9)", shadow: "0 10px 22px rgba(255,107,157,0.22), inset 0 -3px 0 rgba(0,0,0,0.06)" },
  skeuomorphism: { bg: "#dfd1b8", surface: "#f3ead8", fg: "#3b2a1a", muted: "#725941", accent: "#8b3a1e", radius: "8px", border: "1px solid #b5a387", shadow: "0 4px 10px rgba(59,42,26,0.2), inset 0 1px 0 #fff" },
  "flat-design": { bg: "#ecf0f1", surface: "#ffffff", fg: "#2c3e50", muted: "#64748b", accent: "#e74c3c", radius: "4px", border: "0 solid transparent", shadow: "none" },
  material: { bg: "#fffbfe", surface: "#f3edf7", fg: "#1c1b1f", muted: "#5f5b66", accent: "#6750a4", radius: "12px", border: "0 solid transparent", shadow: "0 4px 12px rgba(28,27,31,0.12)" },
  y2k: { bg: "#f3d9ff", surface: "rgba(255,255,255,0.75)", fg: "#2a1a5e", muted: "#5b4899", accent: "#ff4fd8", radius: "20px", border: "1.5px solid #93c5fd", shadow: "0 6px 16px rgba(147,51,234,0.2)" },
  "pixel-art": { bg: "#1d2b53", surface: "#29366f", fg: "#fff1e8", muted: "#a7b5df", accent: "#ff004d", radius: "0px", border: "2px solid #fff1e8", shadow: "3px 3px 0 #000000" },
  terminal: { bg: "#090d09", surface: "#0e150e", fg: "#33ff66", muted: "#22a845", accent: "#33ff66", radius: "0px", border: "1px solid #1f5c2d", shadow: "none" },
  "luxury-minimal": { bg: "#f7f4ef", surface: "#ffffff", fg: "#1b1a17", muted: "#756d60", accent: "#a8895c", radius: "0px", border: "1px solid #dfd7c8", shadow: "none" },
  "hand-drawn": { bg: "#fffdf6", surface: "#fff8dc", fg: "#2b2b2b", muted: "#68645a", accent: "#ff6b4a", radius: "8px", border: "2px solid #2b2b2b", shadow: "2px 3px 0 #2b2b2b" },
  bauhaus: { bg: "#f2ede3", surface: "#ffffff", fg: "#111111", muted: "#444444", accent: "#e1261c", radius: "0px", border: "2px solid #111111", shadow: "none" },
  memphis: { bg: "#fff3b0", surface: "#ffffff", fg: "#111111", muted: "#4a4a4a", accent: "#ff6fb5", radius: "8px", border: "2px solid #111111", shadow: "4px 4px 0 #111111" },
  organic: { bg: "#efe8dc", surface: "#faf6ee", fg: "#3e3427", muted: "#766956", accent: "#c0663b", radius: "22px", border: "1px solid rgba(62,52,39,0.14)", shadow: "0 8px 22px rgba(62,52,39,0.08)" },
  "double-bezel": { bg: "#eef0f5", surface: "#ffffff", fg: "#0d0f14", muted: "#626a7b", accent: "#0052ff", radius: "16px", border: "1px solid rgba(15,23,42,0.09)", shadow: "0 8px 22px rgba(15,23,42,0.07)" },
  "tactile-hardware": { bg: "#e4e6eb", surface: "#f8f9fb", fg: "#18181b", muted: "#63666f", accent: "#f97316", radius: "8px", border: "1px solid #c5c8d0", shadow: "0 3px 0 #aeb3bd" },
  "paper-ink": { bg: "#f8f6f1", surface: "#fffefb", fg: "#26231e", muted: "#716a5e", accent: "#c2410c", radius: "8px", border: "1px solid #e4dfd5", shadow: "none" },
  "kinetic-poster": { bg: "#ff9f0a", surface: "#ffffff", fg: "#161616", muted: "#383838", accent: "#161616", radius: "10px", border: "2px solid #161616", shadow: "none" },
  "aurora-mesh": { bg: "#090b12", surface: "#131724", fg: "#f3f5fa", muted: "#94a3b8", accent: "#3b82f6", radius: "14px", border: "1px solid rgba(255,255,255,0.14)", shadow: "0 12px 28px rgba(0,0,0,0.5)" },
  "bento-apple": { bg: "#f5f5f7", surface: "#ffffff", fg: "#1d1d1f", muted: "#6e6e73", accent: "#0071e3", radius: "20px", border: "1px solid rgba(0,0,0,0.06)", shadow: "0 8px 24px rgba(0,0,0,0.05)" },
  "linear-obsidian": { bg: "#0b0c10", surface: "#13151c", fg: "#f1f5f9", muted: "#94a3b8", accent: "#6366f1", radius: "14px", border: "1px solid rgba(255,255,255,0.09)", shadow: "inset 0 1px 0 rgba(255,255,255,0.12), 0 12px 28px rgba(0,0,0,0.45)" },
  risograph: { bg: "#fbf7f0", surface: "#ffffff", fg: "#1d3557", muted: "#457b9d", accent: "#ff4d6d", radius: "6px", border: "2px solid #1d3557", shadow: "4px 4px 0 rgba(255,77,109,0.68)" },
  blueprint: { bg: "#0b3c74", surface: "#0e4b8f", fg: "#f0f7ff", muted: "#bae6fd", accent: "#38bdf8", radius: "0px", border: "1px solid rgba(255,255,255,0.38)", shadow: "none" },
  "japanese-zen": { bg: "#f4f1ea", surface: "#faf8f3", fg: "#1c1917", muted: "#57534e", accent: "#b83b2a", radius: "0px", border: "1px solid #d6d3cb", shadow: "none" },
  "cyber-hud": { bg: "#050a12", surface: "#0a1624", fg: "#e0f7fa", muted: "#67e8f9", accent: "#06b6d4", radius: "2px", border: "1px solid rgba(6,182,212,0.55)", shadow: "0 0 14px rgba(6,182,212,0.16)" },
  "warm-saas": { bg: "#faf6ef", surface: "#ffffff", fg: "#2b2118", muted: "#736355", accent: "#d95d39", radius: "16px", border: "1px solid #e7ddd0", shadow: "0 6px 18px rgba(43,33,24,0.06)" },
};

const DARK_STYLE_SLUGS = new Set(["dark-tech", "terminal", "aurora-mesh", "pixel-art", "glassmorphism", "linear-obsidian", "blueprint", "cyber-hud"]);

const FONT_MAP = {
  "serif-display-sans-body": { display: '"Noto Serif TC", Georgia, serif', body: '"Noto Sans TC", system-ui, sans-serif' },
  "geometric-sans": { display: '"Noto Sans TC", system-ui, sans-serif', body: '"Noto Sans TC", system-ui, sans-serif' },
  "grotesque-sans": { display: '"Bricolage Grotesque", "Noto Sans TC", sans-serif', body: '"Noto Sans TC", system-ui, sans-serif' },
  "mono-accents": { display: '"Noto Sans TC", system-ui, sans-serif', body: '"Noto Sans TC", system-ui, sans-serif', mono: 'ui-monospace, "SF Mono", Menlo, monospace' },
  "all-serif": { display: '"Noto Serif TC", Georgia, serif', body: '"Noto Serif TC", Georgia, serif' },
  "condensed-display": { display: '"Bricolage Grotesque", "Noto Sans TC", sans-serif', body: '"Noto Sans TC", system-ui, sans-serif' },
  "rounded-sans": { display: '"Yuanti TC", "Noto Sans TC", sans-serif', body: '"Noto Sans TC", system-ui, sans-serif' },
};

export const DEFAULT_SANDBOX_SECTIONS = [
  { id: "web.section.navbar-sticky", slug: "navbar-sticky", zh: "固定頂部導覽列" },
  { id: "web.section.hero-split", slug: "hero-split", zh: "左右分割主視覺" },
  { id: "web.section.feature-grid", slug: "feature-grid", zh: "功能卡片網格" },
  { id: "web.section.pricing-table", slug: "pricing-table", zh: "方案定價表" },
  { id: "web.section.faq-accordion", slug: "faq-accordion", zh: "常見問題摺疊清單" },
  { id: "web.section.footer-minimal", slug: "footer-minimal", zh: "極簡頁尾" },
];

const slugOf = (id, prefix) => (id?.startsWith(prefix) ? id.slice(prefix.length) : null);

function isDarkHex(hex) {
  if (typeof hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(hex)) return false;
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.35;
}

/**
 * 純函式：由配方與個人風格推算即時合成預覽所需的所有模型、區塊、元件與 CSS 變數。
 */
export function buildCompositeModel(domain, recipe, personalStyle = null, { themeOverride = null } = {}) {
  const ix = indexDomain(domain);
  const nameOf = (id) => ix.modules.get(id)?.module.zh ?? null;

  const layoutId = recipe.picks.layout?.[0] ?? null;
  const styleId = recipe.picks.style?.[0] ?? null;
  const colorIds = recipe.picks.color ?? [];
  const typeIds = recipe.picks.typography ?? [];
  const shapeIds = recipe.picks.shape ?? [];
  const motionIds = recipe.picks.motion ?? [];
  const componentIds = recipe.picks.component ?? [];
  const mediaIds = recipe.picks.media ?? [];
  const siteTypeId = recipe.picks["site-type"]?.[0] ?? null;

  const sections = (recipe.picks.section ?? [])
    .map((id) => {
      const mod = ix.modules.get(id)?.module;
      const slug = slugOf(id, "web.section.");
      return mod && slug ? { id, slug, zh: mod.zh } : null;
    })
    .filter(Boolean);

  const layoutSlug = slugOf(layoutId, "web.layout.") || "single-column";
  const styleSlug = slugOf(styleId, "web.style.") || "default";
  const base = STYLE_TOKENS[styleSlug] ?? {
    bg: "#ffffff",
    surface: "#f4f4f2",
    fg: "#161616",
    muted: "#5c5c5c",
    accent: "#00a86b",
    radius: "12px",
    border: "1.5px solid #161616",
    shadow: "none",
  };

  let tokens = { ...base };

  const schemeId = colorIds.find((id) => ix.modules.get(id)?.group.id === "scheme") ?? null;
  const chosenPal = parseColorPalette(recipe.colorPalette);
  const validChosen = chosenPal && colorIds.includes(chosenPal.moduleId) ? chosenPal : null;
  const schemePal = validChosen && validChosen.moduleId !== "web.color.high-contrast" ? validChosen.palette : schemeId ? getPalettes(schemeId)?.[0] ?? null : null;

  const darkOnly = colorIds.includes("web.color.dark-only");
  const lightForced = colorIds.includes("web.color.light-only");
  const palIsDark = validChosen ? isDarkHex(validChosen.palette.tokens.bg) : schemePal ? isDarkHex(schemePal.tokens.bg) : false;

  let colorMode = "light";
  if (themeOverride === "dark" || themeOverride === "light") colorMode = themeOverride;
  else if (lightForced) colorMode = "light";
  else if (darkOnly || DARK_STYLE_SLUGS.has(styleSlug) || palIsDark) colorMode = "dark";

  if (schemePal && themeOverride === null) {
    if (darkOnly && !isDarkHex(schemePal.tokens.bg)) {
      tokens = {
        ...tokens,
        bg: "#121318",
        surface: "#1c1e26",
        fg: "#f1f3f8",
        muted: "#9ca3af",
        accent: schemePal.tokens.accent,
        border: "1px solid rgba(255,255,255,0.14)",
      };
    } else {
      tokens = { ...tokens, ...schemePal.tokens };
      if (isDarkHex(schemePal.tokens.bg)) tokens.border = "1px solid rgba(255,255,255,0.16)";
    }
  } else if (colorMode === "dark" && (!DARK_STYLE_SLUGS.has(styleSlug) || themeOverride === "dark")) {
    tokens = {
      ...tokens,
      bg: "#121318",
      surface: "#1c1e26",
      fg: "#f1f3f8",
      muted: "#9ca3af",
      accent: schemePal?.tokens.accent ?? "#60a5fa",
      border: "1px solid rgba(255,255,255,0.14)",
    };
  } else if (colorMode === "light" && DARK_STYLE_SLUGS.has(styleSlug)) {
    tokens = {
      ...tokens,
      bg: "#f8fafc",
      surface: "#ffffff",
      fg: "#0f172a",
      muted: "#475569",
      border: "1px solid rgba(15,23,42,0.12)",
    };
  }

  const highContrast = colorIds.includes("web.color.high-contrast");
  if (highContrast) {
    if (validChosen?.moduleId === "web.color.high-contrast") {
      tokens = { ...tokens, ...validChosen.palette.tokens, border: `2px solid ${validChosen.palette.tokens.fg}` };
      colorMode = isDarkHex(validChosen.palette.tokens.bg) ? "dark" : "light";
    } else if (schemePal) {
      const darkBg = isDarkHex(tokens.bg);
      const hcFg = darkBg ? "#ffffff" : "#000000";
      tokens = { ...tokens, fg: hcFg, border: `2px solid ${hcFg}` };
    } else {
      tokens = colorMode === "dark"
        ? { ...tokens, bg: "#000000", surface: "#0d0d0d", fg: "#ffffff", accent: "#ffff00", border: "2px solid #ffffff" }
        : { ...tokens, bg: "#ffffff", surface: "#ffffff", fg: "#000000", accent: "#0000ee", border: "2px solid #000000" };
    }
  }

  if (shapeIds.includes("web.shape.sharp-corners")) tokens.radius = "0px";
  else if (shapeIds.includes("web.shape.pill-shapes")) tokens.radius = "20px";
  else if (shapeIds.includes("web.shape.rounded-corners") && tokens.radius === "0px") tokens.radius = "12px";

  if (shapeIds.includes("web.shape.thick-borders")) tokens.border = `2.5px solid ${tokens.fg}`;
  else if (shapeIds.includes("web.shape.hairline-borders")) tokens.border = `1px solid color-mix(in srgb, ${tokens.fg} 18%, transparent)`;
  if (shapeIds.includes("web.shape.shadow-elevation") && tokens.shadow === "none") tokens.shadow = "0 10px 24px rgba(0,0,0,0.12)";

  const shapeSlugs = shapeIds.map((id) => slugOf(id, "web.shape.")).filter(Boolean);
  const gapPx = shapeSlugs.includes("generous-whitespace") ? "16px" : shapeSlugs.includes("compact-density") ? "6px" : "10px";
  const padPx = shapeSlugs.includes("generous-whitespace") ? "20px" : shapeSlugs.includes("compact-density") ? "10px" : "14px";

  const pairId = typeIds.find((id) => ix.modules.get(id)?.group.id === "pairing");
  const typeDetails = typeIds.filter((id) => ix.modules.get(id)?.group.id !== "pairing").map((id) => slugOf(id, "web.typography.")).filter(Boolean);
  const fontSpec = FONT_MAP[slugOf(pairId, "web.typography.")] ?? FONT_MAP["geometric-sans"];
  let displayFont = fontSpec.display;
  let bodyFont = fontSpec.body;
  let monoFont = fontSpec.mono ?? 'ui-monospace, "SF Mono", Menlo, monospace';

  const overrides = new Set(personalStyle?.overrides ?? []);
  if (personalStyle && overrides.has("color")) {
    const c = personalStyle.colors ?? {};
    if (c.bg) tokens.bg = c.bg;
    if (c.surface) tokens.surface = c.surface;
    if (c.fg) tokens.fg = c.fg;
    if (c.muted) tokens.muted = c.muted;
    if (c.accent) tokens.accent = c.accent;
  }
  if (personalStyle && overrides.has("typography")) {
    if (personalStyle.fonts?.display) displayFont = personalStyle.fonts.display;
    if (personalStyle.fonts?.body) bodyFont = personalStyle.fonts.body;
    if (personalStyle.fonts?.mono) monoFont = personalStyle.fonts.mono;
  }

  const motionSlugs = motionIds.map((id) => slugOf(id, "web.motion.")).filter(Boolean);
  const motionEffects = motionSlugs.filter((s) => !["none", "subtle", "expressive"].includes(s));
  const motionIntensity = motionSlugs.find((s) => ["none", "subtle", "expressive"].includes(s)) || "subtle";

  const components = componentIds.map((id) => slugOf(id, "web.component.")).filter(Boolean);
  const mediaSlugs = mediaIds.map((id) => slugOf(id, "web.media.")).filter(Boolean);

  const colorLabel =
    overrides.has("color") && personalStyle
      ? `個人色票「${personalStyle.name}」`
      : validChosen
        ? validChosen.palette.name.split("（")[0]
        : nameOf(schemeId) || (highContrast ? "高對比" : colorMode === "dark" ? "深色" : "淺色");

  const labels = {
    layout: nameOf(layoutId) || "單欄置中",
    style: overrides.has("color") && personalStyle ? `個人風格「${personalStyle.name}」` : nameOf(styleId) || "預設型錄",
    color: colorLabel,
    motion: motionEffects.length ? motionEffects.map((s) => nameOf(`web.motion.${s}`)).join("、") : nameOf(`web.motion.${motionIntensity}`) || "克制的動態",
  };

  return {
    title: recipe.brief?.name?.trim() || nameOf(siteTypeId) || "STUDIO NOVA",
    tagline: recipe.brief?.oneLiner?.trim() || "依據你選的頁面區塊順序即時組裝，可點擊互動或匯出單檔 HTML 原型",
    layoutSlug,
    styleSlug,
    colorMode,
    highContrast,
    hasDarkToggle: colorIds.includes("web.color.dark-toggle") || components.includes("theme-toggle"),
    motionIntensity,
    motionEffects,
    sections,
    components,
    typeDetails,
    shapeSlugs,
    mediaSlugs,
    usingDefaultSections: sections.length === 0,
    labels,
    cssVars: {
      "--cp-bg": tokens.bg,
      "--cp-surface": tokens.surface,
      "--cp-fg": tokens.fg,
      "--cp-muted": tokens.muted,
      "--cp-accent": tokens.accent,
      "--cp-radius": tokens.radius,
      "--cp-border": tokens.border,
      "--cp-shadow": tokens.shadow,
      "--cp-gap": gapPx,
      "--cp-pad": padPx,
      "--cp-font-display": displayFont,
      "--cp-font-body": bodyFont,
      "--cp-font-mono": monoFont,
    },
  };
}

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

function renderSection(slug, ctx) {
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

/**
 * 渲染可互動的即時合成網頁舞台（純 h() 建立 DOM，無任何行內腳本或 innerHTML）。
 */
export function renderCompositePreview(
  model,
  {
    compact = false,
    viewport = "desktop",
    activeTab = 0,
    expanded = false,
    yearlyBilling = false,
    openFaq = 0,
    megaOpen = false,
    cmdOpen = false,
    toastText = "",
    onTabChange = () => {},
    onToggleExpand = () => {},
    onToggleBilling = () => {},
    onToggleFaq = () => {},
    onToggleMega = () => {},
    onToggleCmd = () => {},
    onTriggerToast = () => {},
    onToggleTheme = () => {},
    onMoveSection = null,
    onRemoveSection = null,
  } = {},
) {
  const fx = new Set(model.motionEffects);
  const compSet = new Set(model.components ?? []);
  const hasFx = (name) => model.motionIntensity !== "none" && fx.has(name);
  const hasComp = (name) => compSet.has(name);

  const stageClasses = [
    "cp-stage",
    compact ? "is-compact" : "is-fullpage",
    viewport === "mobile" && "is-mobile",
    `cp-layout-${model.layoutSlug}`,
    `cp-style-${model.styleSlug}`,
    `cp-mode-${model.colorMode}`,
    model.highContrast && "is-hc",
    model.motionIntensity !== "none" && `cp-int-${model.motionIntensity}`,
    ...model.motionEffects.filter(() => model.motionIntensity !== "none").map((s) => `cp-fx-${s}`),
    ...(model.typeDetails ?? []).map((s) => `cp-type-${s}`),
    ...(model.shapeSlugs ?? []).map((s) => `cp-shape-${s}`),
    ...(model.mediaSlugs ?? []).map((s) => `cp-media-${s}`),
  ];

  const tracksPointer = hasFx("spotlight-border") || hasFx("cursor-follower");
  const onPointerMove = tracksPointer
    ? (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--cp-mx", `${Math.round(e.clientX - rect.left)}px`);
        e.currentTarget.style.setProperty("--cp-my", `${Math.round(e.clientY - rect.top)}px`);
      }
    : null;

  const onScroll = !compact && hasFx("scroll-progress")
    ? (e) => {
        const el = e.currentTarget;
        const max = Math.max(1, el.scrollHeight - el.clientHeight);
        el.style.setProperty("--cp-scroll", `${Math.min(100, Math.round((el.scrollTop / max) * 100))}%`);
      }
    : null;

  const sidebar = ["sidebar-shell", "sticky-sidebar", "holy-grail", "master-detail"].includes(model.layoutSlug)
    ? model.layoutSlug === "sticky-sidebar"
      ? h("aside", { class: "cp-side cp-side-toc" }, h("span", { class: "cp-chip" }, "文章目錄"), h("span", { class: "cp-side-item is-on" }, "01 概述與背景"), h("span", { class: "cp-side-item" }, "02 核心規格"), h("span", { class: "cp-side-item" }, "03 實作與驗收"))
      : model.layoutSlug === "master-detail"
        ? h("aside", { class: "cp-side cp-side-master" }, h("span", { class: "cp-chip" }, "主項目清單"), h("span", { class: "cp-side-item is-on" }, "#01 主工作項目 ▸"), h("span", { class: "cp-side-item" }, "#02 次要分支"), h("span", { class: "cp-side-item" }, "#03 歷史歸檔"))
        : h("aside", { class: "cp-side cp-side-app" }, h("span", { class: "cp-side-item is-on" }, "01 總覽"), h("span", { class: "cp-side-item" }, "02 區塊"), h("span", { class: "cp-side-item" }, "03 設定"))
    : null;

  const rightRail = ["holy-grail", "command-center"].includes(model.layoutSlug)
    ? h("aside", { class: ["cp-rail", model.layoutSlug === "command-center" && "is-wide"] }, h("span", { class: "cp-chip" }, model.layoutSlug === "command-center" ? "COMMAND INSPECTOR" : "LIVE OUTPUT"), h("p", { class: "cp-rail-note" }, model.layoutSlug === "command-center" ? "雙欄即時預覽與參數屬性調整" : "設定與區塊順序調整會即時反映於頁面"))
    : null;

  const layoutHeadStrip =
    model.layoutSlug === "canvas-workspace"
      ? h("div", { class: "cp-canvas-bar" }, h("span", { class: "cp-chip" }, "CANVAS TOOLBOX"), h("span", {}, "選取 / 畫筆 / 縮放 100% / 圖層樹"))
      : model.layoutSlug === "scrollytelling"
        ? h("div", { class: "cp-scrolly-bar" }, h("span", { class: "cp-chip" }, "SCROLLY NARRATIVE"), h("span", {}, "章節進度：1 / 3（左側故事推進 × 右側固定視窗）"))
        : null;

  const marqueeStrip = hasFx("marquee")
    ? h("div", { class: "cp-marquee", "aria-hidden": "true" }, h("div", { class: "cp-marquee-track" }, "SWISS GRID · DOUBLE BEZEL · 60FPS MOTION · ZERO DEPENDENCY · SWISS GRID · DOUBLE BEZEL · "))
    : null;

  const stageEvents = {};
  if (onPointerMove) stageEvents.pointermove = onPointerMove;
  if (onScroll) stageEvents.scroll = onScroll;

  if (compact) {
    const hero = h(
      "section",
      { class: "cp-hero" },
      h("div", { class: "cp-hero-copy" }, h("span", { class: "cp-kicker" }, `${model.labels.style} · ${model.labels.color}`), h("h3", { class: "cp-h1" }, model.title), h("p", { class: "cp-lead" }, model.tagline), h("div", { class: "cp-hero-actions" }, makeButton("立即開始", hasFx("kinetic-type-hover")), makeTabs(["總覽", "規格", "動態"], activeTab, hasFx("shared-pill"), onTabChange))),
      h("div", { class: "cp-hero-visual" }, h("span", { class: "cp-orb" }), h("span", { class: "cp-stat-num" }, "98.4%")),
    );
    const card = (badge, title, desc, extraClass = "") =>
      h("article", { class: ["cp-card", extraClass] }, h("div", { class: "cp-card-top" }, h("span", { class: "cp-chip" }, badge), model.styleSlug === "tactile-hardware" ? h("i", { class: "cp-led" }) : null), h("h4", { class: "cp-card-title" }, title), h("p", { class: "cp-card-desc" }, desc));
    const mainGrid = h("div", { class: "cp-grid" }, card("01 / CORE", "版型骨架", model.labels.layout, "cp-card-main"), card("02 / COLOR", "風格與配色", model.labels.color, "cp-card-b"), card("03 / MOTION", "互動回饋", model.labels.motion, "cp-card-c"));

    return h(
      "div",
      { class: stageClasses, style: model.cssVars, on: onPointerMove ? { pointermove: onPointerMove } : null },
      hasFx("scroll-progress") && h("div", { class: "cp-progress", "aria-hidden": "true" }),
      hasFx("cursor-follower") && h("span", { class: "cp-cursor-dot", "aria-hidden": "true" }),
      h("header", { class: "cp-nav" }, h("span", { class: "cp-brand" }, h("i", { class: "cp-brand-dot" }), model.title), h("span", { class: "cp-nav-links" }, h("span", {}, model.labels.layout), model.sections.length > 0 && h("span", { class: "cp-sec-badge" }, `${model.sections.length} 個區塊`))),
      h("div", { class: "cp-body" }, sidebar, h("div", { class: "cp-main" }, layoutHeadStrip, hero, marqueeStrip, mainGrid), rightRail),
    );
  }

  // 全螢幕整頁沙盒：依區塊順序組裝＋呈現所選互動元件
  const ctx = { model, hasFx, activeTab, yearlyBilling, openFaq, megaOpen, onTabChange, onToggleBilling, onToggleFaq, onToggleMega, onTriggerToast };
  const displaySections = model.usingDefaultSections ? DEFAULT_SANDBOX_SECTIONS : model.sections;

  const sectionNodes = displaySections.map((sec, idx) => {
    const content = renderSection(sec.slug, ctx);
    if (model.usingDefaultSections) return content;
    return h(
      "div",
      { class: "cp-sec-wrap", "data-section": sec.id },
      h(
        "div",
        { class: "cp-sec-ctrl" },
        h("span", { class: "cp-sec-tag" }, `#${idx + 1} ${sec.zh}`),
        h(
          "span",
          { class: "cp-sec-btns" },
          onMoveSection && h("button", { type: "button", title: "上移區塊", "aria-label": `${sec.zh} 上移`, disabled: idx === 0, on: { click: () => onMoveSection(idx, idx - 1) } }, "↑"),
          onMoveSection && h("button", { type: "button", title: "下移區塊", "aria-label": `${sec.zh} 下移`, disabled: idx === displaySections.length - 1, on: { click: () => onMoveSection(idx, idx + 1) } }, "↓"),
          onRemoveSection && h("button", { type: "button", title: "移除區塊", "aria-label": `移除 ${sec.zh}`, on: { click: () => onRemoveSection(sec.id) } }, "×"),
        ),
      ),
      content,
    );
  });

  const springDemo = hasFx("spring-expand")
    ? h(
        "div",
        { class: ["cp-spring-panel", expanded && "is-open"] },
        h("button", { type: "button", class: "cp-spring-trigger", "aria-expanded": String(expanded), on: { click: onToggleExpand } }, expanded ? "收合彈簧展開示範 ▴" : "點我測試物理彈簧展開 ▾"),
        h("div", { class: "cp-spring-body" }, h("p", {}, "展開與收合套用 cubic-bezier(0.34, 1.56, 0.64, 1) 微過衝回彈，並只驅動 transform 與 opacity。")),
      )
    : null;

  const utilBar =
    hasComp("command-palette") || model.hasDarkToggle || hasComp("breadcrumb")
      ? h(
          "div",
          { class: "cp-util-bar" },
          hasComp("breadcrumb") ? h("span", { class: "cp-crumb" }, "首頁 / 模組配方 / 即時沙盒") : h("span", { class: "cp-crumb" }, `${model.labels.style} · ${model.labels.color}`),
          h(
            "div",
            { class: "cp-util-btns" },
            hasComp("command-palette") && h("button", { type: "button", class: "cp-util-btn", on: { click: onToggleCmd } }, "⌘K 快速指令"),
            model.hasDarkToggle && h("button", { type: "button", class: "cp-util-btn", on: { click: onToggleTheme } }, model.colorMode === "dark" ? "☀ 預覽淺色" : "☾ 預覽深色"),
          ),
        )
      : null;

  const dockBar =
    hasComp("toast") || hasComp("back-to-top") || hasComp("sticky-cta")
      ? h(
          "div",
          { class: "cp-sandbox-dock" },
          hasComp("sticky-cta") && h("span", { class: "cp-chip" }, "STICKY CTA · 準備好套用這份原型了嗎？"),
          h(
            "div",
            { class: "cp-util-btns" },
            hasComp("toast") && h("button", { type: "button", class: "cp-util-btn", on: { click: () => onTriggerToast("操作已儲存：通知元件示範") } }, "測試 Toast 通知"),
            hasComp("back-to-top") &&
              h(
                "button",
                {
                  type: "button",
                  class: "cp-util-btn",
                  on: {
                    click: (e) => e.currentTarget.closest(".cp-stage")?.scrollTo({ top: 0, behavior: "smooth" }),
                  },
                },
                "↑ 回到頂端",
              ),
          ),
        )
      : null;

  return h(
    "div",
    { class: stageClasses, style: model.cssVars, on: Object.keys(stageEvents).length ? stageEvents : null },
    hasFx("scroll-progress") && h("div", { class: "cp-progress", "aria-hidden": "true" }),
    hasFx("cursor-follower") && h("span", { class: "cp-cursor-dot", "aria-hidden": "true" }),
    model.usingDefaultSections && h("div", { class: "cp-default-banner" }, "尚未於「步驟 3 區塊」勾選區塊，目前以預設 6 區塊骨架示範；勾選後會依你的順序即時排列。"),
    hasComp("alert-banner") && h("div", { class: "cp-alert" }, "⚠ 警示橫幅示範：已選「警示橫幅」元件，此區用於顯示系統公告或重要提示。"),
    hasComp("progress-bar") && h("div", { class: "cp-meter", "aria-label": "步驟進度示範 72%" }, h("span", {}, "進度條元件 72%"), h("i", { class: "cp-meter-track" }, h("b", {}))),
    utilBar,
    cmdOpen &&
      h(
        "div",
        { class: "cp-cmd-overlay", role: "dialog", "aria-label": "指令面板示範" },
        h("div", { class: "cp-cmd-box" }, h("strong", {}, "⌘K 指令面板示範"), h("span", {}, "快速跳轉到步驟、搜尋模組或套用預設配色"), h("button", { type: "button", class: "cp-util-btn", on: { click: onToggleCmd } }, "關閉 Esc")),
      ),
    h("div", { class: "cp-body" }, sidebar, h("div", { class: "cp-main cp-sections" }, layoutHeadStrip, marqueeStrip, sectionNodes, springDemo), rightRail),
    dockBar,
    toastText && h("div", { class: "cp-toast", role: "status" }, toastText),
  );
}
