/**
 * 轮次状态机：init / add / execute / deploy / next / flow / resolve / image / html。
 *
 * 五态严格推进，不可跳级：
 *   proposed --execute--> fixed --deploy--> deployed --用户验证--> verified / flowed
 * 核心约束：只有本轮已部署、且用户给出验证反馈，才能销项或流转（next）。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { dirname, extname, join, basename } from 'node:path'
import {
  DOC_NAME, ARCHIVE_NAME, CONFIG_NAME, IMAGE_DIR, STATE_DIR, DEFAULT_KEEP,
} from './constants.js'
import {
  assemble, appendToBlock, assertRoundDeployed, blockIssues, blockStatus, blockTime,
  nextRoundId, nowStr, normStatus, parseRounds, refreshBlockStatuses, renderHeader,
  renderIssue, renderNewBlock, resolveLineages, rewriteIssue, rewriteIssueStatus, safeScope, splitBlocks, asPoints,
} from './doc.js'

/** 解析状态目录：<project>/.dev-issues/<scope>/ */
export function resolveStateRoot(projectDir, scope) {
  return join(projectDir, STATE_DIR, safeScope(scope))
}

function docPath(root) { return join(root, DOC_NAME) }

function readDoc(root) {
  const p = docPath(root)
  if (!existsSync(p)) throw new Error(`文档不存在：${p}，请先执行 init`)
  return readFileSync(p, 'utf8')
}

function writeDoc(root, content) {
  mkdirSync(root, { recursive: true })
  writeFileSync(docPath(root), content, 'utf8')
}

function loadKeep(root) {
  const cfg = join(root, CONFIG_NAME)
  if (!existsSync(cfg)) return DEFAULT_KEEP
  try {
    return Number(JSON.parse(readFileSync(cfg, 'utf8')).keep) || DEFAULT_KEEP
  } catch { return DEFAULT_KEEP }
}

/** 校验每条问题都带方案——记录时必须同步给出修复方案 */
export function requireSolutions(items, label = '问题') {
  const bad = []
  items.forEach((x, i) => {
    const ok = asPoints(x.solution).length > 0
    if (!ok) bad.push(i + 1)
  })
  if (bad.length) {
    throw new Error(
      `${label}中第 ${bad.join(',')} 项缺少 solution（方案）。` +
      '记录问题时必须同步给出修复方案。',
    )
  }
}

/** 归档超出 keep 的最旧轮次，返回 [保留块, 归档数] */
function archiveOldRounds(root, blocks, keep) {
  if (blocks.length <= keep) return [blocks, 0]
  const keepBlocks = blocks.slice(0, keep)
  const oldBlocks = blocks.slice(keep)
  const path = join(root, ARCHIVE_NAME)
  mkdirSync(dirname(path), { recursive: true })
  let existing = existsSync(path) ? readFileSync(path, 'utf8') : ''
  if (!existing) {
    existing = '# 开发问题归档\n\n' +
      '> 由 dev-memory 自动归档。主文档 DEV_ISSUES.md ' +
      `仅保留最近 ${keep} 轮，以下为更早的历史记录。\n\n`
  }
  const prev = archivedCount(root)
  const total = prev + oldBlocks.length
  const cleaned = existing.replace(/<!--\s*archived-rounds:\d+\s*-->/g, '')
  writeFileSync(path, `<!-- archived-rounds:${total} -->\n${cleaned}` +
    oldBlocks.map(([, b]) => b).join(''), 'utf8')
  return [keepBlocks, oldBlocks.length]
}

function archivedCount(root) {
  const path = join(root, ARCHIVE_NAME)
  if (!existsSync(path)) return 0
  const m = /<!--\s*archived-rounds:(\d+)\s*-->/.exec(readFileSync(path, 'utf8'))
  return m ? Number(m[1]) : 0
}

/** 批量改问题状态，保留创建时间并写入处理时间 */
function setIssueStatus(content, ids, newStatus, doneTs) {
  const target = new Set(ids)
  let count = 0
  const out = content.replace(
    /<!--\s*issue:(\d+-\d+)\s+status:(\w+)(?:\s+time:([\d\- :]+?))?(?:\s+done:([\d\- :]+?))?(?:\s+lineage:([\w-]+?))?\s*-->/g,
    (whole, iid, old, created, _done, lineage) => {
      if (!target.has(iid) || old === newStatus) return whole
      count++
      const parts = [`issue:${iid}`, `status:${newStatus}`]
      if (created) parts.push(`time:${created.trim()}`)
      parts.push(`done:${doneTs}`)
      if (lineage) parts.push(`lineage:${lineage.trim()}`)
      return `<!-- ${parts.join(' ')} -->`
    },
  )
  return [out, count]
}

/** 从当前文档中按 id 取出一条问题记录，供流转复用 */
function findIssue(doc, iid) {
  const rid = Number(iid.split('-')[0])
  const round = parseRounds(doc).find(r => r.round === rid)
  return round?.issues.find(it => it.id === iid)
}

/** 由问题状态推导流转用的新记录 */
function buildFlowItem(old, override) {
  const o = override || {}
  return {
    title: o.title ?? old.title,
    desc: o.desc ?? old.desc,
    solution: o.solution ?? '（待补充新方案）',
    images: o.images ?? old.images,
    source: o.source ?? `由第 ${old.id.split('-')[0]} 轮 ${old.id} 流转（原方案：` +
      `${asPoints(old.solution).join('；') || '未记录'}）`,
    lineage: old.lineage || old.id,
  }
}

export class Tracker {
  constructor({ projectDir, scope }) {
    this.projectDir = projectDir
    this.scope = scope
    this.root = resolveStateRoot(projectDir, scope)
  }

  get stateRoot() { return this.root }

  /** 初始化文档（已存在则不动） */
  init() {
    mkdirSync(this.root, { recursive: true })
    const p = docPath(this.root)
    const created = !existsSync(p)
    if (created) writeDoc(this.root, renderHeader(loadKeep(this.root)))
    return { ok: true, path: p, created, scope: safeScope(this.scope), state_root: this.root }
  }

  /** 当前文档内容（自动初始化） */
  read() {
    if (!existsSync(docPath(this.root))) this.init()
    return readDoc(this.root)
  }

  /** 追加问题：默认追加到最新未部署轮次，没有则新建轮次置顶 */
  add(issues, { round, title } = {}) {
    if (!Array.isArray(issues) || !issues.length) throw new Error('issues 必须是非空数组')
    requireSolutions(issues, '待记录问题')

    const ts = nowStr()
    let [header, blocks] = splitBlocks(this.read())
    let target = null
    let rid = round

    if (round != null) {
      target = blocks.find(([r]) => r === round)?.[1] ?? null
      if (!target) throw new Error(`找不到第 ${round} 轮，无法追加`)
    } else {
      // 停在未部署的轮次里继续补充，否则开新轮
      const open = blocks.find(([, b]) => ['proposed', 'fixed'].includes(normStatus(blockStatus(b))))
      if (open) { rid = open[0]; target = open[1] }
    }

    let mode
    if (target) {
      const updated = appendToBlock(target, rid, issues, ts)
      blocks = blocks.map(([r, b]) => [r, r === rid ? updated : b])
      mode = 'append'
    } else {
      rid = nextRoundId(blocks)
      const text = appendToBlock(renderNewBlock(rid, title, ts), rid, issues, ts)
      blocks = [[rid, text], ...blocks]
      mode = 'new'
    }

    let content = refreshBlockStatuses(assemble(header, blocks))
    const keep = loadKeep(this.root)
    header = splitBlocks(content)[0].replace(/仅保留最近 \d+ 轮/, `仅保留最近 ${keep} 轮`)
    blocks = splitBlocks(content)[1]

    const [kept, archived] = archiveOldRounds(this.root, blocks, keep)
    writeDoc(this.root, assemble(header, kept))
    return { ok: true, round: rid, added: issues.length, mode, time: ts, archived, keep }
  }

  /** 列出轮次与问题状态 */
  list() {    const [, blocks] = splitBlocks(this.read())
    return blocks.map(([rid, b]) => ({
      round: rid,
      status: blockStatus(b),
      time: blockTime(b),
      issues: blockIssues(b).map(([id, status, time, done, lineage]) =>
        ({ id, status, time, done, lineage })),
    }))
  }

  /** 结构化数据（含 lineage 解析），供 HTML 与面板使用 */
  data() {
    return resolveLineages(parseRounds(this.read()))
  }

  /**
   * 手动编辑一条问题的标题/描述/方案。
   * @param {number} round - 轮次
   * @param {number} seq - 该轮内问题序号
   * @param {{title?:string, desc?:string|string[], solution?:string|string[]}} patch
   */
  update(round, seq, patch = {}) {
    const iid = `${round}-${String(seq).trim()}`
    const { content } = rewriteIssue(this.read(), iid, patch)
    writeDoc(this.root, refreshBlockStatuses(content))
    return { ok: true, round, seq, id: iid }
  }

  /**
   * 步进器：把单条问题在链内改到目标状态。
   * 允许状态：proposed / fixed / deployed / verified（不能直接设 flowed，流转走 next）。
   * 到 verified 写 done 时间；回退到 verified 之前清空 done。
   */
  setStatus(round, seq, target) {
    const CHAIN = ['proposed', 'fixed', 'deployed', 'verified']
    if (!CHAIN.includes(target)) {
      throw new Error(`不支持直接设状态 ${target}（流转请用流转按钮）`)
    }
    const iid = `${round}-${String(seq).trim()}`
    const it = findIssue(this.read(), iid)
    if (!it) throw new Error(`找不到问题 ${iid}`)
    if (normStatus(it.status) === 'flowed') {
      throw new Error(`问题 ${iid} 已流转到下一轮，不能再改状态`)
    }
    const ts = nowStr()
    const doneTs = target === 'verified' ? ts : ''
    let content
    let changed
    ;({ content, changed } = rewriteIssueStatus(this.read(), iid, target, doneTs))
    if (changed) writeDoc(this.root, refreshBlockStatuses(content))
    return { ok: true, round, seq, id: iid, status: target }
  }

  /** 流转单条「未解决」问题到下一轮（逐条流转，不影响同轮其他问题） */
  flowOne(round, seq) {
    const iid = `${round}-${String(seq).trim()}`
    const it = findIssue(this.read(), iid)
    if (!it) throw new Error(`找不到问题 ${iid}`)
    const st = normStatus(it.status)
    if (st === 'verified') throw new Error(`问题 ${iid} 已解决，无需流转`)
    if (st === 'flowed') throw new Error(`问题 ${iid} 已流转，无需重复流转`)

    const ts = nowStr()
    const flowItem = { ...buildFlowItem(it), status: 'proposed' }

    // 1) 源问题标记为 flowed
    let content = rewriteIssueStatus(this.read(), iid, 'flowed', ts).content

    // 2) 找承接轮次：最新一个「开放(proposed/fixed)且不是源轮」的轮次；没有则新建
    let blocks = splitBlocks(content)[1]
    let targetRid = blocks.find(([r, b]) =>
      r !== round && ['proposed', 'fixed'].includes(normStatus(blockStatus(b))))?.[0]
    if (targetRid == null) {
      targetRid = nextRoundId(blocks)
      const newBlock = appendToBlock(renderNewBlock(targetRid, '', ts), targetRid, [flowItem], ts)
      blocks = [[targetRid, newBlock], ...blocks]
    } else {
      blocks = blocks.map(([r, b]) => [r, r === targetRid ? appendToBlock(b, r, [flowItem], ts) : b])
    }

    const header = splitBlocks(content)[0]
    writeDoc(this.root, refreshBlockStatuses(assemble(header, blocks)))
    return { ok: true, round, seq, id: iid, next_round: targetRid }
  }

  /** proposed → fixed：代码已改完 */
  execute(round, seqs) {
    let content = this.read()
    const [, blocks] = splitBlocks(content)
    const block = blocks.find(([r]) => r === round)?.[1]
    if (!block) throw new Error(`找不到第 ${round} 轮`)

    const ids = seqs.map(n => `${round}-${String(n).trim()}`)
    const statusOf = new Map(blockIssues(block).map(([iid, st]) => [iid, normStatus(st)]))
    for (const iid of ids) {
      if (!statusOf.has(iid)) throw new Error(`第 ${round} 轮中找不到问题 ${iid}`)
    }
    const notReady = ids.filter(iid => statusOf.get(iid) !== 'proposed')
    if (notReady.length) {
      throw new Error(
        `以下问题不是「方案已出未执行」状态，不能 execute：${notReady.join(', ')}。`,
      )
    }
    const ts = nowStr()
    let count
    ;[content, count] = setIssueStatus(content, ids, 'fixed', ts)
    writeDoc(this.root, refreshBlockStatuses(content))
    return { ok: true, round, executed: count, ids, time: ts }
  }

  /** fixed → deployed：只处理已执行的，proposed 跳过并提示 */
  deploy(round) {
    let content = this.read()
    const [, blocks] = splitBlocks(content)
    const block = blocks.find(([r]) => r === round)?.[1]
    if (!block) throw new Error(`找不到第 ${round} 轮`)

    const all = blockIssues(block)
    const ids = all.filter(([, st]) => normStatus(st) === 'fixed').map(([iid]) => iid)
    const stillProposed = all.filter(([, st]) => normStatus(st) === 'proposed').map(([iid]) => iid)
    const ts = nowStr()
    let count
    ;[content, count] = setIssueStatus(content, ids, 'deployed', ts)
    content = content.replace(
      new RegExp(`<!--\\s*round:${round}\\s+status:\\w+(?:\\s+time:([\\d\\- :]+?))?\\s*-->`),
      (_, t) => `<!-- round:${round} status:deployed${t ? ` time:${t.trim()}` : ''} -->`,
    )
    writeDoc(this.root, content)
    return {
      ok: true, round, issues_marked: count, still_proposed: stillProposed,
      hint: stillProposed.length ? `仍有方案未执行的问题，请先 execute：${stillProposed.join(',')}` : '',
      time: ts,
    }
  }

  /** 主命令：本轮已部署且有反馈 → 销项 + 流转 + 开新轮 */
  next({ round, resolved = [], flowed = [], newIssues = [], appendIssues = [], title } = {}) {
    let content = this.read()
    const [, blocks] = splitBlocks(content)
    const target = round != null
      ? round
      : [...blocks].reverse().find(([, b]) => {
        const st = normStatus(blockStatus(b))
        return ['deployed', 'verified', 'flowed', 'mixed'].includes(st)
      })?.[0]

    if (target == null) throw new Error('没有可进入下一轮的轮次')
    const srcBlock = assertRoundDeployed(blocks, target, '进入下一轮')

    const resolvedIds = resolved.map(n => `${target}-${n}`)
    const flowedIds = flowed.map(n => `${target}-${n}`)
    const allIds = blockIssues(srcBlock).map(([iid]) => iid)
    const covered = new Set([...resolvedIds, ...flowedIds])
    const missing = allIds.filter(iid => !covered.has(iid))
    if (missing.length) {
      throw new Error(
        `第 ${target} 轮还有问题未给出验证反馈：${missing.join(', ')}。` +
        '请先确认这些问题的结果（已修复用 resolved，未修复用 flowed）。',
      )
    }

    const ts = nowStr()
    let count
    // 销项
    ;[content, count] = setIssueStatus(content, resolvedIds, 'verified', ts)
    // 流转：原记录标 flowed
    ;[content] = setIssueStatus(content, flowedIds, 'flowed', ts)

    // 组装新轮次的记录：流转来的 + 开发中新发现的
    const srcDoc = content
    const flowItems = flowedIds.map((iid, i) => {
      const old = findIssue(srcDoc, iid)
      if (!old) throw new Error(`无法读取问题 ${iid} 的内容，流转失败`)
      return buildFlowItem(old, newIssues[i])
    })
    const appendItems = appendIssues.map(x => ({ ...x, status: 'proposed' }))

    const nextId = nextRoundId(splitBlocks(content)[1])
    let newBlock = renderNewBlock(nextId, title, ts)
    const both = [
      ...flowItems.map(x => ({ ...x, status: 'proposed' })),
      ...appendItems,
    ]
    if (both.length) {
      requireSolutions(both, '流转/新问题')
      newBlock = appendToBlock(newBlock, nextId, both, ts)
    }
    let [, cur] = splitBlocks(content)
    cur = [[nextId, newBlock], ...cur]
    const keepHeader = splitBlocks(content)[0]
    writeDoc(this.root, refreshBlockStatuses(assemble(keepHeader, cur)))

    return {
      ok: true, round: target, next_round: nextId,
      resolved: resolvedIds, flowed: flowedIds,
      carried: flowItems.length, appended: appendItems.length, time: ts,
    }
  }

  /** 兼容：仅销项 */
  resolve(round, seqs) {
    let content = this.read()
    const ids = seqs.map(n => `${round}-${String(n).trim()}`)
    const ts = nowStr()
    let count
    ;[content, count] = setIssueStatus(content, ids, 'verified', ts)
    if (!count) throw new Error(`没有可销项的问题（检查轮次与编号）：${ids.join(',')}`)
    writeDoc(this.root, refreshBlockStatuses(content))
    return { ok: true, round, resolved: count, ids, time: ts }
  }

  /** 兼容：流转单个问题并建新轮 */
  flow(round, seqs, { newIssues = [], title } = {}) {
    return this.next({ round, resolved: [], flowed: seqs, newIssues, title })
  }

  /**
   * 进入下一轮：把本轮所有「未解决」问题流转到新轮次。
   * - 已解决(verified)保持不动；已流转(flowed)不重复流转
   * - 其余问题标记为 flowed，并在新轮次生成 proposed 承接副本
   * 不要求本轮已部署，面板「下一轮」按钮直接调用。
   */
  advance(round, { title } = {}) {
    let content = this.read()
    const [, blocks] = splitBlocks(content)
    const block = blocks.find(([r]) => r === round)?.[1]
    if (!block) throw new Error(`找不到第 ${round} 轮`)

    const ts = nowStr()
    // 未解决 = 非 verified 且非 flowed
    const flowIds = blockIssues(block)
      .filter(([, st]) => {
        const s = normStatus(st)
        return s !== 'verified' && s !== 'flowed'
      })
      .map(([iid]) => iid)

    // 标记流转
    let count = 0
    if (flowIds.length) {
      ;[content, count] = setIssueStatus(content, flowIds, 'flowed', ts)
    }

    // 承接副本
    const flowItems = flowIds.map(iid => {
      const old = findIssue(content, iid)
      if (!old) throw new Error(`无法读取问题 ${iid} 的内容，流转失败`)
      return buildFlowItem(old)
    })

    const nextId = nextRoundId(splitBlocks(content)[1])
    let newBlock = renderNewBlock(nextId, title, ts)
    if (flowItems.length) {
      newBlock = appendToBlock(newBlock, nextId, flowItems.map(x => ({ ...x, status: 'proposed' })), ts)
    }
    let [, cur] = splitBlocks(content)
    cur = [[nextId, newBlock], ...cur]
    const keepHeader = splitBlocks(content)[0]
    writeDoc(this.root, refreshBlockStatuses(assemble(keepHeader, cur)))

    return { ok: true, round, next_round: nextId, flowed: flowIds, carried: flowItems.length, time: ts }
  }

  /** 保存配图到 assets/dev-issues/ */
  image(source, name) {
    const dir = join(this.root, IMAGE_DIR)
    mkdirSync(dir, { recursive: true })
    const ext = extname(source) || '.png'
    const fileName = name ? (extname(name) ? name : `${name}${ext}`) : `${Date.now()}${ext}`
    const dest = join(dir, fileName)
    copyFileSync(source, dest)
    return { ok: true, path: `${IMAGE_DIR}/${fileName}`, abs: dest }
  }

  archivedCount() { return archivedCount(this.root) }
}

export { DOC_NAME, basename }
