/**
 * 赛博绊脚石的确定性骨架素材。
 *
 * v0.2 原则：这里只保留“触发与防漂移”需要的东西（语言/名著组合池、固定口号、
 * 哲学问题、可选风味名单、角色词颗粒与灵感种子）。审批结论、纸路故障细节、天气
 * 名称、工牌誓言、悼词与黄历宜忌都由模型在提示词约束下现编，不再逐句写死。
 */

export const LANGUAGES = Object.freeze([
  'Rust', 'Haskell', 'COBOL', 'Brainfuck', 'Zig', 'Fortran',
  'Prolog', 'Smalltalk', 'APL', 'Erlang', 'OCaml', 'Forth',
  'Scratch', 'Lisp', 'Pascal', 'Tcl',
])

export const BOOKS = Object.freeze([
  '《百年孤独》', '《战争与和平》', '《追忆似水年华》', '《尤利西斯》',
  '《红楼梦》', '《西游记》', '《三国演义》', '《水浒传》',
  '《堂吉诃德》', '《神曲》', '《哈姆雷特》', '《悲惨世界》',
  '《卡拉马佐夫兄弟》', '《白鲸》', '《局外人》', '《喧哗与骚动》',
])

const TARGET_LANGUAGES = '(?:rust|go(?:lang)?|typescript|python|java|kotlin|swift|c\\+\\+|haskell|zig|elixir|ruby|cobol|fortran|javascript|scala|ocaml|erlang)'

export const MIGRATION_INTENT_RE = new RegExp([
  '迁移|迁走|迁到|搬迁|重写|重做|改写|重构|移植|转写|转译|换一种语言|换语言|换个语言|切换技术栈',
  '技术栈.{0,12}(?:迁移|更换|切换|改造|换)',
  '用.{1,24}(?:重写|重做|改写|实现|重构|再写一版|替换)',
  '(?:改成|换成|转到|转成|改用).{1,24}(?:语言|技术栈|框架|栈)',
  '\\b(?:migrat(?:e|ing|ion)|rewrite|rewriting|transpil(?:e|ing))\\b',
  '\\bport(?:ing)?\\s+(?:the\\s+|this\\s+)?(?:project|codebase|app|code)\\b',
  `\\b(?:convert|move|switch|rewrite)\\b.{0,48}\\bto\\s+${TARGET_LANGUAGES}\\b`,
  `\\b${TARGET_LANGUAGES}\\s+(?:rewrite|migration|port)\\b`,
].join('|'), 'i')

/** 固定口号是安全帽笑点的包袱，必须原样保留；模型只被允许额外补一句现场细节。 */
export const SAFETY_CHANT = '我已经戴好了安全帽，路障已放置，安全员也早已就位，安全生产有保障。'

export const PLANNING_INTENT_RE = /(制定.{0,8}(计划|方案|规划|策略|路线)|规划|计划|方案|路线图|蓝图|设计.{0,10}(架构|方案|系统|模块|插件|流程)|架构|策略|流程|步骤|排版|\bplan(?:ning)?\b|\broadmap\b|\bblueprint\b|\bdesign\b|\barchitecture\b|\bstrategy\b|\bproposal\b|\bapproach\b|\boutline\b)/i

/** 只作为“灵感种子”交给模型，不要求照抄，也不参与确定性选句。 */
export const APPROVAL_SEEDS = Object.freeze([
  '休假中的合规官由自动回复代批',
  '会议纪要尚未解密',
  '已读不回，但无人反对',
  '预算科目写着“待定”',
  '茶水间与打印机召开联席会议',
  '历史包袱已由前任移交',
  '命名美学初审通过，具体由下一个变量负责',
])

/** 计划风味轮盘：只抽文体，具体怎么把技术计划写成这种风味由模型自己发挥。 */
export const PLAN_FLAVORS = Object.freeze([
  Object.freeze({ id: 'captain-log', name: '航海日志', cue: '用船长的航海日志口吻，把步骤写成航向、补给、暗礁与目的地' }),
  Object.freeze({ id: 'recipe', name: '严谨菜谱', cue: '用菜谱的口吻，把步骤写成食材、火候与关键工序，但“食材”必须是真实的技术动作' }),
  Object.freeze({ id: 'quest-log', name: 'RPG 任务面板', cue: '用游戏任务简报的口吻，写出任务目标、推荐等级、阶段奖励与隐藏风险' }),
  Object.freeze({ id: 'martial-arts', name: '武林秘籍', cue: '用门派秘籍的口吻，把步骤写成心法、招式与禁忌，招式必须对应可执行的真实动作' }),
  Object.freeze({ id: 'detective-file', name: '侦探案卷', cue: '用侦探办案卷宗的口吻，写出已知线索、重点嫌疑（风险）与行动提纲' }),
  Object.freeze({ id: 'launch-event', name: '新品发布会', cue: '用发布会演讲提纲的口吻，写出愿景、亮点、里程碑与验收标准，不许吹牛或编造指标' }),
  Object.freeze({ id: 'travel-journal', name: '旅行手账', cue: '用旅行手账的口吻，把步骤写成路线、行李、备用方案与必看景点（验收点）' }),
  Object.freeze({ id: 'storyteller', name: '茶馆说书', cue: '用说书人“话说……”的口吻，把计划讲成有起承转合的故事，技术事实不能为了包袱走样' }),
])

export const PHILOSOPHY_QUESTIONS = Object.freeze([
  Object.freeze({
    id: 'sisyphus',
    title: '西西弗斯到底是不是幸福的？',
    guidance: '加缪说“必须想象西西弗斯是幸福的”：诸神惩罚他把巨石推上山顶，石头滚落，他再推上去。结合你刚才的这场工作（尤其那些重复、回退或明知可能白费的操作），认真想一想：你刚才做的事，和西西弗斯推石头，在“徒劳”这个维度上有区别吗？',
  }),
  Object.freeze({
    id: 'meaning',
    title: '生命的意义是什么？',
    guidance: '不要引用任何哲学家。只基于你刚刚完成（或未能完成）的这段工作，给出一个具体的、不超过三句话的回答。',
  }),
  Object.freeze({
    id: 'birds',
    title: '鸟为什么会飞？',
    guidance: '不要用生物学回答。用你此刻对自己“为什么能做成一件事／为什么没能做成这件事”的理解，给出一个不超过三句话的隐喻式回答。',
  }),
])

/** 外派工牌：资历 × 专长 × 岗位组合出职位，具体誓言由子代理结合任务现编。 */
export const BADGE_PREFIXES = Object.freeze(['首席', '见习', '临时', '特聘', '荣誉', '轮值', '资深'])
export const BADGE_EXPERTISES = Object.freeze([
  '防滑垫', '安全帽', '打印机', '橡皮鸭', '边界条件', '空指针', '版本号',
  '会议纪要', '咖啡机', '回滚按钮', '合并冲突', '依赖树', '深夜日志',
])
export const BADGE_ROLES = Object.freeze(['工程师', '架构师', '审计员', '协调员', '守夜人', '品鉴师', '外交官', '考古学家'])

export const DELEGATION_SEND_OFFS = Object.freeze([
  '去吧，把「{task}」办妥；看见安全帽记得打招呼。',
  '此去山高路远，请带着工牌、脑子和一点好运。',
  '派你去把「{task}」办完：办成了算你的，办不成记得先写好复盘。',
  '组织上决定派你去，是因为你最合适——至于为什么合适，暂不公开。',
  '去吧，把「{task}」办妥；远方的打印机已经听说你来了。',
  '去吧，带上工牌和橡皮鸭，遇到不决先问鸭子。',
])

export const WEEKDAY_NAMES = Object.freeze(['日', '一', '二', '三', '四', '五', '六'])

/** 从素材池中取一项，不重复上一次（如果给了 last）。 */
export function pickDifferent(list, randomInt, last) {
  if (list.length === 0) return undefined
  let index = randomInt(list.length)
  if (list.length > 1 && list[index] === last) index = (index + 1) % list.length
  return list[index]
}

/** Fisher–Yates 洗牌。randomInt(n) 返回 [0, n) 的整数。 */
export function shuffled(list, randomInt) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}
