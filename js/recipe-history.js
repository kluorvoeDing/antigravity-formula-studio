// 只追蹤這次工作階段的配方。切換步驟、搜尋與收藏不佔歷史紀錄。
export function recipeHistory(store, onReplay) {
  const past = [], future = [];
  let replaying = false;
  let lastField = null;
  const capture = ({ recipe, manualText }) => ({ recipe, manualText });

  store.subscribe((state, prev) => {
    if (replaying) return;
    // 風格庫變更後，舊的 styleId 可能已失效。
    if (state.styles !== prev.styles) {
      past.length = future.length = 0;
      lastField = null;
      return;
    }
    if (state.recipe === prev.recipe && state.manualText === prev.manualText) {
      lastField = null;
      return;
    }
    const field = state.recipe === prev.recipe && state.manualText != null && prev.manualText != null
      ? "manual"
      : state.recipe.brief !== prev.recipe.brief && state.rev === prev.rev
        ? Object.keys(state.recipe.brief).find(key => state.recipe.brief[key] !== prev.recipe.brief[key])
        : null;
    if (!field || field !== lastField) {
      past.push(capture(prev));
      if (past.length > 40) past.shift();
    }
    lastField = field;
    future.length = 0;
  });

  function replay(from, to) {
    if (!from.length) return;
    lastField = null;
    replaying = true;
    try {
      to.push(capture(store.get()));
      onReplay();
      store.set({ ...from.pop(), rev: store.get().rev + 1 });
    } finally {
      replaying = false;
    }
  }
  return {
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
    undo: () => replay(past, future),
    redo: () => replay(future, past),
  };
}
