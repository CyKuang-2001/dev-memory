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

const CSS = `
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

/** 面板主体：轮次时间线 + 状态操作 */
function Panel() {
  const [state, setState] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const r = await fetch(ROUTE, { headers: { accept: 'application/json' } })
      const data = await r.json()
      if (data.ok) { setState(data); setErr('') } else setErr(data.error || '加载失败')
    } catch (e) { setErr(String(e.message || e)) }
  }, [])

  useEffect(() => { load() }, [load])

  const act = useCallback(async (action, extra = {}) => {
    setBusy(true)
    try {
      const r = await fetch(ROUTE, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, ...extra }),
      })
      const data = await r.json()
      if (data.ok && data.state) setState(data.state)
      else setErr(data.error || '操作失败')
    } catch (e) { setErr(String(e.message || e)) }
    finally { setBusy(false) }
  }, [])

  if (err) {
    return h('div', { className: 'dm-panel' },
      h('div', { className: 'dm-empty' }, '⚠ ', err),
      h('button', { className: 'dm-btn', onClick: load }, '重试'))
  }
  if (!state) return h('div', { className: 'dm-panel' }, h('div', { className: 'dm-empty' }, '加载中…'))

  const s = state.stats || { total: 0 }
  const rounds = [...(state.rounds || [])].sort((a, b) => b.round - a.round)
  const solOf = it => (Array.isArray(it.solution) ? it.solution : (it.solution ? [it.solution] : []))

  return h('div', { className: 'dm-panel' },
    h('div', { className: 'dm-stats' },
      h('div', { className: 'dm-stat' }, h('b', null, s.total || 0), h('span', null, '独立问题')),
      h('div', { className: 'dm-stat' }, h('b', null, s.verified || 0), h('span', null, '已解决')),
      h('div', { className: 'dm-stat' }, h('b', null, s.deployed || 0), h('span', null, '待验证')),
    ),
    h('div', { className: 'dm-bar' },
      h('button', { className: 'dm-btn', onClick: load, disabled: busy }, '刷新'),
      h('button', { className: 'dm-btn', onClick: () => act('html'), disabled: busy }, '生成 HTML'),
    ),
    rounds.length === 0
      ? h('div', { className: 'dm-empty' }, '暂无问题记录')
      : rounds.map(r => h('div', { className: 'dm-round', key: r.round },
        h('div', { className: 'dm-rh' },
          h('span', null, `第 ${r.round} 轮`),
          h('span', { className: 'dm-badge' }, `${ICON[r.status] || ''} ${LABEL[r.status] || r.status}`),
          h('span', { style: { color: '#6b7280', fontWeight: 400, fontSize: 11 } }, r.time || '')),
        (r.issues || []).map(it => h('div', { className: 'dm-issue', key: it.id },
          h('div', null,
            h('span', { style: { color: '#6b7280', marginRight: 6 } }, it.id),
            h('span', { className: 'dm-it' }, it.title), ' ',
            h('span', { className: 'dm-badge' }, `${ICON[it.status] || ''} ${LABEL[it.status] || it.status}`)),
          it.source ? h('div', { style: { color: '#f97316', fontSize: 12 } }, '↪ ', it.source) : null,
          solOf(it).length
            ? h('div', { className: 'dm-sol' }, solOf(it).map((x, i) => h('div', { key: i }, '· ', x)))
            : h('div', { className: 'dm-sol', style: { borderLeftColor: '#f59e0b' } }, '⚠ 未记录修复方案'),
          (it.images || []).length
            ? h('div', { style: { marginTop: 4 } }, it.images.map((src, i) =>
              h('img', { key: i, src, style: { width: 80, height: 54, objectFit: 'cover', borderRadius: 4, marginRight: 6, border: '1px solid #e3e6ec' } })))
            : null,
          h('div', { className: 'dm-actions' },
            it.status === 'proposed'
              ? h('button', { className: 'dm-btn', disabled: busy, onClick: () => act('execute', { round: r.round, issues: [it.seq] }) }, '改完了')
              : null,
            it.status === 'fixed'
              ? h('button', { className: 'dm-btn', disabled: busy, onClick: () => act('deploy', { round: r.round }) }, '部署')
              : null,
            it.status === 'deployed'
              ? h(Fragment, null,
                h('button', { className: 'dm-btn', disabled: busy, onClick: () => act('next', { round: r.round, resolved: [it.seq], flowed: [] }) }, '验证通过'),
                h('button', { className: 'dm-btn', disabled: busy, onClick: () => act('next', { round: r.round, resolved: [], flowed: [it.seq], newIssues: [{ solution: '（补充新方案）' }] }) }, '未修复'))
              : null,
          ),
        )),
      )),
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
