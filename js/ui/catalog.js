import { sheetControl } from "./plate-export.js";
import { inks, paperId } from "../../data/dashboard/inks.js";
// 中欄：目前步驟的教學卡，或起點步驟的配方與專案簡述。
import { h, mount, svg } from "./dom.js";
import { renderPreview } from "../preview/index.js";
import { renderPalette } from "../preview/kinds.js";
import { parseColorPalette } from "../preview/palettes.js";
import { indexDomain, picksInGroup, effectiveMin } from "../engine/domain.js";
import { currentStyle } from "../state.js";
import { STYLE_OVERRIDES } from "../persist.js";
import { buildIndex, search } from "../search.js";
import { renderCard, renderAddButton, buttonLabel } from "./catalog-card.js";
import { renderStart } from "./catalog-start.js";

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
  // 閉包內共用的狀態集中在 ctx，卡片與起點模組透過它讀寫，單一來源。
  const ctx = {
    store,
    domain,
    actions,
    ix,
    highlight,
    openModule,
    cards: new Map(),
    activeFilter: "all",
    allExpanded: false,
    expandedCards: new Set(),
    render: null,
  };
  let counters = new Map();
  let playAllMotion = false;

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
    const chart = category.id === "chart";
    const numbered = chart && category.groups.flatMap(g => category.modules.filter(m => m.group === g.id));
    return h(
      "section",
      { class: ["category", taken && "is-taken"], id: `c-${category.id}` },
      multi && h("header", { class: "category-head" }, h("h2", {}, category.zh, h("span", { class: "en", lang: "en" }, category.en)), h("p", {}, category.intro)),
      taken && h("p", { class: "taken" }, `已由個人風格「${style.name}」決定。這一類的選擇不會寫進提示詞。`),
      category.groups.map((group) => {
        const pickedSet = new Set(state.recipe.picks[category.id] ?? []);
        const modules = category.modules.filter((m) => {
          if ((m.group ?? category.groups[0].id) !== group.id) return false;
          if (ctx.activeFilter === "picked") return pickedSet.has(m.id);
          if (ctx.activeFilter !== "all") return m.tags.includes(ctx.activeFilter);
          return true;
        });
        if (category.id === "chart" && !modules.length) return null;
        const counter = h("span", { class: "group-count" });
        const rule = h("span", {}, ruleText(group, state.recipe));
        counters.set(`${category.id}/${group.id}`, { el: counter, rule, category, group });
        return h(
          "div",
          { class: "group" },
          h("p", { class: "group-rule" }, category.groups.length > 1 && h("strong", {}, group.zh), rule, counter),
          modules.length
            ? h("div", { class: "cards" }, modules.map((m, idx) => renderCard(ctx, state, m, category, group, chart ? String(numbered.indexOf(m)+1).padStart(3,"0") : `${stepIndex}-${String(category.modules.indexOf(m) + 1).padStart(2, "0")}`, idx)))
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
    const chart = categories.find(c => c.id === "chart");
    const tags = chart ? ["科研繪圖", ...chart.groups.filter(g => g.tag).map(g => g.tag)] : ranked.slice(0, 8);
    if (ctx.activeFilter !== "all" && ctx.activeFilter !== "picked" && counts.has(ctx.activeFilter) && !tags.includes(ctx.activeFilter)) {
      tags.push(ctx.activeFilter);
    }
    const hasMotion = categories.some((c) => c.id === "motion");
    const chip = (key, label) =>
      h(
        "button",
        {
          type: "button",
          class: ["filter-chip", ctx.activeFilter === key && "is-on"],
          data: { filter: key },
          "aria-pressed": String(ctx.activeFilter === key),
          on: {
            click: () => {
              ctx.activeFilter = ctx.activeFilter === key && key !== "all" ? "all" : key;
              render(store.get());
            },
          },
        },
        label,
      );
    return h(
      "div",
      { class: "filter-bar", role: "region", "aria-label": "篩選與預覽控制" },
      h("div", { class: "filter-chips" },
        chip("all", chart ? "全部 " + chart.modules.length : "全部"),
        chip("picked", `已選 (${pickedTotal})`),
        tags.map((t) => chip(t, t === "科研繪圖" ? t + " " + counts.get(t) : t))),
      chart && sheetControl(ctx),
      chart && h("select", { class: "chart-jump", "aria-label": "依分析目的選圖", on: {
        change: event => {
          if (event.target.value.startsWith("tag:")) {
            ctx.activeFilter = event.target.value.slice(4);
            render(store.get());
            return;
          }
          const group = chart.groups.find(g => g.id === event.target.value);
          if (!group) return;
          ctx.activeFilter = "all";
          render(store.get());
          const index = chart.groups.indexOf(group);
          const target = el.querySelectorAll("#c-chart .group")[index];
          target.querySelector(".card")?.scrollIntoView({ block: "start" });
          target.querySelector(".card-figure")?.focus({ preventScroll: true });
        },
      } }, h("option", { value: "" }, "跳至分析目的…"), chart.groups.map(g => h("option", { value: g.id }, g.zh)),
        h("optgroup", { label: "依圖表標籤篩選" },
          ranked.filter(t => !tags.includes(t)).map(t => h("option", { value: "tag:" + t }, t)))),
      h(
        "div",
        { class: "filter-actions" },
        h(
          "button",
          {
            type: "button",
            class: ["filter-chip", "expand-all-btn", ctx.allExpanded && "is-on"],
            "aria-pressed": String(ctx.allExpanded),
            on: {
              click: () => {
                ctx.allExpanded = !ctx.allExpanded;
                if (!ctx.allExpanded) ctx.expandedCards.clear();
                render(store.get());
              },
            },
          },
          ctx.allExpanded ? "收合全部細節" : "展開全部細節",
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

  function atlasHeader(state, chart) {
    const picked = state.recipe.picks.color?.includes(paperId);
    const id = picked && (parseColorPalette(state.recipe.colorPalette)?.palette.id ?? inks[0].id);
    return h("header", { class: "research-head" },
      h("div", {},
        h("h1", {}, chart.zh, h("span", { class: "en", lang: "en" }, "Figure Atlas")),
        h("p", {}, "點圖查看判讀與範例，按 ＋ 加入配方。圖中使用模擬資料。")),
      h("div", { class: "ink-options", role: "group", "aria-label": "套用科研圖版配色" },
        h("small", {}, picked ? "配方色票" : "預覽玫瑰霧紫 · 選色套用至配方"),
        inks.map(p => h("button", { type: "button", "aria-pressed": String(p.id === id),
          title: p.name + " · " + p.colors.map(c => c.hex).join(" "),
          on: { click: () => {
            actions.chooseColorPalette(paperId, p.id);
            el.querySelector(".ink-options [aria-pressed=true]")?.focus({preventScroll:true});
          } } },
          h("span", {}, p.colors.map(c => h("i", { class: "ink-dot" },
            svg("svg", { viewBox:"0 0 12 12", "aria-hidden":"true" }, svg("rect", { width:12, height:12, fill:c.hex }))))),
          p.name))));
  }

  function renderStep(state) {
    const stepIndex = domain.steps.findIndex((s) => s.id === state.stepId);
    const step = domain.steps[stepIndex];
    const categories = step.categories.map((id) => ix.categories.get(id));
    const multi = categories.length > 1;
    const lead = categories[0];
    const sections = categories.map((category, i) => renderCategory(state, category, stepIndex, i, multi));
    return [
      lead.id === "chart" ? atlasHeader(state, lead) : h(
        "header",
        { class: "catalog-head" },
        h("p", { class: "catalog-step" }, `步驟 ${stepIndex}`),
        h("h1", {}, multi ? step.zh : lead.zh, !multi && h("span", { class: "en", lang: "en" }, lead.en)),
        h("p", { class: "intro" }, multi ? step.hint : lead.intro),
      ),
      step.id === "style" && domain.personalStyle && renderStylePanel(state),
      renderFilterBar(state, categories),
      sections,
      lead.id === "chart" && !ctx.cards.size && h("p", { class: "empty-filter" }, "尚未選取圖表。點「全部」瀏覽圖庫。"),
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
              return renderCard(ctx, state, module, category, group, `${stepIndex}-${String(category.modules.indexOf(module) + 1).padStart(2, "0")}`, idx);
            }),
          ),
        );
      }),
    ];
  }

  function patch(state) {
    const pickedChip = el.querySelector("#c-chart") && el.querySelector('.filter-chips [data-filter="picked"]');
    if (pickedChip) pickedChip.textContent = `已選 (${state.recipe.picks.chart?.length ?? 0})`;
    const chosenPal = parseColorPalette(state.recipe.colorPalette);
    for (const rec of ctx.cards.values()) {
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
      if (grid.closest("#c-chart")) continue;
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
      if (!grid.dataset.sorted && !grid.querySelector(".research-card")) {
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
    ctx.cards = new Map();
    counters = new Map();
    el.classList.toggle("is-motion-playing", playAllMotion);
    const step = domain.steps.find((s) => s.id === state.stepId);
    const view = state.query.trim() ? renderSearch(state) : step.kind === "start" ? renderStart(ctx, state, stepNav) : renderStep(state);
    mount(el, view);
    patch(state);
    scheduleLayout();
  }

  ctx.render = render;

  store.subscribe((state, prev) => {
    const styleChanged = state.styles !== prev.styles || state.recipe.styleId !== prev.recipe.styleId;
    if (state.query !== prev.query) {
      ctx.activeFilter = "all";
      render(state);
      if (!state.query.trim() !== !prev.query.trim()) window.scrollTo({ top: 0 });
    } else if (state.stepId !== prev.stepId) {
      ctx.activeFilter = "all";
      render(state);
      window.scrollTo({ top: 0 });
      el.focus({ preventScroll: true });
    } else if (domain.id === "dashboard" && (state.stepId === "charts" || state.query) && (state.recipe.colorPalette !== prev.recipe.colorPalette || state.recipe.picks.color?.[0] !== prev.recipe.picks.color?.[0])) render(state);
    else if (state.rev !== prev.rev || (styleChanged && state.stepId === "style")) render(state);
    else if (ctx.activeFilter === "picked" && state.recipe.picks.chart !== prev.recipe.picks.chart && state.stepId === "charts") render(state);
    else if (state.recipe !== prev.recipe) patch(state);
  });
  render(store.get());

  return {
    expand(moduleId) {
      ctx.expandedCards.add(moduleId);
      if (!ctx.cards.has(moduleId) && ctx.activeFilter !== "all") {
        ctx.activeFilter = "all";
        render(store.get());
      }
      const rec = ctx.cards.get(moduleId);
      if (!rec) return;
      rec.card.classList.add("is-expanded");
      if (rec.detailsEl) rec.detailsEl.hidden = false;
      if (rec.figEl) rec.figEl.setAttribute("aria-expanded", "true");
      if (rec.nameEl) rec.nameEl.setAttribute("aria-expanded", "true");
    },
  };
}
