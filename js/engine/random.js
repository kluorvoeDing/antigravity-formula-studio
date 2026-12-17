// 靈感骰子：隨機產生一份符合選擇規則、沒有衝突的配方。純函式，亂數來源可注入以便測試。
import { indexDomain, defaultRecipe, picksInGroup, effectiveMin } from "./domain.js";
import { toggle } from "./select.js";
import { check } from "./check.js";

/** Fisher–Yates 洗牌，回傳新陣列。 */
export function shuffle(list, rng = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const between = (lo, hi, rng) => (hi <= lo ? lo : lo + Math.floor(rng() * (hi - lo + 1)));

/** 每組要選幾個：必選組照下限；有序組（頁面區塊）4 到 8 個；其他複選組最多 3 個。 */
function target(group, recipe, rng) {
  const min = effectiveMin(group, recipe);
  if (group.mode === "one") return min > 0 || rng() < 0.75 ? 1 : 0;
  const lo = Math.max(min ?? 0, group.ordered ? Math.min(4, min >= 3 ? 4 : min + 1) : 0);
  const hi = Math.max(lo, Math.min(group.max, group.ordered ? 8 : 3));
  return between(lo, hi, rng);
}

function roll(domain, base, rng) {
  const ix = indexDomain(domain);
  let recipe = { ...defaultRecipe(domain), brief: base.brief, styleId: base.styleId, onUnclear: base.onUnclear, detail: base.detail ?? "full" };
  for (const category of domain.categories) {
    for (const group of category.groups) {
      const want = target(group, recipe, rng);
      const pool = shuffle(
        category.modules.filter((m) => ix.modules.get(m.id).group.id === group.id),
        rng,
      );
      for (const module of pool) {
        if (picksInGroup(ix, recipe, category.id, group.id).length >= want) break;
        if ((recipe.picks[category.id] ?? []).includes(module.id)) continue;
        const result = toggle(domain, recipe, module.id);
        if (!result.reason) recipe = result.recipe;
      }
    }
  }
  return recipe;
}

/**
 * 隨機配方：保留簡述、個人風格與「不明確時」設定，其餘重新挑選。
 * 擲出有待處理事項（缺必選、相依、面向矛盾、太長）的結果會重擲，最多 tries 次，
 * 全部失敗時回傳問題最少的一份。
 */
export function randomRecipe(domain, base, rng = Math.random, tries = 40) {
  let best = null;
  for (let i = 0; i < tries; i++) {
    const recipe = roll(domain, base, rng);
    const issues = check(domain, recipe).length;
    if (issues === 0) return recipe;
    if (!best || issues < best.issues) best = { recipe, issues };
  }
  return best.recipe;
}

/**
 * 只重抽指定類別（例如版型、風格或動效），保留其餘類別與簡述、個人風格。
 * 會盡量避開目前正在使用的同一個選項，並優先挑選不與現有配方衝突／矛盾的組合。
 */
export function rerollCategories(domain, base, categoryIds, rng = Math.random, tries = 40, style = null) {
  const ix = indexDomain(domain);
  const targets = new Set(categoryIds);
  const baselineIds = new Set(targets.size ? categoryIds.flatMap((id) => base.picks[id] ?? []) : []);
  const otherIssues = () => {
    const clean = { ...base, picks: Object.fromEntries(Object.entries(base.picks).filter(([k]) => !targets.has(k))) };
    return check(domain, clean, style);
  };
  const baseIssueCount = otherIssues().length;

  let best = null;
  for (let i = 0; i < tries; i++) {
    const picks = {};
    for (const [k, v] of Object.entries(base.picks)) {
      if (!targets.has(k)) picks[k] = v;
    }
    let recipe = { ...base, colorPalette: targets.has("color") ? null : (base.colorPalette ?? null), picks };
    for (const category of domain.categories) {
      if (!targets.has(category.id)) continue;
      for (const group of category.groups) {
        const candidates = category.modules.filter((m) => ix.modules.get(m.id).group.id === group.id);
        const fresh = i < tries / 2 ? candidates.filter((m) => !baselineIds.has(m.id)) : [];
        const orderedPool = fresh.length ? [...shuffle(fresh, rng), ...shuffle(candidates.filter((m) => baselineIds.has(m.id)), rng)] : shuffle(candidates, rng);
        const min = effectiveMin(group, recipe);
        const want = i >= tries / 2
          ? min
          : group.mode === "one"
            ? (min > 0 || rng() < 0.75 ? 1 : 0)
            : Math.max(min, Math.min(group.max, group.min === 0 ? (rng() < 0.7 ? 1 : 0) : 1 + Math.floor(rng() * 2)));
        const beforeFacets = check(domain, recipe, style).filter((issue) => issue.code === "facet").length;
        for (const module of orderedPool) {
          if (picksInGroup(ix, recipe, category.id, group.id).length >= want) break;
          const res = toggle(domain, recipe, module.id);
          if (res.reason) continue;
          const afterFacets = check(domain, res.recipe, style).filter((issue) => issue.code === "facet").length;
          if (afterFacets > beforeFacets) continue;
          recipe = res.recipe;
        }
      }
    }
    const newCount = check(domain, recipe, style).length;
    const changed = [...targets].some((id) => JSON.stringify(recipe.picks[id] ?? []) !== JSON.stringify(base.picks[id] ?? []));
    const score = Math.max(0, newCount - baseIssueCount) * 10 + (changed ? 0 : 1);
    if (score === 0) return recipe;
    if (!best || score < best.score) best = { recipe, score };
  }
  return best ? best.recipe : base;
}
