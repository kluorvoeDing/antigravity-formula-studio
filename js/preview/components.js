// 小型獨立互動範例，讓配方元件即使沒有搭配特定頁面區塊也可操作。
import { h, mount } from "../ui/dom.js";

const button = (label, click) => h("button", { type: "button", class: "cp-util-btn", on: { click } }, label);
const items = ["專案概覽", "設計規格", "交付紀錄"];

function overlay(label, slug) {
  const dialog = h("dialog", { class: ["example-dialog", `example-${slug}`], "aria-label": label },
    h("strong", {}, label), slug === "lightbox" ? h("div", { class: "cp-demo-image" }, "主視覺") : h("p", {}, "查看專案內容與交付進度。"),
    button("關閉", () => dialog.close()));
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
  return [button(`開啟${label}`, () => dialog.showModal()), dialog];
}

function switcher(slug) {
  const panel = h("div", { class: "cp-demo-value", "aria-live": "polite" });
  let active = 0;
  const set = i => { active = (i + items.length) % items.length; panel.textContent = items[active]; };
  set(0);
  if (["tabs", "segmented-control"].includes(slug)) {
    const controls = items.map((label, idx) => button(label, () => {
      set(idx);
      controls.forEach((el, i) => el.setAttribute("aria-pressed", String(i === idx)));
    }));
    controls.forEach((el, i) => el.setAttribute("aria-pressed", String(i === 0)));
    return [h("div", { class: "cp-util-btns" }, controls), panel];
  }
  const unit = slug === "stepper" ? "步" : slug === "carousel" ? "張" : "頁";
  return [panel, button(`上一${unit}`, () => set(active - 1)), button(`下一${unit}`, () => set(active + 1))];
}

function componentBody(slug, label) {
  switch (slug) {
    case "modal": case "drawer": case "lightbox": return overlay(label, slug);
    case "tabs": case "segmented-control": case "pagination": case "carousel": case "stepper": return switcher(slug);
    case "accordion": case "popover": case "dropdown-menu":
      return h("details", {}, h("summary", {}, slug === "accordion" ? "如何查看交付進度？" : "展開選項"),
        slug === "dropdown-menu" ? h("select", { "aria-label": "選擇頁面" }, items.map(item => h("option", {}, item))) : h("p", {}, "在交付紀錄中查看目前進度。"));
    case "tooltip": return h("span", { class: "cp-demo-tip", tabindex: 0 }, "ⓘ 指標說明", h("span", { role: "tooltip" }, "最近七天的完成率"));
    case "toggle-switch": return h("label", {}, h("input", { type: "checkbox", role: "switch" }), " 接收通知");
    case "chips": return items.map(item => h("label", { class: "cp-chip" }, h("input", { type: "checkbox" }), item));
    case "badge": return h("span", { class: "cp-chip" }, "審核中");
    case "avatar-group": return h("div", { class: "cp-demo-avatars" }, ["林", "陳", "王"].map(name => h("span", {}, name)));
    case "skeleton": return h("div", { class: "cp-demo-skeleton", "aria-label": "載入中" }, h("i"), h("i"), h("i"));
    case "empty-state": return h("p", { class: "cp-demo-value" }, "目前沒有項目。新增第一筆資料後會顯示在這裡。");
    case "data-table": return h("table", { class: "cp-demo-table" }, h("thead", {}, h("tr", {}, h("th", {}, "項目"), h("th", {}, "進度"))),
      h("tbody", {}, items.map((item, i) => h("tr", {}, h("td", {}, item), h("td", {}, ["完成", "審核中", "草稿"][i])))));
    case "autocomplete": {
      const list = h("div", {});
      const input = h("input", { type: "search", "aria-label": "搜尋項目", placeholder: "輸入「專案」試試" });
      input.addEventListener("input", () => mount(list, input.value && items.filter(item => item.includes(input.value)).map(item => button(item, () => {
        input.value = item; mount(list);
      }))));
      return [input, list];
    }
    case "infinite-scroll": {
      const list = h("div", { class: "cp-demo-feed", tabindex: 0, "aria-label": "捲動載入更多項目" });
      let count = 0;
      const add = () => { for (let i = 0; i < 5; i++) list.append(h("p", {}, `專案紀錄 ${++count}`)); };
      add();
      list.addEventListener("scroll", () => { if (list.scrollTop + list.clientHeight >= list.scrollHeight - 2) add(); });
      return list;
    }
    case "copy-button": {
      const text = h("span", {}, "STUDIO NOVA");
      const status = h("span", { role: "status" });
      return [text, button("複製", async () => {
        try { await navigator.clipboard.writeText(text.textContent); status.textContent = "已複製"; }
        catch { status.textContent = "請選取文字手動複製"; }
      }), status];
    }
    default: return null; // 已整合在主舞台的工具列、頁首或頁尾。
  }
}

export function renderComponents(components) {
  return components.map(({ slug, label }) => {
    const content = componentBody(slug, label);
    return content && h("section", { class: "cp-band cp-demo", "data-component": slug }, h("h4", { class: "cp-sec-h" }, label), h("div", {}, content));
  });
}
