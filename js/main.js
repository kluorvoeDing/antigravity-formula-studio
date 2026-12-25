// 啟動：載入主題、還原狀態、掛載三欄。
import { taskCss } from "./preview/task-workbench.js";
import { analysisCss } from "./preview/analysis-workbench.js";
import registry from "../data/registry.js";
import builtinStyles from "../data/styles.js";
import { createStore } from "./store.js";
import { indexDomain } from "./engine/domain.js";
import { createActions } from "./state.js";
import { STORAGE_KEY, LEGACY_KEY, restore, snapshot, readStorage, writeStorage, parseHash } from "./persist.js";
import { createToast } from "./ui/toast.js";
import { mountSteps } from "./ui/steps.js";
import { mountCatalog } from "./ui/catalog.js";
import { mountRecipe } from "./ui/recipe.js";
import { createStyleEditor } from "./ui/style-editor.js";
import { mountThemeToggle } from "./ui/theme.js";
import { h, mount } from "./ui/dom.js";
import { createDrawer } from "./ui/drawer.js";

// 主題清單：registry 裡有的才能點，其餘標「即將加入」。
const TOPICS = [
  { id: "web", zh: "網頁生成" },
  { id: "dashboard", zh: "儀表板" },
  { id: "video", zh: "動態影片" },
  { id: "image", zh: "圖片生成" },
  { id: "flow", zh: "Flow 影片" },
];
const hashDomain = (hash) => String(hash).replace(/^#/, "").split("/")[0];

// 與離線原型共用工作台樣式。
if ("adoptedStyleSheets" in document && typeof CSSStyleSheet.prototype.replaceSync === "function") {
  const workbenchSheet = new CSSStyleSheet();
  workbenchSheet.replaceSync(analysisCss + taskCss);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, workbenchSheet];
}

const saved = readStorage(STORAGE_KEY);
const domainId = registry[hashDomain(location.hash)] ? hashDomain(location.hash) : registry[saved?.domainId] ? saved.domainId : "web";
const domain = (await registry[domainId]()).default;
document.body.dataset.domain = domain.id;

const confirmLeaveManual = () =>
  store.get().manualText === null ||
  window.confirm("你正在手動編輯提示詞，切換主題會遺失未儲存的手動修改。要繼續切換嗎？");

mount(
  document.getElementById("domains"),
  TOPICS.map((topic) =>
    registry[topic.id]
      ? h(
          "a",
          {
            href: `#${topic.id}/start`,
            class: topic.id === domain.id && "is-current",
            "aria-current": topic.id === domain.id && "page",
            on: {
              click: (event) => {
                if (topic.id !== domain.id && !confirmLeaveManual()) event.preventDefault();
              },
            },
          },
          topic.zh,
        )
      : h("span", { class: "is-soon" }, topic.zh, h("small", {}, "即將加入")),
  ),
);
const initial = { ...restore(saved, domain, builtinStyles, saved ? null : readStorage(LEGACY_KEY)), rev: 0, query: "" };
const fromHash = parseHash(location.hash, domain);
if (fromHash) initial.stepId = fromHash;

const store = createStore(initial);
const toast = createToast(document.body);
const actions = createActions(store, domain, { toast, confirm: (message) => window.confirm(message), builtinStyles });
const styleEditor = createStyleEditor(document.body, actions);
const drawer = createDrawer(document.getElementById("recipe"), { copy: () => recipeView.copy() });

const stepIndex = (id) => domain.steps.findIndex((s) => s.id === id);
const mobileNav = document.getElementById("atlas-nav");
mobileNav.addEventListener("click", () => {
  mobileNav.setAttribute("aria-expanded", String(document.body.classList.toggle("nav-open")));
});
const setHue = (state) => {
  mobileNav.setAttribute("aria-expanded","false");
  document.body.classList.remove("nav-open");
  document.body.dataset.hue = String(stepIndex(state.stepId));
  drawer.setAtlas(domain.id === "dashboard" && state.stepId === "charts" && !state.query.trim());
};
setHue(initial);

mountSteps(document.getElementById("steps"), store, domain, actions);
const recipeView = mountRecipe(document.getElementById("recipe"), store, domain, actions, toast, {
  openModule: (id) => openModule(id),
  builtinStyles,
  onUpdate: (info) => drawer.update(info),
});
const searchInput = document.getElementById("search");
const setQuery = (query) => {
  if (searchInput.value !== query) searchInput.value = query;
  if (store.get().query !== query) store.set({ query });
};
searchInput.addEventListener("input", () => setQuery(searchInput.value));
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setQuery("");
    searchInput.blur();
  }
});

/** 離開搜尋、切到模組所在的步驟，並把那張卡片捲到畫面上。 */
function openModule(moduleId) {
  const entry = indexDomain(domain).modules.get(moduleId);
  if (!entry) return;
  drawer.close();
  const step = domain.steps.find((s) => s.categories?.includes(entry.category.id));
  setQuery("");
  if (step) actions.goStep(step.id);
  setTimeout(() => {
    catalogView.expand(moduleId);
    const card = document.getElementById(`m-${moduleId}`);
    if (!card) return;
    card.scrollIntoView({ block: "center" });
    card.querySelector(".add")?.focus({ preventScroll: true });
    card.classList.add("is-flash");
    setTimeout(() => card.classList.remove("is-flash"), 1600);
  }, 0);
}

const catalogView = mountCatalog(document.getElementById("catalog"), store, domain, actions, {
  highlight: (id) => recipeView.highlight(id),
  editStyle: (style) => styleEditor.open(style),
  openModule,
});

mountThemeToggle(document.getElementById("theme-toggle"));

let saveTimer;
function flushSave() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!writeStorage(STORAGE_KEY, snapshot(store.get(), builtinStyles))) toast("瀏覽器無法儲存配方，請先匯出備份。");
}
window.addEventListener("pagehide", flushSave);
store.subscribe((state, prev) => {
  if (state.query !== prev.query) searchInput.value = state.query;
  if (state.stepId !== prev.stepId || state.query !== prev.query) setHue(state);
  if (state.stepId !== prev.stepId) {
    const hash = `#${domain.id}/${state.stepId}`;
    if (location.hash !== hash) history.pushState(null, "", hash);
  }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 300);
});

// 分享連結：?r=模組清單。套用後從網址移除，避免重新整理時再套用一次。
const params = new URLSearchParams(location.search);
if (params.has("r")) {
  actions.applyShare(params.get("r") ?? "");
  history.replaceState(null, "", `${location.pathname}${location.hash}`);
}

// 換主題：先立即存檔，再重新載入（每個主題的資料與介面各自初始化）。
function followHash() {
  const target = hashDomain(location.hash);
  if (target && target !== domain.id && registry[target]) {
    if (!confirmLeaveManual()) {
      history.replaceState(null, "", `#${domain.id}/${store.get().stepId}`);
      return;
    }
    clearTimeout(saveTimer);
    writeStorage(STORAGE_KEY, snapshot(store.get(), builtinStyles));
    location.reload();
    return;
  }
  const stepId = parseHash(location.hash, domain);
  if (stepId) actions.goStep(stepId);
}
window.addEventListener("popstate", followHash);
window.addEventListener("hashchange", followHash);

// 快速鍵：/ 搜尋、Esc 離開搜尋、[ 與 ] 切換上一步與下一步（輸入文字時不作用）
document.addEventListener("keydown", (event) => {
  if (event.altKey || event.isComposing || document.querySelector("dialog[open]")) return;
  if (event.target.closest("input, textarea, select, dialog, [contenteditable]")) return;
  if (event.metaKey || event.ctrlKey) {
    if (event.key.toLowerCase() === "z") {
      event.preventDefault();
      event.shiftKey ? actions.redo() : actions.undo();
    }
    return;
  }
  if (event.key === "/") {
    event.preventDefault();
    searchInput.focus();
    return;
  }
  if (event.key === "Escape" && store.get().query) return setQuery("");
  const move = event.key === "[" ? -1 : event.key === "]" ? 1 : 0;
  if (!move) return;
  const next = domain.steps[stepIndex(store.get().stepId) + move];
  if (next) actions.goStep(next.id);
});
