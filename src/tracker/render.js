/**
 * DEV_ISSUES.html 渲染。
 *
 * 从结构化轮次数据生成自包含单文件页面：统计卡片、轮次/问题状态徽章、
 * 秒级时间、来源标注、配图灯箱、按 lineage 去重的统计。
 * 配图以相对路径引用，不做 base64 内嵌，保证文件足够小。
 */
import { STATUS_ICON, STATUS_LABEL } from './constants.js'
import { asPoints } from './doc.js'

const esc = s => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')

const STYLE = `
:root {
  --bg: #f7f8fa; --card: #ffffff; --border: #e3e6ec; --text: #1f2430;
  --muted: #6b7280; --accent: #3b6ef5;
  --proposed: #8b5cf6; --fixed: #f59e0b; --deployed: #3b82f6;
  --verified: #10b981; --flowed: #f97316; --mixed: #6b7280;
}
* { box-sizing: border-box; }
body {
  margin: 0; padding: 32px 24px 64px; background: var(--bg); color: var(--text);
  font: 14px/1.65 -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
}
.wrap { max-width: 1080px; margin: 0 auto; }
h1 { font-size: 24px; margin: 0 0 6px; letter-spacing: -.01em; }
.sub { color: var(--muted); font-size: 13px; margin-bottom: 24px; }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(132px, 1fr)); gap: 12px; margin-bottom: 28px; }
.stat { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
.stat .n { font-size: 24px; font-weight: 650; line-height: 1.2; }
.stat .l { font-size: 12px; color: var(--muted); margin-top: 2px; }
.round { background: var(--card); border: 1px solid var(--border); border-radius: 12px; margin-bottom: 18px; overflow: hidden; }
.round-head { display: flex; align-items: center; gap: 10px; padding: 14px 18px; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
.round-title { font-size: 15px; font-weight: 640; }
.round-time { color: var(--muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.badge {
  display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 600;
  padding: 2px 9px; border-radius: 999px; border: 1px solid currentColor; white-space: nowrap;
}
.b-proposed { color: var(--proposed); background: #f5f3ff; }
.b-fixed { color: var(--fixed); background: #fffbeb; }
.b-deployed { color: var(--deployed); background: #eff6ff; }
.b-verified { color: var(--verified); background: #ecfdf5; }
.b-flowed { color: var(--flowed); background: #fff7ed; }
.b-mixed { color: var(--mixed); background: #f9fafb; }
.issues { padding: 4px 18px 14px; }
.issue { padding: 14px 0; border-bottom: 1px dashed var(--border); }
.issue:last-child { border-bottom: 0; }
.issue-head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.seq { color: var(--muted); font-variant-numeric: tabular-nums; font-size: 12.5px; }
.ititle { font-weight: 620; font-size: 14px; }
.times { color: var(--muted); font-size: 11.5px; margin-left: auto; font-variant-numeric: tabular-nums; }
.kv { margin: 5px 0 0 0; padding: 0; list-style: none; }
.kv li { position: relative; padding-left: 14px; font-size: 13px; color: #374151; }
.kv li::before { content: ""; position: absolute; left: 2px; top: 9px; width: 4px; height: 4px; border-radius: 50%; background: #cbd5e1; }
.src { color: var(--flowed); font-size: 12.5px; margin: 4px 0; }
.sol { background: #f0f7ff; border-left: 3px solid var(--accent); border-radius: 0 6px 6px 0; padding: 8px 12px; margin-top: 8px; }
.sol-h { font-size: 11.5px; font-weight: 700; color: var(--accent); margin-bottom: 3px; letter-spacing: .04em; }
.sol p { margin: 2px 0; font-size: 13px; }
.warn { color: #b45309; background: #fffbeb; }
.thumbs { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
.thumbs img { width: 116px; height: 76px; object-fit: cover; border-radius: 6px; border: 1px solid var(--border); cursor: zoom-in; }
footer { margin-top: 28px; color: var(--muted); font-size: 12px; text-align: center; }
#lb { position: fixed; inset: 0; display: none; background: rgba(12,15,25,.9); z-index: 99; align-items: center; justify-content: center; cursor: zoom-out; }
#lb.on { display: flex; }
#lb img { max-width: 92vw; max-height: 92vh; border-radius: 8px; box-shadow: 0 8px 40px rgba(0,0,0,.5); }
`

const SCRIPT = `
document.querySelectorAll('.thumbs img').forEach(function (img) {
  img.addEventListener('click', function () {
    var lb = document.getElementById('lb')
    lb.querySelector('img').src = img.src
    lb.classList.add('on')
  })
})
document.getElementById('lb').addEventListener('click', function () {
  this.classList.remove('on')
})
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') document.getElementById('lb').classList.remove('on')
})
`

/** 按 lineage 去重的统计 */
export function computeStats(rounds) {
  const byLineage = new Map()
  for (const r of rounds) {
    for (const it of r.issues) {
      const key = it.lineage || it.id
      const prev = byLineage.get(key)
      // 取该问题最新轮次的状态（轮次按 N 降序遍历，先到者更新）
      if (!prev || r.round > prev.round) {
        byLineage.set(key, { round: r.round, status: it.status })
      }
    }
  }
  const vals = [...byLineage.values()]
  const count = s => vals.filter(v => v.status === s).length
  return {
    total: byLineage.size,
    verified: count('verified'),
    deployed: count('deployed'),
    fixed: count('fixed'),
    proposed: count('proposed'),
    flowed: vals.filter(v => ['flowed'].includes(v.status)).length,
  }
}

function badge(status) {
  return `<span class="badge b-${esc(status)}">${STATUS_ICON[status] || ''} ${esc(STATUS_LABEL[status] || status)}</span>`
}

function renderIssue(it) {
  const solPts = asPoints(it.solution)
  const descPts = asPoints(it.desc)
  const parts = []

  parts.push('<div class="issue-head">')
  parts.push(`<span class="seq">${esc(it.id)}</span>`)
  parts.push(`<span class="ititle">${esc(it.title)}</span>`)
  parts.push(badge(it.status))
  const times = []
  if (it.time) times.push(`🕐 ${esc(it.time)}`)
  if (it.done) times.push(`✅ ${esc(it.done)}`)
  if (times.length) parts.push(`<span class="times">${times.join(' · ')}</span>`)
  parts.push('</div>')

  if (descPts.length && descPts[0] !== it.title) {
    parts.push('<ul class="kv">' + descPts.map(d => `<li>${esc(d)}</li>`).join('') + '</ul>')
  }
  if (it.source) parts.push(`<div class="src">↪ ${esc(it.source)}</div>`)

  if (solPts.length) {
    parts.push('<div class="sol"><div class="sol-h">方案</div>' +
      solPts.map(s => `<p>${esc(s)}</p>`).join('') + '</div>')
  } else {
    parts.push('<div class="sol warn"><div class="sol-h">⚠ 未记录修复方案</div></div>')
  }

  const imgs = (it.images || []).filter(Boolean)
  if (imgs.length) {
    parts.push('<div class="thumbs">' +
      imgs.map(src => `<img src="${esc(src)}" alt="${esc(it.title)}" loading="lazy">`).join('') +
      '</div>')
  }
  return `<div class="issue">${parts.join('')}</div>`
}

function renderRound(r) {
  const dist = {}
  for (const it of r.issues) dist[it.status] = (dist[it.status] || 0) + 1
  const distText = r.status === 'mixed'
    ? Object.entries(dist).map(([s, n]) => `${STATUS_LABEL[s] || s} ${n}`).join(' · ')
    : ''

  return `<section class="round">
  <div class="round-head">
    <span class="round-title">${esc(r.title || `第 ${r.round} 轮`)} · 第 ${r.round} 轮</span>
    ${badge(r.status)}
    ${distText ? `<span class="round-time">${esc(distText)}</span>` : ''}
    <span class="round-time">${esc(r.time)}</span>
  </div>
  <div class="issues">${r.issues.map(renderIssue).join('') || '<div class="issue"><span class="sub">本轮暂无问题</span></div>'}</div>
</section>`
}

/**
 * 生成完整 HTML。
 * @param {object} opts - { rounds, project, archived }
 */
export function renderHtml({ rounds, project, archived = 0 }) {
  const s = computeStats(rounds)
  const sorted = [...rounds].sort((a, b) => b.round - a.round)

  const stats = [
    ['独立问题', s.total],
    ['已解决', s.verified],
    ['待验证', s.deployed],
    ['待部署', s.fixed],
    ['未执行', s.proposed],
    ['流转中', s.flowed],
  ].map(([l, n]) => `<div class="stat"><div class="n">${n}</div><div class="l">${l}</div></div>`).join('')

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>开发问题记录${project ? ` · ${esc(project)}` : ''}</title>
<style>${STYLE}</style>
</head>
<body>
<div class="wrap">
  <h1>开发问题记录${project ? ` · ${esc(project)}` : ''}</h1>
  <div class="sub">记录 → 部署 → 验证 → 销项/流转。共 ${rounds.length} 轮${archived ? `，另有 ${archived} 轮已归档` : ''}。</div>
  <div class="stats">${stats}</div>
  ${sorted.map(renderRound).join('')}
  <footer>由 dev-memory 生成 · MD 是真源，本页仅用于查看</footer>
</div>
<div id="lb"><img alt="预览"></div>
<script>${SCRIPT}</script>
</body>
</html>`
}
