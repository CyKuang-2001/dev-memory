/**
 * format.js — structured output formatting for AI responses.
 *
 * Provides the system-prompt section text that teaches the model a consistent
 * output shape, plus a pure `formatAnswer` helper used by the memory_format
 * tool and testable in isolation.
 */

export const OUTPUT_FORMAT_TEXT = [
  '## 输出结构约定 (dsh-dev-memory)',
  '',
  '在回答开发类问题时，尽量按以下结构组织输出（短问题可省略次要段落）：',
  '1. **结论**：第一句话给出直接答案或结果。',
  '2. **问题**：一句话描述要解决的现象或需求。',
  '3. **原因**：解释为什么会这样（根因/背景）。',
  '4. **方案**：给出可执行的步骤或代码。',
  '5. **验证**：说明如何确认问题已解决。',
  '6. **注意事项**：边界、风险、后续建议（可选）。',
  '',
  '排查失败或踩坑时，把关键结论用 memory_record 沉淀到开发记忆，便于后续 recall。',
].join('\n')

/**
 * Format a free-form answer into the canonical structure.
 * Pure function, no I/O — safe to unit test.
 */
export function formatAnswer(input = {}) {
  const conclusion = String(input.conclusion ?? '').trim()
  const problem = String(input.problem ?? '').trim()
  const cause = String(input.cause ?? '').trim()
  const solution = String(input.solution ?? '').trim()
  const verify = String(input.verify ?? '').trim()
  const notes = String(input.notes ?? '').trim()

  if (!conclusion && !problem && !solution) {
    return '未提供可排版的内容。请给出 conclusion / problem / solution 中至少一项。'
  }
  const sections = []
  if (conclusion) sections.push(`**结论**：${conclusion}`)
  if (problem) sections.push(`**问题**：${problem}`)
  if (cause) sections.push(`**原因**：${cause}`)
  if (solution) sections.push(`**方案**：\n${solution}`)
  if (verify) sections.push(`**验证**：${verify}`)
  if (notes) sections.push(`**注意事项**：${notes}`)
  return sections.join('\n\n')
}
