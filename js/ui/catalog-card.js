import { toggleChart } from "./atlas.js";
import { figureColors } from "../../data/dashboard/inks.js";
import { openLesson } from "./research-lesson.js";
// 目錄頁的模組卡片：單張卡片的繪製、加入按鈕狀態與程式碼片段複製。
import { h, mount } from "./dom.js";
import { renderPreview } from "../preview/index.js";
import { renderPalette } from "../preview/kinds.js";
import { getPalettes, parseColorPalette } from "../preview/palettes.js";
import { getSnippet } from "../preview/snippets.js";
import { iconPlus, iconCheck } from "./icons.js";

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

export function buttonLabel(state, module, group, category) {
  const order = (state.recipe.picks[category.id] ?? []).indexOf(module.id);
  if (order < 0) return `加入配方：${module.zh}`;
  return group.ordered ? `已加入第 ${order + 1} 個：${module.zh}，點擊移除` : `已加入：${module.zh}，點擊移除`;
}

export function renderAddButton(button, picked, order, ordered, label) {
  button.setAttribute("aria-label", label);
  button.setAttribute("title", picked ? (ordered ? `已加入第 ${order + 1} 個（點擊移除）` : "已加入（點擊移除）") : "加入配方");
  button.setAttribute("aria-pressed", String(picked));
  mount(button, picked ? iconCheck() : iconPlus(), picked && ordered && h("span", { class: "add-order" }, String(order + 1)));
}

export function renderCard(ctx, state, module, category, group, number, origIdx = 0) {
  const pickedList = state.recipe.picks[category.id] ?? [];
  const order = pickedList.indexOf(module.id);
  const picked = order >= 0;
  const isOpen = ctx.allExpanded || ctx.expandedCards.has(module.id);
  const chosenPal = parseColorPalette(state.recipe.colorPalette);
  const activePal = chosenPal?.moduleId === module.id ? chosenPal.palette : null;
  const chart = category.id === "chart";
  const palette = chart && figureColors(state.recipe);
  const spec = chart ? { ...module.preview, palette, figurePalette: palette } : module.preview;
  const baseFigure = activePal ? renderPalette({ colors: activePal.colors }) : renderPreview(spec);
  const figureSlot = baseFigure ? h("div", { class: "card-figure-slot" }, baseFigure) : null;
  const palettes = category.id === "color" ? getPalettes(module.id) : null;
  const snippet = getSnippet(module.id);

  const button = h("button", { class: "add is-icon", type: "button", on: { click: () => chart ? toggleChart(ctx,module) : ctx.actions.toggleModule(module.id) } });
  renderAddButton(button, picked, order, Boolean(group.ordered), buttonLabel(state, module, group, category));

  let detailsEl = null;
  let figEl = null;
  let nameEl = null;
  const toggleDetails = () => {
    const nextOpen = !card.classList.contains("is-expanded");
    if (nextOpen) ctx.expandedCards.add(module.id);
    else {
      ctx.expandedCards.delete(module.id);
      ctx.allExpanded = false;
    }
    card.classList.toggle("is-expanded", nextOpen);
    if (detailsEl) detailsEl.hidden = !nextOpen;
    if (figEl && !chart) figEl.setAttribute("aria-expanded", String(nextOpen));
    if (nameEl) nameEl.setAttribute("aria-expanded", String(nextOpen));
  };
  const openFigure = module.lesson ? () => openLesson(ctx, module) : toggleDetails;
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
                click: () => ctx.actions.chooseColorPalette(module.id, activePal?.id === pal.id ? null : pal.id),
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
          .filter((id) => ctx.ix.modules.has(id))
          .map((id) => h("button", { type: "button", on: { click: () => ctx.openModule(id) } }, ctx.ix.modules.get(id).module.zh)),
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
              class: ["tag-btn", ctx.activeFilter === t && "is-on"],
              on: {
                click: () => {
                  ctx.activeFilter = ctx.activeFilter === t ? "all" : t;
                  ctx.render(ctx.store.get());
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
          "aria-expanded": chart ? null : String(isOpen),
          "aria-haspopup": chart && "dialog",
          title: module.lesson ? "開啟互動範例與判讀" : "展開或收合細節",
          "aria-label": chart && module.zh + (module.lesson ? "，開啟互動範例" : "，查看詳情"),
          on: { click: openFigure, keydown: e => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openFigure(); }
          } },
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

  if (chart) {
    nameEl = h("button", { type:"button", "aria-expanded":String(isOpen), title:"展開或收合圖表說明", on:{ click:toggleDetails } },
      h("span", { class:"zh" },module.zh), h("span", { class:"en",lang:"en" },module.en));
  }
  const card = h(
    "article",
    {
      class: ["card", module.lesson && "research-card", picked && "is-picked", isOpen && "is-expanded", !baseFigure && "has-no-figure"],
      id: `m-${module.id}`,
      data: { origIdx: String(origIdx) },
      on: {
        mouseenter: () => ctx.highlight(module.id),
        mouseleave: () => ctx.highlight(null),
        focusin: () => ctx.highlight(module.id),
        focusout: () => ctx.highlight(null),
      },
    },
    figEl,
    h(
      "div",
      { class: "card-body" },
      h("div", { class: "card-head-row" }, chart && h("span", { class: "plate-index" }, number), chart ? h("h3", {class:"card-name"}, nameEl) : nameEl, h("div", { class: "card-quick-acts" }, button)),
      module.lesson && [
        h("p", { class: "research-question" }, module.lesson.question),
        h("div", { class: "lesson-actions" },
          h("span", { class:"plate-limit" }, group.tag),
          h("button", { type: "button", class: "study", "aria-haspopup": "dialog", "aria-label":module.zh + " A/B 判讀",
            on: { click: () => openLesson(ctx, module) } }, "A/B 判讀")),
      ],
      palettePicker,
      detailsEl,
    ),
  );
  ctx.cards.set(module.id, { card, button, figEl, nameEl, detailsEl, figureSlot, palButtons, activePalId: activePal?.id ?? null, lastKey: `${picked}:${order}`, module, group, category });
  return card;
}
