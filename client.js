/**
 * 赛博绊脚石 · Client 半边：在「插件 → 赛博绊脚石 → 设置」里渲染真正的配置表单。
 *
 * 不导入任何 Harness Client 包；只向 plugins.bundle.config 槽注册一个 React 组件，
 * 通过配置表单服务读写当前 profile 的 volatile 字段（立即生效，无需重启）。
 */
window.__ModuleLoader__.load({
  id: 'dsh-cyber-stumbling-block',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useState } = React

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
    ]

    const RHYTHM_FIELDS = [
      {
        key: 'ritualBudget', label: '整蛊预算',
        hint: '开启时每个回合最多安排一场主要演出：开场审批／风味轮盘、遇阻占卜、收尾题跋／哲学追问、外派工牌、进程追悼会彼此互斥。天气、卡纸、工位黄历等一句话旁白与安全闸门不占预算。关闭后允许同一回合叠加多种整蛊。',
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
          h('h3', null, '节奏控制'),
          h('span', null, '避免一个回合里多重奏')),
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

    return {
      inject: ['slots'],
      apply(ctx) {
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
