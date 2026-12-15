/**
 * 测试：状态机 / 迁移 / HTML / 归档 / lineage。
 * 运行：node tests/run.mjs
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Tracker } from '../src/tracker/tracker.js'
import { migrateLegacy } from '../src/tracker/migrate.js'
import { renderHtml, computeStats } from '../src/tracker/render.js'
import { parseRounds } from '../src/tracker/doc.js'
import { buildIssueQuote } from '../src/quote.js'

let passed = 0
function test(name, fn) {
  try { fn(); passed++; console.log(`  ✓ ${name}`) }
  catch (e) { console.error(`  ✗ ${name}\n    ${e.message}`); process.exitCode = 1 }
}
const newTracker = () => {
  const dir = mkdtempSync(join(tmpdir(), 'dm-test-'))
  return new Tracker({ projectDir: dir, scope: 'default' })
}

console.log('状态机')

test('add 要求 solution', () => {
  const t = newTracker(); t.init()
  assert.throws(() => t.add([{ title: 'x' }]), /缺少 solution/)
})

test('add 新建第 1 轮，状态 proposed', () => {
  const t = newTracker(); t.init()
  const r = t.add([{ title: 'a', desc: '现象', solution: '方案' }])
  assert.equal(r.round, 1); assert.equal(r.mode, 'new')
  const list = t.list()
  assert.equal(list[0].issues[0].status, 'proposed')
})

test('未部署轮次继续 add 会追加而非新建', () => {
  const t = newTracker(); t.init()
  t.add([{ title: 'a', solution: 's' }])
  const r = t.add([{ title: 'b', solution: 's' }])
  assert.equal(r.mode, 'append'); assert.equal(r.round, 1)
  assert.equal(t.list()[0].issues.length, 2)
})

test('未部署不能 next', () => {
  const t = newTracker(); t.init()
  t.add([{ title: 'a', solution: 's' }])
  assert.throws(() => t.next({ round: 1, resolved: [1] }), /尚未经过部署验证/)
})

test('execute 只能作用于 proposed', () => {
  const t = newTracker(); t.init()
  t.add([{ title: 'a', solution: 's' }])
  t.execute(1, [1])
  assert.throws(() => t.execute(1, [1]), /不是「方案已出未执行」/)
})

test('完整闭环：proposed→fixed→deployed→verified/flowed', () => {
  const t = newTracker(); t.init()
  t.add([{ title: 'a', solution: 'sa' }, { title: 'b', solution: 'sb' }])
  t.execute(1, [1, 2]); t.deploy(1)
  const r = t.next({ round: 1, resolved: [1], flowed: [2], newIssues: [{ solution: '新方案b' }] })
  assert.equal(r.next_round, 2)
  const list = t.list()
  const r1 = list.find(x => x.round === 1)
  assert.equal(r1.issues.find(i => i.id === '1-1').status, 'verified')
  assert.equal(r1.issues.find(i => i.id === '1-2').status, 'flowed')
  const r2 = list.find(x => x.round === 2)
  assert.equal(r2.issues[0].status, 'proposed')
})

test('next 必须覆盖本轮全部问题', () => {
  const t = newTracker(); t.init()
  t.add([{ title: 'a', solution: 's' }, { title: 'b', solution: 's' }])
  t.execute(1, [1, 2]); t.deploy(1)
  assert.throws(() => t.next({ round: 1, resolved: [1] }), /未给出验证反馈/)
})

test('deploy 跳过 proposed 并提示', () => {
  const t = newTracker(); t.init()
  t.add([{ title: 'a', solution: 's' }, { title: 'b', solution: 's' }])
  t.execute(1, [1]) // 只执行一个
  const r = t.deploy(1)
  assert.equal(r.issues_marked, 1)
  assert.deepEqual(r.still_proposed, ['1-2'])
})

console.log('lineage 与统计')

test('流转记录 lineage 指向根问题', () => {
  const t = newTracker(); t.init()
  t.add([{ title: 'a', solution: 's' }])
  t.execute(1, [1]); t.deploy(1)
  t.next({ round: 1, resolved: [], flowed: [1], newIssues: [{ solution: 's2' }] })
  const data = t.data()
  const carried = data.find(r => r.round === 2).issues[0]
  assert.equal(carried.lineage, '1-1')
})

test('统计按 lineage 去重，流转问题只算一次', () => {
  const t = newTracker(); t.init()
  t.add([{ title: 'a', solution: 's' }])
  t.execute(1, [1]); t.deploy(1)
  t.next({ round: 1, resolved: [], flowed: [1], newIssues: [{ solution: 's2' }] })
  const stats = computeStats(t.data())
  assert.equal(stats.total, 1, '同一问题流转后仍算 1 个独立问题')
})

console.log('归档')

test('超过 keep 轮次自动归档', () => {
  const t = newTracker(); t.init()
  writeFileSync(join(t.stateRoot, '.dev-issues.json'), JSON.stringify({ keep: 2 }))
  // 连续 3 轮完整闭环
  for (let i = 0; i < 3; i++) {
    t.add([{ title: `q${i}`, solution: 's' }])
    const round = t.list()[0].round
    t.execute(round, [1]); t.deploy(round)
    t.next({ round, resolved: [1] })
  }
  assert.ok(t.archivedCount() >= 1, '至少归档 1 轮')
})

console.log('迁移')

test('旧 .dev-memory 数据迁移为第 1 轮', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dm-mig-'))
  const legacy = join(dir, '.dev-memory')
  mkdirSync(join(legacy, 'issues'), { recursive: true })
  writeFileSync(join(legacy, '.state.json'), JSON.stringify({
    items: {
      a: { title: '旧问题A', count: 3, cause: '某个原因', solution: '某个方案' },
    },
  }))
  const r = migrateLegacy(dir, { scope: 'default' })
  assert.equal(r.migrated, 1)
  const t = new Tracker({ projectDir: dir, scope: 'default' })
  const list = t.list()
  assert.equal(list[0].issues.length, 1)
  const md = readFileSync(join(t.stateRoot, 'DEV_ISSUES.md'), 'utf8')
  assert.match(md, /旧问题A/)
  assert.match(md, /历史出现 3 次/)
})

test('迁移幂等：第二次跳过', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dm-mig2-'))
  mkdirSync(join(dir, '.dev-memory', 'issues'), { recursive: true })
  writeFileSync(join(dir, '.dev-memory', '.state.json'), JSON.stringify({ items: { a: { title: 'x', solution: 's' } } }))
  migrateLegacy(dir)
  const r2 = migrateLegacy(dir)
  assert.equal(r2.skipped, 'already-migrated')
})

console.log('HTML')

test('renderHtml 生成合法结构', () => {
  const t = newTracker(); t.init()
  t.add([{ title: '问题A', desc: ['定位', '根因'], solution: ['改a'], images: ['assets/dev-issues/1.png'] }])
  const html = renderHtml({ rounds: t.data(), project: 'demo' })
  assert.match(html, /<!DOCTYPE html>/)
  assert.match(html, /问题A/)
  assert.match(html, /独立问题/)
  assert.match(html, /方案/)
})

test('缺失方案显示警告占位', () => {
  const rounds = [{ round: 1, status: 'proposed', time: '', title: '', issues: [
    { id: '1-1', seq: 1, status: 'proposed', title: 'x', desc: '', solution: '', images: [], time: '', done: '' },
  ] }]
  const html = renderHtml({ rounds, project: '' })
  assert.match(html, /未记录修复方案/)
})

console.log('文档解析')

test('多分点方案解析为数组', () => {
  const md = `# t\n\n## 2026-01-01 00:00:00 · 第 1 轮\n<!-- round:1 status:proposed time:2026-01-01 00:00:00 -->\n1. <!-- issue:1-1 status:proposed time:2026-01-01 00:00:00 lineage:1-1 --> **标题**\n   - 思考：步骤一\n   - 思考：步骤二\n   - 方案：改文件A\n   - 方案：改文件B\n\n---\n`
  const rounds = parseRounds(md)
  const it = rounds[0].issues[0]
  assert.equal(it.title, '标题')
  assert.deepEqual(it.desc, ['步骤一', '步骤二'])
  assert.deepEqual(it.solution, ['改文件A', '改文件B'])
})

console.log('会话级隔离')

test('不同会话 scope 的文档互相独立，互不影响', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dm-test-'))
  const a = new Tracker({ projectDir: dir, scope: 'sessA' })
  const b = new Tracker({ projectDir: dir, scope: 'sessB' })
  a.init(); b.init()
  a.add([{ title: '会话A的问题', desc: 'd', solution: 's' }])
  b.add([{ title: '会话B的问题', desc: 'd', solution: 's' }])
  // 各自目录独立，且 stateRoot 不同
  assert.notEqual(a.stateRoot, b.stateRoot)
  // 各自只看到自己的记录（list 只含 id/status；用文档全文断言 title 不串）
  const ta = a.read(), tb = b.read()
  assert.ok(ta.includes('会话A的问题') && !ta.includes('会话B的问题'))
  assert.ok(tb.includes('会话B的问题') && !tb.includes('会话A的问题'))
})

console.log('手动编辑')

test('update 改写标题/描述/方案，保留状态与 done 时间', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dm-test-'))
  const t = new Tracker({ projectDir: dir, scope: 's1' })
  t.init()
  t.add([{ title: 'A', desc: 'd', solution: 's' }])
  t.execute(1, [1]); t.deploy(1)
  t.next({ round: 1, resolved: [1], flowed: [] })
  const r1 = () => t.data().find(r => r.round === 1).issues[0]
  const before = r1()
  t.update(1, 1, { title: 'A改', desc: ['d1', 'd2'], solution: ['s改'] })
  const after = r1()
  // desc/solution 单点会被解析成字符串、多点成数组，统一用数组比较
  const pts = v => (Array.isArray(v) ? v : (v ? [v] : []))
  assert.equal(after.title, 'A改')
  assert.deepEqual(pts(after.desc), ['d1', 'd2'])
  assert.deepEqual(pts(after.solution), ['s改'])
  assert.equal(after.status, before.status)
  assert.equal(after.done, before.done)
})

console.log('状态步进器 / 单条流转')

test('setStatus 前进/回退/跳级，done 时间正确维护', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dm-test-'))
  const t = new Tracker({ projectDir: dir, scope: 's1' })
  t.init()
  t.add([{ title: 'A', desc: 'd', solution: 's' }])
  const it = () => t.data().find(r => r.round === 1).issues[0]
  t.setStatus(1, 1, 'fixed');    assert.equal(it().status, 'fixed')
  t.setStatus(1, 1, 'deployed'); assert.equal(it().status, 'deployed')
  t.setStatus(1, 1, 'verified'); assert.ok(it().done, '到已验证应写 done')
  t.setStatus(1, 1, 'deployed'); assert.equal(it().done, '', '回退应清空 done')
  t.setStatus(1, 1, 'verified'); assert.equal(it().status, 'verified', '允许链内跳级')
  // 不能直接设 flowed
  assert.throws(() => t.setStatus(1, 1, 'flowed'))
})

test('flowOne 只流转单条未解决问题，不影响同轮其他问题', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dm-test-'))
  const t = new Tracker({ projectDir: dir, scope: 's1' })
  t.init()
  t.add([{ title: 'A', desc: 'd', solution: 's' }, { title: 'B', desc: 'd', solution: 's' }])
  t.setStatus(1, 1, 'verified')
  const r = t.flowOne(1, 2)
  assert.equal(r.next_round, 2)
  const d = t.data()
  const round1 = d.find(x => x.round === 1)
  const round2 = d.find(x => x.round === 2)
  assert.equal(round1.issues.find(i => i.seq === 1).status, 'verified', 'A 不受影响')
  assert.equal(round1.issues.find(i => i.seq === 2).status, 'flowed', 'B 标记为流转')
  assert.equal(round2.issues[0].title, 'B', '第 2 轮承接 B')
  assert.equal(round2.issues[0].status, 'proposed')
})

console.log('下一轮：流转本轮所有未解决问题')

test('advance 把本轮未解决问题全部流转到新轮，已解决/已流转不动', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dm-test-'))
  const t = new Tracker({ projectDir: dir, scope: 's1' })
  t.init()
  t.add([
    { title: 'A', desc: 'd', solution: 'sA' },
    { title: 'B', desc: 'd', solution: 'sB' },
    { title: 'C', desc: 'd', solution: 'sC' },
  ])
  t.setStatus(1, 1, 'verified')  // A 已解决
  t.flowOne(1, 2)                // B 已流转（生成了第 2 轮）
  // 第 1 轮剩 C 未解决；点「下一轮」
  const res = t.advance(1)
  assert.ok(res.next_round >= 3)
  const d = t.data()
  const round1 = d.find(x => x.round === 1)
  assert.equal(round1.issues.find(i => i.seq === 1).status, 'verified', 'A 保持已解决')
  assert.equal(round1.issues.find(i => i.seq === 2).status, 'flowed', 'B 不重复流转')
  assert.equal(round1.issues.find(i => i.seq === 3).status, 'flowed', 'C 被流转')
  const newRound = d.find(x => x.round === res.next_round)
  assert.equal(newRound.issues.length, 1)
  assert.equal(newRound.issues[0].title, 'C')
  assert.equal(newRound.issues[0].status, 'proposed')
})

console.log('六段结构（来源/思考/问题配图/方案/结果/结果配图）')

test('问题六段字段可记录、解析、编辑且互不丢失', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dm-test-'))
  const t = new Tracker({ projectDir: dir, scope: 's1' })
  t.init()
  t.add([{
    title: '六段', source: '来源X',
    desc: ['思1', '思2'], solution: ['方1', '方2'], result: ['结1', '结2'],
    images: ['a.png', 'b.png'], resultImages: ['r1.png'],
  }])
  const it = t.data()[0].issues[0]
  assert.equal(it.source, '来源X')
  assert.deepEqual(it.desc, ['思1', '思2'])
  assert.deepEqual(it.solution, ['方1', '方2'])
  assert.deepEqual(it.result, ['结1', '结2'])
  assert.deepEqual(it.images, ['a.png', 'b.png'])
  assert.deepEqual(it.resultImages, ['r1.png'])
  // 编辑执行结果，源与配图应保留
  t.update(1, 1, { result: ['结1改', '结2改'] })
  const after = t.data()[0].issues[0]
  assert.deepEqual(after.result, ['结1改', '结2改'])
  assert.deepEqual(after.images, ['a.png', 'b.png'], '问题配图保留')
  assert.deepEqual(after.resultImages, ['r1.png'], '结果配图保留')
  assert.equal(after.source, '来源X', '来源保留')
})

console.log('客户端产物')

test('buildIssueQuote 生成引用正文与摘要（含状态/来源/分点）', () => {
  const q = buildIssueQuote({
    seq: 2, title: '按钮错位', status: 'proposed', source: '用户反馈',
    desc: ['布局没对齐', '间距过大'], solution: ['改用 flex', '统一 gap'], result: ['已修复'],
  }, 3)
  assert.match(q.text, /第3轮 问题2/)
  assert.match(q.text, /状态：方案已出未执行/)
  assert.match(q.text, /问题来源：用户反馈/)
  assert.match(q.text, /思考过程：/)
  assert.match(q.text, /- 布局没对齐/)
  assert.match(q.text, /解决方案：/)
  assert.match(q.text, /执行结果：/)
  assert.equal(q.summary.title, '第3轮 · 问题2')
  assert.equal(q.summary.detail, '方案已出未执行')
  assert.equal(q.summary.body, '按钮错位')
})

test('lib/client.js 为 __ModuleLoader__ 格式且 apply 可注册', async () => {
  const vm = await import('node:vm')
  const clientPath = join(dirname(fileURLToPath(import.meta.url)), '..', 'lib', 'client.js')
  if (!existsSync(clientPath)) { console.log('  (skip: 未构建 lib/client.js)'); return }
  const source = readFileSync(clientPath, 'utf8')
  let entry
  vm.runInNewContext(source, { window: { __ModuleLoader__: { load(e) { entry = e } } }, console })
  assert.ok(entry, '应调用 __ModuleLoader__.load')
  assert.equal(entry.id, 'dsh-dev-memory')
  const stubRequire = id => {
    if (id === 'react') return { useState: () => [null, () => {}], useCallback: f => f, useEffect: () => {}, createElement: () => null, Fragment: 'F' }
    if (id === 'react/jsx-runtime') return { jsx: () => null, jsxs: () => null }
    throw new Error('unexpected require: ' + id)
  }
  const mod = entry.factory(stubRequire)
  assert.equal(typeof mod.apply, 'function')
  const calls = []
  mod.apply({
    effect(fn, l) { calls.push(l); fn(); return () => {} },
    slots: { inject(n, f) { return f() }, register() { return () => {} } },
    sidebarRightTabs: { register() { return () => {} } },
    sidebarRight: { openTab() {} },
  })
  assert.ok(calls.length >= 4, '应注册样式+tab类型+卡片+主体+标题')
})

console.log('面板路由（connection.fetch 契约，防回归）')

test('panelRoute 返回合法的 ConnectionFetchRoute（path 挂在 /api 下，GET 返回 JSON）', async () => {
  const { panelRoute } = await import('../src/route.js')
  const fakeTracker = {
    scope: 'default', stateRoot: '/tmp/x',
    data: () => [], archivedCount: () => 0,
  }
  const route = panelRoute(() => fakeTracker)
  assert.equal(typeof route.path, 'string')
  assert.ok(route.path.startsWith('/api/'), 'connection.fetch 精确路由路径必须以 /api/ 开头')
  assert.ok(Array.isArray(route.methods) && route.methods.includes('GET') && route.methods.includes('POST'))
  assert.equal(route.requestBody, 'buffered')
  assert.equal(typeof route.fetch, 'function')
  // GET 应返回 200 + 可解析 JSON
  const res = await route.fetch(new Request('http://localhost' + route.path, { method: 'GET' }))
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type') || '', /application\/json/)
  const body = await res.json()
  assert.equal(body.ok, true)
  assert.ok(Array.isArray(body.rounds))
})

test('panelRoute 按 ?session= 解析不同会话的 tracker', async () => {
  const { panelRoute } = await import('../src/route.js')
  const seen = []
  const fakeTracker = { scope: 'x', stateRoot: '/tmp/x', data: () => [], archivedCount: () => 0 }
  const route = panelRoute((scope, sessionId) => { seen.push({ scope, sessionId }); return fakeTracker })
  const res = await route.fetch(new Request('http://localhost' + route.path + '?session=sessA', { method: 'GET' }))
  assert.equal(res.status, 200)
  assert.equal(seen[0].sessionId, 'sessA')
})

console.log('工具构建（真实 defineTool 校验，防回归）')

test('dsh-tools 可用时 createTools 能成功构造 9 个工具', async () => {
  // 装 dsh-tools 时 defineTool 是真实实现，会严格校验 parameters 与 output；
  // 任一工具的 schema 写错都会在这里抛错，从而在本地就暴露（而非等到桌面端崩溃）。
  let available = true
  try { await import('@deepseek-ai/dsh-tools') } catch { available = false }
  if (!available) { console.log('  (skip: 未安装 @deepseek-ai/dsh-tools)'); return }
  const { createTools } = await import('../src/tools.js')
  let tools
  assert.doesNotThrow(() => { tools = createTools(() => ({}), {}) }, 'createTools 不应抛错（真实 defineTool 校验）')
  assert.equal(tools.length, 9)
  for (const t of tools) {
    assert.ok(t.name && t.description, `${t.name} 缺少 name/description`)
    assert.ok(t.output && t.output.schema, `${t.name} 缺少 output.schema`)
  }
})

console.log(`\n${passed} 项通过${process.exitCode ? '，存在失败' : ''}`)
