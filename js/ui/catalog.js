// 中欄：目前步驟的教學卡，或起點步驟的配方與專案簡述。
import { h, mount } from "./dom.js";
import { renderPreview } from "../preview/index.js";
import { indexDomain, picksInGroup, effectiveMin } from "../engine/domain.js";
import { currentStyle } from "../state.js";
import { STYLE_OVERRIDES } from "../persist.js";
import { buildIndex, search } from "../search.js";
import { getSnippet } from "../preview/snippets.js";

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

  function buttonLabel(state, module, group, category) {
    const order = (state.recipe.picks[category.id] ?? []).indexOf(module.id);
    if (order < 0) return "加入配方";
    return group.ordered ? `已加入，第 ${order + 1} 個` : "已加入";
  }

  function renderCard(state, module, category, group, number) {
    const picked = (state.recipe.picks[category.id] ?? []).includes(module.id);
    const figure = renderPreview(module.preview);
    const snippet = getSnippet(module.id);
    const button = h(
      "button",
      { class: "add", type: "button", "aria-pressed": String(picked), on: { click: () => actions.toggleModule(module.id) } },
      buttonLabel(state, module, group, category),
    );
    const card = h(
      "article",
      {
        class: ["card", picked && "is-picked", !figure && "has-no-figure"],
        id: `m-${module.id}`,
        on: {
          mouseenter: () => highlight(module.id),
          mouseleave: () => highlight(null),
          focusin: () => highlight(module.id),
          focusout: () => highlight(null),
        },
      },
      figure
        ? h("div", { class: "card-figure" }, figure, h("span", { class: "card-no" }, number))
        : h("div", { class: "card-figure card-check" }, h("span", { class: "card-no" }, number), module.note && h("p", {}, module.note)),
      h(
        "div",
        { class: "card-body" },
        h("h3", { class: "card-name" }, h("span", { class: "zh" }, module.zh), h("span", { class: "en", lang: "en" }, module.en)),
        module.aka?.length > 0 && h("p", { class: "aka" }, "又稱：", module.aka.join("、")),
        h("p", { class: "what" }, module.what),
        h(
          "div",
          { class: "uses" },
          h("section", { class: "use" }, h("h4", {}, "何時用"), h("ul", {}, module.when.map((t) => h("li", {}, t)))),
          h("section", { class: "use" }, h("h4", {}, "何時別用"), h("ul", {}, module.avoid.map((t) => h("li", {}, t)))),
        ),
        figure && module.note && h("p", { class: "note" }, module.note),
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
          button,
        ),
      ),
    );
    cards.set(module.id, { card, button, module, group, category });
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
            ? h("div", { class: "cards" }, modules.map((m) => renderCard(state, m, category, group, `${stepIndex}-${String(category.modules.indexOf(m) + 1).padStart(2, "0")}`)))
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
              h("p", { class: "preset-meta" }, `${Object.values(preset.picks).flat().length} 個模組`),
              h("button", { type: "button", class: "solid", on: { click: () => actions.usePreset(preset.id) } }, "套用這個配方"),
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
            list.map(({ module }) => {
              const group = ix.modules.get(module.id).group;
              return renderCard(state, module, category, group, `${stepIndex}-${String(category.modules.indexOf(module) + 1).padStart(2, "0")}`);
            }),
          ),
        );
      }),
    ];
  }

  function patch(state) {
    for (const { card, button, module, group, category } of cards.values()) {
      const picked = (state.recipe.picks[category.id] ?? []).includes(module.id);
      card.classList.toggle("is-picked", picked);
      button.setAttribute("aria-pressed", String(picked));
      const label = buttonLabel(state, module, group, category);
      if (button.textContent !== label) button.textContent = label;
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

  function render(state) {
    cards = new Map();
    counters = new Map();
    el.classList.toggle("is-motion-playing", playAllMotion);
    const step = domain.steps.find((s) => s.id === state.stepId);
    const view = state.query.trim() ? renderSearch(state) : step.kind === "start" ? renderStart(state) : renderStep(state);
    mount(el, view);
    patch(state);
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
}
