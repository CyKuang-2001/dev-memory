/**
 * 常量与五态定义。状态顺序即流程顺序，不可跳级。
 */

export const DOC_NAME = 'DEV_ISSUES.md'
export const HTML_NAME = 'DEV_ISSUES.html'
export const ARCHIVE_NAME = 'archive/DEV_ISSUES_ARCHIVE.md'
export const CONFIG_NAME = '.dev-issues.json'
export const IMAGE_DIR = 'assets/dev-issues'
export const STATE_DIR = '.dev-issues'
export const DEFAULT_KEEP = 20
export const DEFAULT_SCOPE = 'default'

/** 五态：proposed → fixed → deployed → verified / flowed */
export const STATUS_ORDER = ['proposed', 'fixed', 'deployed', 'verified', 'flowed']

export const STATUS_LABEL = {
  proposed: '方案已出未执行',
  fixed: '方案已执行待部署',
  deployed: '已部署待验证',
  verified: '已解决',
  flowed: '流转下一轮',
  mixed: '进行中',
}

export const STATUS_ICON = {
  proposed: '📝',
  fixed: '⏳',
  deployed: '🚀',
  verified: '✅',
  flowed: '↪️',
  mixed: '🔄',
}

/** 旧状态归一：pending 视为 fixed，rework 视为 flowed */
export const LEGACY_STATUS = { pending: 'fixed', rework: 'flowed' }

/** 判定"未部署"的状态集合 */
export const UNDEPLOYED = ['proposed', 'fixed']
