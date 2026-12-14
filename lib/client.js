window.__ModuleLoader__.load({ id: "dsh-dev-memory", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.js
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var import_react = require("react");
var inject = ["slots", "sidebarRightTabs", "sidebarRight"];
var ID = "dsh-dev-memory";
var KIND = "devMemory";
var ROUTE = "/api/dsh-dev-memory";
var LABEL = {
  proposed: "\u65B9\u6848\u5DF2\u51FA\u672A\u6267\u884C",
  fixed: "\u65B9\u6848\u5DF2\u6267\u884C\u5F85\u90E8\u7F72",
  deployed: "\u5DF2\u90E8\u7F72\u5F85\u9A8C\u8BC1",
  verified: "\u5DF2\u89E3\u51B3",
  flowed: "\u6D41\u8F6C\u4E0B\u4E00\u8F6E",
  mixed: "\u8FDB\u884C\u4E2D"
};
var ICON = { proposed: "\u{1F4DD}", fixed: "\u23F3", deployed: "\u{1F680}", verified: "\u2705", flowed: "\u21AA\uFE0F", mixed: "\u{1F504}" };
var CSS = `
.dm-panel { font: 13px/1.6 -apple-system,"Segoe UI","PingFang SC",sans-serif; color: #1f2430; padding: 12px; height: 100%; overflow: auto; }
.dm-stats { display: grid; grid-template-columns: repeat(3,1fr); gap: 8px; margin-bottom: 12px; }
.dm-stat { background: #fff; border: 1px solid #e3e6ec; border-radius: 8px; padding: 8px 10px; }
.dm-stat b { font-size: 18px; }
.dm-stat span { display: block; font-size: 11px; color: #6b7280; }
.dm-round { background: #fff; border: 1px solid #e3e6ec; border-radius: 10px; margin-bottom: 10px; overflow: hidden; }
.dm-rh { padding: 8px 12px; border-bottom: 1px solid #e3e6ec; font-weight: 600; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.dm-badge { font-size: 11px; padding: 1px 8px; border-radius: 999px; border: 1px solid #3b6ef5; color: #3b6ef5; }
.dm-issue { padding: 8px 12px; border-bottom: 1px dashed #e3e6ec; }
.dm-issue:last-child { border-bottom: 0; }
.dm-it { font-weight: 600; }
.dm-sol { background: rgba(59,110,245,.08); border-left: 2px solid #3b6ef5; padding: 4px 8px; margin-top: 4px; border-radius: 0 4px 4px 0; font-size: 12px; }
.dm-actions { display: flex; gap: 6px; margin-top: 6px; flex-wrap: wrap; }
.dm-btn { font-size: 11px; padding: 2px 10px; border-radius: 6px; border: 1px solid #d0d5dd; background: #fff; cursor: pointer; }
.dm-btn:hover { border-color: #3b6ef5; color: #3b6ef5; }
.dm-empty { color: #6b7280; text-align: center; padding: 40px 0; }
.dm-bar { margin-bottom: 10px; display: flex; gap: 6px; }
.dm-guide { width: 100%; display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid #e3e6ec; border-radius: 10px; background: #fff; cursor: pointer; text-align: left; }
.dm-guide:hover { border-color: #3b6ef5; }
.dm-guide-t { font-weight: 600; font-size: 13px; }
.dm-guide-d { font-size: 11.5px; color: #6b7280; }
`;
function Artwork({ size = 26 }) {
  return (0, import_react.createElement)(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 36 36",
      fill: "none",
      "aria-hidden": "true"
    },
    (0, import_react.createElement)("rect", { x: 7, y: 6, width: 22, height: 24, rx: 3, stroke: "#3b6ef5", strokeWidth: 2 }),
    (0, import_react.createElement)("path", { d: "M12 12h12M12 17h12M12 22h7", stroke: "#3b6ef5", strokeWidth: 2, strokeLinecap: "round" })
  );
}
function Panel() {
  const [state, setState] = (0, import_react.useState)(null);
  const [err, setErr] = (0, import_react.useState)("");
  const [busy, setBusy] = (0, import_react.useState)(false);
  const load = (0, import_react.useCallback)(async () => {
    try {
      const r = await fetch(ROUTE, { headers: { accept: "application/json" } });
      const data = await r.json();
      if (data.ok) {
        setState(data);
        setErr("");
      } else setErr(data.error || "\u52A0\u8F7D\u5931\u8D25");
    } catch (e) {
      setErr(String(e.message || e));
    }
  }, []);
  (0, import_react.useEffect)(() => {
    load();
  }, [load]);
  const act = (0, import_react.useCallback)(async (action, extra = {}) => {
    setBusy(true);
    try {
      const r = await fetch(ROUTE, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, ...extra })
      });
      const data = await r.json();
      if (data.ok && data.state) setState(data.state);
      else setErr(data.error || "\u64CD\u4F5C\u5931\u8D25");
    } catch (e) {
      setErr(String(e.message || e));
    } finally {
      setBusy(false);
    }
  }, []);
  if (err) {
    return (0, import_react.createElement)(
      "div",
      { className: "dm-panel" },
      (0, import_react.createElement)("div", { className: "dm-empty" }, "\u26A0 ", err),
      (0, import_react.createElement)("button", { className: "dm-btn", onClick: load }, "\u91CD\u8BD5")
    );
  }
  if (!state) return (0, import_react.createElement)("div", { className: "dm-panel" }, (0, import_react.createElement)("div", { className: "dm-empty" }, "\u52A0\u8F7D\u4E2D\u2026"));
  const s = state.stats || { total: 0 };
  const rounds = [...state.rounds || []].sort((a, b) => b.round - a.round);
  const solOf = (it) => Array.isArray(it.solution) ? it.solution : it.solution ? [it.solution] : [];
  return (0, import_react.createElement)(
    "div",
    { className: "dm-panel" },
    (0, import_react.createElement)(
      "div",
      { className: "dm-stats" },
      (0, import_react.createElement)("div", { className: "dm-stat" }, (0, import_react.createElement)("b", null, s.total || 0), (0, import_react.createElement)("span", null, "\u72EC\u7ACB\u95EE\u9898")),
      (0, import_react.createElement)("div", { className: "dm-stat" }, (0, import_react.createElement)("b", null, s.verified || 0), (0, import_react.createElement)("span", null, "\u5DF2\u89E3\u51B3")),
      (0, import_react.createElement)("div", { className: "dm-stat" }, (0, import_react.createElement)("b", null, s.deployed || 0), (0, import_react.createElement)("span", null, "\u5F85\u9A8C\u8BC1"))
    ),
    (0, import_react.createElement)(
      "div",
      { className: "dm-bar" },
      (0, import_react.createElement)("button", { className: "dm-btn", onClick: load, disabled: busy }, "\u5237\u65B0"),
      (0, import_react.createElement)("button", { className: "dm-btn", onClick: () => act("html"), disabled: busy }, "\u751F\u6210 HTML")
    ),
    rounds.length === 0 ? (0, import_react.createElement)("div", { className: "dm-empty" }, "\u6682\u65E0\u95EE\u9898\u8BB0\u5F55") : rounds.map((r) => (0, import_react.createElement)(
      "div",
      { className: "dm-round", key: r.round },
      (0, import_react.createElement)(
        "div",
        { className: "dm-rh" },
        (0, import_react.createElement)("span", null, `\u7B2C ${r.round} \u8F6E`),
        (0, import_react.createElement)("span", { className: "dm-badge" }, `${ICON[r.status] || ""} ${LABEL[r.status] || r.status}`),
        (0, import_react.createElement)("span", { style: { color: "#6b7280", fontWeight: 400, fontSize: 11 } }, r.time || "")
      ),
      (r.issues || []).map((it) => (0, import_react.createElement)(
        "div",
        { className: "dm-issue", key: it.id },
        (0, import_react.createElement)(
          "div",
          null,
          (0, import_react.createElement)("span", { style: { color: "#6b7280", marginRight: 6 } }, it.id),
          (0, import_react.createElement)("span", { className: "dm-it" }, it.title),
          " ",
          (0, import_react.createElement)("span", { className: "dm-badge" }, `${ICON[it.status] || ""} ${LABEL[it.status] || it.status}`)
        ),
        it.source ? (0, import_react.createElement)("div", { style: { color: "#f97316", fontSize: 12 } }, "\u21AA ", it.source) : null,
        solOf(it).length ? (0, import_react.createElement)("div", { className: "dm-sol" }, solOf(it).map((x, i) => (0, import_react.createElement)("div", { key: i }, "\xB7 ", x))) : (0, import_react.createElement)("div", { className: "dm-sol", style: { borderLeftColor: "#f59e0b" } }, "\u26A0 \u672A\u8BB0\u5F55\u4FEE\u590D\u65B9\u6848"),
        (it.images || []).length ? (0, import_react.createElement)("div", { style: { marginTop: 4 } }, it.images.map((src, i) => (0, import_react.createElement)("img", { key: i, src, style: { width: 80, height: 54, objectFit: "cover", borderRadius: 4, marginRight: 6, border: "1px solid #e3e6ec" } }))) : null,
        (0, import_react.createElement)(
          "div",
          { className: "dm-actions" },
          it.status === "proposed" ? (0, import_react.createElement)("button", { className: "dm-btn", disabled: busy, onClick: () => act("execute", { round: r.round, issues: [it.seq] }) }, "\u6539\u5B8C\u4E86") : null,
          it.status === "fixed" ? (0, import_react.createElement)("button", { className: "dm-btn", disabled: busy, onClick: () => act("deploy", { round: r.round }) }, "\u90E8\u7F72") : null,
          it.status === "deployed" ? (0, import_react.createElement)(
            import_react.Fragment,
            null,
            (0, import_react.createElement)("button", { className: "dm-btn", disabled: busy, onClick: () => act("next", { round: r.round, resolved: [it.seq], flowed: [] }) }, "\u9A8C\u8BC1\u901A\u8FC7"),
            (0, import_react.createElement)("button", { className: "dm-btn", disabled: busy, onClick: () => act("next", { round: r.round, resolved: [], flowed: [it.seq], newIssues: [{ solution: "\uFF08\u8865\u5145\u65B0\u65B9\u6848\uFF09" }] }) }, "\u672A\u4FEE\u590D")
          ) : null
        )
      ))
    ))
  );
}
function GuideEntry({ kind, title, description, useTabInfo, ctx }) {
  const info = typeof useTabInfo === "function" ? useTabInfo() : {};
  const tabId = info?.tab?.id;
  const onPick = (0, import_react.useCallback)(() => {
    try {
      ctx?.sidebarRight?.openTab?.(KIND, tabId ? { replaceTab: tabId } : void 0);
    } catch {
    }
  }, [ctx, tabId]);
  return (0, import_react.createElement)(
    "button",
    { type: "button", className: "dm-guide", "data-kind": kind, onClick: onPick },
    (0, import_react.createElement)("span", { "aria-hidden": "true" }, (0, import_react.createElement)(Artwork, { size: description ? 26 : 22 })),
    (0, import_react.createElement)(
      "span",
      null,
      (0, import_react.createElement)("div", { className: "dm-guide-t" }, title || "\u95EE\u9898\u8BB0\u5F55"),
      description ? (0, import_react.createElement)("div", { className: "dm-guide-d" }, description) : null
    )
  );
}
function apply(ctx) {
  ctx.effect(() => {
    if (typeof document === "undefined") return () => {
    };
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);
    return () => style.remove();
  }, "dev-memory: styles");
  ctx.effect(() => ctx.sidebarRightTabs.register({
    id: ID,
    kind: KIND,
    priority: "extension",
    title: () => "\u95EE\u9898\u8BB0\u5F55",
    guide: [{
      id: "open",
      order: 60,
      title: () => "\u95EE\u9898\u8BB0\u5F55",
      description: () => "\u67E5\u770B\u5F00\u53D1\u95EE\u9898\u4E0E\u4FEE\u590D\u8FDB\u5EA6",
      icon: Artwork
    }]
  }), "dev-memory: tab type");
  ctx.effect(() => ctx.slots.inject("sidebar.right.tab.guide.entry", () => ctx.slots.register({
    name: "sidebar.right.tab.guide.entry",
    key: ID,
    inject: () => ({ ctx })
  }, GuideEntry)), "dev-memory: guide entry");
  ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
    name: "sidebar.right.pane.tab",
    key: ID
  }, Panel)), "dev-memory: tab body");
  ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab.title", () => ctx.slots.register({
    name: "sidebar.right.pane.tab.title",
    key: ID
  }, () => "\u95EE\u9898\u8BB0\u5F55")), "dev-memory: tab title");
}

return module.exports; } });
