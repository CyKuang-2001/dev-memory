/**
 * 被动捕获（**默认关闭**，需显式配置 autoRecord: true 才启用）：
 * 从 session/event 里识别失败信号，自动登记到当前轮次。
 *
 * 为什么默认关闭：工具调用失败、PTC 程序内失败、智能体级错误都属于**过程噪声**，
 * 一次会话里可能连续出现几十条，把"用户真正关心的问题"淹没。默认只记录
 * 由 memory_* 工具显式登记的问题（对话中确认过的问题及其修复方案）。
 *
 * 显式开启后的捕获范围：
 *   - tool/result isError     工具调用失败
 *   - tool/code-dispatch      PTC 程序内失败
 *   - agent/error             智能体级错误
 * 自动记录的问题状态为 proposed，方案给出初步建议，待人工确认后补充。
 */
import { toText, normalizeMessage } from './redact.js'

const RUN_CODE_RE = /^(?:Error:\s*)?code run failed \(([a-z-]+)\): (.*)$/
const CALL_MAP_CAP = 2048
const CALL_MAP_TTL_MS = 30 * 60e3
const DEFAULT_IGNORE = [/^read$/i]
/** 同一问题短时间去重窗口，避免刷屏 */
const DEDUP_WINDOW_MS = 60e3

function categorize(text) {
  const t = text.toLowerCase()
  if (/enoent|enotdir|no such file|not found|does not exist/.test(t)) return '文件系统'
  if (/eperm|eacces|permission|denied|sandbox|not permitted/.test(t)) return '权限与沙盒'
  if (/timeout|budget|deadline|timed out/.test(t)) return '超时与预算'
  if (/econn|enet|etimedout|network|fetch|socket|429|\b5\d\d\b/.test(t)) return '网络与远端'
  if (/referenceerror|syntaxerror|unexpected token|undefined is not/.test(t)) return '代码与语法'
  if (/unknown tool|only `run_code` is callable|unknown_tool/.test(t)) return '工具契约'
  if (/old_string|not found in file|edit.*failed/.test(t)) return '编辑与写入'
  return '其他'
}

function suggest(text, category) {
  const t = text.toLowerCase()
  if (/old_string|not found in file/.test(t)) return '编辑前先读取最新文件内容，确保 old_string 与现状一致'
  if (/eperm|eacces|permission|denied|sandbox/.test(t)) return '确认操作在允许的沙盒范围内，或改用被许可的路径'
  if (/enoent|no such file|not found/.test(t)) return '先确认目标路径存在再操作'
  if (/timeout|budget|timed out/.test(t)) return '增大超时预算或拆分任务'
  if (/econn|enet|network|fetch|429|\b5\d\d\b/.test(t)) return '检查网络与端点可用性后重试'
  return `排查${category}类问题的根因后修复`
}

export function createCapture(tracker, config = {}) {
  const enabled = config.enabled !== false
  // 默认关闭：只有显式 autoRecord: true 才捕获过程失败
  const autoRecord = config.autoRecord === true
  const title = typeof config.roundTitle === 'string' ? config.roundTitle : undefined
  const ignore = [
    ...DEFAULT_IGNORE,
    ...(Array.isArray(config.ignore) ? config.ignore : []).map(r => {
      try { return new RegExp(r, 'i') } catch { return null }
    }).filter(Boolean),
  ]
  const callInfo = new Map()
  const recent = new Map()

  /** 登记一条问题；同一内容在时间窗口内只记一次 */
  const record = (kind, message, meta = {}) => {
    if (!enabled || !autoRecord) return null
    const text = normalizeMessage(message, 240)
    if (!text) return null
    for (const re of ignore) if (re.test(`${kind} ${text}`)) return null

    const dedupKey = `${kind}|${text}`
    const now = Date.now()
    for (const [k, at] of recent) if (now - at > DEDUP_WINDOW_MS) recent.delete(k)
    if (recent.has(dedupKey)) return null
    recent.set(dedupKey, now)

    const category = categorize(`${text} ${meta.code || ''}`)
    const desc = [`自动捕获（${kind} · ${category}）`]
    if (meta.args) desc.push(`调用参数：${toText(meta.args).slice(0, 200)}`)
    return tracker.add([{
      title: text,
      desc,
      solution: suggest(text, category),
    }], { title })
  }

  const recordToolFailure = (toolName, content, meta = {}) => {
    const text = toText(content).split(/\r?\n/)[0].trim().slice(0, 400)
    if (toolName === 'run_code' || toolName === 'unknown') {
      const m = RUN_CODE_RE.exec(text)
      if (m) return record(m[1], m[2], meta)
    }
    return record('tool', `[${toolName}] ${text || '(空输出)'}`, meta)
  }

  const handle = (_session, event) => {
    try {
      const type = event?.type
      if (type === 'tool/call') {
        const d = event.data
        if (d && typeof d.callId === 'string' && typeof d.name === 'string') {
          const now = Date.now()
          for (const [cid, item] of callInfo) if (now - item.at > CALL_MAP_TTL_MS) callInfo.delete(cid)
          if (callInfo.size >= CALL_MAP_CAP) callInfo.delete(callInfo.keys().next().value)
          callInfo.set(d.callId, { name: d.name, args: d.arguments, at: now })
        }
        return
      }
      if (type === 'tool/result') {
        const m = event.data?.message
        if (!m) return
        const blocks = Array.isArray(m.content) ? m.content : null
        const blk = blocks?.find(b => b && typeof b === 'object' && b.type === 'tool-result')
        const isError = blk ? blk.isError === true : m.isError === true
        if (!isError) return
        const callId = (blk && (blk.toolCallId || m.source?.callId)) || m.callId || m.source?.callId
        const info = typeof callId === 'string' ? callInfo.get(callId) : undefined
        recordToolFailure(info?.name ?? 'unknown', blk ? blk.content : m.content, {
          code: event.data?.error?.code,
          args: info?.args,
        })
        return
      }
      if (type === 'tool/code-dispatch') {
        const d = event.data
        if (d && d.isError === true) recordToolFailure(d.name ?? 'unknown', d.content, { args: d.arguments })
        return
      }
      if (type === 'agent/error') {
        const e = event.data?.error ?? event.data
        const msg = e && typeof e === 'object' ? (e.message || toText(e)) : toText(e)
        if (msg) record('agent', msg, { code: e?.code })
      }
    } catch {
      // 捕获失败绝不能干扰宿主
    }
  }

  return {
    handle,
    dispose() { callInfo.clear(); recent.clear() },
  }
}
