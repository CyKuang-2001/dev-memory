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

// src/quote.js
var STATUS_LABEL = {
  proposed: "\u65B9\u6848\u5DF2\u51FA\u672A\u6267\u884C",
  fixed: "\u65B9\u6848\u5DF2\u6267\u884C\u5F85\u90E8\u7F72",
  deployed: "\u5DF2\u90E8\u7F72\u5F85\u9A8C\u8BC1",
  verified: "\u5DF2\u89E3\u51B3",
  flowed: "\u6D41\u8F6C\u4E0B\u4E00\u8F6E",
  mixed: "\u8FDB\u884C\u4E2D"
};
function pts(v) {
  if (Array.isArray(v)) return v.map((s2) => String(s2).trim()).filter(Boolean);
  const s = v == null ? "" : String(v).trim();
  return s ? [s] : [];
}
function buildIssueQuote(it, round) {
  const title = String(it.title || "").trim() || `\u7B2C ${round} \u8F6E\u95EE\u9898 ${it.seq}`;
  const status = STATUS_LABEL[it.status] || it.status || "";
  const lines = [`\u3010\u5F00\u53D1\u95EE\u9898\u5F15\u7528 \xB7 \u7B2C${round}\u8F6E \u95EE\u9898${it.seq}\u3011${title}`, `\u72B6\u6001\uFF1A${status}`];
  const source = String(it.source || "").trim();
  if (source) lines.push(`\u95EE\u9898\u6765\u6E90\uFF1A${source}`);
  const desc = pts(it.desc);
  if (desc.length) lines.push("\u601D\u8003\u8FC7\u7A0B\uFF1A", ...desc.map((x) => `- ${x}`));
  const sol = pts(it.solution);
  if (sol.length) lines.push("\u89E3\u51B3\u65B9\u6848\uFF1A", ...sol.map((x) => `- ${x}`));
  const result = pts(it.result);
  if (result.length) lines.push("\u6267\u884C\u7ED3\u679C\uFF1A", ...result.map((x) => `- ${x}`));
  return {
    text: lines.join("\n"),
    summary: {
      label: "\u95EE\u9898\u5F15\u7528",
      title: `\u7B2C${round}\u8F6E \xB7 \u95EE\u9898${it.seq}`,
      detail: status,
      body: title
    }
  };
}

// src/client/index.js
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
.dm-panel {
  --brand:#4f46e5; --brand-soft:#eef2ff; --text:#1f2937; --muted:#6b7280; --line:#e5e7eb;
  --proposed:#d97706; --proposed-bg:#fef3c7;
  --deployed:#2563eb; --deployed-bg:#dbeafe;
  --verified:#059669; --verified-bg:#d1fae5;
  --flowed:#7c3aed;  --flowed-bg:#ede9fe;
  font: 13px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
  color: var(--text); background: #f4f6fb; height: 100%; overflow: auto;
}
.dm-panel * { box-sizing: border-box; }

/* Hero \u5934 */
.dm-hero {
  background: linear-gradient(135deg,#eef2ff 0%,#faf5ff 55%,#ecfeff 100%);
  border-bottom: 1px solid #e0e7ff; padding: 16px 14px 14px;
}
.dm-tag {
  display: inline-block; font-size: 11px; letter-spacing: .08em; color: var(--brand);
  background: #fff; border: 1px solid #c7d2fe; border-radius: 999px; padding: 2px 10px; font-weight: 600;
}
.dm-hero h1 { margin: 8px 0 2px; font-size: 18px; letter-spacing: -.02em; }
.dm-hero .dm-meta { color: var(--muted); font-size: 11.5px; }

/* \u7EDF\u8BA1\u5361\u7247 */
.dm-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(74px, 1fr)); gap: 8px; padding: 12px 14px 0; }
.dm-stat { background: #fff; border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; box-shadow: 0 1px 2px rgba(16,24,40,.04); }
.dm-stat .n { font-size: 19px; font-weight: 700; line-height: 1.1; }
.dm-stat .l { font-size: 10.5px; color: var(--muted); margin-top: 2px; }

/* \u72B6\u6001\u56FE\u4F8B */
.dm-legend { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 14px 0; font-size: 11px; color: var(--muted); }
.dm-legend span { display: inline-flex; align-items: center; gap: 5px; background: #fff; border: 1px solid var(--line); border-radius: 999px; padding: 2px 8px; }
.dm-dot { width: 8px; height: 8px; border-radius: 50%; flex: 0 0 auto; }

/* \u8F6E\u6B21\u5361\u7247 */
.dm-rounds { padding: 6px 14px 16px; }
.dm-round { background: #fff; border: 1px solid var(--line); border-radius: 14px; margin: 12px 0; overflow: hidden; box-shadow: 0 4px 16px rgba(16,24,40,.05); }
.dm-round.latest { border-color: #c7d2fe; box-shadow: 0 6px 24px rgba(79,70,229,.12); }
.dm-rh { display: flex; align-items: center; gap: 8px; padding: 12px 14px; border-bottom: 1px solid var(--line); background: #fafbff; flex-wrap: wrap; }
.dm-round.latest .dm-rh { background: linear-gradient(90deg,#eef2ff,#fafbff); }
.dm-rh h2 { margin: 0; font-size: 14px; }
.dm-rtime { font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums; }
.dm-spacer { flex: 1; }
.dm-count { font-size: 11px; color: var(--muted); }
.dm-next-round { margin-left: 4px; }
.dm-next-round:disabled { opacity: .45; cursor: default; }

/* \u5C55\u5F00/\u6536\u8D77\u5386\u53F2\u8F6E\u6B21\u6309\u94AE */
.dm-toggle-rounds {
  display: block; width: 100%; margin: 4px 0 8px; padding: 9px 0;
  font-size: 12px; color: var(--brand); background: #fff;
  border: 1px dashed #c7d2fe; border-radius: 11px; cursor: pointer;
}
.dm-toggle-rounds:hover { background: var(--brand-soft); border-color: var(--brand); }
.dm-progress { height: 4px; background: #eef2f7; }
.dm-progress i { display: block; height: 100%; background: linear-gradient(90deg,#34d399,#059669); }

/* \u95EE\u9898\u6761\u76EE */
.dm-issues { padding: 4px 14px 12px; }
.dm-issue { display: flex; gap: 10px; padding: 12px 0; border-bottom: 1px dashed var(--line); }
.dm-issue:last-child { border-bottom: 0; }
.dm-num { flex: 0 0 24px; height: 24px; border-radius: 8px; background: var(--brand-soft); color: var(--brand); font-weight: 700; font-size: 12px; display: flex; align-items: center; justify-content: center; }
.dm-body { flex: 1; min-width: 0; }
.dm-title { font-weight: 700; font-size: 13.5px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.dm-itime { margin: 4px 0 6px; font-size: 10.5px; color: var(--muted); font-variant-numeric: tabular-nums; display: flex; flex-wrap: wrap; gap: 10px; }
.dm-itime .done { color: var(--verified); }

/* \u516D\u6BB5\u7ED3\u6784\uFF1A\u6765\u6E90 / \u601D\u8003 / \u95EE\u9898\u914D\u56FE / \u65B9\u6848 / \u7ED3\u679C / \u7ED3\u679C\u914D\u56FE */
.dm-sec { margin: 8px 0; }
.dm-sec-h {
  display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700;
  color: var(--brand); margin-bottom: 4px;
}
.dm-sec-h::before { content: ''; width: 3px; height: 13px; border-radius: 2px; background: var(--brand); }
.dm-sec.source .dm-sec-h { color: var(--flowed); }
.dm-sec.source .dm-sec-h::before { background: var(--flowed); }
.dm-sec.result .dm-sec-h { color: var(--verified); }
.dm-sec.result .dm-sec-h::before { background: var(--verified); }

/* \u5206\u70B9\u5217\u8868\uFF08\u5706\u5F62\u7F16\u53F7 + \u5206\u9694\u865A\u7EBF\uFF09 */
.dm-points { display: flex; flex-direction: column; gap: 2px; }
.dm-point { display: flex; gap: 8px; padding: 7px 0; align-items: flex-start; border-bottom: 1px dashed #eef1f6; }
.dm-point:last-child { border-bottom: 0; }
.dm-point .idx {
  flex: 0 0 18px; height: 18px; border-radius: 50%; background: var(--brand); color: #fff;
  font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center; line-height: 1; margin-top: 1px;
}
.dm-sec.result .dm-point .idx { background: var(--verified); }
.dm-point .txt { flex: 1; min-width: 0; font-size: 12.5px; color: #374151; line-height: 1.55; }

/* \u6765\u6E90\u80F6\u56CA */
.dm-src-pill { display: inline-block; font-size: 11.5px; color: var(--flowed); background: var(--flowed-bg); border-radius: 6px; padding: 3px 9px; }

/* \u591A\u56FE\u753B\u5ECA\uFF1A\u6A2A\u5411\u6ED1\u79FB */
.dm-gallery { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; scroll-snap-type: x mandatory; }
.dm-gallery::-webkit-scrollbar { height: 6px; }
.dm-gallery::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
.dm-gallery img {
  flex: 0 0 auto; width: 104px; height: 68px; object-fit: cover; border-radius: 7px;
  border: 1px solid var(--line); cursor: zoom-in; scroll-snap-align: start;
}
.dm-gallery img:hover { opacity: .88; }
.dm-gallery .more {
  flex: 0 0 auto; width: 104px; height: 68px; border-radius: 7px; border: 1px dashed #cbd5e1;
  display: flex; align-items: center; justify-content: center; color: var(--muted); font-size: 11px; cursor: pointer;
}

/* \u72B6\u6001\u5FBD\u7AE0 */
.dm-badge { font-size: 10.5px; font-weight: 700; padding: 1px 8px; border-radius: 999px; white-space: nowrap; }
.b-proposed { color: var(--proposed); background: var(--proposed-bg); }
.b-fixed { color: var(--proposed); background: var(--proposed-bg); }
.b-deployed { color: var(--deployed); background: var(--deployed-bg); }
.b-verified { color: var(--verified); background: var(--verified-bg); }
.b-flowed { color: var(--flowed); background: var(--flowed-bg); }
.b-mixed { color: var(--muted); background: #f3f4f6; }
.s-proposed { background: var(--proposed); } .s-fixed { background: var(--proposed); }
.s-deployed { background: var(--deployed); } .s-verified { background: var(--verified); }
.s-flowed { background: var(--flowed); } .s-mixed { background: var(--muted); }

/* \u64CD\u4F5C\u6309\u94AE */
.dm-actions { display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap; }
.dm-btn { font-size: 11px; padding: 3px 10px; border-radius: 7px; border: 1px solid #d0d5dd; background: #fff; cursor: pointer; color: var(--text); }

/* \u7F16\u8F91\u8868\u5355 */
.dm-issue.editing { background: #fafbff; border-radius: 8px; padding: 12px 12px 12px 6px; }.dm-field { margin-bottom: 8px; }
.dm-field label { display: block; font-size: 11px; color: var(--muted); margin-bottom: 3px; }
.dm-field input, .dm-field textarea {
  width: 100%; box-sizing: border-box; font: inherit; font-size: 12.5px; color: var(--text);
  border: 1px solid #d0d5dd; border-radius: 7px; padding: 6px 8px; background: #fff; resize: vertical;
}
.dm-field input:focus, .dm-field textarea:focus { outline: none; border-color: var(--brand); box-shadow: 0 0 0 2px var(--brand-soft); }
.dm-btn:hover:not(:disabled) { border-color: var(--brand); color: var(--brand); }
.dm-btn:disabled { opacity: .5; cursor: default; }
.dm-btn.primary { background: var(--brand); border-color: var(--brand); color: #fff; }
.dm-btn.primary:hover:not(:disabled) { background: #4338ca; color: #fff; }
.dm-btn.flow { color: var(--flowed); border-color: #c4b5fd; }
.dm-btn.flow:hover:not(:disabled) { border-color: var(--flowed); color: var(--flowed); }
.dm-btn.quote { color: #0891b2; border-color: #a5f3fc; }
.dm-btn.quote:hover:not(:disabled) { border-color: #0891b2; color: #0891b2; }

/* \u7A7A\u6001 */
.dm-empty { color: var(--muted); text-align: center; padding: 40px 16px; font-size: 12.5px; }

/* \u56FE\u7247\u67E5\u770B\u5668\uFF1A\u591A\u56FE\u5DE6\u53F3\u6ED1\u79FB + \u6EDA\u8F6E\u7F29\u653E */
.dm-lb { position: fixed; inset: 0; z-index: 9999; background: rgba(15,23,42,.92); display: flex; align-items: center; justify-content: center; padding: 0; }
.dm-lb .stage { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; cursor: grab; }
.dm-lb .stage:active { cursor: grabbing; }
.dm-lb .stage img { max-width: none; object-fit: contain; border-radius: 8px; box-shadow: 0 20px 60px rgba(0,0,0,.5); transition: transform .08s ease-out; user-select: none; }
.dm-lb .bar {
  position: absolute; top: 0; left: 0; right: 0; display: flex; align-items: center; gap: 10px;
  padding: 12px 16px; color: #e5e7eb; font-size: 12.5px; background: linear-gradient(180deg,rgba(0,0,0,.5),transparent);
}
.dm-lb .bar .sp { flex: 1; }
.dm-lb .bar button, .dm-lb .nav {
  background: rgba(255,255,255,.12); color: #fff; border: 1px solid rgba(255,255,255,.25);
  border-radius: 8px; cursor: pointer; font-size: 13px; padding: 4px 10px; line-height: 1.4;
}
.dm-lb .bar button:hover, .dm-lb .nav:hover { background: rgba(255,255,255,.22); }
.dm-lb .nav { position: absolute; top: 50%; transform: translateY(-50%); width: 40px; height: 64px; font-size: 22px; display: flex; align-items: center; justify-content: center; }
.dm-lb .nav.prev { left: 12px; }
.dm-lb .nav.next { right: 12px; }

/* Start \u9875\u5361\u7247 */
.dm-guide { box-sizing: border-box; width: 100%; max-width: 100%; min-height: 56px; display: flex; align-items: center; gap: 14px; padding: 14px 20px; border: .5px solid var(--dsw-alias-border-l3, #e0e0e0); border-radius: var(--dsw-radius-xl, 16px); background: var(--dsw-alias-bg-layer-1, #fff); color: var(--dsw-alias-label-primary, inherit); font: inherit; text-align: left; cursor: pointer; }
.dm-guide > span:first-child { flex: none; width: 26px; height: 26px; display: flex; align-items: center; justify-content: center; color: var(--dsw-alias-label-secondary, #6b7280); }
.dm-guide > span:last-child { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.dm-guide:hover { background: var(--dsw-alias-interactive-bg-hover, #f5f6f8); }
.dm-guide-t { font-size: 14px; line-height: 1.4; font-weight: 400; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dm-guide-d { font-size: 11px; line-height: 1.4; color: var(--dsw-alias-label-tertiary, #8a9099); }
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
function Badge({ status }) {
  return (0, import_react.createElement)("span", { className: `dm-badge b-${status}` }, `${ICON[status] || ""} ${LABEL[status] || status}`);
}
function toPoints(v) {
  if (Array.isArray(v)) return v.filter(Boolean);
  return v ? [v] : [];
}
function Panel({ sessionId, inputActions }) {
  const [state, setState] = (0, import_react.useState)(null);
  const [err, setErr] = (0, import_react.useState)("");
  const [busy, setBusy] = (0, import_react.useState)(false);
  const [viewer, setViewer] = (0, import_react.useState)(null);
  const [editing, setEditing] = (0, import_react.useState)(null);
  const [showAll, setShowAll] = (0, import_react.useState)(false);
  const urlOf = (0, import_react.useCallback)(() => sessionId ? `${ROUTE}?session=${encodeURIComponent(sessionId)}` : ROUTE, [sessionId]);
  const load = (0, import_react.useCallback)(async () => {
    try {
      const r = await fetch(urlOf(), { headers: { accept: "application/json" } });
      const data = await r.json();
      if (data.ok) {
        setState(data);
        setErr("");
      } else setErr(data.error || "\u52A0\u8F7D\u5931\u8D25");
    } catch (e) {
      setErr(String(e.message || e));
    }
  }, [urlOf]);
  (0, import_react.useEffect)(() => {
    load();
  }, [load, sessionId]);
  (0, import_react.useEffect)(() => {
    if (!viewer || typeof document === "undefined") return;
    const onKey = (e) => {
      if (e.key === "Escape") setViewer(null);
      else if (e.key === "ArrowLeft") setViewer((v) => v && v.index > 0 ? { ...v, index: v.index - 1, scale: 1 } : v);
      else if (e.key === "ArrowRight") setViewer((v) => v && v.index < v.list.length - 1 ? { ...v, index: v.index + 1, scale: 1 } : v);
      else if (e.key === "+" || e.key === "=") setViewer((v) => v ? { ...v, scale: Math.min(6, v.scale + 0.25) } : v);
      else if (e.key === "-") setViewer((v) => v ? { ...v, scale: Math.max(0.25, v.scale - 0.25) } : v);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [viewer]);
  const openViewer = (list, index = 0) => setViewer({ list, index, scale: 1 });
  const act = (0, import_react.useCallback)(async (action, extra = {}) => {
    setBusy(true);
    try {
      const r = await fetch(urlOf(), {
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
  }, [urlOf]);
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
  const pendingCount = (s.fixed || 0) + (s.deployed || 0) + (s.proposed || 0);
  const statCards = [
    ["\u5F53\u524D\u8F6E\u6B21", rounds.length, ""],
    ["\u95EE\u9898\u603B\u6570", s.total || 0, ""],
    ["\u5DF2\u9500\u9879", s.verified || 0, "var(--verified)"],
    ["\u5DF2\u6D41\u8F6C", s.flowed || 0, "var(--flowed)"],
    ["\u5F85\u9A8C\u8BC1", pendingCount, ""]
  ].map(([l, n, c], i) => (0, import_react.createElement)(
    "div",
    { className: "dm-stat", key: i },
    (0, import_react.createElement)("div", { className: "n", style: c ? { color: c } : void 0 }, n),
    (0, import_react.createElement)("div", { className: "l" }, l)
  ));
  const legend = ["proposed", "deployed", "verified", "flowed"].map((k) => (0, import_react.createElement)("span", { key: k }, (0, import_react.createElement)("i", { className: `dm-dot s-${k}` }), LABEL[k]));
  const startEdit = (it) => {
    setEditing({
      id: it.id,
      round: Number(it.id.split("-")[0]),
      seq: it.seq,
      title: it.title || "",
      source: it.source || "",
      desc: toPoints(it.desc).join("\n"),
      solution: toPoints(it.solution).join("\n"),
      result: toPoints(it.result).join("\n")
    });
  };
  const saveEdit = async () => {
    if (!editing) return;
    const split = (s2) => String(s2 || "").split("\n").map((x) => x.trim()).filter(Boolean);
    await act("update", {
      round: editing.round,
      seq: editing.seq,
      patch: {
        title: editing.title.trim(),
        source: editing.source.trim(),
        desc: split(editing.desc),
        solution: split(editing.solution),
        result: split(editing.result)
      }
    });
    setEditing(null);
  };
  const CHAIN = ["proposed", "fixed", "deployed", "verified"];
  const stepper = (it, r) => {
    const idx = CHAIN.indexOf(it.status);
    const locked = it.status === "flowed";
    const go = (target) => {
      if (busy || locked || !target || target === it.status) return;
      act("status", { round: r.round, seq: it.seq, status: target });
    };
    const canPrev = idx > 0 && !locked;
    const canNext = idx >= 0 && idx < CHAIN.length - 1 && !locked;
    const flowable = it.status !== "verified" && !locked;
    const canQuote = typeof inputActions?.insertQuote === "function";
    const quote = () => {
      if (!canQuote) return;
      const q = buildIssueQuote(it, r.round);
      const ok = inputActions.insertQuote(q.text);
      if (!ok) setErr("\u65E0\u6CD5\u5F15\u7528\uFF1A\u5F53\u524D\u8F93\u5165\u6846\u4E0D\u53EF\u7F16\u8F91\uFF08\u53EF\u80FD\u6B63\u5728\u53D1\u9001\u6216\u5904\u4E8E\u7279\u6B8A\u72B6\u6001\uFF09");
      else setErr("");
    };
    return (0, import_react.createElement)(
      "div",
      { className: "dm-actions" },
      (0, import_react.createElement)("button", { className: "dm-btn", disabled: busy, onClick: () => startEdit(it) }, "\u7F16\u8F91"),
      canQuote ? (0, import_react.createElement)("button", { className: "dm-btn quote", disabled: busy, title: "\u628A\u8BE5\u95EE\u9898\u4FE1\u606F\u4F5C\u4E3A\u5F15\u7528\u63D2\u5165\u5BF9\u8BDD\u6846", onClick: quote }, "\u5F15\u7528\u5230\u5BF9\u8BDD") : null,
      (0, import_react.createElement)("button", {
        type: "button",
        className: "dm-btn",
        disabled: busy || !canPrev,
        title: idx > 0 ? `\u4E0A\u4E00\u9875\uFF1A${LABEL[CHAIN[idx - 1]]}` : "\u5DF2\u662F\u7B2C\u4E00\u6B65",
        onClick: () => go(CHAIN[idx - 1])
      }, "\u2039 \u4E0A\u4E00\u9875"),
      (0, import_react.createElement)("button", {
        type: "button",
        className: "dm-btn primary",
        disabled: busy || !canNext,
        title: idx >= 0 && idx < CHAIN.length - 1 ? `\u4E0B\u4E00\u9875\uFF1A${LABEL[CHAIN[idx + 1]]}` : locked ? "\u5DF2\u6D41\u8F6C" : "\u5DF2\u5230\u6700\u540E\u4E00\u6B65",
        onClick: () => go(CHAIN[idx + 1])
      }, "\u4E0B\u4E00\u9875 \u203A"),
      flowable ? (0, import_react.createElement)("button", { className: "dm-btn flow", disabled: busy, onClick: () => act("flowOne", { round: r.round, seq: it.seq }) }, "\u21AA \u6D41\u8F6C\u4E0B\u4E00\u8F6E") : null
    );
  };
  const points = (list) => (0, import_react.createElement)(
    "div",
    { className: "dm-points" },
    list.map((x, i) => (0, import_react.createElement)(
      "div",
      { className: "dm-point", key: i },
      (0, import_react.createElement)("span", { className: "idx" }, i + 1),
      (0, import_react.createElement)("span", { className: "txt" }, x)
    ))
  );
  const gallery = (list, allImgs) => (0, import_react.createElement)(
    "div",
    { className: "dm-gallery" },
    list.map((src, i) => (0, import_react.createElement)("img", {
      key: i,
      src,
      alt: "",
      onClick: () => openViewer(allImgs, allImgs.indexOf(src))
    }))
  );
  const section = (title, cls, body) => (0, import_react.createElement)(
    "div",
    { className: "dm-sec " + (cls || "") },
    (0, import_react.createElement)("div", { className: "dm-sec-h" }, title),
    body
  );
  const renderIssue = (it, r) => {
    const desc = toPoints(it.desc);
    const sol = toPoints(it.solution);
    const result = toPoints(it.result);
    const imgs = (it.images || []).filter(Boolean);
    const rimgs = (it.resultImages || []).filter(Boolean);
    const times = [];
    if (it.time) times.push((0, import_react.createElement)("span", { key: "c" }, "\u{1F550} \u521B\u5EFA " + it.time));
    if (it.done) times.push((0, import_react.createElement)("span", { key: "d", className: "done" }, "\u2705 \u5904\u7406 " + it.done));
    if (editing && editing.id === it.id) {
      const field = (label, key, multiline, rows) => (0, import_react.createElement)(
        "div",
        { className: "dm-field" },
        (0, import_react.createElement)("label", null, label),
        multiline ? (0, import_react.createElement)("textarea", {
          value: editing[key],
          onChange: (e) => setEditing({ ...editing, [key]: e.target.value }),
          rows: rows || 3
        }) : (0, import_react.createElement)("input", {
          value: editing[key],
          onChange: (e) => setEditing({ ...editing, [key]: e.target.value })
        })
      );
      return (0, import_react.createElement)(
        "div",
        { className: "dm-issue editing", key: it.id },
        (0, import_react.createElement)("div", { className: "dm-num" }, it.seq),
        (0, import_react.createElement)(
          "div",
          { className: "dm-body" },
          field("\u6807\u9898", "title", false),
          field("\u95EE\u9898\u6765\u6E90", "source", false),
          field("\u601D\u8003\u8FC7\u7A0B\uFF08\u6BCF\u884C\u4E00\u6761\uFF09", "desc", true),
          field("\u89E3\u51B3\u65B9\u6848\uFF08\u6BCF\u884C\u4E00\u6761\uFF09", "solution", true),
          field("\u6267\u884C\u7ED3\u679C\uFF08\u6BCF\u884C\u4E00\u6761\uFF09", "result", true),
          (0, import_react.createElement)(
            "div",
            { className: "dm-actions" },
            (0, import_react.createElement)("button", { className: "dm-btn primary", disabled: busy, onClick: saveEdit }, "\u4FDD\u5B58"),
            (0, import_react.createElement)("button", { className: "dm-btn", disabled: busy, onClick: () => setEditing(null) }, "\u53D6\u6D88")
          )
        )
      );
    }
    return (0, import_react.createElement)(
      "div",
      { className: "dm-issue", key: it.id },
      (0, import_react.createElement)("div", { className: "dm-num" }, it.seq),
      (0, import_react.createElement)(
        "div",
        { className: "dm-body" },
        (0, import_react.createElement)(
          "div",
          { className: "dm-title" },
          (0, import_react.createElement)("i", { className: `dm-dot s-${it.status}` }),
          (0, import_react.createElement)("span", null, it.title),
          (0, import_react.createElement)(Badge, { status: it.status })
        ),
        times.length ? (0, import_react.createElement)("div", { className: "dm-itime" }, times) : null,
        // 1. 问题来源
        it.source ? section("\u95EE\u9898\u6765\u6E90", "source", (0, import_react.createElement)("span", { className: "dm-src-pill" }, it.source)) : null,
        // 2. 思考过程
        desc.length ? section("\u601D\u8003\u8FC7\u7A0B", "", points(desc)) : null,
        // 3. 问题配图
        imgs.length ? section("\u95EE\u9898\u914D\u56FE", "", gallery(imgs, imgs)) : null,
        // 4. 解决方案
        sol.length ? section("\u89E3\u51B3\u65B9\u6848", "", points(sol)) : section("\u89E3\u51B3\u65B9\u6848", "", (0, import_react.createElement)("div", { style: { color: "#b45309", fontSize: 12.5 } }, "\u26A0 \u672A\u8BB0\u5F55\u4FEE\u590D\u65B9\u6848")),
        // 5. 执行结果（为空不显示）
        result.length ? section("\u6267\u884C\u7ED3\u679C", "result", points(result)) : null,
        // 6. 结果配图
        rimgs.length ? section("\u7ED3\u679C\u914D\u56FE", "result", gallery(rimgs, rimgs)) : null,
        stepper(it, r)
      )
    );
  };
  const renderRound = (r, idx) => {
    const issues = r.issues || [];
    const done = issues.filter((x) => x.status === "verified").length;
    const unresolved = issues.filter((x) => x.status !== "verified" && x.status !== "flowed").length;
    const pct = issues.length ? Math.round(done / issues.length * 100) : 0;
    const isLatest = idx === 0;
    return (0, import_react.createElement)(
      "section",
      { className: "dm-round" + (isLatest ? " latest" : ""), key: r.round },
      (0, import_react.createElement)(
        "div",
        { className: "dm-rh" },
        (0, import_react.createElement)("h2", null, `\u7B2C ${r.round} \u8F6E`),
        (0, import_react.createElement)("span", { className: "dm-rtime" }, "\u{1F550} " + (r.time || "")),
        (0, import_react.createElement)("span", { className: "dm-spacer" }),
        (0, import_react.createElement)("span", { className: "dm-count" }, `${issues.length} \u4E2A\u95EE\u9898 \xB7 ${done} \u5DF2\u9500\u9879`),
        isLatest ? (0, import_react.createElement)("button", {
          type: "button",
          className: "dm-btn primary dm-next-round",
          disabled: busy || unresolved === 0,
          title: unresolved ? `\u628A\u672C\u8F6E ${unresolved} \u4E2A\u672A\u89E3\u51B3\u95EE\u9898\u6D41\u8F6C\u5230\u4E0B\u4E00\u8F6E` : "\u672C\u8F6E\u5DF2\u65E0\u672A\u89E3\u51B3\u95EE\u9898",
          onClick: () => act("advance", { round: r.round })
        }, "\u4E0B\u4E00\u8F6E \u203A") : null
      ),
      (0, import_react.createElement)("div", { className: "dm-progress" }, (0, import_react.createElement)("i", { style: { width: pct + "%" } })),
      (0, import_react.createElement)(
        "div",
        { className: "dm-issues" },
        issues.length ? issues.map((it) => renderIssue(it, r)) : (0, import_react.createElement)("div", { className: "dm-empty" }, "\u672C\u8F6E\u6682\u65E0\u95EE\u9898")
      )
    );
  };
  return (0, import_react.createElement)(
    "div",
    { className: "dm-panel" },
    (0, import_react.createElement)(
      "div",
      { className: "dm-hero" },
      (0, import_react.createElement)("span", { className: "dm-tag" }, "DEV ISSUE TRACKER"),
      (0, import_react.createElement)("h1", null, "\u5F00\u53D1\u95EE\u9898\u8BB0\u5F55"),
      (0, import_react.createElement)(
        "div",
        { className: "dm-meta" },
        `\u5171 ${rounds.length} \u8F6E` + (state.archived ? ` \xB7 ${state.archived} \u8F6E\u5DF2\u5F52\u6863` : "") + (sessionId ? ` \xB7 \u4F1A\u8BDD ${String(sessionId).slice(0, 8)}` : "")
      )
    ),
    (0, import_react.createElement)("div", { className: "dm-stats" }, statCards),
    (0, import_react.createElement)("div", { className: "dm-legend" }, legend),
    (0, import_react.createElement)(
      "div",
      { className: "dm-rounds" },
      rounds.length ? [
        ...(showAll ? rounds : rounds.slice(0, 2)).map(renderRound),
        rounds.length > 2 ? (0, import_react.createElement)("button", {
          key: "toggle",
          type: "button",
          className: "dm-toggle-rounds",
          onClick: () => setShowAll((v) => !v)
        }, showAll ? "\u6536\u8D77\u5386\u53F2\u8F6E\u6B21 \u25B2" : `\u5C55\u5F00\u5168\u90E8 ${rounds.length} \u8F6E \u25BC`) : null
      ] : (0, import_react.createElement)("div", { className: "dm-empty" }, "\u6682\u65E0\u95EE\u9898\u8BB0\u5F55")
    ),
    viewer ? (0, import_react.createElement)(ImageViewer, { viewer, setViewer }) : null
  );
}
function ImageViewer({ viewer, setViewer }) {
  const { list, index, scale } = viewer;
  const cur = list[index];
  const prev = () => setViewer((v) => v.index > 0 ? { ...v, index: v.index - 1, scale: 1 } : v);
  const next = () => setViewer((v) => v.index < v.list.length - 1 ? { ...v, index: v.index + 1, scale: 1 } : v);
  const zoom = (d) => setViewer((v) => ({ ...v, scale: Math.min(6, Math.max(0.25, v.scale + d)) }));
  return (0, import_react.createElement)(
    "div",
    { className: "dm-lb" },
    (0, import_react.createElement)(
      "div",
      { className: "bar" },
      (0, import_react.createElement)("span", null, `${index + 1} / ${list.length}`),
      (0, import_react.createElement)("span", { className: "sp" }),
      (0, import_react.createElement)("button", { type: "button", onClick: () => zoom(-0.25) }, "\uFF0D"),
      (0, import_react.createElement)("span", { style: { minWidth: 42, textAlign: "center" } }, Math.round(scale * 100) + "%"),
      (0, import_react.createElement)("button", { type: "button", onClick: () => zoom(0.25) }, "\uFF0B"),
      (0, import_react.createElement)("button", { type: "button", onClick: () => setViewer(null) }, "\u5173\u95ED")
    ),
    (0, import_react.createElement)(
      "div",
      {
        className: "stage",
        onClick: (e) => {
          if (e.target.tagName === "IMG") return;
          setViewer(null);
        },
        onWheel: (e) => {
          e.preventDefault?.();
          zoom(e.deltaY < 0 ? 0.15 : -0.15);
        }
      },
      (0, import_react.createElement)("img", {
        src: cur,
        alt: "\u9884\u89C8",
        draggable: false,
        style: { transform: `scale(${scale})` },
        onDoubleClick: () => setViewer((v) => ({ ...v, scale: 1 }))
      })
    ),
    list.length > 1 && index > 0 ? (0, import_react.createElement)("button", { className: "nav prev", type: "button", onClick: prev }, "\u2039") : null,
    list.length > 1 && index < list.length - 1 ? (0, import_react.createElement)("button", { className: "nav next", type: "button", onClick: next }, "\u203A") : null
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
