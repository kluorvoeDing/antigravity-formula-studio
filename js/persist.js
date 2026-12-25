// 狀態的保存與還原。純函式部分（清理、遷移）不碰瀏覽器 API，可在 Node 測試。
import { sanitize } from "./engine/select.js";
import { defaultRecipe } from "./engine/domain.js";
import { BRIEF_FIELDS, BRIEF_MAX } from "../data/schema.js";

export const STORAGE_KEY = "ag_formula_hub_v4";
export const LEGACY_KEY = "ag_formula_hub_state_v3";
export const STYLE_OVERRIDES = ["typography", "color", "shape"];
const LEGACY_DEFAULTS = new Set(["craft", "darktech", "editorial"]);
const HEX = /^#[0-9a-fA-F]{6}$/;
const COLOR_KEYS = ["bg", "surface", "fg", "muted", "accent", "pop"];

const str = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const list = (value, maxItems, maxLen) =>
  (Array.isArray(value) ? value : []).map((v) => str(v, maxLen)).filter(Boolean).slice(0, maxItems);

/** 把任何輸入整理成合法的個人風格；不合法則回傳 null。 */
export function sanitizeStyle(input) {
  if (!input || typeof input !== "object") return null;
  const id = str(input.id, 60).replace(/[^\w-]/g, "");
  const name = str(input.name, 40);
  if (!id || !name) return null;
  const fonts = input.fonts && typeof input.fonts === "object" ? input.fonts : {};
  const colorsIn = input.colors && typeof input.colors === "object" ? input.colors : {};
  const colors = {};
  for (const key of COLOR_KEYS) if (HEX.test(colorsIn[key])) colors[key] = colorsIn[key].toUpperCase();
  return {
    id,
    name,
    fonts: { display: str(fonts.display, 60), body: str(fonts.body, 60), mono: str(fonts.mono, 60) },
    colors,
    radius: str(input.radius, 120),
    spacing: str(input.spacing, 120),
    signature: list(input.signature, 6, 120),
    avoid: list(input.avoid, 6, 120),
    overrides: STYLE_OVERRIDES.filter((key) => Array.isArray(input.overrides) && input.overrides.includes(key)),
  };
}

/** 清理單筆靈感收藏配方；不合法則回傳 null。 */
export function sanitizeSavedRecipe(input) {
  if (!input || typeof input !== "object") return null;
  const id = str(input.id, 60).replace(/[^\w-]/g, "");
  const domainId = str(input.domainId, 20);
  const name = str(input.name, 50);
  if (!id || !/^[a-z-]{1,20}$/.test(domainId) || !name) return null;
  const rawPicks = input.picks && typeof input.picks === "object" && !Array.isArray(input.picks) ? input.picks : {};
  const picks = {};
  for (const [cat, arr] of Object.entries(rawPicks).slice(0, 30)) {
    if (!/^[a-z-]{1,30}$/.test(cat) || !Array.isArray(arr)) continue;
    const cleanIds = arr.map((x) => str(x, 80)).filter(Boolean).slice(0, domainId === "dashboard" && cat === "chart" ? 26 : 20);
    if (cleanIds.length) picks[cat] = cleanIds;
  }
  const rawBrief = input.brief && typeof input.brief === "object" ? input.brief : {};
  const brief = {};
  for (const f of BRIEF_FIELDS) {
    const val = str(rawBrief[f], BRIEF_MAX[f]);
    if (val) brief[f] = val;
  }
  return {
    id,
    domainId,
    name,
    savedAt: str(input.savedAt, 40),
    styleId: typeof input.styleId === "string" ? str(input.styleId, 80) : null,
    colorPalette: typeof input.colorPalette === "string" && /^[a-z0-9._:-]{3,80}$/i.test(input.colorPalette) ? input.colorPalette : null,
    brief,
    picks,
  };
}

/** 舊版（v3）的 Style DNA → 新的個人風格。內建的三組不搬。 */
export function migrateLegacy(legacy) {
  const profiles = legacy && typeof legacy === "object" && legacy.dnaProfiles && typeof legacy.dnaProfiles === "object" ? legacy.dnaProfiles : {};
  const out = [];
  for (const [key, dna] of Object.entries(profiles)) {
    if (LEGACY_DEFAULTS.has(key) || !dna || typeof dna !== "object") continue;
    const style = sanitizeStyle({
      id: `v3-${key}`,
      name: dna.name || key,
      fonts: {},
      colors: { bg: dna.bg, fg: dna.fg, accent: dna.accent, pop: dna.pop },
      radius: dna.radiusSpacing,
      signature: [dna.fontVibe && `字體氣質：${dna.fontVibe}`, ...String(dna.signatureTouch ?? "").split(/[、；;]/)],
      overrides: ["color"],
    });
    if (style) out.push(style);
  }
  return out;
}

/**
 * 由儲存的 JSON 還原狀態。任何欄位不合法都退回預設值。
 * @param {unknown} saved  解析後的 v4 資料
 * @param {object} domain  目前主題
 * @param {object[]} builtinStyles
 * @param {unknown} [legacy] 解析後的 v3 資料
 */
export function restore(saved, domain, builtinStyles, legacy = null) {
  const src = saved && typeof saved === "object" ? saved : {};
  const savedRecipe = src.recipes && typeof src.recipes === "object" ? src.recipes[domain.id] : null;
  const recipe = savedRecipe ? sanitize(domain, savedRecipe).recipe : defaultRecipe(domain);

  const seen = new Set(builtinStyles.map((s) => s.id));
  const custom = [];
  const incoming = [...(Array.isArray(src.styles) ? src.styles : []), ...(saved ? [] : migrateLegacy(legacy))];
  for (const raw of incoming.slice(0, 30)) {
    const style = sanitizeStyle(raw);
    if (!style || seen.has(style.id)) continue;
    seen.add(style.id);
    custom.push(style);
  }
  const styles = [...builtinStyles, ...custom];
  if (recipe.styleId && !styles.some((s) => s.id === recipe.styleId)) recipe.styleId = null;

  // 其他主題的配方原樣保留（切到該主題時才清理），存檔時再合併回去，避免切換主題時遺失。
  const otherRecipes = {};
  if (src.recipes && typeof src.recipes === "object") {
    for (const [id, value] of Object.entries(src.recipes).slice(0, 10)) {
      if (id !== domain.id && /^[a-z-]{1,20}$/.test(id) && value && typeof value === "object") otherRecipes[id] = value;
    }
  }

  const savedRecipes = [];
  const seenSaved = new Set();
  for (const raw of (Array.isArray(src.savedRecipes) ? src.savedRecipes : []).slice(0, 30)) {
    const entry = sanitizeSavedRecipe(raw);
    if (!entry || seenSaved.has(entry.id)) continue;
    seenSaved.add(entry.id);
    savedRecipes.push(entry);
  }

  const sameDomain = !src.domainId || src.domainId === domain.id;
  const stepId = sameDomain && domain.steps.some((s) => s.id === src.stepId) ? src.stepId : domain.steps[0].id;
  return { domainId: domain.id, stepId, recipe, styles, otherRecipes, savedRecipes, manualText: null };
}

/** 要寫進 localStorage 的內容：只存使用者自訂的風格與靈感收藏。 */
export function snapshot(state, builtinStyles) {
  const builtin = new Set(builtinStyles.map((s) => s.id));
  return {
    v: 4,
    domainId: state.domainId,
    stepId: state.stepId,
    recipes: { ...(state.otherRecipes ?? {}), [state.domainId]: state.recipe },
    styles: state.styles.filter((s) => !builtin.has(s.id)),
    savedRecipes: (state.savedRecipes ?? []).slice(0, 30),
  };
}

// ───────── 匯出、匯入 ─────────
export const EXPORT_KIND = "prompt-field-guide";

/** 匯出檔的內容：與本機儲存相同，加上檔案種類標記。 */
export function exportData(state, builtinStyles) {
  return { kind: EXPORT_KIND, ...snapshot(state, builtinStyles) };
}

/**
 * 讀取匯出檔。檔案種類不對或沒有這個主題的配方時回傳 null。
 * 配方與風格都經過清理；同 id 的自訂風格以匯入的為準。
 * @returns {{ recipe: object, styles: object[], dropped: number } | null}
 */
export function importData(json, domain, builtinStyles, currentStyles, currentSaved = []) {
  if (!json || typeof json !== "object" || json.kind !== EXPORT_KIND) return null;
  const raw = json.recipes && typeof json.recipes === "object" ? json.recipes[domain.id] : null;
  if (!raw || typeof raw !== "object") return null;
  const { dropped } = sanitize(domain, raw);
  const restored = restore(json, domain, builtinStyles);
  const builtin = new Set(builtinStyles.map((s) => s.id));
  const merged = new Map(currentStyles.filter((s) => !builtin.has(s.id)).map((s) => [s.id, s]));
  for (const style of restored.styles) if (!builtin.has(style.id)) merged.set(style.id, style);
  const styles = [...builtinStyles, ...merged.values()].slice(0, builtinStyles.length + 30);
  const savedMap = new Map(currentSaved.map((s) => [s.id, s]));
  for (const item of restored.savedRecipes) savedMap.set(item.id, item);
  const savedRecipes = [...savedMap.values()].slice(0, 30);
  const recipe = restored.recipe;
  if (raw.styleId && styles.some((s) => s.id === raw.styleId)) recipe.styleId = raw.styleId;
  return { recipe, styles, savedRecipes, dropped: dropped.length };
}

// ───────── 分享連結 ─────────
// 只放模組 id（省略主題前綴、以逗號串接），不放簡述文字與個人風格。
const SHARE_MAX = 4000;

export function encodeShare(domain, recipe) {
  const prefix = `${domain.id}.`;
  return domain.categories
    .flatMap((c) => recipe.picks[c.id] ?? [])
    .map((id) => (id.startsWith(prefix) ? id.slice(prefix.length) : id))
    .join(",");
}

/** @returns {{ picks: object, dropped: string[] } | null} */
export function decodeShare(domain, text) {
  if (typeof text !== "string" || !text || text.length > SHARE_MAX) return null;
  const picks = Object.create(null); // 避免 "__proto__"、"constructor" 這類鍵名撞到原型
  for (const part of text.split(",").slice(0, 120)) {
    const slug = part.trim();
    if (!slug) continue;
    const categoryId = slug.split(".")[0];
    (picks[categoryId] ??= []).push(`${domain.id}.${slug}`);
  }
  const { recipe, dropped } = sanitize(domain, { picks });
  return { picks: recipe.picks, dropped };
}

export function readStorage(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** 網址片段：#web/sections */
export function parseHash(hash, domain) {
  const [domainId, stepId] = String(hash).replace(/^#/, "").split("/");
  if (domainId !== domain.id) return null;
  return domain.steps.some((s) => s.id === stepId) ? stepId : null;
}
