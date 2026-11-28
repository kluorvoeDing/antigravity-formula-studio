// 中欄：目前步驟的教學卡，或起點步驟的配方與專案簡述。
import { h, svg, mount } from "./dom.js";
import { renderPreview } from "../preview/index.js";
import { renderPalette } from "../preview/kinds.js";
import { getPalettes, parseColorPalette } from "../preview/palettes.js";
import { indexDomain, picksInGroup, effectiveMin } from "../engine/domain.js";
import { currentStyle } from "../state.js";
import { STYLE_OVERRIDES } from "../persist.js";
import { buildIndex, search } from "../search.js";
import { getSnippet } from "../preview/snippets.js";

const iconSvg = (...children) =>
  svg("svg", { viewBox: "0 0 24 24", width: "16", height: "16", fill: "none", stroke: "currentColor", "stroke-width": "2.4", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }, children);
const iconPlus = () => iconSvg(svg("path", { d: "M12 5v14M5 12h14" }));
const iconCheck = () => iconSvg(svg("path", { d: "M5 12.5l4.5 4.5L19 7.5" }));
const iconApply = () => iconSvg(svg("path", { d: "M5 12h13M13 6l6 6-6 6" }));

async function copyCode(text) {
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

const NEEDS = { files: "需要能建立檔案的 AI", shell: "需要能執行指令的 AI", network: "需要能連網的 AI" };
const COLOR_LABELS = { bg: "背景", surface: "區塊底", fg: "文字", muted: "次要文字", accent: "強調", pop: "點綴" };

function ruleText(group, recipe) {
  if (group.mode === "one") return group.min > 0 ? "必選一個" : "單選，可以不選";
  const min = effectiveMin(group, recipe);
  const range = min > 0 ? `選 ${min} 到 ${group.max} 個` : `最多選 ${group.max} 個`;
  return group.ordered ? `${range}，選取順序就是頁面順序` : range;
}

export function mountCatalog(el, store, domain, actions, { highlight, editStyle, openModule }) {
  const ix = indexDomain(domain);
  const searchIndex = buildIndex(domain);
  let cards = new Map();
  let counters = new Map();
  let activeFilter = "all";
  let playAllMotion = false;
  let allExpanded = false;
  const expandedCards = new Set();

  function buttonLabel(state, module, group, category) {
    const order = (state.recipe.picks[category.id] ?? []).indexOf(module.id);
    if (order < 0) return `加入配方：${module.zh}`;
    return group.ordered ? `已加入第 ${order + 1} 個：${module.zh}，點擊移除` : `已加入：${module.zh}，點擊移除`;
  }

  function renderAddButton(button, picked, order, ordered, label) {
    button.setAttribute("aria-label", label);
    button.setAttribute("title", picked ? (ordered ? `已加入第 ${order + 1} 個（點擊移除）` : "已加入（點擊移除）") : "加入配方");
    button.setAttribute("aria-pressed", String(picked));
    mount(button, picked ? iconCheck() : iconPlus(), picked && ordered && h("span", { class: "add-order" }, String(order + 1)));
  }

  function renderCard(state, module, category, group, number, origIdx = 0) {
    const pickedList = state.recipe.picks[category.id] ?? [];
    const order = pickedList.indexOf(module.id);
    const picked = order >= 0;
    const isOpen = allExpanded || expandedCards.has(module.id);
    const chosenPal = parseColorPalette(state.recipe.colorPalette);
    const activePal = chosenPal?.moduleId === module.id ? chosenPal.palette : null;
    const baseFigure = activePal ? renderPalette({ colors: activePal.colors }) : renderPreview(module.preview);
    const figureSlot = baseFigure ? h("div", { class: "card-figure-slot" }, baseFigure) : null;
    const palettes = category.id === "color" ? getPalettes(module.id) : null;
    const snippet = getSnippet(module.id);

    const button = h("button", { class: "add is-icon", type: "button", on: { click: () => actions.toggleModule(module.id) } });
    renderAddButton(button, picked, order, Boolean(group.ordered), buttonLabel(state, module, group, category));

    let detailsEl = null;
    let figEl = null;
    let nameEl = null;
    const toggleDetails = () => {
      const nextOpen = !card.classList.contains("is-expanded");
      if (nextOpen) expandedCards.add(module.id);
      else {
        expandedCards.delete(module.id);
        allExpanded = false;
      }
      card.classList.toggle("is-expanded", nextOpen);
      if (detailsEl) detailsEl.hidden = !nextOpen;
      if (figEl) figEl.setAttribute("aria-expanded", String(nextOpen));
      if (nameEl) nameEl.setAttribute("aria-expanded", String(nextOpen));
    };
    const onKeyToggle = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleDetails();
      }
    };

    const palButtons = [];
    const palettePicker = palettes
      ? h(
          "div",
          { class: "palette-picker", role: "group", "aria-label": `${module.zh} 建議配色` },
          palettes.map((pal) => {
            const btn = h(
              "button",
              {
                type: "button",
                class: ["pal-chip", activePal?.id === pal.id && "is-on"],
                "aria-pressed": String(activePal?.id === pal.id),
                title: `${pal.name}：${pal.colors.map((c) => c.hex.toUpperCase()).join(" ")}`,
                on: {
                  click: () => actions.chooseColorPalette(module.id, activePal?.id === pal.id ? null : pal.id),
                },
              },
              h("span", { class: "pal-dots", "aria-hidden": "true" }, pal.colors.slice(0, 4).map((c) => h("i", { style: { "--c": c.hex } }))),
              h("span", { class: "pal-name" }, pal.name.split("（")[0]),
            );
            palButtons.push({ id: pal.id, btn });
            return btn;
          }),
        )
      : null;

    detailsEl = h(
      "div",
      { class: "card-details", hidden: !isOpen },
      module.aka?.length > 0 && h("p", { class: "aka" }, "又稱：", module.aka.join("、")),
      h("p", { class: "what" }, module.what),
      (module.dataShape || module.readTip || module.pitfall) &&
        h(
          "dl",
          { class: "stat-guide" },
          module.dataShape && [h("dt", {}, "適用資料型態"), h("dd", {}, module.dataShape)],
          module.readTip && [h("dt", {}, "統計判讀重點"), h("dd", {}, module.readTip)],
          module.pitfall && [h("dt", {}, "常見誤用陷阱"), h("dd", {}, module.pitfall)],
        ),
      h(
        "div",
        { class: "uses" },
        h("section", { class: "use" }, h("h4", {}, "何時用"), h("ul", {}, module.when.map((t) => h("li", {}, t)))),
        h("section", { class: "use" }, h("h4", {}, "何時別用"), h("ul", {}, module.avoid.map((t) => h("li", {}, t)))),
      ),
      baseFigure && module.note && h("p", { class: "note" }, module.note),
      module.related?.length > 0 &&
        h(
          "p",
          { class: "related" },
          "相關：",
          module.related
            .filter((id) => ix.modules.has(id))
            .map((id) => h("button", { type: "button", on: { click: () => openModule(id) } }, ix.modules.get(id).module.zh)),
        ),
      module.needs?.length > 0 && h("p", { class: "needs" }, module.needs.map((n) => h("span", {}, NEEDS[n]))),
      snippet &&
        h(
          "details",
          { class: "code-peek" },
          h("summary", { class: "code-peek-sum" }, `查看關鍵技術原理 · ${snippet.title}`),
          h(
            "div",
            { class: "code-peek-body" },
            h(
              "div",
              { class: "code-peek-head" },
              h("span", { class: "code-peek-lang" }, snippet.lang),
              h(
                "button",
                {
                  type: "button",
                  class: "code-copy-btn",
                  on: {
                    click: async (e) => {
                      const btn = e.currentTarget;
                      const ok = await copyCode(snippet.code);
                      if (!ok) return;
                      btn.textContent = "已複製";
                      setTimeout(() => {
                        btn.textContent = "複製片段";
                      }, 1600);
                    },
                  },
                },
                "複製片段",
              ),
            ),
            h("p", { class: "code-peek-note" }, snippet.summary),
            h("pre", { class: "code-peek-pre" }, h("code", {}, snippet.code)),
          ),
        ),
      h(
        "div",
        { class: "card-foot" },
        h(
          "span",
          { class: "tags" },
          module.tags.map((t) =>
            h(
              "button",
              {
                type: "button",
                class: ["tag-btn", activeFilter === t && "is-on"],
                on: {
                  click: () => {
                    activeFilter = activeFilter === t ? "all" : t;
                    render(store.get());
                  },
                },
              },
              t,
            ),
          ),
        ),
      ),
    );

    figEl = figureSlot
      ? h(
          "div",
          {
            class: "card-figure",
            role: "button",
            tabindex: "0",
            "aria-expanded": String(isOpen),
            title: "點擊預覽圖展開或收合細節",
            on: { click: toggleDetails, keydown: onKeyToggle },
          },
          figureSlot,
          h("span", { class: "card-no" }, number),
        )
      : h(
          "div",
          {
            class: "card-figure card-check",
            role: "button",
            tabindex: "0",
            "aria-expanded": String(isOpen),
            title: "點擊展開或收合細節",
            on: { click: toggleDetails, keydown: onKeyToggle },
          },
          h("span", { class: "card-no" }, number),
          module.note && h("p", {}, module.note),
        );

    nameEl = h(
      "h3",
      {
        class: "card-name",
        role: "button",
        tabindex: "0",
        "aria-expanded": String(isOpen),
        title: "點擊展開或收合細節",
        on: { click: toggleDetails, keydown: onKeyToggle },
      },
      h("span", { class: "zh" }, module.zh),
      h("span", { class: "en", lang: "en" }, module.en),
    );

    const card = h(
      "article",
      {
        class: ["card", picked && "is-picked", isOpen && "is-expanded", !baseFigure && "has-no-figure"],
        id: `m-${module.id}`,
        data: { origIdx: String(origIdx) },
        on: {
          mouseenter: () => highlight(module.id),
          mouseleave: () => highlight(null),
          focusin: () => highlight(module.id),
          focusout: () => highlight(null),
        },
      },
      figEl,
      h(
        "div",
        { class: "card-body" },
        h("div", { class: "card-head-row" }, nameEl, h("div", { class: "card-quick-acts" }, button)),
        palettePicker,
        detailsEl,
      ),
    );
    cards.set(module.id, { card, button, figEl, nameEl, detailsEl, figureSlot, palButtons, activePalId: activePal?.id ?? null, lastKey: `${picked}:${order}`, module, group, category });
    return card;
  }

  function renderStylePanel(state) {
    const style = currentStyle(state);
    const select = h(
      "select",
      { id: "style-select", on: { change: (event) => actions.chooseStyle(event.target.value || null) } },
      h("option", { value: "" }, "不使用個人風格"),
      state.styles.map((s) => h("option", { value: s.id, selected: s.id === style?.id }, s.name)),
    );
    select.value = style?.id ?? "";
    return h(
      "section",
      { class: "style-panel" },
      h("h2", {}, "個人風格"),
      h("p", {}, "把你固定使用的字體、色票與招牌手法存成一組。套用後會寫進每一份提示詞，讓不同的網站維持同一種樣子。"),
      h(
        "div",
        { class: "style-controls" },
        h("label", { for: "style-select", class: "sr" }, "選擇個人風格"),
        select,
        h("button", { type: "button", class: "ghost", on: { click: () => editStyle(null) } }, "新增風格"),
        style && h("button", { type: "button", class: "ghost", on: { click: () => editStyle(style) } }, style.id.startsWith("builtin-") ? "複製並修改" : "修改"),
        style && !style.id.startsWith("builtin-") && h("button", { type: "button", class: "ghost", on: { click: () => actions.deleteStyle(style.id) } }, "刪除"),
      ),
      style &&
        h(
          "div",
          { class: "style-summary" },
          h(
            "div",
            { class: "style-swatches" },
            Object.entries(COLOR_LABELS)
              .filter(([key]) => style.colors[key])
              .map(([key, label]) => h("span", {}, h("i", { style: { "--c": style.colors[key] } }), label, h("b", {}, style.colors[key]))),
          ),
          (style.fonts.display || style.fonts.body || style.fonts.mono) &&
            h("p", {}, `字體：${[style.fonts.display, style.fonts.body, style.fonts.mono].filter(Boolean).join("／")}`),
          style.signature.length > 0 && h("ul", {}, style.signature.map((t) => h("li", {}, t))),
        ),
    );
  }

  function renderCategory(state, category, stepIndex, catIndex, multi) {
    const style = currentStyle(state);
    const taken = style && STYLE_OVERRIDES.includes(category.id) && style.overrides.includes(category.id);
    return h(
      "section",
      { class: ["category", taken && "is-taken"], id: `c-${category.id}` },
      multi && h("header", { class: "category-head" }, h("h2", {}, category.zh, h("span", { class: "en", lang: "en" }, category.en)), h("p", {}, category.intro)),
      taken && h("p", { class: "taken" }, `已由個人風格「${style.name}」決定。這一類的選擇不會寫進提示詞。`),
      category.groups.map((group) => {
        const pickedSet = new Set(state.recipe.picks[category.id] ?? []);
        const modules = category.modules.filter((m) => {
          if ((m.group ?? category.groups[0].id) !== group.id) return false;
          if (activeFilter === "picked") return pickedSet.has(m.id);
          if (activeFilter !== "all") return m.tags.includes(activeFilter);
          return true;
        });
        const counter = h("span", { class: "group-count" });
        const rule = h("span", {}, ruleText(group, state.recipe));
        counters.set(`${category.id}/${group.id}`, { el: counter, rule, category, group });
        return h(
          "div",
          { class: "group" },
          h("p", { class: "group-rule" }, category.groups.length > 1 && h("strong", {}, group.zh), rule, counter),
          modules.length
            ? h("div", { class: "cards" }, modules.map((m, idx) => renderCard(state, m, category, group, `${stepIndex}-${String(category.modules.indexOf(m) + 1).padStart(2, "0")}`, idx)))
            : h("p", { class: "empty-filter" }, "目前篩選條件下沒有符合的模組，點選「全部」可顯示全部項目。"),
        );
      }),
    );
  }

  function stepNav(state) {
    const i = domain.steps.findIndex((s) => s.id === state.stepId);
    const prev = domain.steps[i - 1];
    const next = domain.steps[i + 1];
    return h(
      "nav",
      { class: "step-nav", "aria-label": "上一步與下一步" },
      prev ? h("button", { type: "button", class: "ghost", on: { click: () => actions.goStep(prev.id) } }, `上一步：${prev.zh}`) : h("span"),
      next ? h("button", { type: "button", class: "solid", on: { click: () => actions.goStep(next.id) } }, `下一步：${next.zh}`) : h("p", { class: "done-hint" }, "全部步驟都走完了。到右邊複製提示詞，貼給任何 AI。"),
    );
  }

  function field(state, key, label, hint, { multiline = false, rows = 3, placeholder = "" } = {}) {
    const id = `brief-${key}`;
    const props = { id, placeholder, on: { input: (event) => actions.setBrief(key, event.target.value) } };
    const control = multiline ? h("textarea", { ...props, rows }) : h("input", { ...props, type: "text" });
    control.value = state.recipe.brief[key] ?? "";
    return h("div", { class: ["field", multiline && "is-wide"] }, h("label", { for: id }, label), hint && h("p", { class: "field-hint" }, hint), control);
  }

  function renderStart(state) {
    const brief = domain.brief;
    const unclear = (value, label, hint) => {
      const input = h("input", { type: "radio", name: "unclear", value, on: { change: () => actions.setUnclear(value) } });
      input.checked = state.recipe.onUnclear === value;
      return h("label", { class: "choice" }, input, h("span", {}, h("strong", {}, label), hint));
    };
    return [
      h(
        "header",
        { class: "catalog-head" },
        h("p", { class: "catalog-step" }, "步驟 0"),
        h("h1", {}, "起點", h("span", { class: "en", lang: "en" }, "Start")),
        h("p", { class: "intro" }, domain.tagline),
      ),
      h(
        "section",
        { class: "category" },
        h("header", { class: "category-head" }, h("h2", {}, "從現成配方開始"), h("p", {}, "先套用一組完整的選擇，再到各步驟替換成你要的。套用會取代目前已選的模組。")),
        h(
          "div",
          { class: "dice" },
          h("div", {}, h("h3", {}, "靈感骰子"), h("p", {}, "還沒有方向？隨機擲出一份符合規則、沒有衝突的配方，也可只重抽單一維度。簡述與個人風格會保留。")),
          h(
            "div",
            { class: "dice-actions" },
            domain.id === "web" && h("button", { type: "button", class: "ghost", on: { click: () => actions.rerollDimension(["layout"], "版型") } }, "只換版型"),
            domain.id === "web" && h("button", { type: "button", class: "ghost", on: { click: () => actions.rerollDimension(["style", "color", "typography", "shape"], "視覺風格") } }, "只換風格"),
            domain.id === "web" && h("button", { type: "button", class: "ghost", on: { click: () => actions.rerollDimension(["motion"], "動態效果") } }, "只換動效"),
            h("button", { type: "button", class: "solid", on: { click: () => actions.rollDice() } }, "整份擲一次"),
          ),
        ),
        h(
          "div",
          { class: "presets" },
          domain.presets.map((preset) =>
            h(
              "article",
              { class: "preset" },
              h("h3", {}, preset.zh),
              h("p", {}, preset.what),
              h(
                "div",
                { class: "preset-foot" },
                h("p", { class: "preset-meta" }, `${Object.values(preset.picks).flat().length} 個模組`),
                h(
                  "button",
                  {
                    type: "button",
                    class: "solid is-icon",
                    "aria-label": `套用配方：${preset.zh}`,
                    title: "套用這個配方",
                    on: { click: () => actions.usePreset(preset.id) },
                  },
                  iconApply(),
                ),
              ),
            ),
          ),
        ),
      ),
      h(
        "section",
        { class: "category" },
        h("header", { class: "category-head" }, h("h2", {}, brief.title), h("p", {}, brief.intro)),
        h(
          "div",
          { class: "form" },
          brief.fields.map((f) => field(state, f.key, f.label, f.hint ?? "", { multiline: f.multiline, rows: f.rows, placeholder: f.placeholder ?? "" })),
          brief.unclear &&
          h(
            "fieldset",
            { class: "field is-wide" },
            h("legend", {}, "規格沒寫到的地方，AI 該怎麼辦"),
            unclear("assume", "直接做，最後列出假設", "適合想一次拿到成品的情況。"),
            unclear("ask", "先問我，再開始做", "適合方向還不確定、願意來回一次的情況。"),
          ),
        ),
      ),
      stepNav(state),
    ];
  }

  function renderFilterBar(state, categories) {
    const counts = new Map();
    let pickedTotal = 0;
    for (const c of categories) {
      pickedTotal += (state.recipe.picks[c.id] ?? []).length;
      for (const m of c.modules) {
        for (const t of m.tags ?? []) counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    const ranked = [...counts.entries()]
      .sort((a, b) => (a[0] === "入門" ? -1 : b[0] === "入門" ? 1 : b[1] - a[1] || a[0].localeCompare(b[0], "zh-Hant")))
      .map(([tag]) => tag);
    const tags = ranked.slice(0, 8);
    if (activeFilter !== "all" && activeFilter !== "picked" && counts.has(activeFilter) && !tags.includes(activeFilter)) {
      tags.push(activeFilter);
    }
    const hasMotion = categories.some((c) => c.id === "motion");
    const chip = (key, label) =>
      h(
        "button",
        {
          type: "button",
          class: ["filter-chip", activeFilter === key && "is-on"],
          "aria-pressed": String(activeFilter === key),
          on: {
            click: () => {
              activeFilter = activeFilter === key && key !== "all" ? "all" : key;
              render(store.get());
            },
          },
        },
        label,
      );
    return h(
      "div",
      { class: "filter-bar", role: "region", "aria-label": "篩選與預覽控制" },
      h("div", { class: "filter-chips" }, chip("all", "全部"), chip("picked", `已選 (${pickedTotal})`), tags.map((t) => chip(t, t))),
      h(
        "div",
        { class: "filter-actions" },
        h(
          "button",
          {
            type: "button",
            class: ["filter-chip", "expand-all-btn", allExpanded && "is-on"],
            "aria-pressed": String(allExpanded),
            on: {
              click: () => {
                allExpanded = !allExpanded;
                if (!allExpanded) expandedCards.clear();
                render(store.get());
              },
            },
          },
          allExpanded ? "收合全部細節" : "展開全部細節",
        ),
        hasMotion &&
          h(
            "button",
            {
              type: "button",
              class: ["filter-chip", "motion-play-btn", playAllMotion && "is-on"],
              "aria-pressed": String(playAllMotion),
              on: {
                click: () => {
                  playAllMotion = !playAllMotion;
                  el.classList.toggle("is-motion-playing", playAllMotion);
                  render(store.get());
                },
              },
            },
            playAllMotion ? "停止全部動態" : "全部播放預覽",
          ),
      ),
    );
  }

  function renderStep(state) {
    const stepIndex = domain.steps.findIndex((s) => s.id === state.stepId);
    const step = domain.steps[stepIndex];
    const categories = step.categories.map((id) => ix.categories.get(id));
    const multi = categories.length > 1;
    const lead = categories[0];
    return [
      h(
        "header",
        { class: "catalog-head" },
        h("p", { class: "catalog-step" }, `步驟 ${stepIndex}`),
        h("h1", {}, multi ? step.zh : lead.zh, !multi && h("span", { class: "en", lang: "en" }, lead.en)),
        h("p", { class: "intro" }, multi ? step.hint : lead.intro),
      ),
      step.id === "style" && domain.personalStyle && renderStylePanel(state),
      renderFilterBar(state, categories),
      categories.map((category, i) => renderCategory(state, category, stepIndex, i, multi)),
      stepNav(state),
    ];
  }

  function renderSearch(state) {
    const hits = search(searchIndex, state.query);
    const groups = new Map();
    for (const hit of hits) {
      if (!groups.has(hit.category.id)) groups.set(hit.category.id, []);
      groups.get(hit.category.id).push(hit);
    }
    return [
      h(
        "header",
        { class: "catalog-head is-search" },
        h("p", { class: "catalog-step" }, "搜尋"),
        h("h1", {}, `「${state.query.trim()}」`),
        h("p", { class: "intro" }, hits.length ? `找到 ${hits.length} 個模組。可以直接加入配方，或按 Esc 回到步驟。` : "沒有符合的模組。試試英文術語、別的說法，或更短的關鍵字。"),
      ),
      [...groups.values()].map((list) => {
        const { category, step, stepIndex } = list[0];
        return h(
          "section",
          { class: "category", data: { hue: stepIndex } },
          h(
            "header",
            { class: "category-head" },
            h("h2", {}, category.zh, h("span", { class: "en", lang: "en" }, category.en)),
            h("p", {}, h("button", { type: "button", class: "text-button", on: { click: () => openModule(list[0].module.id) } }, `前往步驟 ${stepIndex}：${step.zh}`)),
          ),
          h(
            "div",
            { class: "cards" },
            list.map(({ module }, idx) => {
              const group = ix.modules.get(module.id).group;
              return renderCard(state, module, category, group, `${stepIndex}-${String(category.modules.indexOf(module) + 1).padStart(2, "0")}`, idx);
            }),
          ),
        );
      }),
    ];
  }

  function patch(state) {
    const chosenPal = parseColorPalette(state.recipe.colorPalette);
    for (const rec of cards.values()) {
      const { card, button, figureSlot, palButtons, module, group, category } = rec;
      const list = state.recipe.picks[category.id] ?? [];
      const order = list.indexOf(module.id);
      const picked = order >= 0;
      card.classList.toggle("is-picked", picked);
      const nextKey = `${picked}:${order}`;
      if (rec.lastKey !== nextKey) {
        rec.lastKey = nextKey;
        renderAddButton(button, picked, order, Boolean(group.ordered), buttonLabel(state, module, group, category));
      }
      if (palButtons.length && figureSlot) {
        const nextPal = chosenPal?.moduleId === module.id ? chosenPal.palette : null;
        const nextPalId = nextPal?.id ?? null;
        for (const p of palButtons) {
          const on = p.id === nextPalId;
          p.btn.classList.toggle("is-on", on);
          p.btn.setAttribute("aria-pressed", String(on));
        }
        if (rec.activePalId !== nextPalId) {
          rec.activePalId = nextPalId;
          mount(figureSlot, nextPal ? renderPalette({ colors: nextPal.colors }) : renderPreview(module.preview));
        }
      }
    }
    for (const { el: counter, rule, category, group } of counters.values()) {
      const n = picksInGroup(ix, state.recipe, category.id, group.id).length;
      const min = effectiveMin(group, state.recipe);
      const nextRule = ruleText(group, state.recipe);
      if (rule && rule.textContent !== nextRule) rule.textContent = nextRule;
      const text = group.mode === "one" ? (n ? "已選" : "未選") : `已選 ${n} 個`;
      if (counter.textContent !== text) counter.textContent = text;
      counter.classList.toggle("is-short", n < min);
    }
  }

  function layoutCardGrids() {
    for (const grid of el.querySelectorAll(".cards")) {
      const items = [...grid.querySelectorAll(":scope > .card")];
      if (!items.length) continue;
      const heights = new Map();
      for (const card of items) {
        card.style.removeProperty("--row-h");
        const det = card.querySelector(".card-details");
        const wasHidden = det ? det.hidden : true;
        if (det) det.hidden = true;
        heights.set(card, Math.ceil(card.getBoundingClientRect().height));
        if (det) det.hidden = wasHidden;
      }
      if (!grid.dataset.sorted) {
        items.sort((a, b) => Math.round(heights.get(a) / 8) - Math.round(heights.get(b) / 8) || Number(a.dataset.origIdx) - Number(b.dataset.origIdx));
        for (const card of items) grid.append(card);
        grid.dataset.sorted = "1";
      }
      const cols = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length);
      for (let r = 0; r < items.length; r += cols) {
        const slice = items.slice(r, r + cols);
        const rowMax = Math.max(...slice.map((c) => heights.get(c)));
        for (const card of slice) card.style.setProperty("--row-h", `${rowMax}px`);
      }
    }
  }

  let layoutRaf = 0;
  const scheduleLayout = () => {
    cancelAnimationFrame(layoutRaf);
    layoutRaf = requestAnimationFrame(layoutCardGrids);
  };
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(scheduleLayout).observe(el);
  } else {
    window.addEventListener("resize", scheduleLayout);
  }

  function render(state) {
    cards = new Map();
    counters = new Map();
    el.classList.toggle("is-motion-playing", playAllMotion);
    const step = domain.steps.find((s) => s.id === state.stepId);
    const view = state.query.trim() ? renderSearch(state) : step.kind === "start" ? renderStart(state) : renderStep(state);
    mount(el, view);
    patch(state);
    scheduleLayout();
  }

  store.subscribe((state, prev) => {
    const styleChanged = state.styles !== prev.styles || state.recipe.styleId !== prev.recipe.styleId;
    if (state.query !== prev.query) {
      activeFilter = "all";
      render(state);
      if (!state.query.trim() !== !prev.query.trim()) window.scrollTo({ top: 0 });
    } else if (state.stepId !== prev.stepId) {
      activeFilter = "all";
      render(state);
      window.scrollTo({ top: 0 });
      el.focus({ preventScroll: true });
    } else if (state.rev !== prev.rev || (styleChanged && state.stepId === "style")) render(state);
    else if (state.recipe !== prev.recipe) patch(state);
  });
  render(store.get());

  return {
    expand(moduleId) {
      expandedCards.add(moduleId);
      const rec = cards.get(moduleId);
      if (!rec) return;
      rec.card.classList.add("is-expanded");
      if (rec.detailsEl) rec.detailsEl.hidden = false;
      if (rec.figEl) rec.figEl.setAttribute("aria-expanded", "true");
      if (rec.nameEl) rec.nameEl.setAttribute("aria-expanded", "true");
    },
  };
}
