// 右欄：已選的配方、待處理事項與提示詞。
import { h, mount } from "./dom.js";
import { indexDomain, orderedPicks } from "../engine/domain.js";
import { check, capabilities, SOFT_LIMIT } from "../engine/check.js";
import { assemble, hasLite } from "../engine/assemble.js";
import { currentStyle } from "../state.js";
import { exportData, encodeShare } from "../persist.js";
import { createLivePreview } from "./live-preview.js";
import { buildPrototypeHtml } from "../preview/export-html.js";
import { buildDashboardPrototypeHtml } from "../preview/export-dashboard-html.js";

const CAPABILITY_TEXT = {
  files: "建立檔案",
  shell: "執行指令",
  network: "連上網路",
};

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.className = "sr";
    document.body.append(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {}
    area.remove();
    return ok;
  }
}

function download(filename, text, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function recipeHeading(brief, domain) {
  return brief.name?.trim() || brief.oneLiner?.trim() || domain.untitled || "尚未命名";
}

function safeFileName(brief, domain) {
  const raw = brief.name?.trim() || brief.oneLiner?.trim() || domain.zh || "配方";
  return raw.slice(0, 28).replace(/[\\/:*?"<>|]/g, "_") || "配方";
}

export function mountRecipe(el, store, domain, actions, toast, { openModule, builtinStyles = [], onUpdate = () => {} } = {}) {
  const ix = indexDomain(domain);
  let latest = { output: "", count: 0 };
  let pickedExpanded = false;
  const exportHtmlPrototype = () => {
    const state = store.get();
    const isDash = domain.id === "dashboard";
    const html = isDash
      ? buildDashboardPrototypeHtml(domain, state.recipe, currentStyle(state))
      : buildPrototypeHtml(domain, state.recipe, currentStyle(state));
    const name = safeFileName(state.recipe.brief, domain);
    download(`${name}-${isDash ? "dashboard" : "prototype"}.html`, html, "text/html;charset=utf-8");
    toast(isDash ? "已下載離線儀表板原型（支援本機拖放 CSV／JSON 繪圖與匯出報告）" : "已下載單檔 HTML 骨架原型，雙擊即可在瀏覽器預覽或交給 AI 精修");
  };
  const livePreview = createLivePreview(actions, { onExportHtml: exportHtmlPrototype });

  const bmDialog = h("dialog", { class: "bookmark-dialog", "aria-labelledby": "bm-title" });
  document.body.append(bmDialog);

  function openBookmarks() {
    let editingId = null;
    const drawBm = () => {
      const state = store.get();
      const all = state.savedRecipes ?? [];
      const inDomain = all.filter((b) => b.domainId === domain.id);
      const inp = h("input", { type: "text", placeholder: "輸入收藏名稱（選填，預設依版型與風格命名）", maxlength: "50" });
      mount(
        bmDialog,
        h("div", { class: "pm-head" }, h("h2", { id: "bm-title" }, `靈感收藏（${inDomain.length}）`), h("button", { type: "button", class: "ghost", on: { click: () => bmDialog.close() } }, "關閉")),
        h(
          "form",
          {
            class: "bm-add",
            on: {
              submit: (e) => {
                e.preventDefault();
                actions.saveBookmark(inp.value);
                drawBm();
              },
            },
          },
          inp,
          h("button", { type: "submit", class: "solid" }, "收藏目前配方"),
        ),
        inDomain.length
          ? h(
              "div",
              { class: "bm-list" },
              inDomain.map((item) => {
                if (editingId === item.id) {
                  const rInput = h("input", { type: "text", value: item.name, maxlength: "50", "aria-label": "編輯收藏名稱" });
                  setTimeout(() => rInput.focus(), 0);
                  return h(
                    "form",
                    {
                      class: "bm-item bm-rename",
                      on: {
                        submit: (e) => {
                          e.preventDefault();
                          actions.renameBookmark(item.id, rInput.value);
                          editingId = null;
                          drawBm();
                        },
                      },
                    },
                    rInput,
                    h(
                      "div",
                      { class: "bm-acts" },
                      h("button", { type: "submit", class: "solid" }, "儲存"),
                      h("button", { type: "button", class: "text-button", on: { click: () => { editingId = null; drawBm(); } } }, "取消"),
                    ),
                  );
                }
                return h(
                  "div",
                  { class: "bm-item" },
                  h("div", { class: "bm-meta" }, h("strong", {}, item.name), h("span", {}, `${Object.values(item.picks).flat().length} 個模組 · ${item.savedAt || "本機收藏"}`)),
                  h(
                    "div",
                    { class: "bm-acts" },
                    h("button", { type: "button", class: "solid", on: { click: () => { actions.loadBookmark(item.id); bmDialog.close(); } } }, "套用"),
                    h("button", { type: "button", class: "text-button", on: { click: () => { editingId = item.id; drawBm(); } } }, "改名"),
                    h("button", { type: "button", class: "text-button", on: { click: () => { actions.deleteBookmark(item.id); drawBm(); } } }, "刪除"),
                  ),
                );
              }),
            )
          : h("p", { class: "empty" }, `目前在「${domain.zh}」還沒有收藏。遇到喜歡的版型、風格或動效組合時，可隨時存下來比較。`),
      );
    };
    drawBm();
    bmDialog.showModal();
  }

  const copyOutput = async () => toast((await copyText(latest.output)) ? "已複製提示詞，可以貼給任何 AI 了" : "複製失敗，請手動選取文字複製");
  const copyPiece = async (text, label) => toast((await copyText(text)) ? `已${label}，可直接貼上使用` : "複製失敗，請手動選取文字複製");

  const fileInput = h("input", {
    type: "file",
    accept: "application/json,.json",
    class: "sr",
    tabindex: "-1",
    "aria-hidden": "true",
    on: {
      change: async (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        if (file.size > 1_000_000) return toast("檔案太大，不像是配方圖鑑的匯出檔");
        let json;
        try {
          json = JSON.parse(await file.text());
        } catch {
          return toast("檔案不是有效的 JSON，無法匯入");
        }
        actions.importJson(json);
      },
    },
  });

  function exportRecipe() {
    const state = store.get();
    const name = safeFileName(state.recipe.brief, domain);
    download(`${name}.json`, JSON.stringify(exportData(state, builtinStyles), null, 2), "application/json");
    toast("已匯出配方檔，可以在其他瀏覽器用「匯入」還原");
  }

  async function shareLink() {
    const code = encodeShare(domain, store.get().recipe);
    if (!code) return toast("還沒有選任何模組，沒有可以分享的內容");
    const url = `${location.origin}${location.pathname}?r=${encodeURIComponent(code)}#${domain.id}/start`;
    toast((await copyText(url)) ? "已複製分享連結（只含模組選取，不含簡述與個人風格）" : "複製失敗，請稍後再試");
  }
  const stepOf = new Map(domain.steps.flatMap((step, i) => (step.categories ?? []).map((id) => [id, { step, index: i }])));
  let lines = [];

  function renderPicked(state) {
    const groups = [];
    for (const [i, step] of domain.steps.entries()) {
      const items = [];
      for (const categoryId of step.categories ?? []) {
        const category = ix.categories.get(categoryId);
        const entries = orderedPicks(ix, state.recipe, categoryId);
        const raw = state.recipe.picks[categoryId] ?? [];
        entries.forEach(({ module, group }) => {
          const at = raw.indexOf(module.id);
          const sortable = group.ordered && category.groups.length === 1;
          items.push(
            h(
              "li",
              {},
              h(
                "button",
                { type: "button", class: "picked-name", title: "前往這個模組", on: { click: () => (openModule ? openModule(module.id) : actions.goStep(step.id)) } },
                module.zh,
              ),
              h(
                "span",
                { class: "picked-actions" },
                sortable && h("button", { type: "button", "aria-label": `${module.zh} 上移`, disabled: at === 0, on: { click: () => actions.movePick(categoryId, at, at - 1) } }, "↑"),
                sortable && h("button", { type: "button", "aria-label": `${module.zh} 下移`, disabled: at === raw.length - 1, on: { click: () => actions.movePick(categoryId, at, at + 1) } }, "↓"),
                h("button", { type: "button", "aria-label": `移除 ${module.zh}`, on: { click: () => actions.toggleModule(module.id) } }, "✕"),
              ),
            ),
          );
        });
      }
      if (items.length) groups.push(h("li", { class: "picked-group", data: { hue: i } }, h("p", {}, step.zh), h("ol", {}, items)));
    }
    return groups;
  }

  /** 完整版／精簡版切換。 */
  function detailSwitch(current) {
    const option = (value, label, hint) =>
      h(
        "button",
        { type: "button", "aria-pressed": String(current === value), data: { detail: value }, title: hint, on: { click: () => { actions.setDetail(value); el.querySelector(`[data-detail="${value}"]`)?.focus(); } } },
        label,
      );
    return h(
      "div",
      { class: "detail-switch", role: "group", "aria-label": "提示詞詳細程度" },
      option("full", "完整版", "每個模組的所有細節與逐項驗收條件"),
      option("lite", "精簡版", "每個模組只留核心要求，驗收只留整體檢查"),
    );
  }

  function render(state) {
    const style = currentStyle(state);
    const issues = check(domain, state.recipe, style);
    const { text, blocks, count } = assemble(domain, state.recipe, style);
    const needs = capabilities(domain, state.recipe);
    const manual = state.manualText !== null;
    const output = manual ? state.manualText : text;
    const brief = state.recipe.brief;
    const scroll = el.querySelector(".prompt-text")?.scrollTop ?? 0;
    const pickedScroll = el.querySelector(".picked")?.scrollTop ?? 0;
    lines = [];

    const body = manual
      ? h("textarea", { class: "prompt-text prompt-edit", "aria-label": "手動編輯提示詞", spellcheck: "false", on: { input: (event) => actions.setManual(event.target.value) } })
      : h(
          "div",
          { class: "prompt-text", tabindex: "0", role: "region", "aria-label": "提示詞內容" },
          blocks.map((block, i) =>
            h(
              "div",
              { class: "prompt-block" },
              h("p", { class: "prompt-title" }, `${i === 0 ? "#" : "##"} ${block.title}`),
              block.lines.map((line) => {
                const ids = line.moduleIds ?? (line.moduleId ? [line.moduleId] : []);
                const linked = ids.length > 0 && openModule && !line.copyLabel;
                const node = h(
                  "p",
                  {
                    class: ["prompt-line", line.text.startsWith("### ") && "is-sub", linked && "is-linked", line.copyLabel && "has-copy"],
                    title: linked ? "點一下前往這個模組" : null,
                    on: linked ? { click: () => window.getSelection()?.isCollapsed !== false && openModule(ids[0]) } : null,
                  },
                  line.text,
                  line.copyLabel &&
                    h(
                      "button",
                      {
                        type: "button",
                        class: "copy-piece",
                        on: {
                          click: (event) => {
                            event.stopPropagation();
                            copyPiece(line.text, line.copyLabel);
                          },
                        },
                      },
                      line.copyLabel,
                    ),
                );
                for (const id of ids) lines.push({ id, node });
                return node;
              }),
            ),
          ),
        );
    if (manual) body.value = state.manualText;

    const picked = renderPicked(state);
    mount(
      el,
      h(
        "header",
        { class: "recipe-head" },
        h("h2", {}, "你的配方"),
        h("div", { class: "history-tools" },
          h("button", { type: "button", disabled: !actions.canUndo(), on: { click: actions.undo } }, "↶ 復原"),
          h("button", { type: "button", disabled: !actions.canRedo(), on: { click: actions.redo } }, "↷ 重做"),
        ),
        h(
          "span",
          { class: "recipe-tools" },
          h("button", { type: "button", class: "text-button", on: { click: () => {
            el.querySelector(".prompt-text").focus({ preventScroll: true });
            el.scrollTop = el.scrollHeight;
          } } }, "看提示詞 ↓"),
          h("button", { type: "button", class: "text-button", on: { click: openBookmarks } }, `收藏 (${(state.savedRecipes ?? []).filter((b) => b.domainId === domain.id).length})`),
          h("button", { type: "button", class: "text-button", on: { click: shareLink } }, "分享連結"),
          h("button", { type: "button", class: "text-button", on: { click: exportRecipe } }, "匯出"),
          h("button", { type: "button", class: "text-button", on: { click: () => fileInput.click() } }, "匯入"),
          h("button", { type: "button", class: "text-button", on: { click: () => actions.resetRecipe() } }, "清空"),
        ),
        fileInput,
      ),
      h(
        "p",
        { class: "recipe-name" },
        recipeHeading(brief, domain),
        brief.name?.trim() && brief.oneLiner && h("span", {}, brief.oneLiner),
        style && h("span", {}, `個人風格：${style.name}`),
      ),
      picked.length
        ? [
            h("ol", { class: ["picked", pickedExpanded && "is-expanded"] }, picked),
            count > 6 &&
              h(
                "button",
                {
                  type: "button",
                  class: "text-button picked-toggle",
                  on: {
                    click: () => {
                      pickedExpanded = !pickedExpanded;
                      render(store.get());
                    },
                  },
                },
                pickedExpanded ? "收合已選清單" : `展開已選清單（共 ${count} 項）`,
              ),
          ]
        : h("p", { class: "empty" }, "還沒有選任何模組。從左邊的步驟開始，或在「起點」套用一個現成配方。"),
      issues.length > 0 &&
        h(
          "ul",
          { class: "issues" },
          issues.map((issue) => {
            const target = issue.categoryId ? stepOf.get(issue.categoryId) : stepOf.get(ix.modules.get(issue.ids[0])?.category.id);
            const fixBtns = [];
            if (issue.code === "conflict" || issue.code === "facet") {
              for (const id of issue.ids) {
                const modName = ix.modules.get(id)?.module.zh ?? id;
                fixBtns.push(h("button", { type: "button", class: "issue-fix", on: { click: () => actions.toggleModule(id) } }, `移除「${modName}」`));
              }
            } else if (issue.code === "requires" && issue.ids.length >= 2) {
              const ownerName = ix.modules.get(issue.ids[0])?.module.zh ?? issue.ids[0];
              const needName = ix.modules.get(issue.ids[1])?.module.zh ?? issue.ids[1];
              fixBtns.push(h("button", { type: "button", class: "issue-fix", on: { click: () => actions.toggleModule(issue.ids[1]) } }, `補選「${needName}」`));
              fixBtns.push(h("button", { type: "button", class: "issue-fix", on: { click: () => actions.toggleModule(issue.ids[0]) } }, `移除「${ownerName}」`));
            } else if (issue.code === "long") {
              fixBtns.push(h("button", { type: "button", class: "issue-fix is-primary", on: { click: () => actions.trimToLimit(SOFT_LIMIT) } }, `一鍵精簡至 ${SOFT_LIMIT} 項內`));
              if (!pickedExpanded) {
                fixBtns.push(h("button", { type: "button", class: "issue-fix", on: { click: () => { pickedExpanded = true; render(store.get()); } } }, "展開已選清單"));
              }
            }
            return h(
              "li",
              { class: `is-${issue.level}` },
              target ? h("button", { type: "button", class: "issue-msg", on: { click: () => actions.goStep(target.step.id) } }, issue.msg) : h("span", { class: "issue-msg" }, issue.msg),
              fixBtns.length > 0 && h("div", { class: "issue-fixes" }, fixBtns),
            );
          }),
        ),
      livePreview.renderPanel(domain, state),
      h(
        "section",
        { class: "prompt" },
        h(
          "header",
          { class: "prompt-head" },
          h("h2", {}, "提示詞"),
          h("span", { class: ["prompt-meta", count > SOFT_LIMIT && "is-over"] }, `${count} 個模組，約 ${[...output].length.toLocaleString("en-US")} 字`),
          h(
            "button",
            {
              type: "button",
              class: "solid",
              on: {
                click: copyOutput,
              },
            },
            "複製提示詞",
          ),
        ),
        hasLite(domain) && !manual && detailSwitch(state.recipe.detail),
        needs.length > 0 && h("p", { class: "needs-note" }, `這份配方需要能${needs.map((n) => CAPABILITY_TEXT[n]).join("、")}的 AI 工具。只能聊天的工具會改成逐檔輸出程式碼。`),
        manual && h("p", { class: "manual-note" }, "手動編輯中：之後更改配方不會更新這裡的文字。"),
        body,
        h(
          "div",
          { class: "prompt-foot" },
          manual
            ? h("button", { type: "button", class: "text-button", on: { click: () => actions.setManual(null) } }, "放棄修改，重新同步")
            : h("button", { type: "button", class: "text-button", on: { click: () => actions.setManual(text) } }, "手動編輯"),
          h("button", { type: "button", class: "text-button", on: { click: () => download(`${safeFileName(brief, domain)}.txt`, latest.output) } }, "下載 .txt"),
        ),
      ),
    );
    latest = { output, count };
    onUpdate(latest);
    const box = el.querySelector(".prompt-text");
    if (box) box.scrollTop = scroll;
    const list = el.querySelector(".picked");
    if (list) list.scrollTop = pickedScroll;
  }

  store.subscribe((state, prev) => {
    if (state.manualText !== null && state.manualText !== prev.manualText) {
      latest = { ...latest, output: state.manualText };
      onUpdate(latest);
    }
    const typing = state.manualText !== null && prev.manualText !== null && state.recipe === prev.recipe && state.styles === prev.styles;
    if (typing && state.rev === prev.rev && state.savedRecipes === prev.savedRecipes) {
      el.querySelector(".prompt-meta").textContent =
        `${latest.count} 個模組，約 ${[...latest.output].length.toLocaleString("en-US")} 字`;
      el.querySelector(".history-tools button:last-child").disabled = !actions.canRedo();
      return;
    }
    if (state.recipe !== prev.recipe || state.styles !== prev.styles || state.manualText !== prev.manualText || state.savedRecipes !== prev.savedRecipes) render(state);
  });
  render(store.get());

  return {
    copy: copyOutput,
    /** 標出提示詞中由某個模組產生的行，並捲到看得見的位置。 */
    highlight(moduleId) {
      let first = null;
      for (const { id, node } of lines) {
        const on = id === moduleId;
        node.classList.toggle("is-hot", on);
        if (on && !first) first = node;
      }
      const box = el.querySelector(".prompt-text");
      if (first && box && !box.matches("textarea")) {
        const top = first.offsetTop - box.offsetTop;
        if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 60) box.scrollTo({ top: Math.max(0, top - 40), behavior: "smooth" });
      }
    },
  };
}
