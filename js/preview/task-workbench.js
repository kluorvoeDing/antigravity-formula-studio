import { h } from "../ui/dom.js";

// 沙盒與單檔原型共用相同的任務與步驟操作。
export function taskWorkbench(layout, effects, state = {}) {
  const board = layout === "kanban";
  const wizard = layout === "step-workbench";
  const reorder = effects.includes("list-reorder");
  const feedback = effects.includes("completion-feedback");
  if (!board && !wizard && !reorder && !feedback) return null;
  const host = h("section", { class: "tw" });
  const status = h("output", { class: "tw-status", "aria-live": "polite" });
  const button = (label, click) => h("button", { type: "button", on: { click } }, label);
  function announce(text, completed = false) {
    status.replaceChildren();
    if (completed && feedback) status.append(h("b", { class: "tw-check", "aria-hidden": "true" }, "✓ "));
    status.append(text);
  }

  if (wizard) {
    const names = ["輸入", "檢查", "確認"];
    state.step ??= 0;
    state.name ??= "";
    const form = h("div", { class: "tw-wizard" });
    function show(focus = false) {
      const title = h("h4", { tabindex: -1 }, `步驟 ${state.step + 1}／3　${names[state.step]}`);
      const actions = h("div", { class: "tw-actions" });
      form.replaceChildren(title);
      if (state.step === 0) {
        const input = h("input", { value: state.name, maxlength: 100, required: true, placeholder: "例如：核對本週報表" });
        input.addEventListener("input", () => { state.name = input.value; });
        form.append(h("label", {}, "任務名稱", input));
        actions.append(button("下一步", () => {
          if (!input.value.trim()) { input.focus(); announce("請輸入任務名稱。"); return; }
          state.step++; announce(""); show(true);
        }));
      } else {
        form.append(h("p", {}, `任務名稱：${state.name}`));
        actions.append(button("返回修改", () => { state.step--; announce(""); show(true); }));
        if (state.step === 1) actions.append(button("前往確認", () => { state.step++; show(true); }));
        else actions.append(button("確認送出", () => {
          announce(`已完成：${state.name}`, true);
          state.step = 0; show(true);
        }));
      }
      form.append(actions);
      if (focus) title.focus({ preventScroll: true });
    }
    host.append(h("h3", {}, "分步操作台"), form);
    show();
  }

  if (board || reorder || (!wizard && feedback)) {
    const lanes = board ? ["待處理", "進行中", "完成"] : ["工作清單"];
    state.tasks ??= ["核對資料", "檢查圖表", "交付報告"].map((name, id) => ({ name, id, lane: id === 1 ? 1 : 0 }));
    const lists = lanes.map(() => h("div", { class: "tw-list" }));
    const headings = lanes.map(() => h("h4"));
    const cards = new Map();
    function place(animate) {
      const focused = document.activeElement;
      const before = new Map();
      if (animate && reorder && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        for (const [id, card] of cards) before.set(id, card.getBoundingClientRect());
      }
      for (const task of state.tasks) lists[board ? task.lane : 0].append(cards.get(task.id));
      headings.forEach((heading, idx) => { heading.textContent = `${lanes[idx]}（${lists[idx].children.length}）`; });
      for (const [id, rect] of before) {
        const card = cards.get(id), next = card.getBoundingClientRect();
        const dx = rect.left - next.left, dy = rect.top - next.top;
        if (dx || dy) card.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 190, easing: "ease-out" });
      }
      if (host.contains(focused)) focused.focus({ preventScroll: true });
    }
    for (const task of state.tasks) {
      const card = h("article", { class: "tw-task" }, h("strong", {}, task.name));
      if (board) {
        const move = button("", () => {
          task.lane = (task.lane + 1) % lanes.length;
          move.textContent = `移至${lanes[(task.lane + 1) % lanes.length]}`;
          place(true); announce(`${task.name}已移至${lanes[task.lane]}`, task.lane === 2);
        });
        move.textContent = `移至${lanes[(task.lane + 1) % lanes.length]}`;
        card.append(move);
      } else if (feedback) card.append(button("標記完成", () => { announce(`已完成：${task.name}`, true); }));
      cards.set(task.id, card);
    }
    host.append(h("h3", {}, board ? "狀態看板" : "工作清單"));
    if (reorder) host.append(button("反轉排序", () => { state.tasks.reverse(); place(true); announce("已反轉項目順序。"); }));
    host.append(h("div", { class: board ? "tw-board" : "tw-stack" }, lists.map((list, idx) => h("section", { class: "tw-lane" }, headings[idx], list))));
    place(false);
  }
  host.append(status);
  return host;
}

export const taskCss = `
.tw { min-width:0; container-type:inline-size; display:grid; gap:8px; color:inherit; }
.tw h3,.tw h4,.tw p { margin:0; }
.tw button,.tw input { font:inherit; color:inherit; background:transparent; border:1px solid currentColor; border-radius:3px; padding:.3em .65em; max-width:100%; }
.tw button { justify-self:start; cursor:pointer; }
.tw button:focus-visible,.aw input:focus-visible { outline:2px solid currentColor; outline-offset:2px; }
.tw-board { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
.tw-task,.tw-lane,.tw-wizard { border:1px solid currentColor; padding:8px; min-width:0; overflow-wrap:anywhere; }
.tw-list,.tw-task,.tw-wizard { display:grid; gap:6px; }
.tw-lane h4 { margin-bottom:6px; border-bottom:2px solid currentColor; }
.tw-actions { display:flex; flex-wrap:wrap; gap:6px; }
.tw-wizard label { display:grid; gap:4px; }
.tw-status:empty {display:none;}
@container(max-width:440px){.tw-board{grid-template-columns:1fr;}}
.is-mobile .tw-board { grid-template-columns:1fr; }
.cp-style-e-paper :is(.tw-task,.cp-band,.card,.cp-card,.tw-wizard) { border:1px solid currentColor; border-radius:0; box-shadow:none; }
.cp-style-e-paper :is(.tw-actions button:last-child,.cp-btn,.btn) { color:var(--cp-bg,var(--bg)); background:var(--cp-fg,var(--fg)); }
.cp-style-wayfinding :is(.cp-sections,main.main,.tw-board) { counter-reset:zone; }
.cp-style-wayfinding :is(.cp-sec-wrap,.cp-default-zone,[data-module],.tw-lane,.tw-wizard) { counter-increment:zone; }
.cp-style-wayfinding :is(.cp-sec-wrap,.cp-default-zone,[data-module],.tw-lane,.tw-wizard)::before { content:counter(zone,decimal-leading-zero) "　→";display:block;padding:3px 8px;margin-bottom:4px;border-inline-start:5px solid var(--cp-accent,var(--accent));font-weight:900;letter-spacing:.08em; }
@media(prefers-reduced-motion:no-preference){
.tw-check{display:inline-block;animation:tw-done .18s ease-out;}
@keyframes tw-done{from{transform:scale(.7);opacity:0;}}
}`;
