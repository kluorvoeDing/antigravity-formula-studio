// 示意圖沿用模組資料，與主舞台的可操作元件及僅寫入提示詞的規格分開呈現。
import { h, mount } from "../ui/dom.js";
import { indexDomain, allPicked } from "../engine/domain.js";
import { renderPreview } from "./index.js";

const promptOnly = new Set(["tech", "quality", "voice", "anti-slop", "delivery"]);

export function renderModuleExample(domain, recipe, focusedId, onFocus) {
  const ix = indexDomain(domain);
  const entries = allPicked(recipe).map(id => ix.modules.get(id)).filter(Boolean);
  if (!entries.length) return null;
  const body = h("div", { class: "lp-example-body" });
  const select = h("select", { "aria-label": "查看已選模組" },
    h("option", { value: "" }, "查看已選模組…"),
    entries.map(({ module, category }) => h("option", { value: module.id }, `${category.zh}／${module.zh}`)));
  function show(id) {
    const entry = ix.modules.get(id);
    body.hidden = !entry;
    if (!entry) return mount(body);
    const { module, category } = entry;
    if (promptOnly.has(category.id)) return mount(body, h("p", {}, "提示詞規格"), h("span", {}, module.prompt));
    return mount(body, module.preview && h("div", { class: "lp-example-figure" }, renderPreview(module.preview)), h("div", {}, h("b", {}, "模組示意"), h("p", {}, module.what)));
  }
  select.value = focusedId ?? "";
  show(select.value);
  select.addEventListener("change", () => { onFocus(select.value); show(select.value); });
  return h("div", { class: "lp-example" }, select, body);
}
