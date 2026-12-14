/**
 * dsh-dev-memory 宿主侧入口。
 *
 * 生命周期：
 *   - 按会话解析 tracker（工作目录来自 workingDirectory 服务或会话头）
 *   - 注册 memory_* 工具
 *   - 注入结构化输出约定
 *   - 观察 session/event 被动登记问题
 *   - 若存在 connection.fetch 服务，注册面板数据路由
 * 所有注册走 ctx.effect / ctx.on，卸载即回卷，不留残留。
 *
 * 配置（cordis.patch.yml 条目的 config：）：
 *   enabled      总开关（默认 true）
 *   autoRecord   被动捕获开关（默认 true）
 *   injectFormat 注入输出格式约定（默认 true）
 *   scope        作用域（默认 default）
 *   ignore       捕获时忽略的工具名正则数组
 */
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { Tracker } from './tracker/tracker.js'
import { createTools, writeHtml } from './tools.js'
import { createCapture } from './capture.js'
import { OUTPUT_FORMAT_TEXT } from './format.js'
import { panelRoute, webPanelRoute } from './route.js'

export const name = 'dsh-dev-memory'
export const inject = ['tools']

// 临时诊断：优先写到插件模块自身目录（wine 里必然可写，因为模块本身就从这里加载），
// 再兜底写多个路径，确保无论进程视角如何都能拿到证据。每条写一行，失败静默。
const MODULE_DIR = dirname(fileURLToPath(import.meta.url))
const DIAG_PATHS = [join(MODULE_DIR, 'diag.log'), 'Z:/home/Lenovo/WorkBuddy/spaces/2026_12_14_10-05-13/dev-memory/diag.log']
try { DIAG_PATHS.push(join(tmpdir(), 'dsh-dev-memory-diag.log')) } catch {}
function _diag(tag, extra) {
  const line = `${new Date().toISOString()} [${tag}] ${extra || ''}\n`
  for (const p of DIAG_PATHS) {
    try { appendFileSync(p, line); } catch {}
  }
}
_diag('module-load', `node=${process.version} platform=${process.platform} cwd=${process.cwd()} moduleDir=${MODULE_DIR}`)

export function apply(ctx, config = {}) {
  _diag('apply-enter', `node=${process.version} platform=${process.platform} cwd=${process.cwd()} moduleDir=${MODULE_DIR} hasRequire=${typeof require}`)
  if (config.enabled === false) {
    ctx.logger?.info?.('dsh-dev-memory: disabled by config')
    return () => {}
  }

  const scope = config.scope || 'default'
  const disposers = []
  const trackers = new Map()
  // 当前会话的工作目录，工具与面板默认使用
  let currentDir = process.cwd()
  let workingDirectory = null

  // 解析会话工作目录：优先 workingDirectory 服务，回退会话头/cwd
  const dirOf = session => {
    try {
      const d = workingDirectory?.get?.(session)
      if (d) return d
    } catch {}
    return session?.header?.cwd || session?.cwd || process.cwd()
  }

  const trackerFor = (dir, s = scope) => {
    const key = `${dir}|${s}`
    if (!trackers.has(key)) trackers.set(key, new Tracker({ projectDir: dir, scope: s }))
    return trackers.get(key)
  }
  // 工具/面板使用的默认 tracker
  const getTracker = (s = scope) => trackerFor(currentDir, s)

  // 依赖注入：tools（必需）、workingDirectory、connection（可选）
  const setup = () => {
    if (ctx.tools?.register) {
      for (const tool of createTools(getTracker, config)) {
        disposers.push(ctx.effect(
          () => ctx.tools.register(tool),
          `dsh-dev-memory: ${tool.name}`,
        ))
      }
    }

    if (config.injectFormat !== false && ctx.systemPrompt?.section && ctx.effect) {
      disposers.push(ctx.effect(
        () => ctx.systemPrompt.section({
          name: 'dev-memory:output-format',
          order: 210,
          text: OUTPUT_FORMAT_TEXT,
        }),
        'dsh-dev-memory: output format',
      ))
    }

    if (config.autoRecord !== false) {
      let capture = createCapture(getTracker(), config)
      const onEvent = (session, event) => {
        const dir = dirOf(session)
        if (dir !== currentDir) {
          currentDir = dir
          capture = createCapture(trackerFor(dir), config)
        }
        capture.handle(session, event)
      }
      ctx.on('session/event', onEvent)
      disposers.push(() => capture.dispose())
    }
  }

  // workingDirectory 服务若存在，先拿到句柄
  if (ctx.inject && typeof ctx.inject === 'function') {
    ctx.inject(['workingDirectory'], wdCtx => {
      workingDirectory = wdCtx.workingDirectory
    })
  }

  setup()

  // 面板数据路由。
  //
  // 已知事实：profile 插件上下文里拿不到 connection 服务（ctx.inject(['connection']) 回调从不触发），
  // 但面板请求确实经过宿主 webServer（client-connection 在其 /api 前缀路由前会先走 webserver 的 match）。
  // 因此改为向 webServer 注册一条精确路由 /api/dsh-dev-memory：webserver.match() 精确路径优先于前缀，
  // 会在到达 connection 的 /api 前缀前命中本处理器。auth:'required' 保持不变——浏览器面板本就带凭证，
  // 鉴权仍由 connection 的 webserver/authorize 钩子裁决。
  //
  // 同时保留 connection.fetch 注册作为回退：若某环境下 connection 可达，则优先用官方 Fetch 通道。
  let panelRegistered = false
  const onPanelChanged = t => { try { writeHtml(t, '') } catch {} }

  // 向 webServer 注册精确路由；成功返回 true。做幂等保护，避免重复注册。
  const registerWebPanel = webServer => {
    if (panelRegistered) return true
    if (typeof webServer?.register !== 'function') return false
    try {
      const route = webPanelRoute(getTracker, onPanelChanged)
      const dispose = webServer.register(route)
      panelRegistered = true
      disposers.push(dispose)
      _diag('webServer-registered', `path=${route.path}`)
      return true
    } catch (e) {
      _diag('webServer-register-threw', `${e?.message || e}`)
      return false
    }
  }

  // 优先：webServer 精确路由（确定的可用通道）。
  // 先尝试同步取服务（若插件加载时 webServer 已就绪），否则等注入回调。
  try {
    const ws = typeof ctx.get === 'function' ? ctx.get('webServer') : undefined
    _diag('webServer-sync', `hasGet=${typeof ctx.get} ws=${typeof ws}`)
    if (ws) registerWebPanel(ws)
  } catch (e) { _diag('webServer-sync-err', `${e?.message || e}`) }

  if (!panelRegistered && ctx.inject && typeof ctx.inject === 'function') {
    ctx.inject(['webServer'], webCtx => {
      _diag('webServer-inject', `hasRegister=${typeof webCtx.webServer?.register}`)
      registerWebPanel(webCtx.webServer)
    })
  }

  // 回退：connection.fetch（若可达则用官方 Fetch 通道，webServer 精确路由仍会优先，不冲突）
  if (ctx.inject && typeof ctx.inject === 'function') {
    ctx.inject(['connection'], connCtx => {
      _diag('connection-inject', `hasFetch=${typeof connCtx.connection?.fetch}`)
      const fetchReg = connCtx.connection?.fetch
      if (typeof fetchReg?.register !== 'function') { _diag('connection-inject', 'no register'); return }
      const route = panelRoute(getTracker, onPanelChanged)
      try {
        disposers.push(connCtx.effect(() => fetchReg.register(route), 'dsh-dev-memory: panel fetch route'))
        _diag('connection-registered', `path=${route.path}`)
      } catch (e) {
        _diag('connection-register-threw', `${e?.message || e}`)
      }
    })
  }

  _diag('apply-done', `panelRegistered=${panelRegistered}`)
  ctx.logger?.info?.(`dsh-dev-memory mounted (tools=9, capture=${config.autoRecord !== false})`)

  return () => {
    for (const dispose of disposers.reverse()) {
      try { dispose() } catch {}
    }
    trackers.clear()
  }
}
