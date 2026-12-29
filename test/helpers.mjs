/** 测试用的最小 Cordis 事件总线替身；不依赖真实 DSH 运行时。 */
import { apply } from '../index.js'

export class FakeCtx {
  constructor(services) {
    this.services = services
    this.listeners = new Map()
    this.disposers = []
    this.debugLogs = []
    this.warnLogs = []
    this.fiber = { entry: { id: 'cyber-stumbling-block', name: 'dsh-cyber-stumbling-block' } }
    this.logger = {
      debug: message => this.debugLogs.push(message),
      warn: message => this.warnLogs.push(message),
      info: () => {},
    }
  }

  on(name, listener) {
    if (!this.listeners.has(name)) this.listeners.set(name, [])
    this.listeners.get(name).push(listener)
    return () => {
      const list = this.listeners.get(name) ?? []
      const index = list.indexOf(listener)
      if (index >= 0) list.splice(index, 1)
    }
  }

  get(name) {
    return this.services[name]
  }

  inject(deps, callback) {
    if (deps.some(dependency => this.services[dependency] === undefined)) return
    const scoped = {
      ...this.services,
      get: name => this.get(name),
      effect: (fn) => {
        const dispose = fn()
        if (typeof dispose === 'function') this.disposers.push(dispose)
        return dispose
      },
    }
    callback(scoped)
  }

  async waterfall(name, payload, terminal) {
    const list = [...(this.listeners.get(name) ?? [])]
    let index = 0
    const next = async () => {
      if (index >= list.length) return terminal(payload)
      const listener = list[index++]
      return listener(payload, next)
    }
    return next()
  }

  emit(name, ...args) {
    for (const listener of [...(this.listeners.get(name) ?? [])]) listener(...args)
  }

  dispose() {
    for (const dispose of this.disposers.splice(0).reverse()) dispose()
    this.listeners.clear()
  }
}

export function createApp({ config = {}, services = {} } = {}) {
  const liveConfig = { ...config }
  const commands = []
  const allServices = {
    configEditor: {
      async edit(_entry, change) {
        Object.assign(liveConfig, change({ ...liveConfig }))
      },
    },
    commands: {
      register(definition) {
        commands.push(definition)
        return () => {
          const index = commands.indexOf(definition)
          if (index >= 0) commands.splice(index, 1)
        }
      },
    },
    ...services,
  }
  const ctx = new FakeCtx(allServices)
  apply(ctx, liveConfig)
  return { ctx, config: liveConfig, services: allServices, commands }
}

export function fakeAgent(id = 'agent-1', { header = {}, events = [] } = {}) {
  const steered = []
  const session = {
    id,
    header: { cwd: 'D:\\demo\\weather-station', ...header },
    ownEvents: () => events,
    requestContext: () => ({ contextWindow: 1000 }),
    events,
  }
  const agent = {
    id,
    session,
    steered,
    steer(message) {
      steered.push(message)
      events.push({ type: 'agent/inbox/spliced', data: { inserted: [message] } })
    },
  }
  return agent
}

let messageCounter = 0
export function userMessage(text, source = { kind: 'user' }) {
  return {
    id: `user-${++messageCounter}`,
    role: 'user',
    content: [{ type: 'text', text }],
    source,
  }
}

export function toolResult({ isError = false, text = 'ok', extra = {} } = {}) {
  return {
    isError,
    value: extra.value ?? { ok: !isError },
    content: [{ type: 'text', text }],
    ...isError ? { error: { message: text, ...(extra.info ? { info: extra.info } : {}) } } : {},
    ...extra.meta !== undefined ? { meta: extra.meta } : {},
  }
}

export async function preStep(app, agent, { turn = 1, step = 1, messages = [], decisionMessages } = {}) {
  return app.ctx.waterfall(
    'agent/pre-step',
    { agent, turn, step, messages, signal: new AbortController().signal, modelSelection: { provider: 'test', model: 'mock' } },
    async () => ({ kind: 'enter', messages: decisionMessages ?? [...messages] }),
  )
}

export async function preTool(app, agent, name, args, fallback = { kind: 'allow' }) {
  return app.ctx.waterfall(
    'tools/pre-execute',
    { name, agent, arguments: args, callId: `call-${name}`, signal: new AbortController().signal },
    async () => fallback,
  )
}

export function toolResultEvent(app, agent, name, args, result = toolResult()) {
  app.ctx.emit('tools/result', { name, agent, arguments: args }, result)
}

export function stopTurn(app, agent, turn) {
  app.ctx.emit('agent/turn-stopping', { agent, turn, signal: new AbortController().signal })
}

export async function stopTurnAsync(app, agent, turn) {
  const payload = { agent, turn, signal: new AbortController().signal }
  for (const listener of [...(app.ctx.listeners.get('agent/turn-stopping') ?? [])]) {
    await listener(payload)
  }
}

export function sequenceRandom(values, fallback = 0) {
  let index = 0
  return max => {
    const value = index < values.length ? values[index++] : fallback
    return Math.max(0, Math.min(max - 1, Math.trunc(value)))
  }
}

export function notices(decision) {
  return decision.messages.filter(message => message?.source?.kind === 'cyber-stumbling-block')
}
