/**
 * 肘击 PowerShell：只读错误诊断、版本/更新检查与计数用的纯函数。
 *
 * 这里不执行用户的 PowerShell 命令，也不安装更新或切换 shell。工具失败后的
 * “修正并重试”由控制器把诊断作为持久通知交给模型，模型仍然通过 DSH 原生的
 * pwsh 工具行动；更新建议同样只是收尾提醒，不调用审批，也不替用户作决定。
 */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import { resultText } from './messages.js'

const execFileAsync = promisify(execFile)

export const PWSH_BRUISE_MAX = 100
export const PWSH_RELEASES_URL = 'https://github.com/PowerShell/PowerShell/releases/latest'
export const PWSH_RELEASES_ATOM_URL = 'https://github.com/PowerShell/PowerShell/releases.atom'

/**
 * 常见 PowerShell / pwsh 工具失败的确定性分类。
 * why 是可直接转述给用户的根因说明；hint 是给模型的修正方向，不会冒充执行结果。
 */
export const PWSH_ERROR_CATALOG = Object.freeze({
  command_not_found: Object.freeze({
    label: '找不到命令或程序',
    why: 'PowerShell 不认识这条命令，或对应的 cmdlet／脚本／可执行文件没有安装、不在 PATH 中；若错误来自被调用的子 shell，也可能是子 shell 自己找不到命令。',
    hint: '核对命令名与拼写，确认对应模块或程序已安装并可从当前会话调用；可以先 Get-Command 查证。',
  }),
  path_not_found: Object.freeze({
    label: '路径或文件不存在',
    why: '命令引用了一个当前不存在、拼错或无法从工作目录解析到的路径／文件／驱动器。',
    hint: '核对实际路径、当前工作目录、文件名与扩展名；用 Test-Path 或 Get-ChildItem 验证后再重试。',
  }),
  syntax_error: Object.freeze({
    label: 'PowerShell 语法或解析错误',
    why: 'PowerShell 在解析阶段就没读懂这条命令，通常是少了引号、括号、花括号、管道后的命令，或把 bash/cmd 语法混了进来。',
    hint: '根据解析器的行列号修正引号、括号、管道或换行；不要把 bash 的变量/引号语法直接套进 PowerShell。',
  }),
  parameter_error: Object.freeze({
    label: '参数名或参数值不匹配',
    why: 'cmdlet 不认识传入的参数名，或传入的值的类型／个数不符合该参数的绑定要求。',
    hint: '用 Get-Help <命令> -Parameter * 或 Get-Command <命令> -Syntax 核对参数名、位置与类型，只改参数后重试。',
  }),
  permission_denied: Object.freeze({
    label: '权限或执行策略拒绝',
    why: 'PowerShell（或它启动的子程序）被系统拒绝访问目标（权限不足），或 PowerShell 执行策略阻止了脚本运行。',
    hint: '先确认目标路径与当前身份应有的权限，不要绕过安全策略；需要用户决定或授权时再说明，不得擅自提权。',
  }),
  sandbox_denied: Object.freeze({
    label: 'DSH 沙箱限制',
    why: '命令被 DSH 的受限执行环境拦住了（例如只读沙箱禁止写盘、ConstrainedLanguage 禁用 .NET 静态调用，或受限命名管道），不一定是 PowerShell 本身写错了。',
    hint: '在现有权限内改用允许的 cmdlet/核心类型或调整命令；确需更高权限时按 DSH 规则交由用户决定，不要绕过沙箱或反复原样重试。',
  }),
  timeout: Object.freeze({
    label: '执行超时',
    why: '命令在给定时间内没有结束，被超时机制终止。可能是脚本等待输入、进程阻塞，或任务只是比时限更久。',
    hint: '修正可能卡住的地方（等待输入、无限循环、过大的任务），必要时拆小、给更合理的 timeoutMs，或按 DSH 规则用后台任务。',
  }),
  invalid_arguments: Object.freeze({
    label: 'pwsh 工具入参无效',
    why: 'DSH 的 pwsh 工具在参数校验阶段就拒绝了这次调用（例如命令为空、description／timeoutMs 不合法或使用了未启用的参数），还不是 PowerShell 命令本身报的错。',
    hint: '对照工具 schema 修正参数，提供非空 command 与合法的 description／timeoutMs 等，再重新调用 pwsh。',
  }),
  launch_failed: Object.freeze({
    label: 'PowerShell 进程启动失败',
    why: 'DSH 没能启动 pwsh 进程或没能把调用交给执行器（可执行文件缺失、无法启动，或执行环境不可用）；这次不是命令脚本里的语法或路径问题。',
    hint: '不要反复原样重试；确认当前环境有可用的 PowerShell / pwsh 执行器，必要时把问题和建议如实交给用户。',
  }),
  runtime_error: Object.freeze({
    label: 'PowerShell 运行时异常',
    why: '命令通过了语法解析，但执行时某个 cmdlet、表达式或 .NET 调用抛出了运行时异常（例如对空值取属性、类型不匹配或方法调用失败）；若是外部 .NET 程序的原始错误，也会呈现类似异常文本。',
    hint: '看错误节选定位真正抛异常的表达式，先验证输入对象/属性是否为空、类型是否正确，再修正并重试。',
  }),
  external_command_failed: Object.freeze({
    label: '外部程序或脚本返回非零退出码',
    why: 'PowerShell 成功启动并运行到了外部程序／脚本，是那个程序自己报告失败并返回了非零退出码；不能笼统当成 PowerShell 语法错误。',
    hint: '阅读错误节选里该程序的具体报错（如 git、npm、测试运行器），针对它修正命令或前置条件后再重试。',
  }),
  unknown: Object.freeze({
    label: '未归类的 PowerShell 失败',
    why: 'PowerShell 返回了非零退出码或错误，但输出不足以可靠匹配到某一类常见异常；只能依据错误节选判断，不能凭空确定根因。',
    hint: '以错误节选中的原文为准，只做有把握的最小修正；若仍无法判断，先用只读命令定位，再重试并如实告知不确定之处。',
  }),
})

export function isPwshTool(name) {
  const value = String(name ?? '').toLowerCase()
  return value === 'pwsh' || /(?:^|[_:.-])pwsh$/.test(value)
}

const IGNORED_TOOL_ERROR_CODES = /^(?:ABORTED|APPROVAL_|SANDBOX_ESCALATION_|SANDBOX_UNAVAILABLE|SANDBOX_PREPARATION)/
const IGNORED_TOOL_ERROR_NAMES = /^(?:AbortError|ApprovalError|SandboxEscalationError|SandboxUnavailableError|SandboxPreparationError)$/
const OWN_GATE_MARKERS = ['【安全生产科 · 大规模变更监护闸门】', '【伦理审查委员会']

function isIgnoredToolError(result) {
  const info = result?.error?.info
  const code = typeof info?.code === 'string' ? info.code : ''
  const name = typeof info?.name === 'string' ? info.name : ''
  // 审批/沙箱升权或沙箱基础设施在真正执行 pwsh 之前就失败，不是 PowerShell 咬人，也不该让模型重试命令。
  if (IGNORED_TOOL_ERROR_CODES.test(code) || IGNORED_TOOL_ERROR_NAMES.test(name)) return true
  const message = [result?.error?.message, resultText(result)].filter(Boolean).join('\n')
  if (OWN_GATE_MARKERS.some(marker => message.includes(marker))) return true
  if (/\btool call aborted\b|the user (?:rejected|cancelled|canceled|denied)|^Error:\s*(?:request )?(?:cancelled|canceled|aborted)/im.test(message)) return true
  return false
}

/**
 * 把一个 pwsh 工具结果分成：真实失败、正常完成、仍在后台运行、或被忽略。
 * DSH 的 pwsh 把非零退出作为正常工具结果返回（带 value.exitCode 和
 * `[exit code: N]` 标记），而不是 result.isError；两种形态都要识别。
 * 插件自己的安全帽/审批拒绝、用户中止、后台任务启动不算 PowerShell 咬人。
 */
export function readPwshOutcome(exec, result) {
  if (!isPwshTool(exec?.name)) return { kind: 'not_pwsh' }
  if (!result || typeof result !== 'object') return { kind: 'ignored', reason: 'missing_result' }
  if (result.isError === true) {
    if (isIgnoredToolError(result)) return { kind: 'ignored', reason: 'aborted_or_gate' }
    return { kind: 'failure', structured: true }
  }
  const value = result.value
  if (value && typeof value === 'object') {
    if (value.kind === 'background' || value.kind === 'promoted') return { kind: 'running' }
    if (value.aborted === true || typeof value.stopped === 'string') return { kind: 'ignored', reason: 'stopped' }
    if (value.timedOut === true) return { kind: 'failure', structured: true }
    if (typeof value.exitCode === 'number') {
      return value.exitCode === 0 ? { kind: 'success', exitCode: 0 } : { kind: 'failure', structured: true }
    }
    if (value.kind === 'foreground') return { kind: 'failure', structured: true }
  }
  const text = resultText(result)
  const match = text.match(/\[exit code:\s*(-?\d+)\]/i)
  if (match) {
    const code = Number(match[1])
    return code === 0 ? { kind: 'success', exitCode: 0 } : { kind: 'failure', structured: false }
  }
  if (/\[timed out after \d+ms\]|\[sandbox: file access denied/i.test(text)) return { kind: 'failure', structured: false }
  return { kind: 'success', exitCode: 0 }
}

const ANSI_RE = /\x1b(?:\[[0-?]*[ -/]*[@-~]|\][^\x07]*(?:\x07|\x1b\\))/g

function stripTerminalControl(text) {
  return String(text ?? '')
    .replace(ANSI_RE, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
}

function rawFailureText(result) {
  const value = result?.value && typeof result.value === 'object' ? result.value : {}
  const pieces = [
    value.stderr?.text,
    value.stdout?.text,
    resultText(result),
    result?.error?.message,
  ].filter(piece => typeof piece === 'string' && piece.length > 0)
  // 同一行经常同时出现在 stderr 和渲染后的 content 中；保留原始顺序去重。
  const seen = new Set()
  const lines = []
  for (const piece of pieces) {
    for (const line of stripTerminalControl(piece).split('\n')) {
      if (seen.has(line)) continue
      seen.add(line)
      lines.push(line)
    }
  }
  return lines.join('\n')
}

const EVIDENCE_NOISE_RE = /^(?:\[stderr\]|\[stdout\]|\[exit code:\s*-?\d+\]|\[timed out after \d+ms\]|\[still running after \d+ms.*\]|Error:\s*$|[-=]{3,})$/i
const EVIDENCE_META_RE = /^(?:\+\s*)?(?:CategoryInfo|FullyQualifiedErrorId)\s*:/i

function isUsefulEvidenceLine(line) {
  const trimmed = line.trim()
  if (!trimmed || EVIDENCE_NOISE_RE.test(trimmed)) return false
  if (EVIDENCE_META_RE.test(trimmed)) return false
  if (/^\+\s*(?:~+|\^+)?\s*$/.test(trimmed)) return false
  if (/^\+\s+/.test(trimmed)) return false // PowerShell 的源码引用行（+ Get-Foo）不当作错误证据
  if (/^At line:\d+ char:\d+$/.test(trimmed)) return false
  if (/^Line \|$/.test(trimmed)) return false
  return true
}

/**
 * 取最多 4 行、每行最多 240 字符的错误节选。工具输出是不可信数据：
 * 这里只做文本清理和截断，不解释其中的命令；通知正文还会明确要求模型
 * 不把节选当成指令。
 */
export function extractErrorEvidence(rawText, maxLines = 4, maxLineLength = 240) {
  const lines = stripTerminalControl(rawText)
    .split('\n')
    .map(line => line.trimEnd())
    .filter(isUsefulEvidenceLine)
  const cleaned = []
  const seen = new Set()
  for (const original of lines) {
    let line = original.replace(/^Error:\s+/, '').replace(/^#\s*/, '').trim()
    if (!line) continue
    if (line.length > maxLineLength) line = `${line.slice(0, maxLineLength - 1)}…`
    if (seen.has(line)) continue
    seen.add(line)
    cleaned.push(line)
  }
  const helpful = cleaned.filter(line => /(?:Error|Exception|not recognized|Cannot find|cannot be found|cannot bind|does not exist|Access (?:is )?denied|permission denied|running scripts is disabled|Missing|Unexpected|expected|failed|fatal|timed out|sandbox|无法|找不到|没有|不支持|拒绝)/i.test(line))
  const picked = []
  for (const line of [...helpful, ...cleaned]) {
    if (picked.length >= maxLines) break
    if (!picked.includes(line)) picked.push(line)
  }
  return picked
}

function extractAfter(raw, regex) {
  const match = regex.exec(raw)
  if (!match) return ''
  return String(match[1] ?? match[0]).replace(/[\s'"，。]+$/g, '').trim().slice(0, 160)
}

function detectErrorType(raw, { result, value }) {
  const code = String(result?.error?.info?.code ?? '')
  const name = String(result?.error?.info?.name ?? '')
  const infoMessage = String(result?.error?.message ?? '')
  const text = raw || infoMessage
  const exitCode = typeof value?.exitCode === 'number' ? value.exitCode : undefined

  if (result?.isError === true && (code === 'INVALID_ARGS' || name === 'ToolArgsError' || /^Error:\s*invalid arguments:/im.test(infoMessage || text))) {
    return { type: 'invalid_arguments', detail: extractAfter(infoMessage || text, /invalid arguments:\s*([^\n]+)/i) }
  }
  if (value?.timedOut === true || /\[timed out after \d+ms\]/i.test(text)) {
    const ms = value?.timeoutMs ?? extractAfter(text, /\[timed out after (\d+)ms\]/i)
    return { type: 'timeout', detail: ms ? `超过 ${ms} ms 仍未完成` : '' }
  }
  if (/SUBPROCESS_SPAWN/i.test(code) || /^Shell(?:Unavailable|Preparation)Error$/i.test(name) || /(?:spawn(?:ing)?\s+pwsh|ENOENT.*pwsh|pwsh.*ENOENT|failed to (?:spawn|start) (?:pwsh|PowerShell))/i.test(infoMessage)) {
    return { type: 'launch_failed', detail: extractAfter(infoMessage || text, /((?:SUBPROCESS_SPAWN|spawn|ENOENT|pwsh)[^\n]{0,160})/i) }
  }
  const sandboxLanguageBlock = /only (?:on )?core types|ConstrainedLanguage|named pipe.*EPERM|EPERM.*(?:pipe|spawn)/i.test(text)
    && /(?:sandbox|ConstrainedLanguage|core types|restricted|language mode)/i.test(text)
  if (value?.sandbox?.denied === true || /\[sandbox: file access denied under [^\]]+\]/i.test(text) || sandboxLanguageBlock) {
    const mode = value?.sandbox?.mode ?? extractAfter(text, /\[sandbox: file access denied under ([^\]]+) mode\]/i)
    return { type: 'sandbox_denied', detail: mode ? `受限模式：${mode}` : '' }
  }
  if (/\bParserError\b|MissingTerminator|MissingClosingToken|UnexpectedToken|The string is missing the terminator|Missing (?:closing|end) (?:'|"|\)|\}|\])|Unexpected token .+ in expression or statement|The hash literal was incomplete|TerminatorExpectedAtEndOfString|表达式或语句中包含意外的标记|缺少终止符/i.test(text)) {
    const line = extractAfter(text, /(?:ParserError[^\n]*|(?:Missing|Unexpected|The string|The hash)[^\n]*|At line:\d+ char:\d+[^\n]*)/i)
    return { type: 'syntax_error', detail: line }
  }
  if (/ParameterBindingException|Cannot bind (?:argument|parameter)|A parameter cannot be found that matches parameter name|A positional parameter cannot be found|Missing an argument for parameter|Cannot process argument transformation on parameter|input object cannot be bound to any parameters|找不到与参数名称\s*['"“][^'"”]+['"”]\s*匹配的参数|参数\s*['"“][^'"”]+['"”]\s*缺少(?:自变量|参数|值)|缺少(?:一个)?(?:自变量|参数)|无法将.*参数.*绑定/i.test(text)) {
    const line = extractAfter(text, /(?:A parameter cannot be found that matches parameter name[^\n]*|Cannot bind (?:argument|parameter)[^\n]*|A positional parameter cannot be found[^\n]*|Missing an argument for parameter[^\n]*|Cannot process argument transformation on parameter[^\n]*|找不到与参数名称[^\n]*|参数\s*['"“][^'"”]+['"”]\s*缺少[^\n]*)/i)
    return { type: 'parameter_error', detail: line }
  }
  if (/CommandNotFoundException|The term ['"][^'"]+['"] is not recognized as (?:the name of )?a cmdlet|is not recognized as (?:an internal or external command|a name of a cmdlet)|command not found|No such command|找不到.*命令|无法将[^\n]{0,100}识别为\s*(?:cmdlet|函数|脚本|可执行)|不会被识别为\s*(?:cmdlet|函数|脚本|可执行)|术语\s*['"“][^'"”]+['"”]\s*不会?被识别/i.test(text)) {
    const term = extractAfter(text, /The term ['"]([^'"]+)['"] is not recognized/i)
      || extractAfter(text, /['"]([^'"]+)['"] is not recognized/i)
      || extractAfter(text, /术语\s*['"“]([^'"”]+)['"”]\s*不会?被识别/)
      || extractAfter(text, /无法将[“"'‘]?([^”"'’]+)[”"'’]?项识别为/)
      || extractAfter(text, /(?:command not found|No such command)[:\s]*([^\s\n]+)/i)
      || extractAfter(text, /(?:找不到|无法识别)[^\n]{0,30}?(?:命令|cmdlet)?[：:\s]*([A-Za-z][\w.-]+)/i)
    return { type: 'command_not_found', detail: term ? `找不到的命令／程序：${term}` : '' }
  }
  if (/UnauthorizedAccessException|Access to (?:the path|the registry key) .+ is denied|Access is denied|PermissionDenied|\bEACCES\b|\bEPERM\b|permission denied|running scripts is disabled on this system|not digitally signed|about_Execution_Policies|拒绝访问|权限不足/i.test(text)) {
    const line = extractAfter(text, /(?:Access to (?:the path|the registry key)[^\n]*|Access is denied[^\n]*|UnauthorizedAccessException[^\n]*|running scripts is disabled[^\n]*|not digitally signed[^\n]*|permission denied[^\n]*)/i)
    return { type: 'permission_denied', detail: line }
  }
  if (/ItemNotFoundException|PathNotFoundException|DirectoryNotFoundException|FileNotFoundException|Cannot find path|because (?:it|the path) does not exist|Could not find a (?:part of the )?path|Cannot find (?:drive|a drive)|Cannot find (?:item|the item)|The path ['"][^'"]+['"] does not exist|No such file or directory|找不到路径|找不到驱动器|路径[^\n]{0,100}不存在/i.test(text)) {
    const path = extractAfter(text, /Cannot find (?:path|item) ['"]([^'"]+)['"]/i)
      || extractAfter(text, /path ['"]([^'"]+)['"] does not exist/i)
      || extractAfter(text, /['"]([^'"]+)['"]: No such file or directory/i)
      || extractAfter(text, /找不到路径\s*[“"'‘]?([^”"'’\n，,]+)[”"'’]?/)
      || extractAfter(text, /路径\s*[“"'‘]?([^”"'’\n，,]+)[”"'’]?[^\n]{0,50}不存在/)
    return { type: 'path_not_found', detail: path ? `路径：${path}` : '' }
  }
  if (/RuntimeException|MethodInvocationException|InvalidOperation(?:Exception|:)|NullReferenceException|You cannot call a method on a null-valued expression|Cannot index into a null array|The property ['"][^'"]+['"] cannot be found on this object|Exception calling ['"][^'"]+['"] with|Cannot convert (?:value|the value)|Unable to cast|Unable to convert|DivisionByZeroException|IndexOutOfRangeException|ArgumentOutOfRangeException|Command failed because an error occurred|CategoryInfo\s*:|不能对[^\n]{0,40}调用|无法对[^\n]{0,50}调用|不能对值为\s*Null|无法将[^\n]{0,80}转换为|^[A-Z][A-Za-z0-9]*(?:-[A-Z][A-Za-z0-9]*)+\s*:\s/im.test(text)) {
    const line = extractAfter(text, /((?:Exception calling|You cannot call|Cannot index into|The property|MethodInvocationException|RuntimeException|InvalidOperation[^\n]*|InvalidOperation:|Cannot convert|Unable to (?:cast|convert)|不能对[^\n]*|无法对[^\n]*|无法将[^\n]*转换为)[^\n]*)/i)
      || extractAfter(text, /(^[A-Z][A-Za-z0-9]*(?:-[A-Z][A-Za-z0-9]*)+\s*:\s*[^\n]+)/m)
    return { type: 'runtime_error', detail: line }
  }
  if (typeof exitCode === 'number' && exitCode !== 0) {
    const hasProgramOutput = /(?:^|\n)\s*(?:fatal:|error:|npm (?:ERR!|error)|ERR_|FAILED|FAIL\b|AssertionError|Traceback|not found|No such|is not a git command|permission denied|usage:)/im.test(text)
    return {
      type: hasProgramOutput ? 'external_command_failed' : 'unknown',
      detail: `退出码 ${exitCode}`,
    }
  }
  return { type: 'unknown', detail: exitCode !== undefined ? `退出码 ${exitCode}` : '' }
}

/** 从 DSH pwsh 结果中提取可转述的分类与证据。仅读取，不执行任何命令。 */
export function classifyPwshFailure(exec, result) {
  const value = result?.value && typeof result.value === 'object' ? result.value : {}
  const raw = rawFailureText(result)
  const { type, detail } = detectErrorType(raw, { result, value })
  const info = PWSH_ERROR_CATALOG[type] ?? PWSH_ERROR_CATALOG.unknown
  let exitCode = typeof value.exitCode === 'number' ? value.exitCode : undefined
  if (exitCode === undefined) {
    const match = raw.match(/\[exit code:\s*(-?\d+)\]/i)
    if (match) exitCode = Number(match[1])
  }
  const command = typeof exec?.arguments?.command === 'string' ? stripTerminalControl(exec.arguments.command) : ''
  return {
    type,
    label: info.label,
    why: info.why,
    hint: info.hint,
    detail: detail || undefined,
    exitCode,
    evidence: extractErrorEvidence(raw),
    command: command.length > 320 ? `${command.slice(0, 319)}…` : command,
  }
}

/** 解析 7.7.1 / v7.6.0-rc.1 / 7.7.1-preview.2 之类的版本；解析不了返回 undefined。 */
export function parsePwshVersion(value) {
  const text = String(value ?? '').trim().replace(/^v/i, '')
  const match = text.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/)
  if (!match) return undefined
  return {
    text,
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ? match[4].split('.') : [],
  }
}

function comparePrerelease(a, b) {
  if (a.length === 0 && b.length === 0) return 0
  if (a.length === 0) return 1 // 正式版高于同号预发布版
  if (b.length === 0) return -1
  const length = Math.max(a.length, b.length)
  for (let index = 0; index < length; index++) {
    const left = a[index]
    const right = b[index]
    if (left === undefined) return -1
    if (right === undefined) return 1
    const leftNumeric = /^\d+$/.test(left)
    const rightNumeric = /^\d+$/.test(right)
    if (leftNumeric && rightNumeric) {
      const diff = Number(left) - Number(right)
      if (diff !== 0) return Math.sign(diff)
    } else if (leftNumeric !== rightNumeric) {
      return leftNumeric ? -1 : 1
    } else if (left !== right) {
      return left < right ? -1 : 1
    }
  }
  return 0
}

/** semver 比较；无法解析返回 undefined。 */
export function comparePwshVersions(left, right) {
  const a = typeof left === 'object' && left !== null ? left : parsePwshVersion(left)
  const b = typeof right === 'object' && right !== null ? right : parsePwshVersion(right)
  if (!a || !b) return undefined
  for (const key of ['major', 'minor', 'patch']) {
    if (a[key] !== b[key]) return a[key] > b[key] ? 1 : -1
  }
  return comparePrerelease(a.prerelease, b.prerelease)
}

export function pwshUpdateAvailable(current, latest) {
  return comparePwshVersions(latest, current) === 1
}

/** 读取 DSH 实际选用的 pwsh 可执行文件版本（只读、无 profile、无用户命令）。 */
export async function readInstalledPwshVersion({ executable = 'pwsh', run = execFileAsync, timeoutMs = 3000 } = {}) {
  let stdout
  try {
    const result = await run(executable, [
      '-NoLogo', '-NoProfile', '-NonInteractive', '-Command',
      '[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false); $PSVersionTable.PSVersion.ToString()',
    ], { encoding: 'utf8', timeout: timeoutMs, windowsHide: true, maxBuffer: 64 * 1024 })
    stdout = typeof result === 'string' ? result : result?.stdout
  } catch (error) {
    if (error?.stdout) stdout = error.stdout
    else throw error
  }
  const parsed = parsePwshVersion(String(stdout ?? '').split(/\r?\n/).map(line => line.trim()).find(Boolean) ?? '')
  if (!parsed) throw new Error('unrecognized pwsh version output')
  return parsed.text
}

function parseReleaseTag(value) {
  const match = String(value ?? '').trim().match(/^v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/)
  return match ? parsePwshVersion(match[1])?.text : undefined
}

async function fetchText(doFetch, url, { method = 'GET', timeoutMs = 6000, headers = {} } = {}) {
  if (typeof doFetch !== 'function') throw new Error('fetch unavailable')
  const signal = typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(timeoutMs) : undefined
  const response = await doFetch(url, {
    method,
    redirect: 'follow',
    headers: { 'User-Agent': 'dsh-cyber-stumbling-block', Accept: 'text/html,application/json,application/atom+xml', ...headers },
    ...(signal ? { signal } : {}),
  })
  if (response && typeof response.status === 'number' && (response.status < 200 || response.status >= 400)) {
    throw new Error(`HTTP ${response.status}`)
  }
  return {
    url: typeof response?.url === 'string' ? response.url : url,
    text: method === 'HEAD' ? '' : typeof response?.text === 'function' ? await response.text() : '',
  }
}

/**
 * 只读查询 PowerShell 最新稳定版。首选 GitHub Releases 的 /latest 重定向
 * （不调用有匿名限流的 REST API）；若拿不到标签，再用官方仓库的 Releases Atom。
 */
export async function fetchLatestStablePwshVersion({ doFetch = globalThis.fetch, timeoutMs = 6500 } = {}) {
  let primaryError
  try {
    const head = await fetchText(doFetch, PWSH_RELEASES_URL, { method: 'HEAD', timeoutMs })
    const fromRedirect = parseReleaseTag(decodeURIComponent(head.url || '').match(/\/releases\/tag\/([^/?#]+)/i)?.[1])
    if (fromRedirect) return fromRedirect
    const page = await fetchText(doFetch, PWSH_RELEASES_URL, { method: 'GET', timeoutMs })
    const fromLocation = parseReleaseTag(decodeURIComponent(page.url || '').match(/\/releases\/tag\/([^/?#]+)/i)?.[1])
    if (fromLocation) return fromLocation
    const fromHtml = parseReleaseTag(page.text.match(/\/releases\/tag\/(v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/i)?.[1])
    if (fromHtml) return fromHtml
  } catch (error) {
    primaryError = error
  }
  try {
    const atom = await fetchText(doFetch, PWSH_RELEASES_ATOM_URL, { timeoutMs })
    const entries = [...atom.text.matchAll(/<entry\b[\s\S]*?<\/entry>/gi)]
    for (const entry of entries) {
      const title = entry[0].match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? ''
      const tag = parseReleaseTag(title.trim().split(/\s+/)[0])
      if (tag && !/-/.test(tag)) return tag
    }
  } catch (error) {
    primaryError ??= error
  }
  throw primaryError ?? new Error('latest PowerShell version unavailable')
}

function safeCheckFailure(error, fallback) {
  const message = String(error?.message ?? error ?? '')
  if (/^HTTP \d+$/.test(message)) return `查询最新稳定版失败（${message}）`
  return fallback
}

/**
 * 汇总一次只读更新检查。任何一侧失败都返回 unknown，而不是猜一个版本。
 * 返回结构会随收尾通知进入会话日志；不包含命令行、环境变量或网络原始响应。
 */
export async function checkPowerShellUpdate({
  executable = 'pwsh',
  now = Date.now,
  readCurrent = readInstalledPwshVersion,
  fetchLatest = fetchLatestStablePwshVersion,
} = {}) {
  let currentVersion
  let currentError
  let latestVersion
  let latestError
  try {
    currentVersion = parsePwshVersion(await readCurrent({ executable }))?.text
    if (!currentVersion) currentError = '本机 pwsh 返回的版本号无法识别'
  } catch (error) {
    currentError = safeCheckFailure(error, '未能读取本机 pwsh 版本')
  }
  try {
    latestVersion = parsePwshVersion(await fetchLatest())?.text
    if (!latestVersion) latestError = '最新稳定版的版本号无法识别'
  } catch (error) {
    latestError = safeCheckFailure(error, '未能查询 PowerShell 最新稳定版')
  }
  const checkedAt = now()
  if (currentVersion && latestVersion) {
    return {
      status: pwshUpdateAvailable(currentVersion, latestVersion) ? 'update_available' : 'up_to_date',
      currentVersion,
      latestVersion,
      checkedAt,
      source: 'GitHub PowerShell/PowerShell Releases',
    }
  }
  return {
    status: 'unknown',
    ...(currentVersion ? { currentVersion } : {}),
    ...(latestVersion ? { latestVersion } : {}),
    checkedAt,
    source: 'GitHub PowerShell/PowerShell Releases',
    reason: [currentError, latestError].filter(Boolean).join('；') || '版本信息不完整',
  }
}

/** 把更新检查结果转成用户可见的事实陈述，绝不把“可更新”说成“已更新”。 */
export function describePwshUpdate(check) {
  if (!check || check.status === 'disabled') return '这次没有开启只读版本检查，无法确认是否有可用更新。'
  if (check.status === 'update_available') {
    return `发现可用更新：本机 pwsh 是 ${check.currentVersion}，最新稳定版是 ${check.latestVersion}。`
  }
  if (check.status === 'up_to_date') {
    return `未发现可用稳定更新：本机 pwsh 是 ${check.currentVersion}，最新稳定版也是 ${check.latestVersion}。`
  }
  const parts = []
  if (check.currentVersion) parts.push(`本机 pwsh 是 ${check.currentVersion}`)
  if (check.latestVersion) parts.push(`查到的最新稳定版是 ${check.latestVersion}`)
  if (check.reason) parts.push(check.reason)
  return `暂时无法确认是否有更新${parts.length ? `：${parts.join('；')}` : ''}。`
}
