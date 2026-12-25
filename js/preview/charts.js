import { inks } from "../../data/dashboard/inks.js";
import { h } from "../ui/dom.js";
import { researchPlot } from "./research-plot.js";

const defaultPalette = inks[0].colors.map(c => c.hex);

export function renderChart(spec) {
  const plot = researchPlot(spec.type, false, null, spec.figurePalette ?? spec.palette ?? defaultPalette);
  return plot && h("div", { class: "pv pv-chart research-figure" }, plot);
}
