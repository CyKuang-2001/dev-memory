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
 *   autoRecord   过程失败自动捕获开关（默认 false；开启后把工具/智能体失败也登记为问题）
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

  const defaultScope = config.scope || 'default'
  const disposers = []
  const trackers = new Map()
  // 会话状态缓存：sessionId -> { dir }（捕获事件时更新，供工具/面板在读不到会话对象时用）
  const sessionDirs = new Map()
  let workingDirectory = null
  let sessions = null
  // 当前活动会话（最近一次 session/event 的会话）
  let currentSessionId = undefined

  // 解析会话工作目录：优先 workingDirectory.get(session)（按会话取），
  // 回退 session.header.cwd；都没有才用进程 cwd（此时记录缺失的会话信息便于诊断）。
  const getWorkingDir = () => {
    if (workingDirectory) return workingDirectory
    try { return ctx.get?.('workingDirectory') } catch { return null }
  }
  const dirOf = session => {
    if (!session) return process.cwd()
    let d = null
    const wd = getWorkingDir()
    if (wd) {
      try { d = wd.get(session) } catch { d = null }
    }
    if (!d) d = session?.header?.cwd
    if (!d) d = session?.cwd
    return d || process.cwd()
  }

  // 解析会话 ID：session 对象（事件参数）优先取 header.id / id
  const sessionIdOf = session => {
    const id = session?.header?.id || session?.id
    return typeof id === 'string' && id ? id : undefined
  }

  // 从 sessionId 拿到会话对象（工具/面板只有 id、没有 Session 对象时）
  const sessionById = sid => {
    if (!sid) return undefined
    try {
      const s = sessions || ctx.get?.('sessions')
      return s?.get?.(sid)
    } catch { return undefined }
  }

  // 给定会话 ID 解析工作目录：先查缓存，再用 sessions.get 拿会话对象解析
  const dirForSession = sid => {
    if (!sid) return process.cwd()
    if (sessionDirs.has(sid)) return sessionDirs.get(sid)
    const session = sessionById(sid)
    if (!session) {
      _diag('dir-miss', `session=${sid} (sessions service unavailable or session not found)`)
      return process.cwd()
    }
    const d = dirOf(session)
    sessionDirs.set(sid, d)
    return d
  }

  // scope 优先级：显式传入的 scope > 会话 ID > 默认 scope
  // 会话级隔离：每个会话窗口各用各的 <cwd>/.dev-issues/<会话ID>/
  const resolveScope = (explicit, sessionId) =>
    explicit || sessionId || defaultScope

  const trackerFor = (dir, s) => {
    const key = `${dir}|${s}`
    if (!trackers.has(key)) trackers.set(key, new Tracker({ projectDir: dir, scope: s }))
    return trackers.get(key)
  }
  // 工具/面板的默认 tracker：
  //   - 传了 scope：用它
  //   - 传了会话 ID（面板来自前端、工具来自 exec.agent.id）：按该会话解析工作目录 + 会话 ID 隔离
  //   - 都没传：回退当前会话
  const getTracker = (s, sessionId) => {
    const sid = sessionId || currentSessionId
    const sc = resolveScope(s, sid)
    const dir = dirForSession(sid)
    return trackerFor(dir, sc)
  }

  // 依赖注入：tools（必需）、workingDirectory、connection（可选）
  const setup = () => {
    _diag('setup-enter', `hasTools=${typeof ctx.tools?.register}`)
    if (ctx.tools?.register) {
      let count = 0
      for (const tool of createTools(getTracker, config)) {
        try {
          disposers.push(ctx.effect(
            () => ctx.tools.register(tool),
            `dsh-dev-memory: ${tool.name}`,
          ))
          count++
        } catch (e) {
          _diag('tool-register-threw', `${tool.name}: ${e?.message || e}`)
        }
      }
      _diag('tools-registered', `count=${count}`)
    }

    // systemPrompt 必须经 inject 声明才能访问（否则 cordis 抛 "cannot get property ... without inject"）
    if (config.injectFormat !== false && ctx.inject && typeof ctx.inject === 'function') {
      try {
        ctx.inject(['systemPrompt'], spCtx => {
          try {
            disposers.push(spCtx.effect(
              () => spCtx.systemPrompt.section({
                name: 'dev-memory:output-format',
                order: 210,
                text: OUTPUT_FORMAT_TEXT,
              }),
              'dsh-dev-memory: output format',
            ))
            _diag('format-registered', 'ok')
          } catch (e) {
            _diag('format-register-threw', `${e?.message || e}`)
          }
        })
      } catch (e) {
        _diag('format-inject-threw', `${e?.message || e}`)
      }
    }

    // 默认不挂载过程捕获：只保留 memory_* 工具显式登记的问题
    if (config.autoRecord === true) {
      try {
        let capture = createCapture(getTracker(undefined, currentSessionId), config)
        const onEvent = (session, event) => {
          const dir = dirOf(session)
          const sid = sessionIdOf(session)
          if (sid) {
            sessionDirs.set(sid, dir)   // 记录该会话的工作目录，供工具/面板解析
            currentSessionId = sid
          }
          if (sid && (dir !== lastDir || sid !== lastCaptureSid)) {
            lastDir = dir
            lastCaptureSid = sid
            // 会话切换时重建捕获器（去重窗口等状态跟随会话）
            capture = createCapture(getTracker(undefined, sid), config)
          }
          capture.handle(session, event)
        }
        ctx.on('session/event', onEvent)
        disposers.push(() => capture.dispose())
        _diag('capture-registered', 'ok')
      } catch (e) {
        _diag('capture-register-threw', `${e?.message || e}`)
      }
    }
    _diag('setup-done', 'ok')
  }

  // 捕获器跟踪的上一个会话目录与 ID，用于判断"会话切换"
  let lastDir = process.cwd()
  let lastCaptureSid = undefined

  // 依赖注入：workingDirectory、sessions（用于按会话 ID 解析工作目录）
  try {
    if (ctx.inject && typeof ctx.inject === 'function') {
      ctx.inject(['workingDirectory'], wdCtx => {
        workingDirectory = wdCtx.workingDirectory
        _diag('wd-inject', `hasGet=${typeof workingDirectory?.get}`)
      })
      ctx.inject(['sessions'], sCtx => {
        sessions = sCtx.sessions
        _diag('sessions-inject', `hasGet=${typeof sessions?.get}`)
      })
    }
  } catch (e) { _diag('wd-inject-threw', `${e?.message || e}`) }

  try {
    setup()
  } catch (e) {
    _diag('setup-threw', `${e?.stack || e?.message || e}`)
  }

  // workingDirectory 服务若存在，先拿到句柄（上面已注入，此处不再重复）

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
  ctx.logger?.info?.(`dsh-dev-memory mounted (tools=9, capture=${config.autoRecord === true})`)

  return () => {
    for (const dispose of disposers.reverse()) {
      try { dispose() } catch {}
    }
    trackers.clear()
  }
}
