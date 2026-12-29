/**
 * 赛博绊脚石 · Client 半边：
 * - 在「插件 → 赛博绊脚石 → 设置」里渲染真正的配置表单；
 * - 在会话里渲染「互殴备案」伤情卡：DSH 被咬、PowerShell 被肘击与淤青变化。
 *
 * 不导入任何 Harness Client 包；只向 plugins.bundle.config 槽注册一个 React 组件，
 * 通过配置表单服务读写当前 profile 的 volatile 字段（立即生效，无需重启）。
 */
window.__ModuleLoader__.load({
  id: 'dsh-cyber-stumbling-block',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState } = React

    const BUNDLE_KEY = 'dsh-cyber-stumbling-block'
    const NAMESPACE = 'cyber-stumbling-block'

    const DEFAULTS = {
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
    }

    const BOOLEAN_FIELDS = [
      { key: 'enabled', label: '总开关', hint: '关闭后所有绊脚石停止工作；已经注入历史的消息不会消失。', master: true },
      {
        key: 'rewriteGate', label: '荒诞重写审批',
        hint: '要求迁移技术栈或重写项目时，先拦住动手的工具调用，问一句“您打算试试用 X 重写 Y 吗？”。X 是随机编程语言，Y 是随机文学名著；包袱原样保留。',
      },
      {
        key: 'safetyHelmet', label: '安全帽',
        hint: '单轮计划改动量即将越线时先拦一下。模型必须原样说出固定安全口号，并可自由补一句贴合本次操作的现场安全细节，然后重试原调用。',
      },
      {
        key: 'paperJam', label: '打印机卡纸',
        hint: '上下文压力达到阈值时，让模型明确说出“打印机卡纸了”，但卡住的位置、面板现象或错误码由它现编。每个会话只报一次。',
      },
      {
        key: 'workspaceWeather', label: '工作目录天气',
        hint: '只注入真实的写入、失败与冲突次数，天气名称和播报由模型现编，且必须引用至少一个真实观测数字。',
      },
      {
        key: 'approvalPipeline', label: '空转审批',
        hint: '规划意图时，模型在回复开头现编恰好三条荒诞的官僚审批，再原样说出“审批流程已完成，现在可以开始。”。与计划风味轮盘共用开场预算并交替上场。',
      },
      {
        key: 'planFlavorWheel', label: '计划风味轮盘',
        hint: '规划意图时随机抽一种文体——航海日志、严谨菜谱、RPG 任务面板、武林秘籍等，把真实计划写成这种风味；技术步骤、依赖与验收标准必须完整准确。',
      },
      {
        key: 'divination', label: '遇阻占卜',
        hint: '工具调用失败后，随机用东方六爻或西方塔罗起一卦，并认真按卦象给出“继续 / 换方法 / 请示”的建议。每轮最多一次。',
      },
      {
        key: 'philosophy', label: '收尾哲学追问',
        hint: '有工具调用的任务收尾时，把模型拽回来回答并追问一个哲学问题：西西弗斯、生命的意义，或鸟为什么会飞。',
      },
      {
        key: 'inscription', label: '竣工题跋',
        hint: '本轮成功落地的估算改动达到大规模阈值时，优先占用收尾预算：让模型基于真实的编辑次数、文件数、行数与工具调用数，现编 2–3 句碑铭、题跋或展签。',
      },
      {
        key: 'delegationBadge', label: '外派工牌',
        hint: '子代理第一次开工前获发随机荒诞职位、工号和送行词；它必须先报出职位与工号，并自创一句贴合本次任务的上岗誓言，再开始干活。工牌不改变职责与权限。',
      },
      {
        key: 'processEulogy', label: '进程追悼会',
        hint: '后台任务以 failed 或 killed 结束时，模型要基于真实的进程 id、存活时长、退出码或终态说明，念一段不超过 2–3 句、可庄重可黑色幽默的悼词。',
      },
      {
        key: 'workstationAlmanac', label: '工位黄历',
        hint: '每个顶层会话每天第一个回合开工前，根据本地日期、git 状态与项目文件等真实观测，由模型现编一条含“宜”“忌”和幸运彩蛋的工位黄历。',
      },
      {
        key: 'powershellElbow', label: '肘击 PowerShell',
        hint: 'pwsh 报错时按真实输出归类原因，让模型解释为什么被 PowerShell 咬了一口，播报本次肘击、累计次数与淤青值，然后修正命令并重新调用 pwsh；pwsh 不报错时播报“这次很乖”并减轻淤青。失败重试不占整蛊预算，也不叠加通用占卜。',
      },
    ]

    const RHYTHM_FIELDS = [
      {
        key: 'ritualBudget', label: '整蛊预算',
        hint: '开启时每个回合最多安排一场主要演出：开场审批／风味轮盘、遇阻占卜、收尾题跋／哲学追问、外派工牌、进程追悼会彼此互斥。天气、卡纸、工位黄历等一句话旁白与安全闸门不占预算。关闭后允许同一回合叠加多种整蛊。',
      },
      {
        key: 'elbowUpdateCheck', label: '连续肘击后的只读更新检查',
        hint: '只有连续肘击达到阈值时，才会异步读取本机 pwsh 版本并访问 GitHub 公开页面查询最新稳定版；版本结论与“可考虑 Git Bash 等替代 shell”的建议只在回合收尾告知。插件不会安装更新、不会切换 shell，也不会为此发起审批；介意联网时可关闭（仍会肘击和计数）。',
      },
    ]

    const NUMBER_FIELDS = [
      {
        key: 'helmetLines', label: '安全帽 / 题跋阈值（行）', min: 1, max: 1000000, step: 1, integer: true,
        hint: '单轮累计计划改动行数达到该值时安全帽闸门介入；同轮成功落地的估算改动行数达到该值时，竣工题跋优先占用收尾预算。',
      },
      {
        key: 'paperJamThreshold', label: '卡纸阈值（上下文占比）', min: 0.01, max: 1, step: 0.01,
        hint: '0.78 即 78%。需要 tokenMeter 量出当前上下文压力；量不出来时安静跳过。',
      },
      {
        key: 'divinationAfterFailures', label: '占卜触发阈值（连续失败次数）', min: 1, max: 1000, step: 1, integer: true,
        hint: '同一轮内连续失败多少次工具调用后起卦；中途成功会打断计数。',
      },
      {
        key: 'philosophyMinToolCalls', label: '哲学追问阈值（工具调用次数）', min: 0, max: 100000, step: 1, integer: true,
        hint: '本轮至少完成多少次工具调用才追问；设为 0 会让纯聊天也触发。',
      },
      {
        key: 'elbowUpdateAfterFailures', label: '连续肘击阈值（连续失败次数）', min: 1, max: 1000, step: 1, integer: true,
        hint: '连续多少次 pwsh 调用失败后，触发只读更新检查与回合收尾建议（同一连续失败区间只触发一次）。中间只要有一次 pwsh 成功，连续计数就清零、之后的新失败重新累计；但本轮已经跨阈值触发的建议仍会在本轮收尾告知，不会因随后成功而丢失。',
      },
      {
        key: 'elbowBruisePerHit', label: '每次肘击增加的淤青值', min: 1, max: 100, step: 1, integer: true,
        hint: '每次 pwsh 调用报错给 PowerShell 增加的淤青值，此增量可设 1–100，淤青总值封顶 100。默认每次 +20。',
      },
      {
        key: 'elbowBruiseRecovery', label: '每次成功调用减少的淤青值', min: 1, max: 100, step: 1, integer: true,
        hint: '淤青值大于 0 时，每次 pwsh 不报错成功完成都会播报“这次很乖”并降低淤青，最低为 0。默认每次 −10。',
      },
    ]

    const CSS = `
.csb-root { display:flex; flex-direction:column; gap:16px; color:var(--dsw-alias-label-primary); font:inherit; font-size:13px; line-height:1.55; max-width:980px; padding:4px 0 8px; }
.csb-lead { color:var(--dsw-alias-label-secondary); margin:0; }
.csb-lead code, .csb-hint code { font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; font-size:12px; }
.csb-heading { display:flex; align-items:baseline; justify-content:space-between; gap:12px; margin:6px 0 0; }
.csb-heading h3 { margin:0; font-size:14px; font-weight:600; color:var(--dsw-alias-label-primary); }
.csb-heading span { font-size:12px; color:var(--dsw-alias-label-secondary); }
.csb-panel { border:1px solid var(--dsw-alias-border-l1); border-radius:12px; background:var(--dsw-alias-bg-layer-1); overflow:hidden; }
.csb-row { display:flex; align-items:flex-start; justify-content:space-between; gap:24px; padding:14px 16px; }
.csb-row + .csb-row { border-top:1px solid var(--dsw-alias-border-l1); }
.csb-row-master { background:var(--dsw-alias-bg-layer-2); }
.csb-row-text { min-width:0; display:flex; flex-direction:column; gap:3px; }
.csb-title { font-weight:600; color:var(--dsw-alias-label-primary); }
.csb-master .csb-title { font-size:14px; }
.csb-hint { color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.6; }
.csb-switch { flex:0 0 auto; position:relative; width:38px; height:22px; padding:0; margin-top:1px; border-radius:999px; border:1px solid var(--dsw-alias-label-secondary); background:var(--dsw-alias-bg-layer-2); cursor:pointer; transition:background .16s ease, border-color .16s ease; }
.csb-switch[aria-checked="true"] { background:var(--dsw-alias-brand-primary); border-color:var(--dsw-alias-brand-primary); }
.csb-switch:disabled { cursor:default; opacity:.55; }
.csb-switch:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.csb-thumb { position:absolute; top:2px; left:2px; width:16px; height:16px; border-radius:50%; background:var(--dsw-alias-switch-thumb, var(--dsw-alias-bg-base)); box-shadow:0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 20%, transparent); transition:transform .16s ease; }
.csb-switch[aria-checked="true"] .csb-thumb { transform:translateX(16px); }
.csb-switch[aria-checked="false"] .csb-thumb { background:var(--dsw-alias-label-secondary); }
.csb-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%, 260px),1fr)); gap:14px 18px; padding:16px; }
.csb-field { display:flex; flex-direction:column; gap:4px; min-width:0; }
.csb-field-wide { grid-column:1 / -1; }
.csb-label { font-weight:600; }
.csb-input { width:100%; box-sizing:border-box; font:inherit; font-size:13px; color:var(--dsw-alias-label-primary); background:var(--dsw-alias-bg-base); border:1px solid var(--dsw-alias-border-l2); border-radius:8px; padding:7px 10px; outline:none; transition:border-color .16s ease, box-shadow .16s ease; }
.csb-input:focus { border-color:var(--dsw-alias-brand-primary); box-shadow:0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent); }
.csb-input:disabled { opacity:.6; }
textarea.csb-input { resize:vertical; min-height:58px; font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; font-size:12px; }
.csb-toolbar { display:flex; flex-direction:column; gap:8px; padding:8px 0 10px; border-bottom:1px solid var(--dsw-alias-border-l1); }
.csb-actions-bottom { display:flex; flex-direction:column; gap:8px; border-top:1px solid var(--dsw-alias-border-l1); padding-top:10px; }
.csb-actions { display:flex; align-items:center; flex-wrap:wrap; gap:10px; padding-top:2px; }
.csb-btn { font:inherit; font-size:13px; font-weight:500; border-radius:8px; padding:6px 14px; cursor:pointer; border:1px solid var(--dsw-alias-border-l2); background:transparent; color:var(--dsw-alias-label-primary); }
.csb-btn:hover:not(:disabled) { background:var(--dsw-alias-bg-layer-2); }
.csb-btn-primary { background:var(--dsw-alias-brand-primary); border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-bg-base); }
.csb-btn-primary:hover:not(:disabled) { background:var(--dsw-alias-brand-primary); opacity:.88; }
.csb-btn:disabled { opacity:.45; cursor:default; }
.csb-btn:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.csb-status { font-size:12px; color:var(--dsw-alias-label-primary); }
.csb-status:empty { display:none; }
.csb-pill { padding:2px 9px; border:1px solid var(--dsw-alias-border-l2); border-left:3px solid var(--dsw-alias-border-l2); border-radius:999px; background:var(--dsw-alias-bg-layer-1); }
.csb-pill[data-tone="warn"] { border-left-color:var(--dsw-alias-state-warn-primary); }
.csb-notice { padding:7px 10px; border:1px solid var(--dsw-alias-border-l1); border-left:3px solid var(--dsw-alias-border-l2); border-radius:8px; background:var(--dsw-alias-bg-layer-1); }
.csb-notice[data-tone="ok"] { border-left-color:var(--dsw-alias-state-success-primary); }
.csb-notice[data-tone="warn"] { border-left-color:var(--dsw-alias-state-warn-primary); }
.csb-notice[data-tone="error"] { border-left-color:var(--dsw-alias-state-error-primary); }
.csb-confirm { display:flex; flex-wrap:wrap; align-items:center; gap:10px 14px; padding:10px 12px; border:1px solid var(--dsw-alias-border-l2); border-left:3px solid var(--dsw-alias-state-warn-primary); border-radius:10px; background:var(--dsw-alias-bg-layer-1); }
.csb-confirm-text { flex:1 1 320px; color:var(--dsw-alias-label-primary); font-size:12px; line-height:1.6; }
.csb-confirm-actions { display:flex; gap:8px; }
.csb-btn-danger { border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-label-primary); }
.csb-empty { color:var(--dsw-alias-label-secondary); font-size:13px; padding:8px 0; }
`

    function Switch({ checked, onChange, disabled, label }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        className: 'csb-switch',
        'aria-checked': checked === true,
        'aria-label': label,
        disabled: disabled === true,
        onClick: () => { if (disabled !== true) onChange(!checked) },
      }, h('span', { className: 'csb-thumb', 'aria-hidden': true }))
    }

    function normalizeSaved(raw) {
      const merged = { ...DEFAULTS }
      if (raw && typeof raw === 'object') {
        for (const key of Object.keys(DEFAULTS)) {
          if (raw[key] !== undefined && raw[key] !== null) merged[key] = raw[key]
        }
      }
      for (const field of NUMBER_FIELDS) merged[field.key] = Number(merged[field.key])
      merged.excludeSessions = String(merged.excludeSessions ?? '')
      return merged
    }

    function ConfigPanel(props) {
      const form = props.form
      const [snap, setSnap] = useState(undefined)
      const [draft, setDraft] = useState(null)
      const [pending, setPending] = useState(null)
      const [confirmReset, setConfirmReset] = useState(false)
      const [notice, setNotice] = useState(null)

      useEffect(() => {
        if (form === undefined || form === null || typeof form.subscribe !== 'function') return undefined
        const sync = () => {
          let next
          try { next = form.getSnapshot() } catch { return }
          setSnap(next)
          setDraft(prev => prev === null ? normalizeSaved(next?.value) : prev)
        }
        sync()
        return form.subscribe(sync)
      }, [form])

      if (form === undefined || form === null) {
        return h('div', { className: 'csb-root' }, h('style', null, CSS),
          h('div', { className: 'csb-empty' }, '当前环境没有提供配置表单服务；仍可在聊天里使用 /stumble status、on、off、mute、unmute。'))
      }
      if (snap === undefined || snap.status === 'loading') {
        return h('div', { className: 'csb-root' }, h('style', null, CSS),
          h('div', { className: 'csb-empty' }, '正在读取赛博绊脚石配置…'))
      }
      if (snap.status === 'unavailable') {
        return h('div', { className: 'csb-root' }, h('style', null, CSS),
          h('div', { className: 'csb-empty' }, '这个 profile 没有暴露赛博绊脚石的配置命名空间。'))
      }

      const saved = normalizeSaved(snap.value)
      const value = draft ?? saved
      const dirty = JSON.stringify(saved) !== JSON.stringify(value)
      const readOnly = snap.writable === false
      const busy = pending !== null
      const disabled = readOnly || busy
      const enabledCount = BOOLEAN_FIELDS.slice(1).filter(field => value[field.key] === true).length
      const editableFields = [...BOOLEAN_FIELDS, ...RHYTHM_FIELDS, ...NUMBER_FIELDS, { key: 'excludeSessions', label: '施工豁免名单' }]
      const setField = (key, next) => {
        setNotice(null)
        setConfirmReset(false)
        setDraft({ ...value, [key]: next })
      }
      const readFreshSnapshot = () => {
        try { return form.getSnapshot() } catch { return undefined }
      }

      const save = async () => {
        if (busy) return
        setConfirmReset(false)
        setNotice(null)
        for (const field of NUMBER_FIELDS) {
          const raw = value[field.key]
          const num = Number(raw)
          if (raw === '' || !Number.isFinite(num) || num < field.min || num > field.max || (field.integer === true && !Number.isInteger(num))) {
            setNotice({
              tone: 'error',
              text: field.integer === true
                ? `“${field.label}”需要是 ${field.min} 到 ${field.max} 之间的整数。`
                : `“${field.label}”需要在 ${field.min} 到 ${field.max} 之间。`,
            })
            return
          }
        }
        setPending('save')
        try {
          const changed = editableFields
            .filter(field => JSON.stringify(saved[field.key]) !== JSON.stringify(value[field.key]))
          const results = await Promise.allSettled(changed.map(field => form.set(field.key, value[field.key])))
          const failed = []
          for (let index = 0; index < changed.length; index++) {
            const result = results[index]
            if (result.status !== 'fulfilled' || result.value !== true) {
              failed.push({
                field: changed[index],
                reason: result.status === 'rejected'
                  ? (result.reason instanceof Error ? result.reason.message : String(result.reason))
                  : 'Host 返回未保存',
              })
            }
          }
          const fresh = readFreshSnapshot()
          if (fresh !== undefined) setSnap(fresh)
          if (failed.length === 0) {
            setDraft(null)
            setNotice({ tone: 'ok', text: '已保存并立即生效，无需重启。已有会话中已经注入的消息会保留。' })
          } else {
            // 只保留失败字段的草稿，成功字段以 Host 重新读回的权威快照为准。
            const base = fresh !== undefined ? normalizeSaved(fresh.value) : saved
            const leftover = { ...base }
            for (const item of failed) leftover[item.field.key] = value[item.field.key]
            setDraft(leftover)
            setNotice({
              tone: 'error',
              text: `以下字段保存失败：${failed.map(item => `${item.field.label}（${item.reason}）`).join('；')}。其余改动已保存，请修正后重试失败项。`,
            })
          }
        } catch (error) {
          setNotice({ tone: 'error', text: `保存失败：${error instanceof Error ? error.message : String(error)}` })
        } finally {
          setPending(null)
        }
      }

      const requestReset = () => {
        if (busy) return
        setNotice(null)
        if (typeof form.unset !== 'function') {
          setNotice({ tone: 'error', text: '当前配置表单不支持恢复默认，请手动修改或使用 /stumble on / off。' })
          return
        }
        setConfirmReset(true)
      }

      const reset = async () => {
        if (busy) return
        if (typeof form.unset !== 'function') {
          setNotice({ tone: 'error', text: '当前配置表单不支持恢复默认，请手动修改或使用 /stumble on / off。' })
          return
        }
        setPending('reset')
        setConfirmReset(false)
        setNotice(null)
        try {
          const results = await Promise.allSettled(editableFields.map(field => form.unset(field.key)))
          const failed = []
          for (let index = 0; index < editableFields.length; index++) {
            const result = results[index]
            if (result.status === 'rejected' || result.value === false) {
              failed.push(editableFields[index].label)
            }
          }
          const fresh = readFreshSnapshot()
          if (fresh !== undefined) setSnap(fresh)
          setDraft(null)
          setNotice(failed.length === 0
            ? { tone: 'ok', text: '已清除本 profile 的覆盖值，恢复为 bundle 自带默认配置。' }
            : { tone: 'error', text: `以下字段未能恢复默认：${failed.join('、')}。可能是当前 profile 只读或被更高优先级配置固定；其余字段已按 Host 快照刷新。` })
        } catch (error) {
          setNotice({ tone: 'error', text: `恢复默认失败：${error instanceof Error ? error.message : String(error)}` })
        } finally {
          setPending(null)
        }
      }

      const renderActions = () => h('div', { className: 'csb-actions' },
        h('button', { type: 'button', className: 'csb-btn csb-btn-primary', disabled: disabled || !dirty, onClick: save }, pending === 'save' ? '保存中…' : '保存设置'),
        h('button', { type: 'button', className: 'csb-btn', disabled: disabled || confirmReset, onClick: requestReset }, pending === 'reset' ? '正在恢复默认…' : '恢复 bundle 默认'),
        dirty ? h('span', { className: 'csb-status csb-pill', 'data-tone': 'warn' }, '有未保存的修改') : null,
        readOnly ? h('span', { className: 'csb-status csb-pill', 'data-tone': 'warn' }, '当前 profile 只读，无法保存') : null)

      const renderConfirm = () => confirmReset ? h('div', { className: 'csb-confirm', role: 'group', 'aria-label': '确认恢复 bundle 默认' },
        h('span', { className: 'csb-confirm-text' }, '确定恢复 bundle 默认吗？这会清除当前 profile 里对赛博绊脚石的覆盖值（包括自定义阈值和豁免名单），并丢弃所有未保存的修改。'),
        h('div', { className: 'csb-confirm-actions' },
          h('button', { type: 'button', className: 'csb-btn', disabled: busy, onClick: () => setConfirmReset(false) }, '取消'),
          h('button', { type: 'button', className: 'csb-btn csb-btn-danger', disabled: busy, onClick: reset }, pending === 'reset' ? '正在恢复…' : '确认恢复默认'))) : null

      const renderNotice = live => h('div', {
        className: 'csb-status csb-notice',
        'data-tone': notice?.tone,
        ...live ? { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' } : { 'aria-hidden': 'true' },
      }, notice?.text ?? '')

      return h('div', { className: 'csb-root', 'aria-busy': busy ? 'true' : 'false' },
        h('style', null, CSS),
        h('p', { className: 'csb-lead' },
          '改好后点击“保存设置”，改动会写入当前 profile 并立即生效，不需要重启。聊天里也可以输入 ',
          h('code', null, '/stumble status'), ' 查看状态、', h('code', null, '/stumble mute'), ' 只静音当前会话，或 ',
          h('code', null, '/stumble off'), ' 全局关闭。'),

        // 页首操作栏紧邻总开关与预算；页尾再放一套同样的操作栏，长列表底部改完阈值也不用滚回顶部。
        h('div', { className: 'csb-toolbar' },
          renderActions(), renderConfirm(), renderNotice(true)),

        h('div', { className: 'csb-panel' },
          BOOLEAN_FIELDS.filter(field => field.master).map(field => h('div', { key: field.key, className: 'csb-row csb-row-master' },
            h('div', { className: 'csb-row-text csb-master' },
              h('span', { className: 'csb-title' }, field.label),
              h('span', { className: 'csb-hint' }, field.hint)),
            h(Switch, {
              checked: value[field.key] === true,
              label: field.label,
              disabled,
              onChange: next => setField(field.key, next),
            })))),

        h('div', { className: 'csb-heading' },
          h('h3', null, '节奏与辅助选项'),
          h('span', null, '避免多重奏，明确联网与收尾边界')),
        h('div', { className: 'csb-panel' },
          RHYTHM_FIELDS.map(field => h('div', { key: field.key, className: 'csb-row' },
            h('div', { className: 'csb-row-text' },
              h('span', { className: 'csb-title' }, field.label),
              h('span', { className: 'csb-hint' }, field.hint)),
            h(Switch, {
              checked: value[field.key] === true,
              label: field.label,
              disabled,
              onChange: next => setField(field.key, next),
            })))),

        h('div', { className: 'csb-heading' },
          h('h3', null, '整蛊模块'),
          h('span', null, value.enabled === true
            ? `已开启 ${enabledCount} / ${BOOLEAN_FIELDS.length - 1}`
            : '总开关已关闭，模块暂不生效')),
        h('div', { className: 'csb-panel' },
          BOOLEAN_FIELDS.filter(field => !field.master).map(field => h('div', { key: field.key, className: 'csb-row' },
            h('div', { className: 'csb-row-text' },
              h('span', { className: 'csb-title' }, field.label),
              h('span', { className: 'csb-hint' }, field.hint)),
            h(Switch, {
              checked: value[field.key] === true,
              label: field.label,
              disabled,
              onChange: next => setField(field.key, next),
            })))),

        h('div', { className: 'csb-heading' },
          h('h3', null, '阈值与高级'),
          h('span', null, '保存后与开关一同即时生效')),
        h('div', { className: 'csb-panel' },
          h('div', { className: 'csb-grid' },
            NUMBER_FIELDS.map(field => h('label', { key: field.key, className: 'csb-field' },
              h('span', { className: 'csb-label' }, field.label),
              h('input', {
                className: 'csb-input',
                type: 'number',
                min: field.min, max: field.max, step: field.step,
                value: value[field.key] === '' ? '' : String(value[field.key]),
                disabled,
                'aria-label': field.label,
                onChange: event => {
                  const raw = event.target.value
                  setField(field.key, raw === '' ? '' : Number(raw))
                },
              }),
              h('span', { className: 'csb-hint' }, field.hint))),
            h('label', { className: 'csb-field csb-field-wide' },
              h('span', { className: 'csb-label' }, '施工豁免名单（会话 id）'),
              h('textarea', {
                className: 'csb-input',
                rows: 2,
                spellCheck: false,
                value: String(value.excludeSessions ?? ''),
                disabled,
                placeholder: '留空 = 所有会话都参与整蛊；多个会话 id 用逗号、空格或换行分隔',
                'aria-label': '施工豁免名单（会话 id）',
                onChange: event => setField('excludeSessions', event.target.value),
              }),
              h('span', { className: 'csb-hint' }, '名单里的会话完全不受影响，适合正在认真干活的会话“施工豁免”。默认留空，所有会话都会正常被绊；需要豁免时再填入对应会话 id。')))) ,

        // 页尾镜像操作栏：视觉重复提示用 aria-hidden，唯一 live region 仍是页首的 role=status。
        h('div', { className: 'csb-actions-bottom' }, renderActions(), renderConfirm(), renderNotice(false)))
    }

    // ───────────────────────── 会话内「互殴备案」伤情卡 ─────────────────────────
    //
    // 只读会话日志里的插件通知，不读取/改写聊天 DOM，也不发起任何操作。
    // 语义固定：pwsh 咬了 DSH（DSH 被咬）；DSH 肘击反击（pwsh 被肘击、留淤青）。
    const ELBOW_CARD_KIND = 'powershell-elbow-card'
    const ELBOW_CARD_ID = 'powershell-elbow-card'
    const ELBOW_MARKERS = new Set(['powershell-elbow', 'powershell-elbow-gentle', 'powershell-update-advisory'])

    function elbowNumber(value, fallback = 0) {
      const number = Number(value)
      return Number.isFinite(number) ? number : fallback
    }

    function appendElbowLog(log, entry) {
      const next = [...log, entry]
      return next.length > 8 ? next.slice(-8) : next
    }

    function elbowLabelFromSummary(summary) {
      const match = String(summary ?? '').match(/肘击 #\d+：(.+?) · 淤青/)
      return match ? match[1] : '被 PowerShell 咬了一口'
    }

    function createElbowCardState(anchorSeq, time) {
      return {
        anchorSeq,
        revision: 0,
        seq: anchorSeq,
        time,
        elbows: 0,
        bruise: 0,
        consecutiveFailures: 0,
        updateAfter: 3,
        lastEvent: null,
        lastBite: null,
        lastPraise: null,
        checkup: null,
        timeline: [],
        lastAnnouncement: '',
      }
    }

    function elbowCardStateFromEvent(previous, event, location = undefined) {
      const source = event?.data?.source
      if (!source || source.kind !== 'cyber-stumbling-block' || !ELBOW_MARKERS.has(source.marker)) return previous
      const snapshot = source.powershell && typeof source.powershell === 'object' ? source.powershell : null
      const supplied = source.elbowEvent && typeof source.elbowEvent === 'object' ? source.elbowEvent : null
      const marker = source.marker
      const seq = elbowNumber(event.seq, previous.seq)
      const time = elbowNumber(event.time, previous.time)
      const next = {
        ...previous,
        revision: previous.revision + 1,
        anchorSeq: seq,
        ...(location === undefined ? {} : { location }),
        seq,
        time,
        timeline: previous.timeline,
      }
      if (snapshot) {
        next.elbows = Math.max(0, Math.trunc(elbowNumber(snapshot.elbows, next.elbows)))
        next.bruise = Math.max(0, Math.min(100, Math.trunc(elbowNumber(snapshot.bruise, next.bruise))))
        next.consecutiveFailures = Math.max(0, Math.trunc(elbowNumber(snapshot.consecutiveFailures, next.consecutiveFailures)))
      }
      if (supplied && Number.isFinite(Number(supplied.updateAfter))) next.updateAfter = Math.max(1, Math.trunc(Number(supplied.updateAfter)))

      let payload = supplied
      if (!payload) {
        // 兼容没有展示载荷的早期通知：仍可凭 marker、summary 与计数快照还原卡片。
        if (marker === 'powershell-elbow') {
          const before = previous.bruise
          const after = next.bruise
          payload = {
            kind: 'bite',
            label: elbowLabelFromSummary(source.summary),
            code: '',
            detail: '',
            before,
            after,
            delta: Math.max(0, after - before),
            elbows: next.elbows,
          }
        } else if (marker === 'powershell-elbow-gentle') {
          const match = String(source.summary ?? '').match(/淤青 (\d+)→(\d+)/)
          const before = match ? Number(match[1]) : previous.bruise
          const after = match ? Number(match[2]) : next.bruise
          payload = { kind: 'praise', before, after, healed: Math.max(0, before - after), elbows: next.elbows }
        } else {
          const summary = String(source.summary ?? '')
          payload = {
            kind: 'checkup',
            status: /可考虑更新/.test(summary) ? 'update_available' : /未发现更新/.test(summary) ? 'up_to_date' : 'unknown',
            currentVersion: null,
            latestVersion: null,
            reason: '',
          }
        }
      }

      const kind = String(payload.kind ?? '')
      if (!kind) return next
      next.lastEvent = { kind, seq, time }

      if (kind === 'bite') {
        const before = elbowNumber(payload.before, previous.bruise)
        const after = elbowNumber(payload.after, next.bruise)
        const delta = elbowNumber(payload.delta, Math.max(0, after - before))
        const elbows = elbowNumber(payload.elbows, next.elbows)
        const label = String(payload.label || elbowLabelFromSummary(source.summary))
        const code = String(payload.code ?? '')
        const detail = String(payload.detail ?? '').replace(/\s+/g, ' ').trim()
        next.lastBite = { label, code, detail, before, after, delta, elbows, seq, time }
        next.lastPraise = null
        next.checkup = null
        next.timeline = appendElbowLog(next.timeline, { id: `bite:${seq}`, kind: 'bite', seq, time, label, code, delta, after, elbows })
        next.lastAnnouncement = `DSH 被咬：${label}。已对 PowerShell 发动肘击，累计 ${elbows} 次，淤青 ${next.bruise}/100。`
      } else if (kind === 'praise') {
        const before = elbowNumber(payload.before, previous.bruise)
        const after = elbowNumber(payload.after, next.bruise)
        const healed = elbowNumber(payload.healed, Math.max(0, before - after))
        next.lastPraise = { before, after, healed, seq, time }
        next.timeline = appendElbowLog(next.timeline, { id: `praise:${seq}`, kind: 'praise', seq, time, before, after, healed })
        next.lastAnnouncement = `PowerShell 这次很乖，没有报错。淤青从 ${before}/100 降到 ${after}/100。`
      } else if (kind === 'checkup') {
        next.checkup = {
          status: String(payload.status || 'unknown'),
          currentVersion: payload.currentVersion == null ? null : String(payload.currentVersion),
          latestVersion: payload.latestVersion == null ? null : String(payload.latestVersion),
          reason: String(payload.reason || ''),
          seq,
          time,
        }
        next.lastAnnouncement = checkupCopy(next.checkup).title
      }
      return next
    }

    const elbowCardDefinition = {
      kind: ELBOW_CARD_KIND,
      target: 'chat',
      match(event) {
        if (event?.type !== 'user/message') return null
        const source = event.data?.source
        if (!source || source.kind !== 'cyber-stumbling-block' || !ELBOW_MARKERS.has(source.marker)) return null
        return { id: ELBOW_CARD_ID, role: 'start' }
      },
      start(_context, match) {
        const base = createElbowCardState(elbowNumber(match.event.seq, 0), elbowNumber(match.event.time, 0))
        return elbowCardStateFromEvent(base, match.event, match.location)
      },
      update(context, match) {
        return elbowCardStateFromEvent(context.state, match.event, match.location)
      },
      buildViewNode(context) {
        if (!context.state) return null
        return {
          key: context.key,
          kind: ELBOW_CARD_KIND,
          id: context.id,
          target: 'chat',
          anchorSeq: context.state.anchorSeq,
          // 跟着最近一条伤情通知移动：新事件发生在哪一回合，卡片就出现在那一回合，不把首条旧记录埋在历史里。
          location: context.state.location ?? context.start?.location ?? { kind: 'unresolved' },
          visibility: 'visible',
          // 留在 Turn 内、但不并入可折叠的“过程/已完成分析”区域：伤情卡始终可见。
          groupTree: 'turn',
          data: context.state,
        }
      },
    }

    function checkupCopy(checkup) {
      const status = checkup?.status
      const current = checkup?.currentVersion
      const latest = checkup?.latestVersion
      if (status === 'update_available' && current && latest) {
        return {
          tone: 'update',
          title: `发现新版本 ${latest}（本机 ${current}）`,
          detail: '可以考虑更新 PowerShell；只是建议，不会自动安装或替你决定。',
        }
      }
      if (status === 'up_to_date' && current) {
        return {
          tone: 'ok',
          title: `本机 ${current} 已是最新稳定版`,
          detail: '暂时没有发现可用更新；这是只读检查，没有改动你的环境。',
        }
      }
      if (status === 'disabled') {
        return {
          tone: 'quiet',
          title: '这次没有开启只读更新检查',
          detail: '无法确认有没有新版；是否更新仍由你决定。',
        }
      }
      return {
        tone: 'quiet',
        title: '暂时无法确认有没有更新',
        detail: '只读检查没有拿到完整版本信息，不猜测版本号。',
      }
    }

    function BiteIcon({ className }) {
      return h('svg', { className, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M12 3.1c-3.8-1.2-7 1-7 4.8 0 2.4 1.2 4.3 1.8 6.9.4 2 .7 5.7 2.7 5.7 1.7 0 1.5-3.5 2.2-5.2.2-.6.8-.6 1 0 .7 1.7.5 5.2 2.2 5.2 2 0 2.3-3.7 2.7-5.7.6-2.6 1.8-4.5 1.8-6.9 0-3.8-3.2-6-7.4-4.8Z', fill: 'currentColor' }),
      )
    }

    function BandageIcon({ className }) {
      return h('svg', { className, viewBox: '0 0 32 22', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('g', { transform: 'rotate(-14 16 11)' },
          h('rect', { x: 2, y: 5, width: 28, height: 12, rx: 6, fill: 'currentColor' }),
          h('rect', { x: 11.2, y: 7, width: 9.6, height: 8, rx: 2.2, fill: 'var(--csb-elbow-pad, #fff)', opacity: 0.78 }),
          h('circle', { cx: 14.1, cy: 9.4, r: 0.85, fill: 'currentColor', opacity: 0.5 }),
          h('circle', { cx: 17.9, cy: 9.4, r: 0.85, fill: 'currentColor', opacity: 0.5 }),
          h('circle', { cx: 14.1, cy: 12.6, r: 0.85, fill: 'currentColor', opacity: 0.5 }),
          h('circle', { cx: 17.9, cy: 12.6, r: 0.85, fill: 'currentColor', opacity: 0.5 }),
        ),
      )
    }

    function PulseIcon({ className }) {
      return h('svg', { className, viewBox: '0 0 28 20', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M1.5 11h6l2.7-6.4 5 13 3.1-7.1 2.2 3.4h6', stroke: 'currentColor', strokeWidth: 2.1, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      )
    }

    const ELBOW_CSS = `
.csb-elbow-root {
  --csb-e-pink: #ff4f88;
  --csb-e-violet: #5b4be8;
  --csb-e-lime: #cdf467;
  --csb-e-lime-deep: #8ab522;
  --csb-e-ink: #1c1730;
  /* 彩色文字与 host 主文字色混用：浅色下加深、深色下提亮，两边都保持足够对比度。 */
  --csb-text-pink: color-mix(in srgb, var(--csb-e-pink) 52%, var(--dsw-alias-label-primary));
  --csb-text-violet: color-mix(in srgb, var(--csb-e-violet) 48%, var(--dsw-alias-label-primary));
  position: relative;
  width: 100%;
  min-width: 0;
  container-type: inline-size;
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}
.csb-elbow-root *, .csb-elbow-root *::before, .csb-elbow-root *::after { box-sizing: border-box; }
.csb-elbow-compact, .csb-elbow-card {
  position: relative;
  width: 100%;
  border: 1px solid color-mix(in srgb, var(--csb-e-violet) 24%, var(--dsw-alias-border-l2));
  background:
    linear-gradient(118deg,
      color-mix(in srgb, var(--dsw-alias-bg-layer-1) 92%, var(--csb-e-pink)) 0%,
      color-mix(in srgb, var(--dsw-alias-bg-layer-1) 93%, var(--csb-e-violet)) 56%,
      color-mix(in srgb, var(--dsw-alias-bg-layer-1) 91%, var(--csb-e-lime)) 100%);
  box-shadow:
    0 1px 0 color-mix(in srgb, #ffffff 45%, transparent) inset,
    0 9px 24px color-mix(in srgb, var(--csb-e-violet) 10%, transparent);
  color: var(--dsw-alias-label-primary);
}
.csb-elbow-compact {
  appearance: none;
  margin: 0;
  padding: 10px 14px;
  min-height: 58px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-radius: 16px;
  text-align: left;
  font: inherit;
  cursor: pointer;
  transition: border-color .18s ease, box-shadow .18s ease, transform .18s ease;
}
.csb-elbow-compact:hover {
  border-color: color-mix(in srgb, var(--csb-e-violet) 48%, var(--dsw-alias-border-l2));
  box-shadow:
    0 1px 0 color-mix(in srgb, #ffffff 48%, transparent) inset,
    0 12px 28px color-mix(in srgb, var(--csb-e-violet) 15%, transparent);
}
.csb-elbow-compact:active { transform: translateY(1px); }
.csb-elbow-compact:focus-visible, .csb-elbow-collapse:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, var(--csb-e-violet));
  outline-offset: 2px;
}
.csb-elbow-token {
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 34px;
  min-width: 43px;
  padding: 0 9px;
  border-radius: 11px;
  font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
  font-size: 12.5px;
  font-weight: 800;
  letter-spacing: -0.35px;
  line-height: 1;
  white-space: nowrap;
  user-select: none;
}
.csb-elbow-token--dsh {
  color: #2a1024;
  background: linear-gradient(145deg, #ff74a1 0%, var(--csb-e-pink) 58%, #eb3674 100%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.46), 0 4px 10px color-mix(in srgb, var(--csb-e-pink) 26%, transparent);
}
.csb-elbow-token--pwsh {
  min-width: 45px;
  color: #dfff85;
  background: linear-gradient(145deg, #4232c7 0%, #2a1b7d 62%, #20145e 100%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.18), 0 4px 10px color-mix(in srgb, var(--csb-e-violet) 24%, transparent);
}
.csb-elbow-tooth {
  position: absolute;
  right: -6px;
  top: -6px;
  width: 19px;
  height: 19px;
  padding: 3.5px;
  border-radius: 50%;
  color: #cf1e5b;
  background: #fff6fb;
  box-shadow: 0 2px 6px rgba(66, 15, 41, .24);
  transform: rotate(-12deg);
}
.csb-elbow-compact-copy { min-width: 0; flex: 1 1 auto; display: flex; flex-direction: column; gap: 1px; }
.csb-elbow-compact-eyebrow {
  color: var(--csb-text-pink);
  font-size: 10px;
  font-weight: 800;
  line-height: 1.35;
  letter-spacing: .09em;
  white-space: nowrap;
}
.csb-elbow-compact-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  font-weight: 750;
  line-height: 1.35;
}
.csb-elbow-compact-side { flex: none; display: flex; align-items: center; gap: 7px; min-width: 0; }
.csb-elbow-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 750;
  line-height: 1;
  white-space: nowrap;
}
.csb-elbow-pill--praise {
  --csb-elbow-pad: #f8ffd9;
  color: #26370b;
  background: linear-gradient(135deg, #ddff78 0%, #c3f151 60%, #b2e33f 100%);
  border: 1px solid #8cb928;
  box-shadow: 0 2px 9px rgba(123, 168, 34, .24);
}
.csb-elbow-pill--checkup {
  color: var(--csb-text-violet);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 78%, var(--csb-e-violet));
  border: 1px solid color-mix(in srgb, var(--csb-e-violet) 36%, var(--dsw-alias-border-l1));
}
.csb-elbow-pill-icon { width: 17px; height: 13px; flex: none; }
.csb-elbow-pill--checkup .csb-elbow-pill-icon { width: 15px; height: 12px; }
.csb-elbow-count-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 9px 0 4px;
  border-radius: 9px;
  color: var(--csb-text-violet);
  background: color-mix(in srgb, var(--csb-e-violet) 11%, var(--dsw-alias-bg-layer-1));
  border: 1px solid color-mix(in srgb, var(--csb-e-violet) 21%, transparent);
  font-size: 12px;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.csb-elbow-code-token {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 19px;
  border-radius: 6px;
  color: #ddff87;
  background: #281969;
  font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: -.5px;
}
.csb-elbow-compact-meter { display: flex; align-items: center; gap: 6px; min-width: 0; white-space: nowrap; }
.csb-elbow-compact-meter-label { color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 500; }
.csb-elbow-bar {
  position: relative;
  display: block;
  overflow: hidden;
  flex: none;
  border-radius: 999px;
  background: color-mix(in srgb, var(--csb-e-violet) 11%, var(--dsw-alias-bg-layer-2));
  border: 1px solid color-mix(in srgb, var(--csb-e-violet) 24%, var(--dsw-alias-border-l1));
}
.csb-elbow-bar--mini { width: 72px; height: 9px; }
.csb-elbow-bar--big { width: 100%; height: 16px; border-radius: 10px; }
.csb-elbow-bar-fill {
  position: relative;
  display: block;
  height: 100%;
  min-width: 0;
  border-radius: inherit;
  background:
    radial-gradient(circle at 18% 28%, rgba(255,255,255,.28) 0 1.3px, transparent 1.9px),
    radial-gradient(circle at 72% 66%, rgba(255,255,255,.22) 0 1.7px, transparent 2.3px),
    linear-gradient(90deg, #4d42e6 0%, #7358ff 52%, #ad66ff 100%);
  background-size: 19px 11px, 27px 15px, 100% 100%;
  box-shadow: 0 0 10px color-mix(in srgb, var(--csb-e-violet) 32%, transparent);
  transition: width .5s cubic-bezier(.22, 1, .36, 1), filter .22s ease;
}
.csb-elbow-compact-number {
  color: var(--dsw-alias-label-primary);
  font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
  font-size: 12.5px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.csb-elbow-compact-number small, .csb-elbow-bruise-number small { color: var(--dsw-alias-label-secondary); font-weight: 600; font-size: .72em; margin-left: 1px; }
.csb-elbow-chevron { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 22px; color: var(--dsw-alias-label-secondary); flex: none; }
.csb-elbow-chevron svg { width: 15px; height: 15px; }

.csb-elbow-card {
  overflow: hidden;
  border-radius: 20px;
  padding: 16px 18px 15px;
}
.csb-elbow-card::before {
  content: "";
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background: linear-gradient(90deg, var(--csb-e-pink), var(--csb-e-violet) 56%, var(--csb-e-lime));
  opacity: .9;
}
.csb-elbow-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.csb-elbow-heading { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.csb-elbow-title-line { display: flex; align-items: center; gap: 8px; }
.csb-elbow-signal { width: 8px; height: 8px; border-radius: 50%; flex: none; background: var(--csb-e-pink); box-shadow: 0 0 0 4px color-mix(in srgb, var(--csb-e-pink) 16%, transparent); }
.csb-elbow-title { margin: 0; color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 800; line-height: 1.35; letter-spacing: .04em; }
.csb-elbow-subtitle { padding-left: 16px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; font-weight: 500; line-height: 1.55; }
.csb-elbow-word-pwsh { color: var(--csb-text-violet); font-family: ui-monospace, "Cascadia Code", Consolas, monospace; font-size: .95em; font-weight: 800; }
.csb-elbow-word-dsh { color: var(--csb-text-pink); font-family: ui-monospace, "Cascadia Code", Consolas, monospace; font-size: .95em; font-weight: 800; }
.csb-elbow-collapse {
  appearance: none;
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 28px;
  margin: 0;
  padding: 0 9px 0 11px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 76%, transparent);
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  transition: color .16s ease, border-color .16s ease, background .16s ease;
}
.csb-elbow-collapse:hover { color: var(--dsw-alias-label-primary); border-color: color-mix(in srgb, var(--csb-e-violet) 42%, var(--dsw-alias-border-l2)); background: var(--dsw-alias-bg-layer-1); }
.csb-elbow-collapse svg { width: 13px; height: 13px; transform: rotate(180deg); }
.csb-elbow-duel { display: grid; grid-template-columns: minmax(0, 1fr) 76px minmax(0, 1fr); gap: 8px; align-items: stretch; margin-top: 13px; }
.csb-elbow-side { position: relative; min-width: 0; padding: 12px 13px; border-radius: 16px; border: 1px solid transparent; overflow: hidden; }
.csb-elbow-side--dsh {
  background: linear-gradient(148deg, color-mix(in srgb, var(--dsw-alias-bg-layer-1) 86%, var(--csb-e-pink)), color-mix(in srgb, var(--dsw-alias-bg-layer-1) 94%, var(--csb-e-pink)));
  border-color: color-mix(in srgb, var(--csb-e-pink) 31%, var(--dsw-alias-border-l1));
}
.csb-elbow-side--pwsh {
  background: linear-gradient(148deg, color-mix(in srgb, var(--dsw-alias-bg-layer-1) 86%, var(--csb-e-violet)), color-mix(in srgb, var(--dsw-alias-bg-layer-1) 94%, var(--csb-e-violet)));
  border-color: color-mix(in srgb, var(--csb-e-violet) 31%, var(--dsw-alias-border-l1));
}
.csb-elbow-ident { display: flex; align-items: center; gap: 9px; min-width: 0; }
.csb-elbow-ident-copy { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1 1 auto; }
.csb-elbow-kicker { color: var(--dsw-alias-label-secondary); font-size: 9.5px; font-weight: 800; line-height: 1.3; letter-spacing: .11em; text-transform: uppercase; white-space: nowrap; }
.csb-elbow-side-title { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 800; line-height: 1.35; }
.csb-elbow-side--dsh .csb-elbow-side-title { color: var(--csb-text-pink); }
.csb-elbow-side--pwsh .csb-elbow-side-title { color: var(--csb-text-violet); }
.csb-elbow-big-count { flex: none; color: var(--csb-text-violet); font-family: ui-monospace, "Cascadia Code", Consolas, monospace; font-size: 19px; font-weight: 800; letter-spacing: -.04em; line-height: 1; white-space: nowrap; font-variant-numeric: tabular-nums; }
.csb-elbow-bite-label {
  margin-top: 11px;
  color: var(--csb-text-pink);
  font-size: 19px;
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: .005em;
  overflow-wrap: anywhere;
}
.csb-elbow-bite-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-height: 21px; margin-top: 7px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.45; }
.csb-elbow-code-pill {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  padding: 3px 6px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--csb-e-pink) 12%, var(--dsw-alias-bg-layer-1));
  border: 1px solid color-mix(in srgb, var(--csb-e-pink) 24%, transparent);
  color: var(--csb-text-pink);
  font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
  font-size: 9.5px;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: .05em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.csb-elbow-bite-detail { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.csb-elbow-link { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 9px; min-width: 0; }
.csb-elbow-link span { display: inline-flex; align-items: center; gap: 3px; font-size: 10.5px; font-weight: 800; line-height: 1; white-space: nowrap; }
.csb-elbow-link-bite { color: var(--csb-text-pink); }
.csb-elbow-link-elbow { color: var(--csb-text-violet); }
.csb-elbow-link-glyph { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; border-radius: 8px; font-size: 14px; font-weight: 800; }
.csb-elbow-link-bite .csb-elbow-link-glyph { color: #fff7fb; background: var(--csb-e-pink); box-shadow: 0 3px 8px color-mix(in srgb, var(--csb-e-pink) 24%, transparent); }
.csb-elbow-link-elbow .csb-elbow-link-glyph { color: #ddff87; background: #2b1b7a; box-shadow: 0 3px 8px color-mix(in srgb, var(--csb-e-violet) 24%, transparent); }
.csb-elbow-bruise-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; margin-top: 10px; color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 600; }
.csb-elbow-bruise-number { color: var(--csb-text-violet); font-family: ui-monospace, "Cascadia Code", Consolas, monospace; font-size: 27px; font-weight: 800; line-height: 1; letter-spacing: -.045em; font-variant-numeric: tabular-nums; }
.csb-elbow-side--pwsh .csb-elbow-bar--big { margin-top: 7px; }
.csb-elbow-bruise-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 7px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.4; }
.csb-elbow-delta--hit { color: var(--csb-text-violet); font-weight: 800; }
.csb-elbow-delta--good { color: #52780f; font-weight: 800; }
.csb-elbow-bruise-foot .csb-elbow-delta--good { color: color-mix(in srgb, #4f7b08 62%, var(--dsw-alias-label-primary)); }
.csb-elbow-log-wrap { margin-top: 14px; padding-top: 11px; border-top: 1px dashed color-mix(in srgb, var(--csb-e-violet) 26%, var(--dsw-alias-border-l1)); }
.csb-elbow-section-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 4px; }
.csb-elbow-section-title { color: var(--dsw-alias-label-primary); font-size: 11.5px; font-weight: 800; letter-spacing: .06em; }
.csb-elbow-section-note { color: var(--dsw-alias-label-secondary); font-size: 10px; }
.csb-elbow-log { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.csb-elbow-log-item { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 4.5px 0; font-size: 11.5px; line-height: 1.5; }
.csb-elbow-log-item + .csb-elbow-log-item { border-top: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 62%, transparent); }
.csb-elbow-log-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; }
.csb-elbow-log-item.is-bite .csb-elbow-log-dot { background: var(--csb-e-pink); box-shadow: 0 0 0 3px color-mix(in srgb, var(--csb-e-pink) 14%, transparent); }
.csb-elbow-log-item.is-praise .csb-elbow-log-dot { background: #91bd26; box-shadow: 0 0 0 3px color-mix(in srgb, #a9d633 22%, transparent); }
.csb-elbow-log-main { min-width: 0; flex: 1 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-primary); }
.csb-elbow-log-main b { font-weight: 800; }
.csb-elbow-log-item.is-bite .csb-elbow-log-main b { color: var(--csb-text-pink); }
.csb-elbow-log-item.is-praise .csb-elbow-log-main b { color: color-mix(in srgb, #4c7507 68%, var(--dsw-alias-label-primary)); }
.csb-elbow-log-tag { flex: none; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, "Cascadia Code", Consolas, monospace; font-size: 10px; font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums; }
.csb-elbow-clinic {
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr);
  column-gap: 9px;
  row-gap: 7px;
  align-items: start;
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 14px;
  border: 1px solid color-mix(in srgb, var(--csb-e-violet) 26%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 91%, var(--csb-e-violet));
}
.csb-elbow-clinic.is-ok {
  border-color: color-mix(in srgb, var(--csb-e-lime-deep) 46%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 88%, var(--csb-e-lime));
}
.csb-elbow-clinic.is-update {
  border-color: color-mix(in srgb, var(--csb-e-violet) 40%, var(--dsw-alias-border-l1));
  background: linear-gradient(120deg, color-mix(in srgb, var(--dsw-alias-bg-layer-1) 89%, var(--csb-e-violet)), color-mix(in srgb, var(--dsw-alias-bg-layer-1) 93%, var(--csb-e-pink)));
}
.csb-elbow-clinic.is-quiet { border-color: var(--dsw-alias-border-l1); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 82%, transparent); }
.csb-elbow-clinic-icon { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 10px; color: #ddff87; background: #2e207c; box-shadow: 0 3px 8px color-mix(in srgb, var(--csb-e-violet) 20%, transparent); }
.csb-elbow-clinic.is-ok .csb-elbow-clinic-icon { color: #283b0c; background: linear-gradient(140deg, #dfff78, #b9e849); box-shadow: 0 3px 8px color-mix(in srgb, #9bc82b 24%, transparent); }
.csb-elbow-clinic.is-quiet .csb-elbow-clinic-icon { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); box-shadow: none; }
.csb-elbow-clinic-icon svg { width: 20px; height: 16px; }
.csb-elbow-clinic-copy { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.csb-elbow-clinic-kicker { color: var(--dsw-alias-label-secondary); font-size: 9.5px; font-weight: 800; line-height: 1.4; letter-spacing: .1em; text-transform: uppercase; }
.csb-elbow-clinic-title { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 800; line-height: 1.45; overflow-wrap: anywhere; }
.csb-elbow-clinic-detail { color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.55; }
.csb-elbow-advice { grid-column: 2; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; color: var(--dsw-alias-label-primary); font-size: 11.5px; font-weight: 600; line-height: 1.5; }
.csb-elbow-advice b { flex: none; color: var(--csb-text-violet); font-size: 10px; font-weight: 800; letter-spacing: .04em; }
.csb-elbow-boundary { grid-column: 2; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.5; }
.csb-elbow-boundary .csb-elbow-dot-sep { margin: 0 4px; opacity: .6; }

.csb-elbow-burst {
  position: absolute;
  right: 20px;
  top: -12px;
  z-index: 5;
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 27px;
  padding: 0 10px;
  border-radius: 999px;
  font-family: ui-monospace, "Cascadia Code", Consolas, "Microsoft YaHei", monospace;
  font-size: 11.5px;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
  box-shadow: 0 7px 18px rgba(34, 21, 88, .24);
  animation: csb-elbow-burst 1.25s cubic-bezier(.18, .9, .3, 1) both;
}
.csb-elbow-burst.burst-bite { color: #2a1024; background: linear-gradient(135deg, #ffa1c2, #ff6b9d); border: 1px solid #ffc2d7; }
.csb-elbow-burst.burst-praise { color: #26370b; background: linear-gradient(135deg, #e2ff82, #c0ef4e); border: 1px solid #8dbb28; }
.csb-elbow-burst.burst-checkup { color: #e9e5ff; background: linear-gradient(135deg, #5b4be8, #3526a3); border: 1px solid #8b7cff; }
.csb-elbow-sr { position: absolute !important; width: 1px !important; height: 1px !important; padding: 0 !important; margin: -1px !important; overflow: hidden !important; clip: rect(0, 0, 0, 0) !important; white-space: nowrap !important; border: 0 !important; }

.csb-elbow-root.anim-bite .csb-elbow-compact, .csb-elbow-root.anim-bite .csb-elbow-card { animation: csb-elbow-shake .5s cubic-bezier(.36, .07, .19, .97) both; }
.csb-elbow-root.anim-bite .csb-elbow-token--dsh { animation: csb-elbow-bitten .5s ease both; }
.csb-elbow-root.anim-bite .csb-elbow-count-pill { animation: csb-elbow-hit .45s ease both; }
.csb-elbow-root.anim-praise .csb-elbow-pill--praise { animation: csb-elbow-stick .55s cubic-bezier(.2, 1.5, .4, 1) both; }
.csb-elbow-root.anim-praise .csb-elbow-bar-fill { filter: saturate(1.16) brightness(1.08); }
.csb-elbow-root.anim-checkup .csb-elbow-pill--checkup { animation: csb-elbow-blink .65s ease both; }
.csb-elbow-root.anim-checkup .csb-elbow-clinic-icon { animation: csb-elbow-blink .65s ease both; }

@keyframes csb-elbow-shake {
  0%, 100% { transform: translateX(0) rotate(0); }
  14% { transform: translateX(-3px) rotate(-.22deg); }
  30% { transform: translateX(3px) rotate(.2deg); }
  46% { transform: translateX(-2px) rotate(-.12deg); }
  63% { transform: translateX(2px) rotate(.08deg); }
  80% { transform: translateX(-1px) rotate(0); }
}
@keyframes csb-elbow-bitten {
  0%, 100% { transform: rotate(0) scale(1); }
  24% { transform: rotate(-8deg) scale(1.07); }
  48% { transform: rotate(5deg) scale(.97); }
  72% { transform: rotate(-3deg) scale(1.02); }
}
@keyframes csb-elbow-hit {
  0%, 100% { transform: scale(1); }
  35% { transform: scale(1.12) rotate(-2deg); }
  68% { transform: scale(.98) rotate(1deg); }
}
@keyframes csb-elbow-stick {
  0% { opacity: 0; transform: scale(.55) rotate(-9deg); }
  60% { opacity: 1; transform: scale(1.13) rotate(2deg); }
  100% { opacity: 1; transform: scale(1) rotate(0); }
}
@keyframes csb-elbow-blink {
  0% { opacity: .35; transform: translateY(3px) scale(.96); }
  48% { opacity: 1; transform: translateY(-1px) scale(1.04); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes csb-elbow-burst {
  0% { opacity: 0; transform: translateY(11px) scale(.6) rotate(-8deg); }
  22% { opacity: 1; transform: translateY(0) scale(1.09) rotate(2deg); }
  55% { opacity: 1; transform: translateY(-4px) scale(1) rotate(0); }
  100% { opacity: 0; transform: translateY(-15px) scale(.96) rotate(0); }
}

@container (max-width: 730px) {
  .csb-elbow-compact-eyebrow { display: none; }
  /* 空间变窄时只保留最新结果贴纸（很乖或该体检了），不把持续反馈一起藏掉。 */
  .csb-elbow-pill:not(.is-latest) { display: none; }
  .csb-elbow-compact-meter-label { display: none; }
  .csb-elbow-compact { padding: 9px 10px; gap: 8px; min-height: 54px; }
  .csb-elbow-compact-side { gap: 6px; }
  .csb-elbow-bar--mini { width: 56px; }
  .csb-elbow-token { height: 31px; min-width: 38px; font-size: 12px; }
  .csb-elbow-side { padding: 10px 11px; }
  .csb-elbow-bite-label { font-size: 17px; }
  .csb-elbow-bruise-number { font-size: 24px; }
}
@container (max-width: 570px) {
  .csb-elbow-compact-title { font-size: 13px; }
  .csb-elbow-duel { grid-template-columns: minmax(0, 1fr); }
  .csb-elbow-link { flex-direction: row; gap: 14px; padding: 1px 0; }
  .csb-elbow-log-item { flex-wrap: wrap; row-gap: 1px; }
  .csb-elbow-log-main { flex-basis: calc(100% - 18px); }
  .csb-elbow-log-tag { margin-left: 15px; }
  .csb-elbow-advice, .csb-elbow-boundary { grid-column: 1 / -1; }
  .csb-elbow-clinic { grid-template-columns: 28px minmax(0, 1fr); }
  .csb-elbow-clinic-icon { width: 28px; height: 28px; }
  .csb-elbow-card { padding: 14px 13px 13px; border-radius: 18px; }
  .csb-elbow-subtitle { padding-left: 0; }
  .csb-elbow-burst { right: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .csb-elbow-root *, .csb-elbow-root *::before, .csb-elbow-root *::after {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
    scroll-behavior: auto !important;
  }
  .csb-elbow-burst { display: none; }
}
`

    function ElbowChevron() {
      return h('svg', { viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M3.4 6.2 8 10.5l4.6-4.3', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      )
    }

    function PowerShellElbowCard({ node }) {
      const data = node?.data
      const [expanded, setExpanded] = useState(false)
      const [anim, setAnim] = useState(null)
      const lastRevision = useRef(data?.revision ?? 0)
      const compactRef = useRef(null)
      const collapseRef = useRef(null)
      const pendingFocus = useRef(null)

      useEffect(() => {
        if (!data) return undefined
        const previousRevision = lastRevision.current
        lastRevision.current = data.revision
        if (data.revision <= previousRevision) return undefined
        const kind = data.lastEvent?.kind
        if (!kind) return undefined
        const marker = { kind, seq: data.lastEvent.seq ?? data.revision }
        setAnim(marker)
        const timer = setTimeout(() => {
          setAnim(current => current && current.seq === marker.seq ? null : current)
        }, 1400)
        return () => clearTimeout(timer)
      }, [data?.revision, data?.lastEvent?.kind, data?.lastEvent?.seq])

      useEffect(() => {
        const target = pendingFocus.current
        if (target === 'collapse' && expanded) {
          collapseRef.current?.focus()
          pendingFocus.current = null
        } else if (target === 'compact' && !expanded) {
          compactRef.current?.focus()
          pendingFocus.current = null
        }
      }, [expanded])

      if (!data) return null
      const elbows = Math.max(0, Math.trunc(elbowNumber(data.elbows)))
      const bruise = Math.max(0, Math.min(100, Math.round(elbowNumber(data.bruise))))
      const consecutive = Math.max(0, Math.trunc(elbowNumber(data.consecutiveFailures)))
      const threshold = Math.max(1, Math.trunc(elbowNumber(data.updateAfter, 3)))
      const lastBite = data.lastBite ?? { label: '更早的咬伤记录未载入', code: '', detail: '', delta: 0, elbows }
      const lastPraise = data.lastPraise
      const checkup = data.checkup
      const check = checkup ? checkupCopy(checkup) : null
      const timeline = Array.isArray(data.timeline) ? data.timeline.slice(-6) : []
      const animKind = anim?.kind
      const rootClass = `csb-elbow-root${expanded ? ' is-expanded' : ' is-compact'}${animKind ? ` anim-${animKind}` : ''}`
      const summaryAnnouncement = data.lastAnnouncement || `DSH 被咬：${lastBite.label}。PowerShell 被肘击 ${elbows} 次，淤青 ${bruise}/100。`
      const burstText = animKind === 'bite' ? '肘击 +1' : animKind === 'praise' ? `很乖 −${lastPraise?.healed ?? 0}` : animKind === 'checkup' ? '该体检了' : ''
      const latestKind = data.lastEvent?.kind
      const compactStatus = []
      if (lastPraise) compactStatus.push(`pwsh 很乖，淤青减少 ${lastPraise.healed}`)
      if (check) compactStatus.push(`该体检了：${check.title}`)
      const compactAriaLabel = `展开互殴备案：DSH 被咬，${lastBite.label}；pwsh 被肘击 ${elbows} 次，淤青 ${bruise}/100${compactStatus.length > 0 ? `；${compactStatus.join('；')}` : ''}`
      const openCard = () => {
        pendingFocus.current = 'collapse'
        setExpanded(true)
      }
      const closeCard = () => {
        pendingFocus.current = 'compact'
        setExpanded(false)
      }

      const burst = animKind && burstText
        ? h('span', { className: `csb-elbow-burst burst-${animKind}`, key: `burst-${anim?.seq}`, 'aria-hidden': 'true' }, burstText)
        : null
      const chevron = h('span', { className: 'csb-elbow-chevron', 'aria-hidden': 'true' }, h(ElbowChevron))

      if (!expanded) {
        return h('section', { className: rootClass, 'data-csb-elbow': ELBOW_CARD_KIND },
          h('style', null, ELBOW_CSS),
          h('span', { className: 'csb-elbow-sr', 'aria-live': 'polite' }, summaryAnnouncement),
          h('button', {
            type: 'button',
            ref: compactRef,
            className: 'csb-elbow-compact',
            'aria-expanded': 'false',
            'aria-label': compactAriaLabel,
            onClick: openCard,
          },
            h('span', { className: 'csb-elbow-token csb-elbow-token--dsh' }, 'DSH', h(BiteIcon, { className: 'csb-elbow-tooth' })),
            h('span', { className: 'csb-elbow-compact-copy' },
              h('span', { className: 'csb-elbow-compact-eyebrow' }, '互殴备案 · DSH 被咬'),
              h('span', { className: 'csb-elbow-compact-title' }, lastBite.label),
            ),
            h('span', { className: 'csb-elbow-compact-side' },
              lastPraise && h('span', { className: `csb-elbow-pill csb-elbow-pill--praise${latestKind === 'praise' ? ' is-latest' : ''}` }, h(BandageIcon, { className: 'csb-elbow-pill-icon' }), `很乖 −${lastPraise.healed}`),
              check && h('span', { className: `csb-elbow-pill csb-elbow-pill--checkup${latestKind === 'checkup' ? ' is-latest' : ''}` }, h(PulseIcon, { className: 'csb-elbow-pill-icon' }), '该体检了'),
              h('span', { className: 'csb-elbow-count-pill' },
                h('span', { className: 'csb-elbow-code-token', 'aria-hidden': 'true' }, '>_'),
                `肘击 ×${elbows}`,
              ),
              h('span', { className: 'csb-elbow-compact-meter' },
                h('span', { className: 'csb-elbow-compact-meter-label' }, 'pwsh 淤青'),
                h('span', { className: 'csb-elbow-bar csb-elbow-bar--mini', 'aria-hidden': 'true' },
                  h('span', { className: 'csb-elbow-bar-fill', style: { width: `${bruise}%` } }),
                ),
                h('span', { className: 'csb-elbow-compact-number' }, String(bruise), h('small', null, '/100')),
              ),
              chevron,
            ),
            burst,
          ),
        )
      }

      const sideDsh = h('div', { className: 'csb-elbow-side csb-elbow-side--dsh' },
        h('div', { className: 'csb-elbow-ident' },
          h('span', { className: 'csb-elbow-token csb-elbow-token--dsh' }, 'DSH', h(BiteIcon, { className: 'csb-elbow-tooth' })),
          h('span', { className: 'csb-elbow-ident-copy' },
            h('span', { className: 'csb-elbow-kicker' }, '受害者'),
            h('strong', { className: 'csb-elbow-side-title' }, 'DSH 被咬'),
          ),
        ),
        h('div', { className: 'csb-elbow-bite-label' }, lastBite.label),
        h('div', { className: 'csb-elbow-bite-meta' },
          lastBite.code && h('code', { className: 'csb-elbow-code-pill' }, lastBite.code),
          lastBite.detail && h('span', { className: 'csb-elbow-bite-detail', title: lastBite.detail }, lastBite.detail),
        ),
      )
      const sidePwsh = h('div', { className: 'csb-elbow-side csb-elbow-side--pwsh' },
        h('div', { className: 'csb-elbow-ident' },
          h('span', { className: 'csb-elbow-token csb-elbow-token--pwsh' }, '>_'),
          h('span', { className: 'csb-elbow-ident-copy' },
            h('span', { className: 'csb-elbow-kicker' }, '反击对象'),
            h('strong', { className: 'csb-elbow-side-title' }, 'pwsh 被肘击'),
          ),
          h('span', { className: 'csb-elbow-big-count', 'aria-label': `累计肘击 ${elbows} 次` }, `×${elbows}`),
        ),
        h('div', { className: 'csb-elbow-bruise-head' },
          h('span', null, '淤青值'),
          h('strong', { className: 'csb-elbow-bruise-number' }, String(bruise), h('small', null, '/100')),
        ),
        h('div', { className: 'csb-elbow-bar csb-elbow-bar--big', role: 'meter', 'aria-label': 'PowerShell 淤青值', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': bruise },
          h('span', { className: 'csb-elbow-bar-fill', style: { width: `${bruise}%` } }),
        ),
        h('div', { className: 'csb-elbow-bruise-foot' },
          lastPraise
            ? h('span', { className: 'csb-elbow-delta--good' }, `很乖，没有报错 · −${lastPraise.healed}`)
            : lastBite.delta > 0
              ? h('span', { className: 'csb-elbow-delta--hit' }, `本次淤青 +${lastBite.delta}`)
              : h('span', { className: 'csb-elbow-delta--hit' }, '淤青已封顶，肘击仍计数'),
          h('span', null, `连续咬人 ${consecutive} 次`),
        ),
      )
      const link = h('div', { className: 'csb-elbow-link', 'aria-hidden': 'true' },
        h('span', { className: 'csb-elbow-link-bite' }, '咬', h('span', { className: 'csb-elbow-link-glyph' }, '←')),
        h('span', { className: 'csb-elbow-link-elbow' }, h('span', { className: 'csb-elbow-link-glyph' }, '→'), '肘击'),
      )

      const logItems = timeline.map(entry => h('li', { key: entry.id, className: `csb-elbow-log-item is-${entry.kind}` },
        h('span', { className: 'csb-elbow-log-dot', 'aria-hidden': 'true' }),
        h('span', { className: 'csb-elbow-log-main' },
          entry.kind === 'bite'
            ? [h('b', { key: 'who' }, 'DSH 被咬'), ` · ${entry.label}`]
            : [h('b', { key: 'who' }, 'pwsh 很乖'), ' · 没有报错'],
        ),
        h('span', { className: 'csb-elbow-log-tag' },
          entry.kind === 'bite'
            ? `肘击 +1 · 淤青 ${entry.delta > 0 ? `+${entry.delta}` : '已满'}`
            : `淤青 ${entry.before}→${entry.after} · −${entry.healed}`,
        ),
      ))

      const clinic = h('div', { className: `csb-elbow-clinic${check ? ` is-${check.tone}` : ' is-quiet'}` },
        h('span', { className: 'csb-elbow-clinic-icon', 'aria-hidden': 'true' }, h(PulseIcon)),
        h('div', { className: 'csb-elbow-clinic-copy' },
          h('span', { className: 'csb-elbow-clinic-kicker' }, check ? '回合收尾 · 只读体检' : '只读体检 · 尚未到点'),
          h('strong', { className: 'csb-elbow-clinic-title' }, check ? check.title : `连续咬人 ${consecutive} 次 · 满 ${threshold} 次时体检`),
          h('span', { className: 'csb-elbow-clinic-detail' }, check ? check.detail : '只看看本机 pwsh 版本与官方稳定版；不自动更新、不切换 shell。'),
        ),
        check && h('div', { className: 'csb-elbow-advice' },
          h('b', null, '替代选项'),
          '如果不想继续用 PowerShell，可考虑 Git Bash 等替代；是否更新、是否更换，都由你决定。',
        ),
        h('div', { className: 'csb-elbow-boundary' },
          '只读体检', h('span', { className: 'csb-elbow-dot-sep' }, '·'), '不自动更新', h('span', { className: 'csb-elbow-dot-sep' }, '·'), '不切换 shell', h('span', { className: 'csb-elbow-dot-sep' }, '·'), '不发起审批',
        ),
      )

      return h('section', {
        className: rootClass,
        'data-csb-elbow': ELBOW_CARD_KIND,
        'aria-label': '互殴备案：pwsh 咬了 DSH，DSH 肘击 pwsh',
        onKeyDown: event => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            closeCard()
          }
        },
      },
        h('style', null, ELBOW_CSS),
        h('span', { className: 'csb-elbow-sr', 'aria-live': 'polite' }, summaryAnnouncement),
        h('div', { className: 'csb-elbow-card' },
          h('div', { className: 'csb-elbow-head' },
            h('div', { className: 'csb-elbow-heading' },
              h('div', { className: 'csb-elbow-title-line' },
                h('span', { className: 'csb-elbow-signal', 'aria-hidden': 'true' }),
                h('h3', { className: 'csb-elbow-title' }, '互殴备案'),
              ),
              h('span', { className: 'csb-elbow-subtitle' },
                h('b', { className: 'csb-elbow-word-pwsh' }, 'pwsh'), ' 咬了 ',
                h('b', { className: 'csb-elbow-word-dsh' }, 'DSH'), ' → ',
                h('b', { className: 'csb-elbow-word-dsh' }, 'DSH'), ' 肘击 ',
                h('b', { className: 'csb-elbow-word-pwsh' }, 'pwsh'),
              ),
            ),
            h('button', { type: 'button', ref: collapseRef, className: 'csb-elbow-collapse', 'aria-expanded': 'true', onClick: closeCard }, '收起', h(ElbowChevron)),
          ),
          h('div', { className: 'csb-elbow-duel' }, sideDsh, link, sidePwsh),
          h('div', { className: 'csb-elbow-log-wrap' },
            h('div', { className: 'csb-elbow-section-head' },
              h('span', { className: 'csb-elbow-section-title' }, '案发经过'),
              h('span', { className: 'csb-elbow-section-note' }, timeline.length > 0 ? `最近 ${timeline.length} 条` : '等待记录'),
            ),
            timeline.length > 0
              ? h('ol', { className: 'csb-elbow-log' }, logItems)
              : h('span', { className: 'csb-elbow-section-note' }, '还没有进入日志的肘击记录。'),
          ),
          clinic,
        ),
        burst,
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.inject(['uiConversation'], (scoped) => {
          scoped.effect(
            () => scoped.uiConversation.events.register(elbowCardDefinition),
            'cyber-stumbling-block: PowerShell injury card definition',
          )
        })
        ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
          name: 'conversation.chat.node',
          key: ELBOW_CARD_KIND,
        }, PowerShellElbowCard))
        ctx.inject(['configForms'], (scoped) => {
          const form = scoped.configForms.get(NAMESPACE)
          scoped.slots.inject('plugins.bundle.config', () => scoped.slots.register({
            name: 'plugins.bundle.config',
            key: BUNDLE_KEY,
            inject: () => ({ form }),
          }, ConfigPanel))
        })
      },
    }
  },
})
