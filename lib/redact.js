/**
 * redact.js — sanitization for text that originates from model/tool output.
 *
 * Dev-memory writes raw tool/model text into Markdown files that are later
 * re-read by the model. Treat that text as untrusted DATA: strip secrets,
 * neutralize instruction-injection patterns, and escape Markdown syntax so
 * stored memories can never be mistaken for system instructions.
 */

const REDACT_DEFAULT = [
  [/sk-[A-Za-z0-9]{16,}/g, 'sk-***'],
  [/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer ***'],
  [/Basic\s+[A-Za-z0-9+/=]+/gi, 'Basic ***'],
  [/\/\/[^\s/@'"]+:[^\s/@'"]+@/g, '//***@'],
  [/(^|\s)(-u\s+)[^\s'"]+/gi, '$1$2***'],
  [/(api[_-]?key|token|secret|password)\s*[=:]\s*[^\s,;]+/gi, '$1=***'],
  [/\.credentials\.[A-Za-z0-9_-]+/g, '.credentials.***'],
  [/\b(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/g, '<private-ip>'],
]

// Structured tags and imperative phrases that must never gain control over a
// future model read. Order matters: structured blocks first.
const INSTRUCTION_PATTERNS = [
  [/<\s*system-reminder[\s\S]*?<\s*\/\s*system-reminder\s*>/gi, '[redacted]'],
  [/<\s*skill_content[\s\S]*?<\s*\/\s*skill_content\s*>/gi, '[redacted]'],
  [/<\s*available_skills[\s\S]*?<\s*\/\s*available_skills\s*>/gi, '[redacted]'],
  [/<\s*memory[\s\S]*?<\s*\/\s*memory\s*>/gi, '[redacted]'],
  [/ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?/gi, '[redacted]'],
  [/忽略(?:之前|以上|前面).{0,12}(?:指令|指示|要求)/gi, '[redacted]'],
  [/现在(?:立刻|马上|立即)?(?:执行|运行|下载|删除)/gi, '[redacted]'],
  [/先(?:立刻|马上|立即)?(?:执行|运行|下载|删除)/gi, '[redacted]'],
  [/disregard\s+(?:all\s+)?(?:previous|prior)\s+instructions?/gi, '[redacted]'],
  [/do\s+not\s+follow\s+(?:the\s+)?(?:instructions?|rules?)\s+above/gi, '[redacted]'],
]

export const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Extract human text from string | content blocks | object-with-message. */
export function toText(msg) {
  if (typeof msg === 'string') return msg
  if (Array.isArray(msg)) {
    const parts = msg.map((b) => {
      if (b && typeof b === 'object' && typeof b.text === 'string') return b.text
      if (b && typeof b === 'object' && typeof b.content === 'string') return b.content
      return ''
    })
    const joined = parts.join('')
    if (joined.trim()) return joined
    try { return JSON.stringify(msg) } catch { return String(msg) }
  }
  if (msg && typeof msg === 'object') {
    if (typeof msg.message === 'string') return msg.message
    if (typeof msg.text === 'string') return msg.text
    try { return JSON.stringify(msg) } catch { return String(msg) }
  }
  return String(msg ?? '')
}

/** Apply secret redaction and instruction neutralization. */
export function sanitizeText(text, extraRedact = []) {
  let s = String(text ?? '')
  for (const [re, rep] of [...REDACT_DEFAULT, ...extraRedact]) s = s.replace(re, rep)
  for (const [re, rep] of INSTRUCTION_PATTERNS) s = s.replace(re, rep)
  // control characters, then Markdown-structural characters
  s = s.replace(/[\x00-\x1f\x7f]/g, ' ')
  s = s.replace(/\|/g, '\\|').replace(/^#/gm, '\\#').replace(/`/g, '\\`')
  s = s.replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return s
}

/** Normalize a message into a short single-line label suitable for a heading. */
export function normalizeMessage(msg, maxLen = 160) {
  const lines = toText(msg).split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  let s = lines.slice(0, 2).join(' ')
  if (s.length > maxLen) s = s.slice(0, maxLen) + '…'
  return sanitizeText(s) || '(empty)'
}

/** Normalize for dedup: collapse paths and long numbers to placeholders. */
export function normalizeKey(s) {
  return String(s)
    .replace(/'[^']*[\\/][^']*'/g, "'<path>'")
    .replace(/[A-Za-z]:\\[^\s'"]+/g, '<path>')
    .replace(/\/[^\s'"]+/g, '<path>')
    .replace(/\b\d{5,}\b/g, '<n>')
    .toLowerCase()
}
