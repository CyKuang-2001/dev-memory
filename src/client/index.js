/**
 * 右侧面板 UI（浏览器侧）。
 *
 * 在右侧边栏「开始」页注册一张卡片（guide entry），点击打开 dev-memory 标签页，
 * 标签页里展示轮次时间线与问题状态，并可通过宿主路由推进状态。
 *
 * 注册三层（与官方 sidechat 卡片+标签页一致）：
 *   sidebarRightTabs.register      声明 tab 类型与 Start 页卡片
 *   sidebar.right.tab.guide.entry  Start 页卡片组件
 *   sidebar.right.pane.tab         标签页主体
 *   sidebar.right.pane.tab.title   标签页标题
 */
import { useCallback, useEffect, useState, createElement as h, Fragment } from 'react'
import { buildIssueQuote } from '../quote.js'

export const inject = ['slots', 'sidebarRightTabs', 'sidebarRight']

const ID = 'dsh-dev-memory'
const KIND = 'devMemory'
// 与宿主侧 connection.fetch 路由一致：挂在共享 /api 通道下。
const ROUTE = '/api/dsh-dev-memory'

const LABEL = {
  proposed: '方案已出未执行', fixed: '方案已执行待部署', deployed: '已部署待验证',
  verified: '已解决', flowed: '流转下一轮', mixed: '进行中',
}
const ICON = { proposed: '📝', fixed: '⏳', deployed: '🚀', verified: '✅', flowed: '↪️', mixed: '🔄' }

// 配色对齐 dev-issue-tracker 生成的 HTML：品牌靛蓝 + 状态分色
const CSS = `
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

/* Hero 头 */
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

/* 统计卡片 */
.dm-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(74px, 1fr)); gap: 8px; padding: 12px 14px 0; }
.dm-stat { background: #fff; border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; box-shadow: 0 1px 2px rgba(16,24,40,.04); }
.dm-stat .n { font-size: 19px; font-weight: 700; line-height: 1.1; }
.dm-stat .l { font-size: 10.5px; color: var(--muted); margin-top: 2px; }

/* 状态图例 */
.dm-legend { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 14px 0; font-size: 11px; color: var(--muted); }
.dm-legend span { display: inline-flex; align-items: center; gap: 5px; background: #fff; border: 1px solid var(--line); border-radius: 999px; padding: 2px 8px; }
.dm-dot { width: 8px; height: 8px; border-radius: 50%; flex: 0 0 auto; }

/* 轮次卡片 */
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

/* 展开/收起历史轮次按钮 */
.dm-toggle-rounds {
  display: block; width: 100%; margin: 4px 0 8px; padding: 9px 0;
  font-size: 12px; color: var(--brand); background: #fff;
  border: 1px dashed #c7d2fe; border-radius: 11px; cursor: pointer;
}
.dm-toggle-rounds:hover { background: var(--brand-soft); border-color: var(--brand); }
.dm-progress { height: 4px; background: #eef2f7; }
.dm-progress i { display: block; height: 100%; background: linear-gradient(90deg,#34d399,#059669); }

/* 问题条目 */
.dm-issues { padding: 4px 14px 12px; }
.dm-issue { display: flex; gap: 10px; padding: 12px 0; border-bottom: 1px dashed var(--line); }
.dm-issue:last-child { border-bottom: 0; }
.dm-num { flex: 0 0 24px; height: 24px; border-radius: 8px; background: var(--brand-soft); color: var(--brand); font-weight: 700; font-size: 12px; display: flex; align-items: center; justify-content: center; }
.dm-body { flex: 1; min-width: 0; }
.dm-title { font-weight: 700; font-size: 13.5px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.dm-itime { margin: 4px 0 6px; font-size: 10.5px; color: var(--muted); font-variant-numeric: tabular-nums; display: flex; flex-wrap: wrap; gap: 10px; }
.dm-itime .done { color: var(--verified); }

/* 六段结构：来源 / 思考 / 问题配图 / 方案 / 结果 / 结果配图 */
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

/* 分点列表（圆形编号 + 分隔虚线） */
.dm-points { display: flex; flex-direction: column; gap: 2px; }
.dm-point { display: flex; gap: 8px; padding: 7px 0; align-items: flex-start; border-bottom: 1px dashed #eef1f6; }
.dm-point:last-child { border-bottom: 0; }
.dm-point .idx {
  flex: 0 0 18px; height: 18px; border-radius: 50%; background: var(--brand); color: #fff;
  font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center; line-height: 1; margin-top: 1px;
}
.dm-sec.result .dm-point .idx { background: var(--verified); }
.dm-point .txt { flex: 1; min-width: 0; font-size: 12.5px; color: #374151; line-height: 1.55; }

/* 来源胶囊 */
.dm-src-pill { display: inline-block; font-size: 11.5px; color: var(--flowed); background: var(--flowed-bg); border-radius: 6px; padding: 3px 9px; }

/* 多图画廊：横向滑移 */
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

/* 状态徽章 */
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

/* 操作按钮 */
.dm-actions { display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap; }
.dm-btn { font-size: 11px; padding: 3px 10px; border-radius: 7px; border: 1px solid #d0d5dd; background: #fff; cursor: pointer; color: var(--text); }

/* 编辑表单 */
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

/* 空态 */
.dm-empty { color: var(--muted); text-align: center; padding: 40px 16px; font-size: 12.5px; }

/* 图片查看器：多图左右滑移 + 滚轮缩放 */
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

/* Start 页卡片 */
.dm-guide { box-sizing: border-box; width: 100%; max-width: 100%; min-height: 56px; display: flex; align-items: center; gap: 14px; padding: 14px 20px; border: .5px solid var(--dsw-alias-border-l3, #e0e0e0); border-radius: var(--dsw-radius-xl, 16px); background: var(--dsw-alias-bg-layer-1, #fff); color: var(--dsw-alias-label-primary, inherit); font: inherit; text-align: left; cursor: pointer; }
.dm-guide > span:first-child { flex: none; width: 26px; height: 26px; display: flex; align-items: center; justify-content: center; color: var(--dsw-alias-label-secondary, #6b7280); }
.dm-guide > span:last-child { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.dm-guide:hover { background: var(--dsw-alias-interactive-bg-hover, #f5f6f8); }
.dm-guide-t { font-size: 14px; line-height: 1.4; font-weight: 400; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dm-guide-d { font-size: 11px; line-height: 1.4; color: var(--dsw-alias-label-tertiary, #8a9099); }
`

/** 图标：36×36 蓝色清单样式 */
function Artwork({ size = 26 }) {
  return h('svg', {
    width: size, height: size, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': 'true',
  },
    h('rect', { x: 7, y: 6, width: 22, height: 24, rx: 3, stroke: '#3b6ef5', strokeWidth: 2 }),
    h('path', { d: 'M12 12h12M12 17h12M12 22h7', stroke: '#3b6ef5', strokeWidth: 2, strokeLinecap: 'round' }),
  )
}

/** 状态徽章 */
function Badge({ status }) {
  return h('span', { className: `dm-badge b-${status}` }, `${ICON[status] || ''} ${LABEL[status] || status}`)
}

/** 把 desc / solution 归一成段落数组 */
function toPoints(v) {
  if (Array.isArray(v)) return v.filter(Boolean)
  return v ? [v] : []
}

/** 面板主体：Hero + 统计 + 图例 + 轮次时间线 + 状态操作 + 配图灯箱 */
function Panel({ sessionId, inputActions }) {
  const [state, setState] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  // 图片查看器：{ list: string[], index: number, scale: number }
  const [viewer, setViewer] = useState(null)
  // 正在编辑的问题
  const [editing, setEditing] = useState(null)
  // 是否展开全部历史轮次（默认只渲染最近 2 轮，避免过多渲染）
  const [showAll, setShowAll] = useState(false)

  // 会话级隔离：请求带上当前会话 ID，宿主按会话解析各自的问题记录
  const urlOf = useCallback(() => (sessionId ? `${ROUTE}?session=${encodeURIComponent(sessionId)}` : ROUTE), [sessionId])

  const load = useCallback(async () => {
    try {
      const r = await fetch(urlOf(), { headers: { accept: 'application/json' } })
      const data = await r.json()
      if (data.ok) { setState(data); setErr('') } else setErr(data.error || '加载失败')
    } catch (e) { setErr(String(e.message || e)) }
  }, [urlOf])

  useEffect(() => { load() }, [load, sessionId])

  // 图片查看器：ESC 关闭、←/→ 切换、+/- 缩放
  useEffect(() => {
    if (!viewer || typeof document === 'undefined') return
    const onKey = e => {
      if (e.key === 'Escape') setViewer(null)
      else if (e.key === 'ArrowLeft') setViewer(v => v && v.index > 0 ? { ...v, index: v.index - 1, scale: 1 } : v)
      else if (e.key === 'ArrowRight') setViewer(v => v && v.index < v.list.length - 1 ? { ...v, index: v.index + 1, scale: 1 } : v)
      else if (e.key === '+' || e.key === '=') setViewer(v => v ? { ...v, scale: Math.min(6, v.scale + 0.25) } : v)
      else if (e.key === '-') setViewer(v => v ? { ...v, scale: Math.max(0.25, v.scale - 0.25) } : v)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [viewer])

  const openViewer = (list, index = 0) => setViewer({ list, index, scale: 1 })

  const act = useCallback(async (action, extra = {}) => {
    setBusy(true)
    try {
      const r = await fetch(urlOf(), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, ...extra }),
      })
      const data = await r.json()
      if (data.ok && data.state) setState(data.state)
      else setErr(data.error || '操作失败')
    } catch (e) { setErr(String(e.message || e)) }
    finally { setBusy(false) }
  }, [urlOf])

  if (err) {
    return h('div', { className: 'dm-panel' },
      h('div', { className: 'dm-empty' }, '⚠ ', err),
      h('button', { className: 'dm-btn', onClick: load }, '重试'))
  }
  if (!state) return h('div', { className: 'dm-panel' }, h('div', { className: 'dm-empty' }, '加载中…'))

  const s = state.stats || { total: 0 }
  const rounds = [...(state.rounds || [])].sort((a, b) => b.round - a.round)

  // 统计卡片：当前轮次 / 问题总数 / 已销项 / 已流转 / 待验证
  const pendingCount = (s.fixed || 0) + (s.deployed || 0) + (s.proposed || 0)
  const statCards = [
    ['当前轮次', rounds.length, ''],
    ['问题总数', s.total || 0, ''],
    ['已销项', s.verified || 0, 'var(--verified)'],
    ['已流转', s.flowed || 0, 'var(--flowed)'],
    ['待验证', pendingCount, ''],
  ].map(([l, n, c], i) =>
    h('div', { className: 'dm-stat', key: i },
      h('div', { className: 'n', style: c ? { color: c } : undefined }, n),
      h('div', { className: 'l' }, l)))

  const legend = ['proposed', 'deployed', 'verified', 'flowed'].map(k =>
    h('span', { key: k }, h('i', { className: `dm-dot s-${k}` }), LABEL[k]))

  // 进入编辑：把当前值铺进输入框（分点按行合并为文本域）
  const startEdit = it => {
    setEditing({
      id: it.id, round: Number(it.id.split('-')[0]), seq: it.seq,
      title: it.title || '',
      source: it.source || '',
      desc: toPoints(it.desc).join('\n'),
      solution: toPoints(it.solution).join('\n'),
      result: toPoints(it.result).join('\n'),
    })
  }
  // 保存：标题/来源单行；分点字段按行拆回数组，空行忽略
  const saveEdit = async () => {
    if (!editing) return
    const split = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean)
    await act('update', {
      round: editing.round, seq: editing.seq,
      patch: {
        title: editing.title.trim(),
        source: editing.source.trim(),
        desc: split(editing.desc),
        solution: split(editing.solution),
        result: split(editing.result),
      },
    })
    setEditing(null)
  }

  // 状态链：上一页 / 下一页 在链内逐级移动；流转态锁死
  const CHAIN = ['proposed', 'fixed', 'deployed', 'verified']
  const stepper = (it, r) => {
    const idx = CHAIN.indexOf(it.status)
    const locked = it.status === 'flowed'
    const go = target => {
      if (busy || locked || !target || target === it.status) return
      act('status', { round: r.round, seq: it.seq, status: target })
    }
    const canPrev = idx > 0 && !locked
    const canNext = idx >= 0 && idx < CHAIN.length - 1 && !locked
    // 「未解决」= 未 verified 且未 flowed，才显示流转按钮
    const flowable = it.status !== 'verified' && !locked
    // 引用到对话框：把该问题信息作为引用插入输入框（不发送）
    // 不传 summary，直接传正文：引用块整段继承蓝色字体、单行省略号缩略；悬停看全文，发送时带完整内容。
    const canQuote = typeof inputActions?.insertQuote === 'function'
    const quote = () => {
      if (!canQuote) return
      const q = buildIssueQuote(it, r.round)
      const ok = inputActions.insertQuote(q.text)
      if (!ok) setErr('无法引用：当前输入框不可编辑（可能正在发送或处于特殊状态）')
      else setErr('')
    }
    return h('div', { className: 'dm-actions' },
      h('button', { className: 'dm-btn', disabled: busy, onClick: () => startEdit(it) }, '编辑'),
      canQuote
        ? h('button', { className: 'dm-btn quote', disabled: busy, title: '把该问题信息作为引用插入对话框', onClick: quote }, '引用到对话')
        : null,
      h('button', {
        type: 'button', className: 'dm-btn', disabled: busy || !canPrev,
        title: idx > 0 ? `上一页：${LABEL[CHAIN[idx - 1]]}` : '已是第一步',
        onClick: () => go(CHAIN[idx - 1]),
      }, '‹ 上一页'),
      h('button', {
        type: 'button', className: 'dm-btn primary', disabled: busy || !canNext,
        title: idx >= 0 && idx < CHAIN.length - 1 ? `下一页：${LABEL[CHAIN[idx + 1]]}` : (locked ? '已流转' : '已到最后一步'),
        onClick: () => go(CHAIN[idx + 1]),
      }, '下一页 ›'),
      flowable
        ? h('button', { className: 'dm-btn flow', disabled: busy, onClick: () => act('flowOne', { round: r.round, seq: it.seq }) }, '↪ 流转下一轮')
        : null)
  }

  // 分点渲染：圆形编号 + 分隔线（对齐 dev-issue-tracker 的方案卡片样式）
  const points = list => h('div', { className: 'dm-points' },
    list.map((x, i) => h('div', { className: 'dm-point', key: i },
      h('span', { className: 'idx' }, i + 1),
      h('span', { className: 'txt' }, x))))

  // 多图画廊：横向滑移查看，点击打开查看器
  const gallery = (list, allImgs) => h('div', { className: 'dm-gallery' },
    list.map((src, i) => h('img', {
      key: i, src, alt: '', onClick: () => openViewer(allImgs, allImgs.indexOf(src)),
    })))

  const section = (title, cls, body) => h('div', { className: 'dm-sec ' + (cls || '') },
    h('div', { className: 'dm-sec-h' }, title), body)

  const renderIssue = (it, r) => {
    const desc = toPoints(it.desc)
    const sol = toPoints(it.solution)
    const result = toPoints(it.result)
    const imgs = (it.images || []).filter(Boolean)
    const rimgs = (it.resultImages || []).filter(Boolean)
    const times = []
    if (it.time) times.push(h('span', { key: 'c' }, '🕐 创建 ' + it.time))
    if (it.done) times.push(h('span', { key: 'd', className: 'done' }, '✅ 处理 ' + it.done))

    // 编辑态
    if (editing && editing.id === it.id) {
      const field = (label, key, multiline, rows) => h('div', { className: 'dm-field' },
        h('label', null, label),
        multiline
          ? h('textarea', {
              value: editing[key],
              onChange: e => setEditing({ ...editing, [key]: e.target.value }),
              rows: rows || 3,
            })
          : h('input', {
              value: editing[key],
              onChange: e => setEditing({ ...editing, [key]: e.target.value }),
            }))
      return h('div', { className: 'dm-issue editing', key: it.id },
        h('div', { className: 'dm-num' }, it.seq),
        h('div', { className: 'dm-body' },
          field('标题', 'title', false),
          field('问题来源', 'source', false),
          field('思考过程（每行一条）', 'desc', true),
          field('解决方案（每行一条）', 'solution', true),
          field('执行结果（每行一条）', 'result', true),
          h('div', { className: 'dm-actions' },
            h('button', { className: 'dm-btn primary', disabled: busy, onClick: saveEdit }, '保存'),
            h('button', { className: 'dm-btn', disabled: busy, onClick: () => setEditing(null) }, '取消'))))
    }

    return h('div', { className: 'dm-issue', key: it.id },
      h('div', { className: 'dm-num' }, it.seq),
      h('div', { className: 'dm-body' },
        h('div', { className: 'dm-title' },
          h('i', { className: `dm-dot s-${it.status}` }),
          h('span', null, it.title),
          h(Badge, { status: it.status })),
        times.length ? h('div', { className: 'dm-itime' }, times) : null,
        // 1. 问题来源
        it.source ? section('问题来源', 'source', h('span', { className: 'dm-src-pill' }, it.source)) : null,
        // 2. 思考过程
        desc.length ? section('思考过程', '', points(desc)) : null,
        // 3. 问题配图
        imgs.length ? section('问题配图', '', gallery(imgs, imgs)) : null,
        // 4. 解决方案
        sol.length
          ? section('解决方案', '', points(sol))
          : section('解决方案', '', h('div', { style: { color: '#b45309', fontSize: 12.5 } }, '⚠ 未记录修复方案')),
        // 5. 执行结果（为空不显示）
        result.length ? section('执行结果', 'result', points(result)) : null,
        // 6. 结果配图
        rimgs.length ? section('结果配图', 'result', gallery(rimgs, rimgs)) : null,
        stepper(it, r),
      ))
  }

  const renderRound = (r, idx) => {
    const issues = r.issues || []
    const done = issues.filter(x => x.status === 'verified').length
    const unresolved = issues.filter(x => x.status !== 'verified' && x.status !== 'flowed').length
    const pct = issues.length ? Math.round(done / issues.length * 100) : 0
    const isLatest = idx === 0
    return h('section', { className: 'dm-round' + (isLatest ? ' latest' : ''), key: r.round },
      h('div', { className: 'dm-rh' },
        h('h2', null, `第 ${r.round} 轮`),
        h('span', { className: 'dm-rtime' }, '🕐 ' + (r.time || '')),
        h('span', { className: 'dm-spacer' }),
        h('span', { className: 'dm-count' }, `${issues.length} 个问题 · ${done} 已销项`),
        isLatest
          ? h('button', {
              type: 'button',
              className: 'dm-btn primary dm-next-round',
              disabled: busy || unresolved === 0,
              title: unresolved ? `把本轮 ${unresolved} 个未解决问题流转到下一轮` : '本轮已无未解决问题',
              onClick: () => act('advance', { round: r.round }),
            }, '下一轮 ›')
          : null),
      h('div', { className: 'dm-progress' }, h('i', { style: { width: pct + '%' } })),
      h('div', { className: 'dm-issues' },
        issues.length ? issues.map(it => renderIssue(it, r)) : h('div', { className: 'dm-empty' }, '本轮暂无问题')),
    )
  }

  return h('div', { className: 'dm-panel' },
    h('div', { className: 'dm-hero' },
      h('span', { className: 'dm-tag' }, 'DEV ISSUE TRACKER'),
      h('h1', null, '开发问题记录'),
      h('div', { className: 'dm-meta' },
        `共 ${rounds.length} 轮` +
        (state.archived ? ` · ${state.archived} 轮已归档` : '') +
        (sessionId ? ` · 会话 ${String(sessionId).slice(0, 8)}` : ''))),
    h('div', { className: 'dm-stats' }, statCards),
    h('div', { className: 'dm-legend' }, legend),
    h('div', { className: 'dm-rounds' },
      rounds.length
        ? [
            ...(showAll ? rounds : rounds.slice(0, 2)).map(renderRound),
            rounds.length > 2
              ? h('button', {
                  key: 'toggle',
                  type: 'button',
                  className: 'dm-toggle-rounds',
                  onClick: () => setShowAll(v => !v),
                }, showAll ? '收起历史轮次 ▲' : `展开全部 ${rounds.length} 轮 ▼`)
              : null,
          ]
        : h('div', { className: 'dm-empty' }, '暂无问题记录')),
    viewer ? h(ImageViewer, { viewer, setViewer }) : null,
  )
}

/** 全屏图片查看器：多图左右切换 + 缩放 */
function ImageViewer({ viewer, setViewer }) {
  const { list, index, scale } = viewer
  const cur = list[index]
  const prev = () => setViewer(v => v.index > 0 ? { ...v, index: v.index - 1, scale: 1 } : v)
  const next = () => setViewer(v => v.index < v.list.length - 1 ? { ...v, index: v.index + 1, scale: 1 } : v)
  const zoom = d => setViewer(v => ({ ...v, scale: Math.min(6, Math.max(0.25, v.scale + d)) }))
  return h('div', { className: 'dm-lb' },
    h('div', { className: 'bar' },
      h('span', null, `${index + 1} / ${list.length}`),
      h('span', { className: 'sp' }),
      h('button', { type: 'button', onClick: () => zoom(-0.25) }, '－'),
      h('span', { style: { minWidth: 42, textAlign: 'center' } }, Math.round(scale * 100) + '%'),
      h('button', { type: 'button', onClick: () => zoom(0.25) }, '＋'),
      h('button', { type: 'button', onClick: () => setViewer(null) }, '关闭'),
    ),
    h('div', {
      className: 'stage',
      onClick: e => { if (e.target.tagName === 'IMG') return; setViewer(null) },
      onWheel: e => { e.preventDefault?.(); zoom(e.deltaY < 0 ? 0.15 : -0.15) },
    },
      h('img', {
        src: cur, alt: '预览', draggable: false,
        style: { transform: `scale(${scale})` },
        onDoubleClick: () => setViewer(v => ({ ...v, scale: 1 })),
      })),
    list.length > 1 && index > 0 ? h('button', { className: 'nav prev', type: 'button', onClick: prev }, '‹') : null,
    list.length > 1 && index < list.length - 1 ? h('button', { className: 'nav next', type: 'button', onClick: next }, '›') : null,
  )
}

/** Start 页卡片 */
function GuideEntry({ kind, title, description, useTabInfo, ctx }) {
  const info = typeof useTabInfo === 'function' ? useTabInfo() : {}
  const tabId = info?.tab?.id
  const onPick = useCallback(() => {
    try {
      ctx?.sidebarRight?.openTab?.(KIND, tabId ? { replaceTab: tabId } : undefined)
    } catch {}
  }, [ctx, tabId])

  return h('button', { type: 'button', className: 'dm-guide', 'data-kind': kind, onClick: onPick },
    h('span', { 'aria-hidden': 'true' }, h(Artwork, { size: description ? 26 : 22 })),
    h('span', null,
      h('div', { className: 'dm-guide-t' }, title || '问题记录'),
      description ? h('div', { className: 'dm-guide-d' }, description) : null),
  )
}

export function apply(ctx) {
  // 注入样式（document 尚未就绪时跳过，浏览器里必定可用）
  ctx.effect(() => {
    if (typeof document === 'undefined') return () => {}
    const style = document.createElement('style')
    style.textContent = CSS
    document.head.appendChild(style)
    return () => style.remove()
  }, 'dev-memory: styles')

  // 1) tab 类型 + Start 页卡片定义（外部插件用 extension 档位）
  ctx.effect(() => ctx.sidebarRightTabs.register({
    id: ID,
    kind: KIND,
    priority: 'extension',
    title: () => '问题记录',
    guide: [{
      id: 'open',
      order: 60,
      title: () => '问题记录',
      description: () => '查看开发问题与修复进度',
      icon: Artwork,
    }],
  }), 'dev-memory: tab type')

  // 2) Start 页卡片
  ctx.effect(() => ctx.slots.inject('sidebar.right.tab.guide.entry', () => ctx.slots.register({
    name: 'sidebar.right.tab.guide.entry',
    key: ID,
    inject: () => ({ ctx }),
  }, GuideEntry)), 'dev-memory: guide entry')

  // 3) 标签页主体
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab',
    key: ID,
  }, Panel)), 'dev-memory: tab body')

  // 4) 标签页标题
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab.title',
    key: ID,
  }, () => '问题记录')), 'dev-memory: tab title')
}
