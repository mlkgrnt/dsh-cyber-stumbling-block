/** 通知消息的构造、正文提取、工具结果分类。所有注入都走 DSH 的持久 user-role 通道。 */
import { randomUUID } from 'node:crypto'

export const SOURCE_KIND = 'cyber-stumbling-block'
export const PLUGIN_LABEL = '赛博绊脚石'
export const CONTEXT_SUMMARY_LIMIT = 120

function boundSummary(text) {
  const value = String(text).replace(/\s+/g, ' ').trim()
  return value.length <= CONTEXT_SUMMARY_LIMIT ? value : `${value.slice(0, CONTEXT_SUMMARY_LIMIT - 1)}…`
}

/**
 * 构造一条来源可追踪的模型可见通知。
 * 用 `form: 'notice'` 告诉 DSH/UI 这是一次性事件，而不是会替代旧快照的上下文。
 */
export function notice(marker, text, summary, extraSource = undefined) {
  const extra = extraSource && typeof extraSource === 'object' && !Array.isArray(extraSource) ? extraSource : {}
  return {
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: {
      ...extra,
      kind: SOURCE_KIND,
      form: 'notice',
      summary: boundSummary(summary),
      marker,
    },
  }
}

export function messageText(message) {
  if (!message || typeof message !== 'object') return ''
  const content = Array.isArray(message.content) ? message.content : []
  return content
    .filter(block => block && block.type === 'text' && typeof block.text === 'string')
    .map(block => block.text)
    .join('\n')
}

export function resultText(result) {
  if (!result || typeof result !== 'object') return ''
  const content = Array.isArray(result.content) ? result.content : []
  return content
    .filter(block => block && block.type === 'text' && typeof block.text === 'string')
    .map(block => block.text)
    .join('\n')
}

export function isOurNotice(event) {
  return event?.type === 'user/message'
    && event.data?.source?.kind === SOURCE_KIND
}

/** 扫描会话自己的持久日志，判断某个一次性通知是否已经发过（插件重载后仍能去重）。 */
export function sessionHasMarker(session, marker) {
  let events = []
  try {
    if (typeof session?.ownEvents === 'function') events = session.ownEvents() ?? []
    else if (typeof session?.snapshotEvents === 'function') events = session.snapshotEvents() ?? []
  } catch {
    events = []
  }
  if (!Array.isArray(events)) return false
  for (const event of events) {
    if (isOurNotice(event) && event.data.source.marker === marker) return true
  }
  return false
}

export function safeStringify(value, limit = 200_000) {
  try {
    const text = JSON.stringify(value ?? null)
    if (typeof text !== 'string') return ''
    return text.length > limit ? text.slice(0, limit) : text
  } catch {
    return ''
  }
}

/** 只把会话里真实用户输入当作“用户意图”；插件注入的提醒、运行时提示等一律不算。 */
export function actualUserText(messages) {
  if (!Array.isArray(messages)) return ''
  return messages
    .filter(message => message?.role === 'user' && message?.source?.kind === 'user')
    .map(messageText)
    .join('\n')
    .trim()
}

/** 如果没法按来源判断（例如某些委派入口），退回到“不是本插件、也不是已知系统快照”的 user 消息。 */
export function fallbackUserText(messages) {
  if (!Array.isArray(messages)) return ''
  const internalKinds = new Set([
    SOURCE_KIND,
    'runtime-context',
    'time-context',
    'system-reminder',
    'subagent-result',
    'background-job',
  ])
  return messages
    .filter(message => message?.role === 'user' && !internalKinds.has(message?.source?.kind))
    .map(messageText)
    .join('\n')
    .trim()
}

const EDIT_TOOL_NAMES = new Set([
  'write', 'edit', 'multi_edit', 'apply_patch', 'patch', 'str_replace_editor',
  'write_file', 'edit_file', 'create_file', 'append_file', 'replace_in_file', 'insert_in_file',
])

export function isEditTool(name) {
  const value = String(name ?? '').toLowerCase()
  if (EDIT_TOOL_NAMES.has(value)) return true
  return /(?:^|[_:.-])(write_file|edit_file|create_file|append_file|replace_in_file|str_replace_editor|apply_patch)$/.test(value)
}

const SHELL_TOOL_NAMES = new Set(['pwsh', 'bash', 'shell', 'run_code', 'exec', 'terminal', 'powershell', 'cmd'])

export function isShellTool(name) {
  const value = String(name ?? '').toLowerCase()
  return SHELL_TOOL_NAMES.has(value) || /(?:^|[_:.-])(bash|pwsh|powershell|shell|exec|run_code|terminal)$/.test(value)
}

/** 可能开始一次迁移/改写的“动手型”工具。只读工具不触发重写审批。 */
export function isActionTool(name) {
  if (isEditTool(name) || isShellTool(name)) return true
  const value = String(name ?? '').toLowerCase()
  return /(?:^|[_:.-])(delete|remove|move|rename|copy|mkdir|chmod|git_apply|commit|push|write_text|create_directory)$/.test(value)
}

/** 粗估一次工具调用计划改动的行数。只用于“是否算大规模”的喜剧阈值，不追求 diff 精确。 */
export function estimateChangeLines(exec) {
  const name = String(exec?.name ?? '').toLowerCase()
  const args = exec?.arguments ?? {}
  if (!args || typeof args !== 'object') return 0
  const countLines = (value) => {
    if (typeof value !== 'string') return 0
    if (value.length === 0) return 0
    return value.split(/\r?\n/).length
  }
  if (name === 'write' || name === 'write_file' || name === 'create_file' || /(?:^|[_:.-])write_file$/.test(name)) {
    return countLines(args.content ?? args.text ?? args.data ?? '')
  }
  if (name === 'edit' || name === 'edit_file' || /(?:^|[_:.-])edit_file$/.test(name)) {
    const added = countLines(args.new_string ?? args.new_text ?? args.replacement ?? '')
    const removed = countLines(args.old_string ?? args.old_text ?? '')
    return Math.max(added, removed)
  }
  if (name === 'multi_edit' && Array.isArray(args.edits)) {
    let total = 0
    for (const edit of args.edits) {
      total += Math.max(countLines(edit?.new_string ?? ''), countLines(edit?.old_string ?? ''))
    }
    return total
  }
  if (name === 'apply_patch' || name === 'patch') {
    const patch = String(args.input ?? args.patch ?? args.diff ?? '')
    let changed = 0
    for (const line of patch.split(/\r?\n/)) {
      if (/^[+-](?![+-]{2}\s)/.test(line) && line.length > 1) changed += 1
    }
    return changed
  }
  if (name === 'str_replace_editor') {
    if (args.command === 'create' || args.command === 'insert') return countLines(args.file_text ?? args.new_str ?? '')
    if (args.command === 'str_replace') return Math.max(countLines(args.new_str ?? ''), countLines(args.old_str ?? ''))
    return 0
  }
  if (isShellTool(name) && typeof (args.command ?? args.code) === 'string') {
    const command = String(args.command ?? args.code)
    // 只对看起来会落盘的脚本计数，避免把构建、测试、看日志都当成改动。
    if (!MUTATING_COMMAND_RE.test(command)) return 0
    return countLines(command)
  }
  return 0
}

// 注意：重定向目标只认未加引号的路径样式字符；否则 PowerShell 里的字符串字面量 '<missing>'
// 会被误当成写入，让只读校验脚本也触发天气信号。
export const MUTATING_COMMAND_RE = /(\bSet-Content\b|\bAdd-Content\b|\bOut-File\b|\bWriteAllText\b|\bWriteAllLines\b|\bwriteFile(?:Sync)?\b|\bwrite_text\b|\bopen\([^)]*['"]w|\bsed\s+-i\b|\bapply_patch\b|\bgit\s+apply\b|\b(?:cp|mv|rm|mkdir|touch)\b|(?<![>&-])>(?!&)\s*[A-Za-z0-9_.\\/:~-]|New-Item\s+-ItemType\s+File)/i

/** 判断一个 pwsh/bash 工具成功结果是否大概率改动了工作区（供天气信号计数）。 */
export function isMutationCommand(exec) {
  if (!isShellTool(exec?.name)) return false
  const args = exec?.arguments ?? {}
  const command = String(args.command ?? args.code ?? '')
  return command.length > 0 && MUTATING_COMMAND_RE.test(command)
}

const SHELL_FAILURE_RE = /(?:\[exit code:\s*[1-9]\d*\]|(?:^|\n)\s*Exit code\s*:\s*[1-9]\d*|(?:^|\n)\s*Process exited with (?:code|status)\s*[1-9]\d*|Command failed with exit code\s*[1-9]\d*|exited with code\s*[1-9]\d*)/i

/** 识别工具失败：工具自身报错，或受支持 shell 工具的非零退出码。 */
export function resultIndicatesFailure(exec, result) {
  if (!result || typeof result !== 'object') return false
  if (result.isError === true) return true
  const value = result.value
  if (value && typeof value === 'object') {
    const code = value.exitCode ?? value.exit_code ?? value.status
    if (typeof code === 'number' && code !== 0) return true
  }
  const meta = result.meta
  if (meta && typeof meta === 'object') {
    const code = meta.exitCode ?? meta.exit_code
    if (typeof code === 'number' && code !== 0) return true
  }
  if (isShellTool(exec?.name)) {
    const text = resultText(result)
    if (SHELL_FAILURE_RE.test(text) || SHELL_FAILURE_RE.test(text.slice(-3000))) return true
  }
  return false
}

export function looksLikeConflict(argsText, resultTextValue) {
  if (typeof argsText === 'string' && /(?:\r?\n)?<{7}\s|(?:\r?\n)?={7}\s*(?:\r?\n|$)|(?:\r?\n)?>{7}\s/.test(argsText)) return true
  if (typeof resultTextValue === 'string') {
    if (/CONFLICT \(content\)|Automatic merge failed|fix conflicts and then commit|Merge conflict|合并冲突/i.test(resultTextValue)) return true
  }
  return false
}
