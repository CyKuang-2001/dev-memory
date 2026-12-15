/**
 * quote.js — 把一条问题记录拼成「引用到对话框」的文本与摘要。
 *
 * 纯函数、无副作用，供面板按钮调用，也便于单测。
 * 返回：
 *   text    引用正文（markdown 风格，随消息作为引用发送）
 *   summary 输入框里的紧凑显示 { label, title, detail, body }
 */

const STATUS_LABEL = {
  proposed: '方案已出未执行',
  fixed: '方案已执行待部署',
  deployed: '已部署待验证',
  verified: '已解决',
  flowed: '流转下一轮',
  mixed: '进行中',
}

/** 统一成非空字符串数组 */
function pts(v) {
  if (Array.isArray(v)) return v.map(s => String(s).trim()).filter(Boolean)
  const s = v == null ? '' : String(v).trim()
  return s ? [s] : []
}

/**
 * 生成一条问题的引用内容。
 * @param {object} it 问题对象（含 title/status/source/desc/solution/result）
 * @param {number} round 轮次号
 * @returns {{ text: string, summary: { label: string, title: string, detail: string, body: string } }}
 */
export function buildIssueQuote(it, round) {
  const title = String(it.title || '').trim() || `第 ${round} 轮问题 ${it.seq}`
  const status = STATUS_LABEL[it.status] || it.status || ''
  const lines = [`【开发问题引用 · 第${round}轮 问题${it.seq}】${title}`, `状态：${status}`]
  const source = String(it.source || '').trim()
  if (source) lines.push(`问题来源：${source}`)
  const desc = pts(it.desc)
  if (desc.length) lines.push('思考过程：', ...desc.map(x => `- ${x}`))
  const sol = pts(it.solution)
  if (sol.length) lines.push('解决方案：', ...sol.map(x => `- ${x}`))
  const result = pts(it.result)
  if (result.length) lines.push('执行结果：', ...result.map(x => `- ${x}`))

  return {
    text: lines.join('\n'),
    summary: {
      label: '问题引用',
      title: `第${round}轮 · 问题${it.seq}`,
      detail: status,
      body: title,
    },
  }
}
