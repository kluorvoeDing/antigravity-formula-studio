// 即時合成預覽引擎：把已選的「版型 × 風格 × 動效 × 色彩 × 字體 × 個人風格」合成為可互動預覽舞台。
import { h } from "../ui/dom.js";
import { indexDomain } from "../engine/domain.js";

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
};

const FONT_MAP = {
  "serif-display-sans-body": { display: '"Noto Serif TC", Georgia, serif', body: '"Noto Sans TC", system-ui, sans-serif' },
  "geometric-sans": { display: '"Noto Sans TC", system-ui, sans-serif', body: '"Noto Sans TC", system-ui, sans-serif' },
  "grotesque-sans": { display: '"Bricolage Grotesque", "Noto Sans TC", sans-serif', body: '"Noto Sans TC", system-ui, sans-serif' },
  "mono-accents": { display: '"Noto Sans TC", system-ui, sans-serif', body: '"Noto Sans TC", system-ui, sans-serif', mono: 'ui-monospace, "SF Mono", Menlo, monospace' },
  "all-serif": { display: '"Noto Serif TC", Georgia, serif', body: '"Noto Serif TC", Georgia, serif' },
  "condensed-display": { display: '"Bricolage Grotesque", "Noto Sans TC", sans-serif', body: '"Noto Sans TC", system-ui, sans-serif' },
  "rounded-sans": { display: '"Yuanti TC", "Noto Sans TC", sans-serif', body: '"Noto Sans TC", system-ui, sans-serif' },
};

const slugOf = (id, prefix) => (id?.startsWith(prefix) ? id.slice(prefix.length) : null);

/**
 * 純函式：由配方與個人風格推算即時合成預覽所需的所有模型與 CSS 變數。
 */
export function buildCompositeModel(domain, recipe, personalStyle = null) {
  const ix = indexDomain(domain);
  const nameOf = (id) => ix.modules.get(id)?.module.zh ?? null;

  const layoutId = recipe.picks.layout?.[0] ?? null;
  const styleId = recipe.picks.style?.[0] ?? null;
  const colorIds = recipe.picks.color ?? [];
  const typeIds = recipe.picks.typography ?? [];
  const shapeIds = recipe.picks.shape ?? [];
  const motionIds = recipe.picks.motion ?? [];
  const siteTypeId = recipe.picks["site-type"]?.[0] ?? null;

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

  // 色彩策略微調
  const schemeId = colorIds.find((id) => ix.modules.get(id)?.group.id === "scheme");
  const schemeSlug = slugOf(schemeId, "web.color.");
  if (schemeSlug === "black-and-white" && styleSlug === "default") {
    tokens = { ...tokens, bg: "#ffffff", surface: "#f4f4f4", fg: "#000000", accent: "#000000" };
  } else if (schemeSlug === "duotone" && styleSlug === "default") {
    tokens = { ...tokens, bg: "#ff7a59", surface: "#ffffff", fg: "#12305c", accent: "#12305c" };
  } else if (schemeSlug === "earth-tones" && styleSlug === "default") {
    tokens = { ...tokens, bg: "#f3ece0", surface: "#faf6ee", fg: "#3b2a20", accent: "#b5603c" };
  } else if (schemeSlug === "pastel" && styleSlug === "default") {
    tokens = { ...tokens, bg: "#fdf1c7", surface: "#ffffff", fg: "#2d2a32", accent: "#7c3aed" };
  }

  // 深淺色模式
  const darkPicked = colorIds.includes("web.color.dark-only") || styleSlug === "dark-tech" || styleSlug === "terminal" || styleSlug === "aurora-mesh" || styleSlug === "pixel-art" || styleSlug === "glassmorphism";
  const lightForced = colorIds.includes("web.color.light-only");
  const colorMode = lightForced ? "light" : darkPicked ? "dark" : "light";
  if (colorMode === "dark" && !["dark-tech", "terminal", "aurora-mesh", "pixel-art", "glassmorphism"].includes(styleSlug)) {
    tokens = {
      ...tokens,
      bg: "#121318",
      surface: "#1c1e26",
      fg: "#f1f3f8",
      muted: "#9ca3af",
      accent: "#60a5fa",
      border: "1px solid rgba(255,255,255,0.14)",
    };
  }
  const highContrast = colorIds.includes("web.color.high-contrast");
  if (highContrast) {
    tokens = colorMode === "dark"
      ? { ...tokens, bg: "#000000", surface: "#0d0d0d", fg: "#ffffff", accent: "#ffff00", border: "2px solid #ffffff" }
      : { ...tokens, bg: "#ffffff", surface: "#ffffff", fg: "#000000", accent: "#0000ee", border: "2px solid #000000" };
  }

  // 形狀與邊框
  if (shapeIds.includes("web.shape.sharp-corners")) tokens.radius = "0px";
  else if (shapeIds.includes("web.shape.pill-shapes")) tokens.radius = "20px";
  else if (shapeIds.includes("web.shape.rounded-corners") && tokens.radius === "0px") tokens.radius = "12px";

  if (shapeIds.includes("web.shape.thick-borders")) tokens.border = `2.5px solid ${tokens.fg}`;
  else if (shapeIds.includes("web.shape.hairline-borders")) tokens.border = `1px solid color-mix(in srgb, ${tokens.fg} 18%, transparent)`;
  if (shapeIds.includes("web.shape.shadow-elevation") && tokens.shadow === "none") tokens.shadow = "0 10px 24px rgba(0,0,0,0.12)";

  // 字體搭配
  const pairId = typeIds.find((id) => ix.modules.get(id)?.group.id === "pairing");
  const fontSpec = FONT_MAP[slugOf(pairId, "web.typography.")] ?? FONT_MAP["geometric-sans"];
  let displayFont = fontSpec.display;
  let bodyFont = fontSpec.body;
  let monoFont = fontSpec.mono ?? 'ui-monospace, "SF Mono", Menlo, monospace';

  // 個人風格覆寫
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

  const labels = {
    layout: nameOf(layoutId) || "單欄置中",
    style: overrides.has("color") && personalStyle ? `個人風格「${personalStyle.name}」` : nameOf(styleId) || "預設型錄",
    motion: motionEffects.length ? motionEffects.map((s) => nameOf(`web.motion.${s}`)).join("、") : nameOf(`web.motion.${motionIntensity}`) || "克制的動態",
  };

  return {
    title: recipe.brief?.name?.trim() || nameOf(siteTypeId) || "STUDIO NOVA",
    tagline: recipe.brief?.oneLiner?.trim() || "點擊互動、懸停卡片或切換版型／風格／動效即時查看變化",
    layoutSlug,
    styleSlug,
    colorMode,
    highContrast,
    motionIntensity,
    motionEffects,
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
      "--cp-font-display": displayFont,
      "--cp-font-body": bodyFont,
      "--cp-font-mono": monoFont,
    },
  };
}

/**
 * 渲染可互動的即時合成網頁舞台（純 h() 建立 DOM，無任何行內腳本或 innerHTML）。
 */
export function renderCompositePreview(model, { compact = false, viewport = "desktop", activeTab = 0, expanded = false, onTabChange = () => {}, onToggleExpand = () => {} } = {}) {
  const fx = new Set(model.motionEffects);
  const hasFx = (name) => model.motionIntensity !== "none" && fx.has(name);

  const stageClasses = [
    "cp-stage",
    compact && "is-compact",
    viewport === "mobile" && "is-mobile",
    `cp-layout-${model.layoutSlug}`,
    `cp-style-${model.styleSlug}`,
    `cp-mode-${model.colorMode}`,
    model.highContrast && "is-hc",
    model.motionIntensity !== "none" && `cp-int-${model.motionIntensity}`,
    ...model.motionEffects.filter(() => model.motionIntensity !== "none").map((s) => `cp-fx-${s}`),
  ];

  const onPointerMove = hasFx("spotlight-border")
    ? (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--cp-mx", `${Math.round(e.clientX - rect.left)}px`);
        e.currentTarget.style.setProperty("--cp-my", `${Math.round(e.clientY - rect.top)}px`);
      }
    : null;

  const ctaBtn = (label) =>
    hasFx("kinetic-type-hover")
      ? h("button", { type: "button", class: "cp-btn cp-kbtn" }, h("span", { class: "cp-ktrack" }, h("span", {}, label), h("span", { "aria-hidden": "true" }, label)))
      : h("button", { type: "button", class: "cp-btn" }, label);

  const tabLabels = ["總覽", "規格", "動態"];
  const navTabs = h(
    "div",
    { class: "cp-seg", role: "tablist", "aria-label": "預覽內頁籤" },
    hasFx("shared-pill") && h("i", { class: "cp-seg-thumb", style: { "--tab-idx": activeTab } }),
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

  const hero = h(
    "section",
    { class: "cp-hero" },
    h("div", { class: "cp-hero-copy" }, h("span", { class: "cp-kicker" }, model.labels.style), h("h3", { class: "cp-h1" }, model.title), h("p", { class: "cp-lead" }, model.tagline), h("div", { class: "cp-hero-actions" }, ctaBtn("立即開始"), navTabs)),
    h("div", { class: "cp-hero-visual" }, h("span", { class: "cp-orb" }), h("span", { class: "cp-stat-num" }, "98.4%")),
  );

  const card = (badge, title, desc, extraClass = "") =>
    h(
      "article",
      { class: ["cp-card", extraClass] },
      h("div", { class: "cp-card-top" }, h("span", { class: "cp-chip" }, badge), hasFx("tactile-hardware") || model.styleSlug === "tactile-hardware" ? h("i", { class: "cp-led" }) : null),
      h("h4", { class: "cp-card-title" }, title),
      h("p", { class: "cp-card-desc" }, desc),
    );

  const mainGrid = h(
    "div",
    { class: "cp-grid" },
    card("01 / CORE", "版型骨架", model.labels.layout, "cp-card-main"),
    card("02 / STYLE", "表面材質", model.labels.style, "cp-card-b"),
    card("03 / MOTION", "互動回饋", model.labels.motion, "cp-card-c"),
    hasFx("spring-expand") &&
      h(
        "div",
        { class: ["cp-spring-panel", expanded && "is-open"] },
        h(
          "button",
          { type: "button", class: "cp-spring-trigger", "aria-expanded": String(expanded), on: { click: onToggleExpand } },
          expanded ? "收合彈簧面板" : "點我體驗彈簧展開",
        ),
        h("div", { class: "cp-spring-body" }, h("p", {}, "展開帶有輕微過衝回彈，並只驅動 transform 與 opacity。")),
      ),
  );

  const sidebar = ["sidebar-shell", "sticky-sidebar", "holy-grail", "master-detail"].includes(model.layoutSlug)
    ? h("aside", { class: "cp-side" }, h("span", { class: "cp-side-item is-on" }, "01 總覽"), h("span", { class: "cp-side-item" }, "02 模組"), h("span", { class: "cp-side-item" }, "03 設定"))
    : null;

  const rightRail = ["holy-grail", "command-center"].includes(model.layoutSlug)
    ? h("aside", { class: "cp-rail" }, h("span", { class: "cp-chip" }, "LIVE OUTPUT"), h("p", { class: "cp-rail-note" }, "設定修改會即時反應於右側檢視欄"))
    : null;

  const marqueeStrip = hasFx("marquee")
    ? h("div", { class: "cp-marquee", "aria-hidden": "true" }, h("div", { class: "cp-marquee-track" }, "SWISS GRID · DOUBLE BEZEL · 60FPS MOTION · ZERO DEPENDENCY · SWISS GRID · DOUBLE BEZEL · "))
    : null;

  return h(
    "div",
    { class: stageClasses, style: model.cssVars, on: onPointerMove ? { pointermove: onPointerMove } : null },
    hasFx("scroll-progress") && h("div", { class: "cp-progress", "aria-hidden": "true" }),
    h(
      "header",
      { class: "cp-nav" },
      h("span", { class: "cp-brand" }, h("i", { class: "cp-brand-dot" }), model.title),
      h("span", { class: "cp-nav-links" }, h("span", {}, "功能"), h("span", {}, "案例"), h("span", {}, "文件")),
    ),
    h("div", { class: "cp-body" }, sidebar, h("div", { class: "cp-main" }, hero, marqueeStrip, mainGrid), rightRail),
  );
}
