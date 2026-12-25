import { h, svg } from "./dom.js";
import { figureColors, inks } from "../../data/dashboard/inks.js";

export function downloadSvg(node, name) {
  const data = new XMLSerializer().serializeToString(node);
  const url = URL.createObjectURL(new Blob([data], { type: "image/svg+xml;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name + ".svg";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// 複用畫面上的 SVG，保留目前篩選結果、圖號與實際配色。
export function exportSheet(cards, page, recipe) {
  const colors = figureColors(recipe);
  const palette = inks.find(p => p.colors[0].hex === colors[0]);
  const group = cards.slice(page*9,page*9+9);
  const cols = Math.min(3, group.length);
  const width = cols*480, height = 48+Math.ceil(group.length/cols)*321;
  const sheet = svg("svg", {
    viewBox: `0 0 ${width} ${height}`, width, height,
    "font-family": "Arial, PingFang TC, sans-serif", fill: "#41404A",
  }, svg("rect", { width, height, fill: "white" }),
    svg("text", { x:12, y:29, "font-size":15 }, `科研圖版　·　${palette.name}　·　模擬資料　 ${page+1} / ${Math.ceil(cards.length/9)}`),
    colors.map((color,i)=>svg("rect", { x:width-174+i*27, y:14, width:25, height:16, fill:color })));
  group.forEach(({ card, module, number },i) => {
    const plot = card.querySelector(".card-figure svg").cloneNode(true);
    for (const [key,value] of Object.entries({ x: 19, y: 40, width: 442, height: 267 })) plot.setAttribute(key,value);
    const index = number.split("-").at(-1).padStart(3, "0");
    sheet.append(svg("g", { transform: `translate(${480*(i%cols)} ${48+321*Math.floor(i/cols)})` },
      svg("rect", { x:3, y:2, width:474, height:316, fill:"none", stroke:"#E2E1E6" }),
      svg("text", { x:14, y:24, "font-size":13 }, index+"　"+module.zh), plot));
  });
  downloadSvg(sheet, `科研圖版-${palette.name}-${page+1}`);
}

export function sheetControl(ctx) {
  const cards = [...ctx.cards.values()];
  if (!cards.length) return null;
  const select = h("select", { class:"export-sheet", "aria-label":"下載圖版 SVG，依目前篩選每頁最多九張",
    on: { change: e => {
      const index = e.target.selectedIndex-1;
      if (index >= 0) exportSheet(cards, index, ctx.store.get().recipe);
      e.target.selectedIndex=0;
    } } },
    h("option", { value:"" }, "下載圖版 SVG"),
    Array.from({length:Math.ceil(cards.length/9)}, (_,i) =>
      h("option", { value:String(i) }, `第 ${i+1} 頁 · ${Math.min(9,cards.length-i*9)} 張圖`)));
  return select;
}
