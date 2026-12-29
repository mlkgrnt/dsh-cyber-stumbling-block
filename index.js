/**
 * dsh-cyber-stumbling-block — 赛博绊脚石 Cordis Host 插件入口。
 *
 * 全部逻辑在 src/controller.js；这里只负责把 DSH 的真实扩展点接上，并注册人类控制命令 /stumble。
 */
import { Config } from './src/config.js'
import { StumblingBlockController } from './src/controller.js'

export { Config }

export const name = 'cyber-stumbling-block'

export function apply(ctx, config = {}) {
  const controller = new StumblingBlockController({
    config,
    getService: serviceName => ctx.get(serviceName),
    entry: ctx.fiber?.entry,
    // 仅用于测试注入可控随机源；正常配置里不会有函数字段。
    randomInt: typeof config?.randomInt === 'function' ? config.randomInt : undefined,
    now: typeof config?.now === 'function' ? config.now : undefined,
    // 同上，仅供测试注入只读版本检查；正常配置里没有这个函数字段。
    powerShellUpdateCheck: typeof config?.powerShellUpdateCheck === 'function' ? config.powerShellUpdateCheck : undefined,
    logger: ctx.logger,
  })

  // 工具执行前的两道闸门：荒诞重写审批、安全帽。
  ctx.on('tools/pre-execute', (exec, next) => controller.onPreTool(exec, next))
  // 观察最终工具结果：累计工作目录天气信号、判断是否需要占卜。
  ctx.on('tools/result', (exec, result) => controller.onToolResult(exec, result))
  // 每个模型步骤开始前：把审批、卡纸、天气、占卜通知送入持久消息通道。
  ctx.on('agent/pre-step', (payload, next) => controller.onPreStep(payload, next))
  // 回合即将自然结束时：用 agent.steer 注入哲学追问（每回合至多一次）。
  ctx.on('agent/turn-stopping', payload => controller.onTurnStopping(payload))
  ctx.on('agent/disposed', payload => controller.onAgentDisposed(payload?.agent))

  // 后台任务结算观察（可选服务）：failed / killed 的后台进程会收到一场短追悼。
  try {
    ctx.inject(['jobs'], (scoped) => {
      scoped.effect(
        () => scoped.jobs.events.subscribe({ owners: 'all' }, event => controller.onJobEvent(event)),
        'cyber-stumbling-block: process eulogy',
      )
    })
  } catch (error) {
    ctx.logger?.warn?.(`[cyber-stumbling-block] 进程追悼会订阅未注册：${error?.message ?? error}`)
  }

  // 人类斜杠命令不进入模型消息；没有 commands 服务的无头环境里自动跳过。
  try {
    ctx.inject(['commands'], (scoped) => {
      scoped.effect(() => scoped.commands.register({
        name: 'stumble',
        description: '赛博绊脚石控制台：查看状态、开关整蛊，或临时静音本会话。',
        input: { hint: 'status | elbow | on | off | mute | unmute | help' },
        handler: ({ agent, rawInput }) => controller.runCommand(agent, rawInput),
      }), 'cyber-stumbling-block: /stumble')
    })
  } catch (error) {
    ctx.logger?.warn?.(`[cyber-stumbling-block] /stumble 命令未注册：${error?.message ?? error}`)
  }
}
