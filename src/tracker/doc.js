/**
 * DEV_ISSUES.md 的解析与渲染。
 *
 * 文档结构：header + 若干轮次块。每块以
 *   ## <时间/标题> · 第 N 轮
 *   <!-- round:N status:X time:YYYY-MM-DD HH:MM:SS -->
 * 开头，以单独一行 --- 结尾。锚点是机器可读状态，禁止手改。
 */
import { DOC_NAME, DEFAULT_SCOPE, LEGACY_STATUS, UNDEPLOYED } from './constants.js'

// 轮次标题行是块的起点
export const TITLE_RE = /^## (.+?) · 第 (\d+) 轮\s*$/gm
export const ROUND_RE = /<!--\s*round:(\d+)\s+status:(\w+)(?:\s+time:([\d\- :]+?))?\s*-->/g
export const ISSUE_RE =
  /<!--\s*issue:(\d+-\d+)\s+status:(\w+)(?:\s+time:([\d\- :]+?))?(?:\s+done:([\d\- :]+?))?(?:\s+lineage:([\w-]+?))?\s*-->/g

/** 以非全局副本执行单次匹配，避免 lastIndex 污染 */
function one(re, str) {
  return new RegExp(re.source).exec(str)
}

/** 旧状态归一化 */
export function normStatus(st) {
  return LEGACY_STATUS[st] || st
}

/** 把字符串或数组统一成非空字符串列表（分点） */
export function asPoints(value) {
  if (Array.isArray(value)) {
    return value.map(s => String(s).trim()).filter(Boolean)
  }
  const s = value == null ? '' : String(value).trim()
  return s ? [s] : []
}

/** 秒级时间戳 */
export function nowStr(d = new Date()) {
  const p = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ` +
    `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

/** 清洗作用域名，防止路径穿越 */
export function safeScope(scope) {
  const s = String(scope || '').trim().replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 64)
  return s || DEFAULT_SCOPE
}

/** 文档头部模板 */
export function renderHeader(keep) {
  return `# 开发问题记录

> 记录开发过程中的问题与修复方案，避免在每次修改后重复部署环境。
> 流程：记录问题（只改代码，不部署） → 累积 → 部署 → 手动验证 → 销项 / 流转下一轮。
> 图例：📝 方案已出未执行 · ⏳ 方案已执行待部署 · 🚀 已部署待验证 · ✅ 已解决 · ↪️ 流转下一轮
> 主文档仅保留最近 ${keep} 轮，更早记录见 archive/DEV_ISSUES_ARCHIVE.md。

---

`
}

/** 切分为 (header, [[roundId, blockText], ...]) */
export function splitBlocks(content) {
  const matches = [...content.matchAll(TITLE_RE)]
  if (!matches.length) return [content, []]
  const header = content.slice(0, matches[0].index)
  const blocks = matches.map((m, i) => {
    const end = i + 1 < matches.length ? matches[i + 1].index : content.length
    return [Number(m[2]), content.slice(m.index, end)]
  })
  return [header, blocks]
}

export function blockStatus(block) {
  const m = one(ROUND_RE, block)
  return m ? m[2] : 'proposed'
}

export function blockTime(block) {
  const m = one(ROUND_RE, block)
  if (m && m[3]) return m[3].trim()
  const t = one(TITLE_RE, block)
  if (t) {
    const s = t[1].trim()
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s
  }
  return ''
}

/** 返回 [[id, status, created, done, lineage], ...] */
export function blockIssues(block) {
  return [...block.matchAll(ISSUE_RE)].map(m => [
    m[1], m[2], m[3] || '', m[4] || '', m[5] || '',
  ])
}

/** 校验轮次已部署才能销项/流转 */
export function assertRoundDeployed(blocks, rid, action = '进入下一轮') {
  const src = blocks.find(([r]) => r === rid)
  if (!src) throw new Error(`找不到第 ${rid} 轮`)
  const undeployed = blockIssues(src[1])
    .filter(([, s]) => UNDEPLOYED.includes(normStatus(s)))
    .map(([iid]) => iid)
  if (undeployed.length) {
    throw new Error(
      `第 ${rid} 轮尚未经过部署验证，不能${action}（仍有未部署问题：${undeployed.join(', ')}）。` +
      '部署前发现问题应在当前轮继续修改并记录，不要新建轮次；待部署并给出验证反馈后才能进入下一轮。',
    )
  }
  return src[1]
}

export function nextRoundId(blocks) {
  return Math.max(0, ...blocks.map(([r]) => r)) + 1
}

/** 渲染一条问题记录（六段结构：来源 / 思考 / 问题配图 / 方案 / 结果 / 结果配图） */
export function renderIssue(rid, seq, item, ts) {
  const iid = `${rid}-${seq}`
  const t = String(item.title || '').trim()
  const descPts = asPoints(item.desc)
  const solPts = asPoints(item.solution)
  const resultPts = asPoints(item.result)
  const img = String(item.image || '').trim()
  const imgs = Array.isArray(item.images)
    ? item.images.map(x => String(x).trim()).filter(Boolean)
    : []
  if (img && !imgs.includes(img)) imgs.unshift(img)
  const rimg = String(item.resultImage || '').trim()
  const rimgs = Array.isArray(item.resultImages)
    ? item.resultImages.map(x => String(x).trim()).filter(Boolean)
    : []
  if (rimg && !rimgs.includes(rimg)) rimgs.unshift(rimg)
  const source = String(item.source || '').trim()
  const lineage = String(item.lineage || '').trim() || iid
  const lin = lineage ? ` lineage:${lineage}` : ''
  // 已销项/流转的问题带 done 时间，重写时必须保留（否则会丢失处理时间）
  const done = String(item.done || '').trim()
  const donePart = done ? ` done:${done}` : ''

  const firstDesc = descPts[0] || ''
  let head = `${seq}. <!-- issue:${iid} status:${item.status || 'proposed'} time:${ts}${donePart}${lin} --> **${t}**`
  if (firstDesc) head += ` — ${firstDesc}`

  const lines = [head]
  if (source) lines.push(`   - 来源：${source}`)
  // 两个及以上分点时，标题行不再带描述，统一用 - 思考： 行
  if (descPts.length >= 2) {
    for (const dp of descPts) lines.push(`   - 思考：${dp}`)
  }
  for (const im of imgs) lines.push(`   - 问题配图：![${t}](${im})`)
  for (const sp of solPts) lines.push(`   - 方案：${sp}`)
  for (const rp of resultPts) lines.push(`   - 结果：${rp}`)
  for (const rim of rimgs) lines.push(`   - 结果配图：![${t}](${rim})`)
  return lines.join('\n')
}

export function renderNewBlock(rid, title, ts) {
  return [`## ${title || ts} · 第 ${rid} 轮`, `<!-- round:${rid} status:proposed time:${ts} -->`, ''].join('\n')
}

/** 向轮次块末尾（--- 之前）追加问题 */
export function appendToBlock(block, rid, issues, ts) {
  const seqs = blockIssues(block)
    .filter(([iid]) => iid.startsWith(`${rid}-`))
    .map(([iid]) => Number(iid.split('-')[1]))
  let seq = Math.max(0, ...seqs) + 1
  const addition = []
  for (const item of issues) {
    addition.push(renderIssue(rid, seq, item, ts), '')
    seq++
  }
  const insert = addition.join('\n') + '\n'
  const idx = block.lastIndexOf('\n---')
  if (idx === -1) return `${block.replace(/\n+$/, '')}\n${insert}---\n`
  return block.slice(0, idx) + '\n' + insert + block.slice(idx + 1)
}

/**
 * 原地重写单条问题的标题/描述/方案（保留状态、时间、来源、配图、lineage）。
 * @param {string} content - 整篇文档
 * @param {string} iid - 问题 id（如 "1-1"）
 * @param {{title?:string, desc?:string|string[], solution?:string|string[]}} patch
 * @returns {{content:string, changed:boolean}}
 */
export function rewriteIssue(content, iid, patch = {}) {
  const cur = parseRounds(content)
  const rid = Number(iid.split('-')[0])
  const round = cur.find(r => r.round === rid)
  const old = round?.issues.find(it => it.id === iid)
  if (!old) throw new Error(`找不到问题 ${iid}`)

  // 合并 patch 到原记录（未提供的字段保持原样）
  const merged = {
    title: patch.title != null ? String(patch.title) : old.title,
    desc: patch.desc != null ? patch.desc : old.desc,
    solution: patch.solution != null ? patch.solution : old.solution,
    result: patch.result != null ? patch.result : old.result,
    status: old.status, done: old.done, lineage: old.lineage,
    source: patch.source != null ? patch.source : old.source,
    images: old.images, resultImages: old.resultImages,
  }
  const seq = old.seq
  const rendered = renderIssue(rid, seq, merged, old.time || nowStr())

  // 在轮次块内定位该问题的原始文本段（从 "N. <!-- issue:iid" 起，到下一个 issue 锚点或 --- 前）
  const [header, blocks] = splitBlocks(content)
  const idx = blocks.findIndex(([r]) => r === rid)
  if (idx === -1) throw new Error(`找不到第 ${rid} 轮`)
  let block = blocks[idx][1]
  const anchor = block.indexOf(`<!-- issue:${iid} `)
  if (anchor === -1) throw new Error(`无法定位问题 ${iid} 的锚点`)

  // 段起点：回退到行首（含 "N. " 前缀）
  const lineStart = block.lastIndexOf('\n', anchor) + 1
  // 段终点：下一个 issue 锚点行首，或本轮末尾 --- 之前
  const nextAnchor = block.indexOf('<!-- issue:', anchor + 1)
  let end
  if (nextAnchor !== -1) {
    end = block.lastIndexOf('\n', nextAnchor) + 1
  } else {
    const dash = block.lastIndexOf('\n---')
    end = dash !== -1 ? dash + 1 : block.length
  }
  const newBlock = block.slice(0, lineStart) + rendered + '\n' + block.slice(end)
  blocks[idx] = [rid, newBlock]
  return { content: assemble(header, blocks), changed: true }
}

/**
 * 改写单条问题的状态锚点（供步进器上一步/下一步用）。
 * doneTs 为 '' 表示清空处理时间（回退到"已解决"之前）。
 * 保留创建时间与 lineage。
 */
export function rewriteIssueStatus(content, iid, newStatus, doneTs) {
  let changed = false
  const out = content.replace(
    /<!--\s*issue:(\d+-\d+)\s+status:(\w+)(?:\s+time:([\d\- :]+?))?(?:\s+done:([\d\- :]+?))?(?:\s+lineage:([\w-]+?))?\s*-->/g,
    (whole, id, old, created, _done, lineage) => {
      if (id !== iid) return whole
      if (old === newStatus && (_done || '') === (doneTs || '')) return whole
      changed = true
      const parts = [`issue:${id}`, `status:${newStatus}`]
      if (created) parts.push(`time:${created.trim()}`)
      if (doneTs) parts.push(`done:${doneTs}`)
      if (lineage) parts.push(`lineage:${lineage.trim()}`)
      return `<!-- ${parts.join(' ')} -->`
    },
  )
  return { content: out, changed }
}

export function assemble(header, blocks) {
  return header + blocks.map(([, b]) => b).join('')
}

/** 按问题状态重算轮次总览状态 */
export function refreshBlockStatuses(content) {
  const [header, blocks] = splitBlocks(content)
  const fixed = blocks.map(([rid, block]) => {
    const statuses = blockIssues(block).map(([, s]) => normStatus(s))
    const uniq = new Set(statuses)
    let st
    if (!statuses.length) st = 'proposed'
    else if (uniq.size === 1) st = statuses[0]
    else if ([...uniq].every(x => ['fixed', 'deployed', 'verified'].includes(x))) {
      st = uniq.has('fixed') ? 'fixed' : 'deployed'
    } else if ([...uniq].every(x => ['deployed', 'verified', 'flowed'].includes(x))) {
      st = uniq.has('flowed') ? 'flowed' : 'deployed'
    } else st = 'mixed'

    const out = block.replace(ROUND_RE, (_, r, _s, t) =>
      `<!-- round:${r} status:${st}${t ? ` time:${t.trim()}` : ''} -->`)
    return [rid, out]
  })
  return assemble(header, fixed)
}

/**
 * 解析文档为结构化数据，供 HTML 渲染与面板使用。
 * 同时解析每条记录的根 lineage（同一逻辑问题的流转记录共用）。
 */
export function parseRounds(content) {
  const [, blocks] = splitBlocks(content)
  const rounds = blocks.map(([rid, b]) => {
    const titleM = one(TITLE_RE, b)
    const title = titleM ? titleM[1].trim() : ''
    const ms = [...b.matchAll(ISSUE_RE)]
    const issues = ms.map((m, i) => {
      const iid = m[1]
      const seq = iid.includes('-') ? Number(iid.split('-')[1]) : i
      // 本条记录到下一个锚点之间的正文
      let seg = b.slice(m.index + m[0].length)
      const stop = one(ISSUE_RE, seg)
      if (stop) seg = seg.slice(0, stop.index)
      seg = seg.replace(ISSUE_RE, '')

      const lines = seg.split('\n').map(l => l.trim()).filter(l => l && l !== '---')
      let titleTxt = ''
      let inlineDesc = ''
      const solPts = []
      const thoughtPts = []
      const resultPts = []
      const imgs = []
      const rimgs = []
      let source = ''
      for (const ln of lines) {
        if (ln.startsWith('- 方案：') || ln.startsWith('- 方案（已失效）：')) {
          solPts.push(ln.split('：').slice(1).join('：').trim())
        } else if (ln.startsWith('- 思考：')) {
          thoughtPts.push(ln.split('：').slice(1).join('：').trim())
        } else if (ln.startsWith('- 结果配图：')) {
          const mm = /\(([^)]+)\)/.exec(ln)
          if (mm) rimgs.push(mm[1].trim())
        } else if (ln.startsWith('- 结果：')) {
          resultPts.push(ln.split('：').slice(1).join('：').trim())
        } else if (ln.startsWith('- 来源：')) {
          source = ln.split('：').slice(1).join('：').trim()
        } else if (ln.startsWith('- 问题配图：') || ln.startsWith('- 配图：')) {
          const mm = /\(([^)]+)\)/.exec(ln)
          if (mm) imgs.push(mm[1].trim())
        } else if (!titleTxt && ln.includes('**')) {
          const mm = /\*\*(.+?)\*\*/.exec(ln)
          titleTxt = mm ? mm[1].trim() : ln.replace(/^\d+[.\s]*/, '')
          inlineDesc = ln.split('**').slice(2).join('**').replace(/^[\s—-]+/, '').trim()
        } else if (!inlineDesc && ln.replace(/^\d+[.\s]*/, '').trim() !== titleTxt) {
          inlineDesc = ln.replace(/^\d+[.\s]*/, '').trim()
        }
      }
      const desc = thoughtPts.length ? thoughtPts : inlineDesc
      const solution = solPts.length >= 2 ? solPts : (solPts[0] || '')
      const result = resultPts.length >= 2 ? resultPts : (resultPts[0] || '')
      return {
        seq, id: iid, status: m[2],
        time: (m[3] || '').trim(), done: (m[4] || '').trim(),
        lineage: (m[5] || '').trim(),
        title: titleTxt || iid, desc, solution, result,
        image: imgs[0] || '', images: imgs, source,
        resultImage: rimgs[0] || '', resultImages: rimgs,
      }
    })
    return { round: rid, status: blockStatus(b), time: blockTime(b), title, issues }
  })
  return resolveLineages(rounds)
}

/** 追溯每条记录的根问题编号，供统计去重 */
export function resolveLineages(rounds) {
  const index = new Map()
  for (const r of rounds) for (const it of r.issues) index.set(it.id, it)
  const flowRe = /由第\s*\d+\s*轮\s*(\d+-\d+)\s*流转/

  const parentOf = it => {
    if (it.lineage) return it.lineage
    const m = flowRe.exec(it.source || '')
    return m ? m[1] : null
  }
  const memo = new Map()
  const rootOf = (iid, stack) => {
    if (memo.has(iid)) return memo.get(iid)
    if (stack.has(iid)) return iid
    const it = index.get(iid)
    if (!it) return iid
    const parent = parentOf(it)
    if (!parent || parent === iid) { memo.set(iid, iid); return iid }
    const root = rootOf(parent, new Set([...stack, iid]))
    memo.set(iid, root)
    return root
  }
  for (const r of rounds) for (const it of r.issues) it.lineage = rootOf(it.id, new Set())
  return rounds
}

export { DOC_NAME }
