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
.dm-desc { margin: 5px 0 8px; font-size: 12.5px; color: #374151; }
.dm-desc p { margin: 2px 0; }
.dm-src { margin: 0 0 8px; font-size: 11.5px; color: var(--flowed); background: var(--flowed-bg); border-radius: 6px; padding: 3px 8px; display: inline-block; }
.dm-sol { background: #f8fafc; border-left: 3px solid #a5b4fc; border-radius: 0 8px 8px 0; margin-top: 6px; padding: 6px 10px; font-size: 12px; color: #334155; }
.dm-sol b { color: var(--brand); }
.dm-sol p { margin: 2px 0; }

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

/* 配图缩略图 */
.dm-shots { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
.dm-shots img { width: 96px; height: 62px; object-fit: cover; border-radius: 6px; border: 1px solid var(--line); cursor: zoom-in; }
.dm-shots img:hover { opacity: .88; }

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

/* 空态 */
.dm-empty { color: var(--muted); text-align: center; padding: 40px 16px; font-size: 12.5px; }

/* 灯箱 */
.dm-lb { position: fixed; inset: 0; z-index: 9999; background: rgba(241,245,249,.97); display: flex; align-items: center; justify-content: center; padding: 24px; cursor: zoom-out; }
.dm-lb img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 10px; box-shadow: 0 20px 60px rgba(16,24,40,.25); background: #fff; }

/* Start 页卡片 */
.dm-guide { width: 100%; display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid #e3e6ec; border-radius: 10px; background: #fff; cursor: pointer; text-align: left; }
.dm-guide:hover { border-color: var(--brand); }
.dm-guide-t { font-weight: 600; font-size: 13px; }
.dm-guide-d { font-size: 11.5px; color: #6b7280; }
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
function Panel({ sessionId }) {
  const [state, setState] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [lightbox, setLightbox] = useState('')
  // 正在编辑的问题：{ id, title, desc, solution }
  const [editing, setEditing] = useState(null)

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

  // 灯箱：ESC 关闭
  useEffect(() => {
    if (!lightbox || typeof document === 'undefined') return
    const onKey = e => { if (e.key === 'Escape') setLightbox('') }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [lightbox])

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

  // 进入编辑：把当前值铺进输入框（desc/solution 按行合并为文本域）
  const startEdit = it => {
    setEditing({
      id: it.id, round: Number(it.id.split('-')[0]), seq: it.seq,
      title: it.title || '',
      desc: toPoints(it.desc).join('\n'),
      solution: toPoints(it.solution).join('\n'),
    })
  }
  // 保存：按行拆回分点，空行忽略
  const saveEdit = async () => {
    if (!editing) return
    const split = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean)
    await act('update', {
      round: editing.round, seq: editing.seq,
      patch: {
        title: editing.title.trim(),
        desc: split(editing.desc),
        solution: split(editing.solution),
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
    return h('div', { className: 'dm-actions' },
      h('button', { className: 'dm-btn', disabled: busy, onClick: () => startEdit(it) }, '编辑'),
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

  const renderIssue = (it, r) => {
    const desc = toPoints(it.desc)
    const sol = toPoints(it.solution)
    const imgs = (it.images || []).filter(Boolean)
    const times = []
    if (it.time) times.push(h('span', { key: 'c' }, '🕐 创建 ' + it.time))
    if (it.done) times.push(h('span', { key: 'd', className: 'done' }, '✅ 处理 ' + it.done))

    // 编辑态：标题单行 + 描述多行 + 方案多行
    if (editing && editing.id === it.id) {
      const field = (label, key, multiline) => h('div', { className: 'dm-field' },
        h('label', null, label),
        multiline
          ? h('textarea', {
              value: editing[key],
              onChange: e => setEditing({ ...editing, [key]: e.target.value }),
              rows: key === 'solution' ? 3 : 3,
            })
          : h('input', {
              value: editing[key],
              onChange: e => setEditing({ ...editing, [key]: e.target.value }),
            }))
      return h('div', { className: 'dm-issue editing', key: it.id },
        h('div', { className: 'dm-num' }, it.seq),
        h('div', { className: 'dm-body' },
          field('标题', 'title', false),
          field('描述（每行一条）', 'desc', true),
          field('方案（每行一条）', 'solution', true),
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
        it.source ? h('div', { className: 'dm-src' }, '↪️ ' + it.source) : null,
        desc.length ? h('div', { className: 'dm-desc' }, desc.map((x, i) => h('p', { key: i }, x))) : null,
        sol.length
          ? h('div', { className: 'dm-sol' }, h('b', null, '方案：'), sol.map((x, i) => h('p', { key: i }, x)))
          : h('div', { className: 'dm-sol', style: { borderLeftColor: '#f59e0b' } }, h('b', { style: { color: '#b45309' } }, '⚠ 未记录修复方案')),
        imgs.length
          ? h('div', { className: 'dm-shots' }, imgs.map((src, i) =>
            h('img', { key: i, src, alt: it.title, onClick: () => setLightbox(src) })))
          : null,
        stepper(it, r),
      ))
  }

  const renderRound = (r, idx) => {
    const issues = r.issues || []
    const done = issues.filter(x => x.status === 'verified').length
    const pct = issues.length ? Math.round(done / issues.length * 100) : 0
    return h('section', { className: 'dm-round' + (idx === 0 ? ' latest' : ''), key: r.round },
      h('div', { className: 'dm-rh' },
        h('h2', null, `第 ${r.round} 轮`),
        h('span', { className: 'dm-rtime' }, '🕐 ' + (r.time || '')),
        h(Badge, { status: r.status }),
        h('span', { className: 'dm-spacer' }),
        h('span', { className: 'dm-count' }, `${issues.length} 个问题 · ${done} 已销项`)),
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
      rounds.length ? rounds.map(renderRound) : h('div', { className: 'dm-empty' }, '暂无问题记录')),
    lightbox
      ? h('div', { className: 'dm-lb', onClick: () => setLightbox('') }, h('img', { src: lightbox, alt: '预览' }))
      : null,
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
