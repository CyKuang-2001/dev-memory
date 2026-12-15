/**
 * 面向模型的工具集。
 *
 * 工具名统一 memory_*，覆盖轮次状态机的全部动作：
 *   memory_init / memory_add / memory_list / memory_execute / memory_deploy
 *   memory_next / memory_resolve / memory_image / memory_html
 *
 * 优先使用 dsh 的 defineTool；不可用时退回纯对象定义，便于单测。
 */
import { writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { HTML_NAME, STATUS_ICON, STATUS_LABEL } from './tracker/constants.js'
import { renderHtml, computeStats } from './tracker/render.js'
import { migrateLegacy } from './tracker/migrate.js'
import { asPoints } from './tracker/doc.js'

let defineTool = null
try {
  const mod = await import('@deepseek-ai/dsh-tools')
  defineTool = mod.defineTool || null
} catch { defineTool = null }

const RESULT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    ok: { type: 'boolean', required: true },
    tool: { type: 'string', required: true },
    text: { type: 'string', required: true },
  },
}

function fallbackDefine(spec) {
  return {
    name: spec.name,
    description: spec.description,
    parameters: spec.parameters,
    output: { schema: RESULT_SCHEMA, render: (_a, v) => [{ type: 'text', text: v.text }] },
    execute: spec.execute,
  }
}
const define = defineTool || fallbackDefine

/** 统一补全 output 外壳：所有工具都返回 {ok,tool,text} 并渲染 text。 */
const withOutput = spec => ({
  ...spec,
  output: spec.output || {
    schema: RESULT_SCHEMA,
    render: (_a, v) => [{ type: 'text', text: v.text }],
  },
})

const ok = (tool, text) => ({ ok: true, tool, text })
const fail = (tool, text) => ({ ok: false, tool, text })

/** 把轮次列表渲染成紧凑文本 */
function formatRounds(rounds) {
  if (!rounds.length) return '（暂无记录）'
  return rounds.map(r => {
    const head = `第 ${r.round} 轮 · ${STATUS_ICON[r.status] || ''}${STATUS_LABEL[r.status] || r.status}` +
      (r.time ? ` · ${r.time}` : '')
    const items = r.issues.length
      ? r.issues.map(i => `  ${i.id} ${STATUS_ICON[i.status] || ''}${STATUS_LABEL[i.status] || i.status}`).join('\n')
      : '  （空轮次）'
    return `${head}\n${items}`
  }).join('\n\n')
}

/**
 * 构建工具集。
 * @param {(scope?:string, sessionId?:string) => import('./tracker/tracker.js').Tracker} getTracker - 按会话解析当前 tracker
 * @param {object} config
 */
export function createTools(getTracker, config = {}) {
  const tools = []
  const push = spec => tools.push(define(withOutput(spec)))
  // 会话 ID：从工具执行上下文（exec.agent.id）取，用于会话级隔离
  const sidOf = exec => {
    try { return exec?.agent?.id } catch { return undefined }
  }

  push({
    name: 'memory_init',
    description: '初始化项目的问题记录，并尝试迁移旧版 .dev-memory 数据。',
    parameters: {
      scope: { type: 'string', description: '隔离作用域，默认 default' },
    },
    async execute(args = {}, exec) {
      try {
        const t = getTracker(args.scope, sidOf(exec))
        const init = t.init()
        // 旧数据迁移只在显式 scope 时进行；会话隔离下各会话有自己的目录，不自动迁移
        const migrated = args.scope ? migrateLegacy(t.projectDir, { scope: args.scope }) : { migrated: 0 }
        return ok('memory_init', `已初始化：${init.path}` +
          (migrated.migrated ? `\n已迁移旧数据 ${migrated.migrated} 条（第 ${migrated.round} 轮）` : '') +
          (migrated.skipped ? `\n迁移跳过：${migrated.skipped}` : ''))
      } catch (e) { return fail('memory_init', String(e.message || e)) }
    },
  })

  push({
    name: 'memory_add',
    description: '记录开发中遇到的问题。必须给出 solution（修复方案）。默认追加到当前未部署轮次。',
    parameters: {
      issues: {
        type: 'array',
        required: true,
        description: '问题数组，每项字段：title（标题）、desc（思考过程，字符串或分点数组）、' +
          'solution（解决方案，必填，字符串或分点数组）、result（执行结果，可选，字符串或分点数组）、' +
          'source（问题来源，可选）、images（问题配图路径数组，可选）、resultImages（结果配图路径数组，可选）',
        items: { type: 'json' },
      },
      round: { type: 'number', description: '指定轮次，省略则追加到未部署轮次或新建' },
      title: { type: 'string', description: '新轮次标题' },
      scope: { type: 'string' },
    },
    async execute(args = {}, exec) {
      try {
        const t = getTracker(args.scope, sidOf(exec))
        const r = t.add(args.issues || [], { round: args.round, title: args.title })
        return ok('memory_add',
          `已记录 ${r.added} 个问题到第 ${r.round} 轮（${r.mode === 'new' ? '新建' : '追加'}）。` +
          `状态：📝 方案已出未执行。改完代码后调用 memory_execute 标记为待部署。`)
      } catch (e) { return fail('memory_add', String(e.message || e)) }
    },
  })

  push({
    name: 'memory_list',
    description: '查看所有轮次与问题状态。',
    parameters: {
      scope: { type: 'string' },
    },
    async execute(args = {}, exec) {
      try {
        const t = getTracker(args.scope, sidOf(exec))
        return ok('memory_list', formatRounds(t.list()))
      } catch (e) { return fail('memory_list', String(e.message || e)) }
    },
  })

  push({
    name: 'memory_execute',
    description: '代码已改完，把问题从「方案已出未执行」标记为「方案已执行待部署」。',
    parameters: {
      round: { type: 'number', required: true },
      issues: { type: 'array', required: true, description: '问题序号数组，如 [1,3]', items: { type: 'number' } },
      scope: { type: 'string' },
    },
    async execute(args = {}, exec) {
      try {
        const t = getTracker(args.scope, sidOf(exec))
        const r = t.execute(args.round, args.issues || [])
        return ok('memory_execute', `第 ${args.round} 轮已标记 ${r.executed} 个问题为 ⏳ 方案已执行待部署。`)
      } catch (e) { return fail('memory_execute', String(e.message || e)) }
    },
  })

  push({
    name: 'memory_deploy',
    description: '环境已部署，把该轮已执行的问题标记为「已部署待验证」。',
    parameters: {
      round: { type: 'number', required: true },
      scope: { type: 'string' },
    },
    async execute(args = {}, exec) {
      try {
        const t = getTracker(args.scope, sidOf(exec))
        const r = t.deploy(args.round)
        return ok('memory_deploy',
          `第 ${args.round} 轮已部署，标记 ${r.issues_marked} 个问题为 🚀 已部署待验证。` +
          (r.hint ? `\n注意：${r.hint}` : '') +
          '\n接下来请用户手动验证，再调用 memory_next 收集反馈。')
      } catch (e) { return fail('memory_deploy', String(e.message || e)) }
    },
  })

  push({
    name: 'memory_next',
    description: '用户验证后进入下一轮：已修复的销项，未修复的流转到新轮次。必须覆盖本轮全部问题。',
    parameters: {
      round: { type: 'number', description: '原轮次，省略取最新的已部署轮次' },
      resolved: { type: 'array', description: '已修复的问题序号', items: { type: 'number' } },
      flowed: { type: 'array', description: '未修复的问题序号', items: { type: 'number' } },
      newIssues: { type: 'array', description: '与 flowed 一一对应的新方案', items: { type: 'json' } },
      appendIssues: { type: 'array', description: '开发中新发现的问题', items: { type: 'json' } },
      title: { type: 'string', description: '新轮次标题' },
      scope: { type: 'string' },
    },
    async execute(args = {}, exec) {
      try {
        const t = getTracker(args.scope, sidOf(exec))
        const r = t.next({
          round: args.round,
          resolved: args.resolved || [],
          flowed: args.flowed || [],
          newIssues: args.newIssues || [],
          appendIssues: args.appendIssues || [],
          title: args.title,
        })
        return ok('memory_next',
          `第 ${r.round} 轮已收尾：销项 ${r.resolved.length} 个，流转 ${r.flowed.length} 个。\n` +
          `已开启第 ${r.next_round} 轮（承接 ${r.carried} 个流转 + ${r.appended} 个新问题）。`)
      } catch (e) { return fail('memory_next', String(e.message || e)) }
    },
  })

  push({
    name: 'memory_resolve',
    description: '仅把问题标记为已解决（不建新轮次）。建议改用 memory_next。',
    parameters: {
      round: { type: 'number', required: true },
      issues: { type: 'array', required: true, items: { type: 'number' } },
      scope: { type: 'string' },
    },
    async execute(args = {}, exec) {
      try {
        const t = getTracker(args.scope, sidOf(exec))
        const r = t.resolve(args.round, args.issues || [])
        return ok('memory_resolve', `第 ${args.round} 轮已销项 ${r.resolved} 个问题。`)
      } catch (e) { return fail('memory_resolve', String(e.message || e)) }
    },
  })

  push({
    name: 'memory_image',
    description: '把截图存进问题记录的配图目录，返回可在 issues[].images 里引用的相对路径。',
    parameters: {
      source: { type: 'string', required: true, description: '原图绝对路径' },
      name: { type: 'string', description: '保存文件名（可选）' },
      scope: { type: 'string' },
    },
    async execute(args = {}, exec) {
      try {
        if (!args.source || !existsSync(args.source)) return fail('memory_image', `图片不存在：${args.source}`)
        const t = getTracker(args.scope, sidOf(exec))
        const r = t.image(args.source, args.name)
        return ok('memory_image', `已保存为 ${r.path}`)
      } catch (e) { return fail('memory_image', String(e.message || e)) }
    },
  })

  push({
    name: 'memory_html',
    description: '生成 HTML 展示页，交付给用户查看当前全部问题与状态。',
    parameters: {
      project: { type: 'string', description: '页面标题里的项目名' },
      scope: { type: 'string' },
    },
    async execute(args = {}, exec) {
      try {
        const t = getTracker(args.scope, sidOf(exec))
        const html = writeHtml(t, args.project)
        const s = computeStats(t.data())
        return ok('memory_html',
          `展示页已生成：${html.path}\n` +
          `独立问题 ${s.total} · 已解决 ${s.verified} · 待验证 ${s.deployed} · ` +
          `待部署 ${s.fixed} · 未执行 ${s.proposed}`)
      } catch (e) { return fail('memory_html', String(e.message || e)) }
    },
  })

  return tools
}

/** 写 HTML 并返回路径 */
export function writeHtml(tracker, project) {
  const rounds = tracker.data()
  const html = renderHtml({ rounds, project: project || '', archived: tracker.archivedCount() })
  const dir = tracker.stateRoot
  mkdirSync(dir, { recursive: true })
  const path = join(dir, HTML_NAME)
  writeFileSync(path, html, 'utf8')
  return { path, rounds }
}
