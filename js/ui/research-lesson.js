import { toggleChart } from "./atlas.js";
import { downloadSvg } from "./plate-export.js";
import { figureColors } from "../../data/dashboard/inks.js";
import { h, mount, svg } from "./dom.js";
import { researchPlot } from "../preview/research-plot.js";

function savePlot(plot, name) {
  const copy = plot.cloneNode(true);
  copy.setAttribute("width", "880");
  copy.setAttribute("height", "532");
  copy.prepend(svg("rect", { width: 440, height: 266, fill: "white" }));
  downloadSvg(copy, name);

}

export function openLesson(ctx, module) {
  const { lesson, preview } = module;
  const plot = h("div", { class: "lesson-plot" });
  const result = h("p", { class: "lesson-result", "aria-live": "polite" });
  const table = h("div", { class: "lesson-table", tabindex: "0" });
  let current;
  function choose(i) {
    current = i;
    ctx.atlas.cases.set(module.id, i);
    tabs.forEach((button, j) => button.setAttribute("aria-pressed", String(i === j)));
    const rows = [];
    mount(plot, researchPlot(preview.type, i === 1, rows, figureColors(ctx.store.get().recipe)));
    const header = rows.shift();
    mount(table, h("table", { "aria-label": module.zh + "示例數據" },
      h("thead", {}, h("tr", {}, header.map(v => h("th", { scope: "col" }, v)))),
      h("tbody", {}, rows.map(data => h("tr", {}, data.map(v => h("td", {}, String(v))))))));
    table.scrollTop = 0;
    result.textContent = lesson.cases[i][1];
  }
  const tabs = lesson.cases.map(([name], i) => h("button", {
    type: "button", on: { click: () => choose(i) },
  }, (i ? "B　" : "A　") + name));
  const group = ctx.ix.modules.get(module.id).group;
  const count = (ctx.store.get().recipe.picks.chart ?? []).filter(id => ctx.ix.modules.get(id)?.group.id === group.id).length;
  const picked = () => ctx.store.get().recipe.picks.chart?.includes(module.id);
  const apply = h("button", { type: "button", class: "solid", on: { click: () => {
    toggleChart(ctx, module, () => dialog.close());
  } } }, picked() ? "移出配方" : count >= group.max ? "替換已選圖表" : "加入配方");
  const dialog = h("dialog", { class: "research-lesson", "aria-labelledby": "lesson-title" },
    h("header", {},
      h("div", {}, h("h2", { id: "lesson-title" }, module.zh), h("p", { class: "en" }, module.en)),
      h("button", { type: "button", class: "ghost", on: { click: () => dialog.close() } }, "關閉")),
    h("div", { class: "lesson-content" },
      h("section", {},
        h("h3", {}, lesson.question),
        h("div", { class: "lesson-cases", role: "group", "aria-label": "切換模擬資料" }, tabs),
        plot,
        h("small", {}, `模擬資料 · ${group.tag}已選 ${count} / ${group.max} 張`),
        result,
        h("details", { class: "lesson-data" }, h("summary", {}, "對照範例資料表"), table),
        h("details", { class: "lesson-quiz" }, h("summary", {}, "想一想　", lesson.quiz), h("p", {}, lesson.answer))),
      h("aside", {},
        h("h4", {}, "準備資料"), h("p", {}, module.dataShape),
        h("h4", {}, "怎麼畫"), h("p", {}, module.what),
        h("h4", {}, "怎麼讀"), h("p", {}, module.readTip),
        h("h4", {}, "容易誤判的地方"), h("p", {}, module.pitfall),
        h("h4", {}, "何時換圖"), h("p", {}, module.avoid[0]),
        h("a", { href: lesson.source, target: "_blank", rel: "noopener noreferrer" }, "延伸閱讀 · ", new URL(lesson.source).hostname, " ↗"))),
    h("footer", {},
      h("button", { type: "button", class: "text-button", on: { click: () =>
        savePlot(plot.firstElementChild, preview.type + "-demo-" + (current ? "B" : "A")) } }, "下載示例 SVG"),
      apply));
  choose(ctx.atlas.cases.get(module.id) ?? 0);
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
}
