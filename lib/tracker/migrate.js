/**
 * 旧版数据迁移：<workspace>/.dev-memory/ → .dev-issues/<scope>/ 第 1 轮。
 *
 * 旧结构：.state.json（去重键/计数/时间线）+ issues/<id>.md（问题卡片）。
 * 迁移策略：每个独立问题转成一条记录，出现次数写进描述，方案缺失时给占位。
 * 迁移后原目录保留不动，只在目标目录写一个 .migrated.json 记录来源。
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Tracker } from './tracker.js'

const LEGACY_DIR = '.dev-memory'

/** 读取旧版状态文件 */
function readLegacyState(root) {
  const file = join(root, '.state.json')
  if (!existsSync(file)) return null
  try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return null }
}

/** 从卡片 Markdown 里抽取标题、原因、方案 */
function parseCard(text) {
  const out = { title: '', cause: '', solution: '', tags: [] }
  const titleM = /^#\s+(.+)$/m.exec(text)
  if (titleM) out.title = titleM[1].trim()

  const section = name => {
    const re = new RegExp(`^##\\s*${name}\\s*\\n([\\s\\S]*?)(?=^##\\s|$)`, 'm')
    const m = re.exec(text)
    return m ? m[1].trim() : ''
  }
  out.cause = section('原因') || section('Cause')
  out.solution = section('方案') || section('Solution')
  return out
}

/**
 * 执行迁移。
 * @returns {{ok:boolean, skipped?:string, migrated?:number, round?:number}}
 */
export function migrateLegacy(projectDir, { scope = 'default' } = {}) {
  const legacyRoot = join(projectDir, LEGACY_DIR)
  if (!existsSync(legacyRoot)) return { ok: true, skipped: 'no-legacy-dir' }

  const tracker = new Tracker({ projectDir, scope })
  const marker = join(tracker.stateRoot, '.migrated.json')
  if (existsSync(marker)) return { ok: true, skipped: 'already-migrated' }

  const state = readLegacyState(legacyRoot)
  const items = state?.items ? Object.values(state.items) : []

  // 状态缺失时退回扫描卡片目录
  if (!items.length) {
    const cardDir = join(legacyRoot, 'issues')
    if (existsSync(cardDir)) {
      for (const f of readdirSync(cardDir).filter(x => x.endsWith('.md'))) {
        const card = parseCard(readFileSync(join(cardDir, f), 'utf8'))
        if (card.title) items.push({ title: card.title, ...card })
      }
    }
  }
  if (!items.length) return { ok: true, skipped: 'no-items' }

  // 转成问题记录；旧卡片没有状态概念，统一按「已解决」归档进历史轮次
  const issues = items.map(it => {
    const count = Number(it.count) || 1
    const desc = []
    if (it.cause) desc.push(it.cause)
    if (it.error) desc.push(`报错：${it.error}`)
    if (count > 1) desc.push(`历史出现 ${count} 次`)
    return {
      title: it.title || '（未命名问题）',
      desc: desc.length ? desc : '由旧版 .dev-memory 迁移',
      solution: it.solution || '（旧记录未保存方案）',
    }
  })

  tracker.init()
  const res = tracker.add(issues, { title: '旧版 dev-memory 数据迁移' })
  // 迁移数据视为已验证的历史记录
  const ids = issues.map((_, i) => i + 1)
  try {
    tracker.execute(res.round, ids)
    tracker.deploy(res.round)
    tracker.resolve(res.round, ids)
  } catch {
    // 状态推进失败不影响数据落地，保留 proposed 待人工处理
  }

  writeFileSync(marker, JSON.stringify({
    migratedAt: new Date().toISOString(),
    from: legacyRoot,
    count: issues.length,
    round: res.round,
  }, null, 2), 'utf8')

  return { ok: true, migrated: issues.length, round: res.round }
}
