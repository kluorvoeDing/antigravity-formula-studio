import { recipeHistory } from "./recipe-history.js";
// 使用者操作 → 狀態變更。所有規則都交給 engine 的純函式。
import { indexDomain, defaultRecipe, allPicked, picksInGroup, effectiveMin } from "./engine/domain.js";
import { toggle, reorder, applyPreset, sanitize } from "./engine/select.js";
import { randomRecipe, rerollCategories, shuffle } from "./engine/random.js";
import { SOFT_LIMIT, check } from "./engine/check.js";
import { sanitizeStyle, sanitizeSavedRecipe, importData, decodeShare } from "./persist.js";
import { findPalette } from "./preview/palettes.js";

export function createActions(store, domain, { toast, confirm, builtinStyles = [] }) {
  const ix = indexDomain(domain);
  const name = (id) => ix.modules.get(id)?.module.zh ?? id;
  const setRecipe = (recipe) => store.set({ recipe });
  const bump = () => store.get().rev + 1;
  const rerollDecks = new Map();

  return {
    ...recipeHistory(store, () => rerollDecks.clear()),

    goStep(stepId) {
      if (domain.steps.some((s) => s.id === stepId)) store.set({ stepId, query: "" });
    },

    toggleModule(moduleId) {
      const { recipe } = store.get();
      let result = toggle(domain, recipe, moduleId);
      if (result.reason === "conflict") {
        const others = result.blocked.map((id) => `「${name(id)}」`).join("、");
        if (!confirm(`「${name(moduleId)}」與已選的${others}互相衝突。\n要改選「${name(moduleId)}」並移除${others}嗎？`)) return;
        result = toggle(domain, recipe, moduleId, { force: true });
      }
      if (result.reason === "max") {
        const { category, group } = ix.modules.get(moduleId);
        const label = category.groups.length > 1 ? group.zh : category.zh;
        const currentIds = picksInGroup(ix, recipe, category.id, group.id);
        const oldestId = currentIds[0];
        if (oldestId && confirm(`「${label}」最多選 ${group.max} 個（目前已選：${currentIds.map(name).join("、")}）。\n要自動移除最早的「${name(oldestId)}」，改加入「${name(moduleId)}」嗎？`)) {
          const r1 = toggle(domain, recipe, oldestId);
          const r2 = toggle(domain, r1.recipe, moduleId, { force: true });
          if (!r2.reason) {
            setRecipe(r2.recipe);
            toast(`已將「${name(oldestId)}」替換為「${name(moduleId)}」`);
          }
        } else {
          toast(`「${label}」最多選 ${group.max} 個（已選：${currentIds.map(name).join("、")}）`);
        }
        return;
      }
      if (result.reason === "unknown") return;
      setRecipe(result.recipe);
      const picked = result.recipe.picks[ix.modules.get(moduleId).category.id]?.includes(moduleId);
      if (result.replaced.length) toast(`已改選「${name(moduleId)}」，取代${result.replaced.map((id) => `「${name(id)}」`).join("、")}`);
      else toast(picked ? `已加入「${name(moduleId)}」` : `已移除「${name(moduleId)}」`);
    },

    replaceChart(outgoing, incoming) {
      const { recipe } = store.get();
      const picks = recipe.picks.chart ?? [];
      const entry = ix.modules.get(outgoing);
      if (entry?.category.id !== "chart" || entry.group !== ix.modules.get(incoming)?.group ||
          !picks.includes(outgoing) || picks.includes(incoming)) return;
      const removed = toggle(domain, recipe, outgoing);
      if (removed.reason) return;
      const next = toggle(domain, removed.recipe, incoming);
      if (next.reason) return;
      setRecipe(next.recipe);
      toast(`已將「${name(outgoing)}」替換為「${name(incoming)}」`);
    },

    movePick(categoryId, from, to) {
      setRecipe(reorder(store.get().recipe, categoryId, from, to));
    },

    usePreset(presetId) {
      const preset = domain.presets.find((p) => p.id === presetId);
      if (!preset) return;
      rerollDecks.clear();
      store.set({ recipe: applyPreset(domain, store.get().recipe, presetId), rev: bump() });
      toast(`已套用配方「${preset.zh}」`);
    },

    setBrief(field, value) {
      const { recipe } = store.get();
      setRecipe({ ...recipe, brief: { ...recipe.brief, [field]: value } });
    },

    setUnclear(value) {
      setRecipe({ ...store.get().recipe, onUnclear: value === "ask" ? "ask" : "assume" });
    },

    setDetail(value) {
      setRecipe({ ...store.get().recipe, detail: value === "lite" ? "lite" : "full" });
    },

    resetRecipe() {
      if (!confirm("要清空目前的配方與專案簡述嗎？")) return;
      rerollDecks.clear();
      store.set({ recipe: defaultRecipe(domain), manualText: null, rev: bump() });
      toast("已清空配方");
    },

    chooseStyle(styleId) {
      const { recipe, styles } = store.get();
      setRecipe({ ...recipe, styleId: styles.some((s) => s.id === styleId) ? styleId : null });
    },

    chooseColorPalette(moduleId, paletteId) {
      const { recipe } = store.get();
      if (!paletteId) {
        setRecipe({ ...recipe, colorPalette: null });
        return;
      }
      const pal = findPalette(moduleId, paletteId);
      if (!pal) return;
      let next = recipe;
      if (!(recipe.picks.color ?? []).includes(moduleId)) {
        const res = toggle(domain, recipe, moduleId, { force: true });
        if (res.reason) return;
        next = res.recipe;
      }
      setRecipe({ ...next, colorPalette: `${moduleId}:${paletteId}` });
      toast(`已套用「${name(moduleId)} · ${pal.name}」配色`);
    },

    saveStyle(input) {
      const style = sanitizeStyle(input);
      if (!style) return null;
      const { styles, recipe } = store.get();
      const exists = styles.some((s) => s.id === style.id);
      store.set({
        styles: exists ? styles.map((s) => (s.id === style.id ? style : s)) : [...styles, style],
        recipe: { ...recipe, styleId: style.id },
      });
      toast(`已儲存個人風格「${style.name}」`);
      return style;
    },

    deleteStyle(styleId) {
      const { styles, recipe } = store.get();
      const style = styles.find((s) => s.id === styleId);
      if (!style || !confirm(`要刪除個人風格「${style.name}」嗎？`)) return;
      store.set({
        styles: styles.filter((s) => s.id !== styleId),
        recipe: recipe.styleId === styleId ? { ...recipe, styleId: null } : recipe,
      });
      toast(`已刪除「${style.name}」`);
    },

    setManual(text) {
      store.set({ manualText: text });
    },

    rollDice() {
      const { recipe } = store.get();
      rerollDecks.clear();
      store.set({ recipe: randomRecipe(domain, recipe), manualText: null, rev: bump() });
      toast("已擲出一份隨機配方，簡述與個人風格保留不變");
    },

    rerollDimension(categoryIds, label) {
      const state = store.get();
      const style = currentStyle(state);
      const singleCat = categoryIds.length === 1 ? ix.categories.get(categoryIds[0]) : null;
      if (singleCat && singleCat.groups.length === 1 && singleCat.groups[0].mode === "one") {
        const catId = singleCat.id;
        const allIds = singleCat.modules.map((m) => m.id);
        const curId = state.recipe.picks[catId]?.[0] ?? null;
        let deck = rerollDecks.get(catId);
        if (!deck || deck.queue.length === 0) {
          const others = shuffle(allIds.filter((id) => id !== curId));
          deck = { queue: curId ? [...others, curId] : others, total: allIds.length };
          rerollDecks.set(catId, deck);
        }
        const baseClean = { ...state.recipe, picks: { ...state.recipe.picks, [catId]: [] } };
        const baseIssues = check(domain, baseClean, style).length;
        let chosenIdx = deck.queue.findIndex((id) => {
          if (id === curId) return false;
          const cand = { ...state.recipe, picks: { ...state.recipe.picks, [catId]: [id] } };
          return check(domain, cand, style).length <= baseIssues;
        });
        if (chosenIdx < 0) chosenIdx = deck.queue.findIndex((id) => id !== curId);
        if (chosenIdx < 0) chosenIdx = 0;
        const [pickedId] = deck.queue.splice(chosenIdx, 1);
        const stepNum = deck.total - deck.queue.length;
        const nextRecipe = { ...state.recipe, picks: { ...state.recipe.picks, [catId]: [pickedId] } };
        store.set({ recipe: nextRecipe, manualText: null, rev: bump() });
        const pickedText = name(pickedId);
        const stepText = `${stepNum}/${deck.total}`;
        const message = `已切換${label}：「${pickedText}」（${stepText}）`;
        toast(message);
        return { label, pickedId, pickedText, stepText, message };
      }

      const next = rerollCategories(domain, state.recipe, categoryIds, Math.random, 40, style);
      store.set({ recipe: next, manualText: null, rev: bump() });
      const firstId = next.picks[categoryIds[0]]?.[0] ?? null;
      const pickedText = firstId ? name(firstId) : label;
      const message = `已換一組${label}：「${pickedText}」`;
      toast(message);
      return { label, pickedId: firstId, pickedText, stepText: "", message };
    },

    trimToLimit(limit = SOFT_LIMIT) {
      let recipe = store.get().recipe;
      const before = allPicked(recipe).filter((id) => ix.modules.has(id)).length;
      if (before <= limit) return 0;
      const priority = ["quality", "anti-slop", "media", "component", "shape", "typography", "motion", "table", "explore", "analytics", "delivery", "chart", "kpi", "section"];
      let removed = 0;
      for (const catId of priority) {
        const cat = ix.categories.get(catId);
        if (!cat) continue;
        // 優先移除該類最後加入的選填項目，且保留各分組下限
        const current = [...(recipe.picks[catId] ?? [])].reverse();
        for (const modId of current) {
          if (allPicked(recipe).filter((id) => ix.modules.has(id)).length <= limit) break;
          const entry = ix.modules.get(modId);
          if (!entry || entry.group.mode === "one") continue;
          const countInGroup = picksInGroup(ix, recipe, catId, entry.group.id).length;
          const min = effectiveMin(entry.group, recipe);
          if (countInGroup <= min) continue;
          recipe = toggle(domain, recipe, modId).recipe;
          removed += 1;
        }
        if (allPicked(recipe).filter((id) => ix.modules.has(id)).length <= limit) break;
      }
      if (removed > 0) {
        setRecipe(recipe);
        const after = allPicked(recipe).filter((id) => ix.modules.has(id)).length;
        toast(`已精簡移除 ${removed} 個選填模組，目前共 ${after} 個（符合 ${limit} 項內建議）`);
      } else {
        toast("目前僅剩必要模組，可自行從右側「已選清單」移除區塊");
      }
      return removed;
    },

    saveBookmark(bmName) {
      const state = store.get();
      const r = state.recipe;
      const combo = [r.picks.layout?.[0], r.picks.style?.[0]].filter(Boolean).map(name).join(" × ");
      const fallback = r.brief.name?.trim() || r.brief.oneLiner?.trim() || combo || `${domain.zh}靈感`;
      const entry = sanitizeSavedRecipe({
        id: `bm-${Date.now().toString(36)}`,
        domainId: domain.id,
        name: (bmName ?? "").trim() || fallback,
        savedAt: new Date().toISOString().slice(0, 10),
        styleId: r.styleId,
        colorPalette: r.colorPalette ?? null,
        brief: r.brief,
        picks: r.picks,
      });
      if (!entry) return null;
      const savedRecipes = [entry, ...(state.savedRecipes ?? [])].slice(0, 30);
      store.set({ savedRecipes });
      toast(`已收藏靈感「${entry.name}」`);
      return entry;
    },

    renameBookmark(id, newName) {
      const clean = String(newName ?? "").trim().slice(0, 50);
      if (!clean) return false;
      const state = store.get();
      const target = (state.savedRecipes ?? []).find((x) => x.id === id);
      if (!target) return false;
      const savedRecipes = (state.savedRecipes ?? []).map((x) => (x.id === id ? { ...x, name: clean } : x));
      store.set({ savedRecipes });
      toast(`已更新收藏名稱為「${clean}」`);
      return true;
    },

    loadBookmark(id) {
      const state = store.get();
      const entry = (state.savedRecipes ?? []).find((x) => x.id === id);
      if (!entry || entry.domainId !== domain.id) return false;
      const { recipe } = sanitize(domain, { brief: entry.brief, picks: entry.picks, styleId: entry.styleId, colorPalette: entry.colorPalette ?? null });
      if (recipe.styleId && !state.styles.some((s) => s.id === recipe.styleId)) recipe.styleId = null;
      store.set({ recipe, manualText: null, rev: bump() });
      toast(`已套用收藏「${entry.name}」`);
      return true;
    },

    deleteBookmark(id) {
      const state = store.get();
      const entry = (state.savedRecipes ?? []).find((x) => x.id === id);
      if (!entry) return;
      store.set({ savedRecipes: (state.savedRecipes ?? []).filter((x) => x.id !== id) });
      toast(`已刪除收藏「${entry.name}」`);
    },

    /** 匯入匯出檔（已解析的 JSON）。回傳是否成功。 */
    importJson(json) {
      const result = importData(json, domain, builtinStyles, store.get().styles, store.get().savedRecipes ?? []);
      if (!result) {
        toast(`這不是配方圖鑑匯出的檔案，或檔案裡沒有「${domain.zh}」的配方`);
        return false;
      }
      if (!confirm("匯入會取代目前的配方與專案簡述，自訂的個人風格會合併。要繼續嗎？")) return false;
      store.set({ recipe: result.recipe, styles: result.styles, savedRecipes: result.savedRecipes, manualText: null, rev: bump() });
      toast(result.dropped ? `已匯入配方，略過 ${result.dropped} 個無法辨識的項目` : "已匯入配方");
      return true;
    },

    /** 套用分享連結裡的選取；簡述、個人風格與「不明確時」設定維持不變。 */
    applyShare(text) {
      const shared = decodeShare(domain, text);
      if (!shared || !Object.keys(shared.picks).length) {
        toast("分享連結無法辨識，已略過");
        return;
      }
      const { recipe } = store.get();
      const hasWork = Object.keys(recipe.picks).some((id) => !domain.categories.find((c) => c.id === id)?.groups.every((g) => g.defaults));
      if (hasWork && !confirm("要用分享連結裡的配方取代你目前的選取嗎？專案簡述會保留。")) return;
      store.set({ recipe: { ...recipe, picks: shared.picks }, manualText: null, rev: bump() });
      toast(shared.dropped.length ? `已套用分享的配方，略過 ${shared.dropped.length} 個無法辨識的項目` : "已套用分享的配方");
    },
  };
}

export function currentStyle(state) {
  return state.styles.find((s) => s.id === state.recipe.styleId) ?? null;
}
