// 目錄頁共用的圖示：加入、已加入、套用等小圖示。
import { svg } from "./dom.js";

export const iconSvg = (...children) =>
  svg("svg", { viewBox: "0 0 24 24", width: "16", height: "16", fill: "none", stroke: "currentColor", "stroke-width": "2.4", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }, children);
export const iconPlus = () => iconSvg(svg("path", { d: "M12 5v14M5 12h14" }));
export const iconCheck = () => iconSvg(svg("path", { d: "M5 12.5l4.5 4.5L19 7.5" }));
export const iconApply = () => iconSvg(svg("path", { d: "M5 12h13M13 6l6 6-6 6" }));
