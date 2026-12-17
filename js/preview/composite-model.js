// 即時合成預覽的資料模型：風格 token、字體對照、預設區塊，以及由配方推算 CSS 變數與區塊的純函式。
import { indexDomain } from "../engine/domain.js";
import { getPalettes, parseColorPalette } from "./palettes.js";

const STYLE_TOKENS = {
  "e-paper": { bg: "#f5f4ed", surface: "#fffef8", fg: "#161813", muted: "#54564e", accent: "#272a23", radius: "0px", border: "1px solid currentColor", shadow: "none" },
  wayfinding: { bg: "#fbf7e8", surface: "#ffffff", fg: "#172c39", muted: "#475661", accent: "#ad4820", radius: "2px", border: "2px solid currentColor", shadow: "none" },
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
  const onGrid = shapeSlugs.includes("eight-point-grid");
  const spacing = value => `${onGrid ? Math.round(value / 8) * 8 : value}px`;
  const roomy = shapeSlugs.includes("generous-whitespace");
  const dense = shapeSlugs.includes("compact-density");
  const gapPx = spacing(roomy ? 16 : dense ? 6 : 10);
  const padPx = spacing(roomy ? 20 : dense ? 10 : 14);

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
    componentExamples: componentIds.map(id => ({ slug: slugOf(id, "web.component."), label: nameOf(id) })),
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
