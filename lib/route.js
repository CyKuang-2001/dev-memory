/**
 * 仅本机回环的面板数据路由（浏览器侧 fetch 通道）。
 *
 * 面板在浏览器里运行，请求走 dsh 的 connection.fetch 通道（Fetch Request/Response 风格），
 * 而不是 Host 的 webServer（Node handler(req,res)）。因此这里注册一条 ConnectionFetchRoute：
 *   GET  /dsh-dev-memory   返回全部轮次、统计、配置
 *   POST /dsh-dev-memory   执行 init/add/execute/deploy/next/resolve/html
 *
 * 安全：仅接受回环来源；写操作要求 JSON body。
 */
import { writeHtml } from './tools.js'
import { computeStats } from './tracker/render.js'

// connection.fetch 的精确路由必须落在共享 /api 通道下（assertFetchRoute 要求以 /api/ 开头）。
const ROUTE = '/api/dsh-dev-memory'

function isIpv4Loopback(addr) {
  const p = String(addr).split('.')
  return p.length === 4 && p[0] === '127' && p.every(x => /^\d{1,3}$/.test(x) && Number(x) <= 255)
}

/** 判断地址是否为本机回环（兼容 IPv4-mapped IPv6） */
export function isLoopbackAddress(addr) {
  if (!addr) return false
  const a = String(addr).toLowerCase().split('%')[0]
  if (a === '::1' || isIpv4Loopback(a)) return true
  if (a.startsWith('::ffff:')) {
    const mapped = a.slice(7)
    if (isIpv4Loopback(mapped)) return true
    const hex = /^([a-f0-9]{1,4}):([a-f0-9]{1,4})$/.exec(mapped)
    return Boolean(hex && (parseInt(hex[1], 16) >>> 8) === 127)
  }
  return false
}

/** 统一 JSON 响应：不缓存、不嗅探 */
function json(status, value) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}

/** 生成一次快照：轮次、统计、当前 scope */
function snapshot(tracker) {
  const rounds = tracker.data()
  return {
    ok: true,
    scope: tracker.scope,
    stateRoot: tracker.stateRoot,
    archived: tracker.archivedCount(),
    rounds,
    stats: computeStats(rounds),
  }
}

/** 执行一次写操作，返回结果体 */
function runAction(tracker, payload) {
  switch (payload.action) {
    case 'init': return tracker.init()
    case 'add': return tracker.add(payload.issues || [], { round: payload.round, title: payload.title })
    case 'execute': return tracker.execute(payload.round, payload.issues || [])
    case 'deploy': return tracker.deploy(payload.round)
    case 'next':
      return tracker.next({
        round: payload.round,
        resolved: payload.resolved || [],
        flowed: payload.flowed || [],
        newIssues: payload.newIssues || [],
        appendIssues: payload.appendIssues || [],
        title: payload.title,
      })
    case 'resolve': return tracker.resolve(payload.round, payload.issues || [])
    case 'html': return writeHtml(tracker, payload.project)
    default: return undefined
  }
}

/**
 * 构造面板路由对象（供 connection.fetch.register 使用）。
 * @param {(scope?:string)=>import('./tracker/tracker.js').Tracker} getTracker
 * @param {(tracker)=>void} [onChanged] - 状态变化后的回调
 * @returns {import('@deepseek-ai/dsh-api-connection/client').ConnectionFetchRoute}
 */
export function panelRoute(getTracker, onChanged) {
  return {
    path: ROUTE,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      // 精确 Fetch 路由由框架强制 owner-only（peer.principal.kind === 'owner'），
      // 只有本机登录用户可达，无需在这里重复判来源。
      const url = new URL(request.url)
      const scope = url.searchParams.get('scope') || undefined
      const tracker = getTracker(scope)

      try {
        if (request.method === 'GET') {
          return json(200, snapshot(tracker))
        }
        const text = await request.text()
        const payload = JSON.parse(text.trim() || '{}')
        const result = runAction(tracker, payload)
        if (result === undefined) {
          return json(400, { ok: false, error: `未知操作：${payload.action}` })
        }
        onChanged?.(tracker)
        return json(200, { ok: true, result, state: snapshot(tracker) })
      } catch (e) {
        return json(422, { ok: false, error: e instanceof Error ? e.message : String(e) })
      }
    },
  }
}

export { ROUTE }

/**
 * webServer 风格的精确路由（Node handler(req,res)）。
 *
 * 为什么用它：profile 插件的上下文里拿不到 connection 服务（其 inject 回调不触发），
 * 但 webServer 是宿主 HTTP 服务器、面板请求必经此处。注册一条精确路径 /api/dsh-dev-memory，
 * 会在 client-connection 的 /api 前缀路由之前被 match() 命中（精确优先于前缀），
 * 从而直接由本处理器响应 JSON。auth 保持 required：浏览器面板本就带凭证，
 * 鉴权仍由 connection 注册的 webserver/authorize 钩子统一裁决，不降低安全性。
 *
 * @param {(scope?:string)=>import('./tracker/tracker.js').Tracker} getTracker
 * @param {(tracker)=>void} [onChanged]
 * @returns {{kind:'exact', path:string, auth:'required', handler:(req:any,res:any)=>Promise<void>}}
 */
export function webPanelRoute(getTracker, onChanged) {
  return {
    kind: 'exact',
    path: ROUTE,
    auth: 'required',
    handler: async (req, res) => {
      const send = (status, value) => {
        const body = JSON.stringify(value)
        res.writeHead(status, {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'no-store',
          'x-content-type-options': 'nosniff',
          'content-length': Buffer.byteLength(body),
        })
        res.end(body)
      }
      try {
        const url = new URL(req.url, 'http://localhost')
        const scope = url.searchParams.get('scope') || undefined
        const tracker = getTracker(scope)

        if (req.method === 'GET' || req.method === 'HEAD') {
          if (req.method === 'HEAD') { res.writeHead(200); res.end(); return }
          send(200, snapshot(tracker))
          return
        }

        // 读取并解析请求体
        const chunks = []
        for await (const chunk of req) chunks.push(chunk)
        const text = Buffer.concat(chunks).toString('utf8').trim()
        const payload = JSON.parse(text || '{}')
        const result = runAction(tracker, payload)
        if (result === undefined) { send(400, { ok: false, error: `未知操作：${payload.action}` }); return }
        onChanged?.(tracker)
        send(200, { ok: true, result, state: snapshot(tracker) })
      } catch (e) {
        send(422, { ok: false, error: e instanceof Error ? e.message : String(e) })
      }
    },
  }
}
