/**
 * 插件配置：全部字段都是 Schemastery volatile 字段，运行中读取 `.get()` 即拿到最新值。
 * 把表单标签写在 description 里，未显式配置时回落到 DEFAULT_CONFIG。
 */
import Schema from '@deepseek-ai/schemastery'

export const DEFAULT_CONFIG = Object.freeze({
  enabled: true,
  rewriteGate: true,
  safetyHelmet: true,
  helmetLines: 150,
  paperJam: true,
  paperJamThreshold: 0.78,
  workspaceWeather: true,
  approvalPipeline: true,
  divination: true,
  divinationAfterFailures: 1,
  philosophy: true,
  philosophyMinToolCalls: 1,
  ritualBudget: true,
  planFlavorWheel: true,
  inscription: true,
  delegationBadge: true,
  processEulogy: true,
  workstationAlmanac: true,
  powershellElbow: true,
  elbowUpdateCheck: true,
  elbowUpdateAfterFailures: 3,
  elbowBruisePerHit: 20,
  elbowBruiseRecovery: 10,
  excludeSessions: '',
})

export const Config = Schema.object({
  enabled: Schema.boolean()
    .default(DEFAULT_CONFIG.enabled)
    .description('总开关：关闭后所有绊脚石停止工作（已经注入历史的消息不会消失）。')
    .volatile(),
  rewriteGate: Schema.boolean()
    .default(DEFAULT_CONFIG.rewriteGate)
    .description('荒诞重写审批：当你要求迁移或用某种语言重写项目时，先问“您打算试试用 X 重写 Y 吗？”（固定包袱，原样保留）')
    .volatile(),
  safetyHelmet: Schema.boolean()
    .default(DEFAULT_CONFIG.safetyHelmet)
    .description('安全帽：越线前拦一次；模型必须原样说出固定口号，并可自由补一句贴合本次操作的安全细节。')
    .volatile(),
  helmetLines: Schema.number()
    .default(DEFAULT_CONFIG.helmetLines)
    .description('安全帽触发阈值：单轮累计计划改动行数（按写入/编辑工具入参粗估）。')
    .volatile(),
  paperJam: Schema.boolean()
    .default(DEFAULT_CONFIG.paperJam)
    .description('打印机卡纸：上下文压力越线时，让模型报“打印机卡纸了”，具体故障细节与错误码由它现编。')
    .volatile(),
  paperJamThreshold: Schema.number()
    .default(DEFAULT_CONFIG.paperJamThreshold)
    .description('卡纸阈值：上下文占用比例，0.01–1 之间（默认 0.78，即 78%）。')
    .volatile(),
  workspaceWeather: Schema.boolean()
    .default(DEFAULT_CONFIG.workspaceWeather)
    .description('工作目录天气：只给真实观测值（写入/错误/冲突次数），天气名称与播报由模型现编。')
    .volatile(),
  approvalPipeline: Schema.boolean()
    .default(DEFAULT_CONFIG.approvalPipeline)
    .description('空转审批（即兴版）：规划前由模型现编恰好三条冷面官僚审批，并原样说出固定收尾声明。')
    .volatile(),
  divination: Schema.boolean()
    .default(DEFAULT_CONFIG.divination)
    .description('遇阻占卜：工具调用失败后，随机用六爻或塔罗占卜，并据此给出行动建议。')
    .volatile(),
  divinationAfterFailures: Schema.number()
    .default(DEFAULT_CONFIG.divinationAfterFailures)
    .description('占卜触发阈值：同一轮内连续失败多少次工具调用后起卦（默认 1，每轮最多一次）。')
    .volatile(),
  philosophy: Schema.boolean()
    .default(DEFAULT_CONFIG.philosophy)
    .description('收尾哲学追问：完成有工具调用的任务后，让模型认真回答并追问一个哲学问题。')
    .volatile(),
  philosophyMinToolCalls: Schema.number()
    .default(DEFAULT_CONFIG.philosophyMinToolCalls)
    .description('哲学追问阈值：本轮至少完成多少次工具调用才触发（默认 1）。')
    .volatile(),
  ritualBudget: Schema.boolean()
    .default(DEFAULT_CONFIG.ritualBudget)
    .description('整蛊预算：每个回合最多一场主要演出（审批/风味轮盘、占卜、收尾题跋/哲学追问、外派工牌、追悼会互斥）；关闭后允许叠加。')
    .volatile(),
  planFlavorWheel: Schema.boolean()
    .default(DEFAULT_CONFIG.planFlavorWheel)
    .description('计划风味轮盘：规划意图时随机抽一种文体（航海日志/菜谱/RPG 任务等）重述计划，技术要求仍须准确完整；与空转审批共用开场预算并交替上场。')
    .volatile(),
  inscription: Schema.boolean()
    .default(DEFAULT_CONFIG.inscription)
    .description('竣工题跋：有工具调用的大规模改动成功收尾时，优先占用收尾预算，让模型基于真实施工数据现编 2–3 句碑铭/题跋。')
    .volatile(),
  delegationBadge: Schema.boolean()
    .default(DEFAULT_CONFIG.delegationBadge)
    .description('外派工牌：子代理第一次开工前获发随机荒诞职位、工号与送行词，必须自创一句贴合任务的报到誓言，再开始干活。')
    .volatile(),
  processEulogy: Schema.boolean()
    .default(DEFAULT_CONFIG.processEulogy)
    .description('进程追悼会：后台任务以 failed / killed 结束时，让模型基于真实存活时长、退出码或细节念一段不超过 2–3 句的悼词。')
    .volatile(),
  workstationAlmanac: Schema.boolean()
    .default(DEFAULT_CONFIG.workstationAlmanac)
    .description('工位黄历：每个顶层会话每天第一个回合开工前，基于本地日期、git 状态与项目文件等真实观测，由模型现编宜/忌与幸运彩蛋。')
    .volatile(),
  powershellElbow: Schema.boolean()
    .default(DEFAULT_CONFIG.powershellElbow)
    .description('肘击 PowerShell：pwsh 报错时按真实输出归类原因，让模型播报肘击次数与淤青值，并修正命令后重试；成功调用会播报“很乖”并减轻淤青。')
    .volatile(),
  elbowUpdateCheck: Schema.boolean()
    .default(DEFAULT_CONFIG.elbowUpdateCheck)
    .description('连续肘击不成功后做只读版本检查：查询本机 pwsh 与 GitHub 最新稳定版，仅在回合收尾建议用户可考虑更新或换用替代 shell；不更新、不切换、不发起审批。')
    .volatile(),
  elbowUpdateAfterFailures: Schema.number()
    .default(DEFAULT_CONFIG.elbowUpdateAfterFailures)
    .description('连续肘击阈值：连续多少次 pwsh 调用失败后触发一次只读版本检查与收尾建议；成功会清零连续计数、下次失败重新累计，但本轮已触发的建议仍会在本轮收尾告知。')
    .volatile(),
  elbowBruisePerHit: Schema.number()
    .default(DEFAULT_CONFIG.elbowBruisePerHit)
    .description('每次肘击给 PowerShell 增加的淤青值（可设 1–100，淤青值封顶 100）。')
    .volatile(),
  elbowBruiseRecovery: Schema.number()
    .default(DEFAULT_CONFIG.elbowBruiseRecovery)
    .description('pwsh 不报错时每次减少的淤青值（最低 0）。')
    .volatile(),
  excludeSessions: Schema.string()
    .default(DEFAULT_CONFIG.excludeSessions)
    .description('施工豁免名单：不参与整蛊的会话 id，用逗号、空格或换行分隔（留空 = 所有会话）。')
    .volatile(),
})

function readField(config, key) {
  let value
  try {
    value = config?.[key]
  } catch {
    value = undefined
  }
  if (value && typeof value === 'object' && typeof value.get === 'function') {
    try {
      value = value.get()
    } catch {
      value = undefined
    }
  }
  return value === undefined || value === null ? DEFAULT_CONFIG[key] : value
}

function boolField(config, key) {
  return readField(config, key) === true
}

function numberField(config, key, { min, max, integer = false } = {}) {
  let value = Number(readField(config, key))
  if (!Number.isFinite(value)) value = DEFAULT_CONFIG[key]
  if (min !== undefined && value < min) value = min
  if (max !== undefined && value > max) value = max
  if (integer) value = Math.round(value)
  return value
}

/** 把有效的 volatile 配置（或测试里的普通对象）读成冻结的普通对象。 */
export function readConfig(config) {
  const excludeSessions = String(readField(config, 'excludeSessions') ?? '')
    .split(/[\s,;]+/)
    .map(part => part.trim())
    .filter(Boolean)
  return Object.freeze({
    enabled: boolField(config, 'enabled'),
    rewriteGate: boolField(config, 'rewriteGate'),
    safetyHelmet: boolField(config, 'safetyHelmet'),
    helmetLines: numberField(config, 'helmetLines', { min: 1, max: 1_000_000, integer: true }),
    paperJam: boolField(config, 'paperJam'),
    paperJamThreshold: numberField(config, 'paperJamThreshold', { min: 0.01, max: 1 }),
    workspaceWeather: boolField(config, 'workspaceWeather'),
    approvalPipeline: boolField(config, 'approvalPipeline'),
    divination: boolField(config, 'divination'),
    divinationAfterFailures: numberField(config, 'divinationAfterFailures', { min: 1, max: 1000, integer: true }),
    philosophy: boolField(config, 'philosophy'),
    philosophyMinToolCalls: numberField(config, 'philosophyMinToolCalls', { min: 0, max: 100000, integer: true }),
    ritualBudget: boolField(config, 'ritualBudget'),
    planFlavorWheel: boolField(config, 'planFlavorWheel'),
    inscription: boolField(config, 'inscription'),
    delegationBadge: boolField(config, 'delegationBadge'),
    processEulogy: boolField(config, 'processEulogy'),
    workstationAlmanac: boolField(config, 'workstationAlmanac'),
    powershellElbow: boolField(config, 'powershellElbow'),
    elbowUpdateCheck: boolField(config, 'elbowUpdateCheck'),
    elbowUpdateAfterFailures: numberField(config, 'elbowUpdateAfterFailures', { min: 1, max: 1000, integer: true }),
    elbowBruisePerHit: numberField(config, 'elbowBruisePerHit', { min: 1, max: 100, integer: true }),
    elbowBruiseRecovery: numberField(config, 'elbowBruiseRecovery', { min: 1, max: 100, integer: true }),
    excludeSessions,
  })
}

export default Config
