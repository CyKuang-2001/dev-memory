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
.dm-desc { margin: 5px 0 8px; font-size: 12.5px; color: #374151; }
.dm-desc p { margin: 2px 0; }
.dm-src { margin: 0 0 8px; font-size: 11.5px; color: var(--flowed); background: var(--flowed-bg); border-radius: 6px; padding: 3px 8px; display: inline-block; }
.dm-sol { background: #f8fafc; border-left: 3px solid #a5b4fc; border-radius: 0 8px 8px 0; margin-top: 6px; padding: 6px 10px; font-size: 12px; color: #334155; }
.dm-sol b { color: var(--brand); }
.dm-sol p { margin: 2px 0; }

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

/* \u914D\u56FE\u7F29\u7565\u56FE */
.dm-shots { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
.dm-shots img { width: 96px; height: 62px; object-fit: cover; border-radius: 6px; border: 1px solid var(--line); cursor: zoom-in; }
.dm-shots img:hover { opacity: .88; }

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

/* \u7A7A\u6001 */
.dm-empty { color: var(--muted); text-align: center; padding: 40px 16px; font-size: 12.5px; }

/* \u706F\u7BB1 */
.dm-lb { position: fixed; inset: 0; z-index: 9999; background: rgba(241,245,249,.97); display: flex; align-items: center; justify-content: center; padding: 24px; cursor: zoom-out; }
.dm-lb img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 10px; box-shadow: 0 20px 60px rgba(16,24,40,.25); background: #fff; }

/* Start \u9875\u5361\u7247 */
.dm-guide { width: 100%; display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid #e3e6ec; border-radius: 10px; background: #fff; cursor: pointer; text-align: left; }
.dm-guide:hover { border-color: var(--brand); }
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
function Badge({ status }) {
  return (0, import_react.createElement)("span", { className: `dm-badge b-${status}` }, `${ICON[status] || ""} ${LABEL[status] || status}`);
}
function toPoints(v) {
  if (Array.isArray(v)) return v.filter(Boolean);
  return v ? [v] : [];
}
function Panel({ sessionId }) {
  const [state, setState] = (0, import_react.useState)(null);
  const [err, setErr] = (0, import_react.useState)("");
  const [busy, setBusy] = (0, import_react.useState)(false);
  const [lightbox, setLightbox] = (0, import_react.useState)("");
  const [editing, setEditing] = (0, import_react.useState)(null);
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
    if (!lightbox || typeof document === "undefined") return;
    const onKey = (e) => {
      if (e.key === "Escape") setLightbox("");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [lightbox]);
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
      desc: toPoints(it.desc).join("\n"),
      solution: toPoints(it.solution).join("\n")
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
        desc: split(editing.desc),
        solution: split(editing.solution)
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
    return (0, import_react.createElement)(
      "div",
      { className: "dm-actions" },
      (0, import_react.createElement)("button", { className: "dm-btn", disabled: busy, onClick: () => startEdit(it) }, "\u7F16\u8F91"),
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
  const renderIssue = (it, r) => {
    const desc = toPoints(it.desc);
    const sol = toPoints(it.solution);
    const imgs = (it.images || []).filter(Boolean);
    const times = [];
    if (it.time) times.push((0, import_react.createElement)("span", { key: "c" }, "\u{1F550} \u521B\u5EFA " + it.time));
    if (it.done) times.push((0, import_react.createElement)("span", { key: "d", className: "done" }, "\u2705 \u5904\u7406 " + it.done));
    if (editing && editing.id === it.id) {
      const field = (label, key, multiline) => (0, import_react.createElement)(
        "div",
        { className: "dm-field" },
        (0, import_react.createElement)("label", null, label),
        multiline ? (0, import_react.createElement)("textarea", {
          value: editing[key],
          onChange: (e) => setEditing({ ...editing, [key]: e.target.value }),
          rows: key === "solution" ? 3 : 3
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
          field("\u63CF\u8FF0\uFF08\u6BCF\u884C\u4E00\u6761\uFF09", "desc", true),
          field("\u65B9\u6848\uFF08\u6BCF\u884C\u4E00\u6761\uFF09", "solution", true),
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
        it.source ? (0, import_react.createElement)("div", { className: "dm-src" }, "\u21AA\uFE0F " + it.source) : null,
        desc.length ? (0, import_react.createElement)("div", { className: "dm-desc" }, desc.map((x, i) => (0, import_react.createElement)("p", { key: i }, x))) : null,
        sol.length ? (0, import_react.createElement)("div", { className: "dm-sol" }, (0, import_react.createElement)("b", null, "\u65B9\u6848\uFF1A"), sol.map((x, i) => (0, import_react.createElement)("p", { key: i }, x))) : (0, import_react.createElement)("div", { className: "dm-sol", style: { borderLeftColor: "#f59e0b" } }, (0, import_react.createElement)("b", { style: { color: "#b45309" } }, "\u26A0 \u672A\u8BB0\u5F55\u4FEE\u590D\u65B9\u6848")),
        imgs.length ? (0, import_react.createElement)("div", { className: "dm-shots" }, imgs.map((src, i) => (0, import_react.createElement)("img", { key: i, src, alt: it.title, onClick: () => setLightbox(src) }))) : null,
        stepper(it, r)
      )
    );
  };
  const renderRound = (r, idx) => {
    const issues = r.issues || [];
    const done = issues.filter((x) => x.status === "verified").length;
    const pct = issues.length ? Math.round(done / issues.length * 100) : 0;
    return (0, import_react.createElement)(
      "section",
      { className: "dm-round" + (idx === 0 ? " latest" : ""), key: r.round },
      (0, import_react.createElement)(
        "div",
        { className: "dm-rh" },
        (0, import_react.createElement)("h2", null, `\u7B2C ${r.round} \u8F6E`),
        (0, import_react.createElement)("span", { className: "dm-rtime" }, "\u{1F550} " + (r.time || "")),
        (0, import_react.createElement)(Badge, { status: r.status }),
        (0, import_react.createElement)("span", { className: "dm-spacer" }),
        (0, import_react.createElement)("span", { className: "dm-count" }, `${issues.length} \u4E2A\u95EE\u9898 \xB7 ${done} \u5DF2\u9500\u9879`)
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
      rounds.length ? rounds.map(renderRound) : (0, import_react.createElement)("div", { className: "dm-empty" }, "\u6682\u65E0\u95EE\u9898\u8BB0\u5F55")
    ),
    lightbox ? (0, import_react.createElement)("div", { className: "dm-lb", onClick: () => setLightbox("") }, (0, import_react.createElement)("img", { src: lightbox, alt: "\u9884\u89C8" })) : null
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
