window.__ModuleLoader__.load({
  id: '@dradai/dsh-alert-trigger',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useState } = React

    const NS = 'dsh-alert-trigger'
    const SETTINGS_PATH = '/alert-trigger/settings'
    const SEND_PATH = '/alert-trigger/send'

    const dictionaries = {
      zh: {
        navLabel: '告警触发',
        targetTitle: '转发目标会话',
        targetDescription: '设置后，外部发送到 /alert-trigger/prompt 的告警会转发到所选会话，并覆盖请求里的 sessionId；未选择时仍使用请求里的 sessionId。',
        targetLabel: '目标会话',
        noTarget: '不指定（使用请求里的 sessionId）',
        savedMissing: '已保存的目标（不在当前列表）',
        noSessions: '暂无会话',
        loading: '加载中…',
        saving: '保存中…',
        saved: '已保存',
        saveFailed: '保存失败',
        loadFailed: '读取设置失败',
        currentTarget: '当前目标会话 ID',
        copy: '复制',
        copied: '已复制',
        noTargetHint: '尚未选择目标会话，外部请求需要自带 sessionId。',
        sendTitle: '手动发送测试消息',
        sendDescription: '向当前目标会话注入一条用户消息（queue 模式），用于测试告警触发链路。',
        messageLabel: '消息内容',
        messagePlaceholder: '输入要注入会话的消息…',
        send: '发送',
        sending: '发送中…',
        sendSucceeded: '已发送到会话',
        sendFailed: '发送失败',
      },
      en: {
        navLabel: 'Alert trigger',
        targetTitle: 'Forwarding target session',
        targetDescription: 'When set, alerts posted to /alert-trigger/prompt are forwarded to the selected session, overriding any sessionId in the request. Clear the selection to use the request sessionId again.',
        targetLabel: 'Target session',
        noTarget: 'Not set (use sessionId from the request)',
        savedMissing: 'Saved target (not in the current list)',
        noSessions: 'No sessions',
        loading: 'Loading…',
        saving: 'Saving…',
        saved: 'Saved',
        saveFailed: 'Save failed',
        loadFailed: 'Could not load settings',
        currentTarget: 'Current target session ID',
        copy: 'Copy',
        copied: 'Copied',
        noTargetHint: 'No target session selected; external requests must provide sessionId.',
        sendTitle: 'Send a test message',
        sendDescription: 'Inject a user message into the current target session (queue mode) to test the alert trigger path.',
        messageLabel: 'Message',
        messagePlaceholder: 'Enter a message to inject into the session…',
        send: 'Send',
        sending: 'Sending…',
        sendSucceeded: 'Sent to session',
        sendFailed: 'Send failed',
      },
    }

    const CSS = [
      '.dsh-alert-trigger-settings { display: flex; flex-direction: column; gap: 16px; padding: 8px 0; font-size: 13px; line-height: 22px; color: var(--dsw-alias-label-primary); }',
      '.dsh-alert-trigger-card { display: flex; flex-direction: column; gap: 10px; padding: 12px 16px; border: 0.5px solid var(--dsw-alias-settings-card-stroke); border-radius: var(--dsw-radius-xl); background: var(--dsw-alias-settings-card-fill); }',
      '.dsh-alert-trigger-heading { margin: 0; font-size: 14px; line-height: 22px; font-weight: 500; }',
      '.dsh-alert-trigger-desc { margin: 0; color: var(--dsw-alias-label-tertiary); }',
      '.dsh-alert-trigger-fieldLabel { font-size: 13px; color: var(--dsw-alias-label-secondary); }',
      '.dsh-alert-trigger-select, .dsh-alert-trigger-textarea { box-sizing: border-box; width: 100%; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-base, transparent); padding: 7px 10px; }',
      '.dsh-alert-trigger-select { height: 36px; padding: 0 10px; }',
      '.dsh-alert-trigger-select:focus-visible, .dsh-alert-trigger-textarea:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }',
      '.dsh-alert-trigger-textarea { resize: vertical; min-height: 88px; }',
      '.dsh-alert-trigger-select:disabled { opacity: 0.5; cursor: not-allowed; }',
      '.dsh-alert-trigger-idRow { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; color: var(--dsw-alias-label-tertiary); }',
      '.dsh-alert-trigger-idRow code { flex: 1; min-width: 0; overflow-wrap: anywhere; font-family: var(--dsw-font-family-mono, ui-monospace, monospace); font-size: 12px; color: var(--dsw-alias-label-secondary); }',
      '.dsh-alert-trigger-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }',
      '.dsh-alert-trigger-primary, .dsh-alert-trigger-secondary { height: 34px; padding: 0 14px; border-radius: var(--dsw-radius-md); font: inherit; font-size: 13px; cursor: pointer; }',
      '.dsh-alert-trigger-primary { border: 0.5px solid transparent; background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); font-weight: 500; }',
      '.dsh-alert-trigger-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }',
      '.dsh-alert-trigger-secondary { border: 0.5px solid var(--dsw-alias-border-l3); background: transparent; color: var(--dsw-alias-label-primary); }',
      '.dsh-alert-trigger-secondary:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }',
      '.dsh-alert-trigger-primary:disabled, .dsh-alert-trigger-secondary:disabled { opacity: 0.4; cursor: not-allowed; }',
      '.dsh-alert-trigger-status { color: var(--dsw-alias-label-tertiary); }',
      '.dsh-alert-trigger-status[data-tone="ok"] { color: var(--dsw-alias-state-success-primary, var(--dsw-alias-label-secondary)); }',
      '.dsh-alert-trigger-status[data-tone="error"] { color: var(--dsw-alias-state-error-primary); }',
      '.dsh-alert-trigger-hint { color: var(--dsw-alias-label-tertiary); font-size: 12px; }',
    ].join('\n')

    function shortSessionId(id) {
      return typeof id === 'string' && id.length > 10 ? '…' + id.slice(-8) : id
    }

    function AlertTriggerSettings(props) {
      const t = props.t
      const sessionState = typeof props.useSessions === 'function' ? props.useSessions(state => state) : null
      const [targetId, setTargetId] = useState('')
      const [savedTargetId, setSavedTargetId] = useState('')
      const [loading, setLoading] = useState(true)
      const [saving, setSaving] = useState(false)
      const [saveStatus, setSaveStatus] = useState(null)
      const [message, setMessage] = useState('')
      const [sending, setSending] = useState(false)
      const [sendStatus, setSendStatus] = useState(null)
      const [copied, setCopied] = useState(false)

      useEffect(() => {
        let cancelled = false
        async function load() {
          try {
            const response = await fetch(SETTINGS_PATH, {
              headers: { accept: 'application/json' },
              credentials: 'same-origin',
              cache: 'no-store',
            })
            const data = await response.json().catch(() => null)
            if (!response.ok) throw new Error(data?.message || data?.error || `HTTP ${response.status}`)
            if (cancelled) return
            const id = typeof data?.targetSessionId === 'string' ? data.targetSessionId : ''
            setTargetId(id)
            setSavedTargetId(id)
            setLoading(false)
          } catch (error) {
            if (cancelled) return
            setLoading(false)
            setSaveStatus({ kind: 'error', text: `${t('loadFailed')}: ${error?.message ?? String(error)}` })
          }
        }
        void load()
        return () => { cancelled = true }
      }, [])

      const sessions = useMemo(() => {
        if (!sessionState || !Array.isArray(sessionState.ids) || !sessionState.byId) return []
        const rows = []
        for (const id of sessionState.ids) {
          const row = sessionState.byId[id]
          if (!row) continue
          rows.push({ id, title: row.displayTitle || row.title || id })
        }
        return rows
      }, [sessionState])

      async function saveTarget(nextId) {
        if (saving) return
        const previous = savedTargetId
        setTargetId(nextId)
        setSaving(true)
        setSaveStatus(null)
        try {
          const response = await fetch(SETTINGS_PATH, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            credentials: 'same-origin',
            cache: 'no-store',
            body: JSON.stringify({ targetSessionId: nextId }),
          })
          const data = await response.json().catch(() => null)
          if (!response.ok) throw new Error(data?.message || data?.error || `HTTP ${response.status}`)
          const saved = typeof data?.targetSessionId === 'string' ? data.targetSessionId : nextId
          setSavedTargetId(saved)
          setTargetId(saved)
          setSaveStatus({ kind: 'ok', text: t('saved') })
        } catch (error) {
          setTargetId(previous)
          setSaveStatus({ kind: 'error', text: `${t('saveFailed')}: ${error?.message ?? String(error)}` })
        } finally {
          setSaving(false)
        }
      }

      async function copyTargetId() {
        try {
          await navigator.clipboard.writeText(targetId)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        } catch {}
      }

      async function sendMessage() {
        const text = message.trim()
        if (sending || text === '' || targetId === '') return
        setSending(true)
        setSendStatus(null)
        try {
          const response = await fetch(SEND_PATH, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            credentials: 'same-origin',
            cache: 'no-store',
            body: JSON.stringify({ sessionId: targetId, text, mode: 'queue' }),
          })
          const data = await response.json().catch(() => null)
          if (!response.ok || data?.accepted !== true) {
            throw new Error(data?.message || data?.error || data?.code || `HTTP ${response.status}`)
          }
          setSendStatus({ kind: 'ok', text: t('sendSucceeded') })
          setMessage('')
        } catch (error) {
          setSendStatus({ kind: 'error', text: `${t('sendFailed')}: ${error?.message ?? String(error)}` })
        } finally {
          setSending(false)
        }
      }

      const targetKnown = targetId === '' || sessions.some(row => row.id === targetId)
      const sendDisabled = loading || saving || sending || targetId === '' || message.trim() === ''

      return h(React.Fragment, null,
        h('style', null, CSS),
        h('div', { className: 'dsh-alert-trigger-settings' },
          h('section', { className: 'dsh-alert-trigger-card' },
            h('h2', { className: 'dsh-alert-trigger-heading' }, t('targetTitle')),
            h('p', { className: 'dsh-alert-trigger-desc' }, t('targetDescription')),
            h('label', { className: 'dsh-alert-trigger-fieldLabel', htmlFor: 'dsh-alert-trigger-target' }, t('targetLabel')),
            h('select', {
              id: 'dsh-alert-trigger-target',
              className: 'dsh-alert-trigger-select',
              value: targetId,
              disabled: loading || saving,
              onChange: event => { void saveTarget(event.target.value) },
            },
              h('option', { value: '' }, t('noTarget')),
              targetId !== '' && !targetKnown
                ? h('option', { key: targetId, value: targetId }, `${t('savedMissing')} — ${shortSessionId(targetId)}`)
                : null,
              sessions.map(row => h('option', { key: row.id, value: row.id }, `${row.title} · ${shortSessionId(row.id)}`)),
            ),
            loading ? h('div', { className: 'dsh-alert-trigger-hint' }, t('loading')) : null,
            !loading && sessions.length === 0 ? h('div', { className: 'dsh-alert-trigger-hint' }, t('noSessions')) : null,
            saving ? h('div', { className: 'dsh-alert-trigger-hint' }, t('saving')) : null,
            saveStatus ? h('div', { className: 'dsh-alert-trigger-status', 'data-tone': saveStatus.kind }, saveStatus.text) : null,
            !loading && targetId !== ''
              ? h('div', { className: 'dsh-alert-trigger-idRow' },
                  h('span', null, t('currentTarget')),
                  h('code', null, targetId),
                  h('button', { type: 'button', className: 'dsh-alert-trigger-secondary', onClick: () => { void copyTargetId() } }, copied ? t('copied') : t('copy')),
                )
              : null,
            !loading && targetId === ''
              ? h('div', { className: 'dsh-alert-trigger-hint' }, t('noTargetHint'))
              : null,
          ),
          h('section', { className: 'dsh-alert-trigger-card' },
            h('h2', { className: 'dsh-alert-trigger-heading' }, t('sendTitle')),
            h('p', { className: 'dsh-alert-trigger-desc' }, t('sendDescription')),
            h('label', { className: 'dsh-alert-trigger-fieldLabel', htmlFor: 'dsh-alert-trigger-message' }, t('messageLabel')),
            h('textarea', {
              id: 'dsh-alert-trigger-message',
              className: 'dsh-alert-trigger-textarea',
              value: message,
              rows: 4,
              placeholder: t('messagePlaceholder'),
              onChange: event => { setMessage(event.target.value) },
            }),
            h('div', { className: 'dsh-alert-trigger-actions' },
              h('button', {
                type: 'button',
                className: 'dsh-alert-trigger-primary',
                disabled: sendDisabled,
                onClick: () => { void sendMessage() },
              }, sending ? t('sending') : t('send')),
              sendStatus ? h('span', { className: 'dsh-alert-trigger-status', 'data-tone': sendStatus.kind }, sendStatus.text) : null,
            ),
          ),
        ),
      )
    }

    function AlertIcon(props) {
      const size = typeof props?.size === 'number' ? props.size : 16
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.4,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        style: { display: 'block', opacity: props?.active === false ? 0.75 : 1 },
      },
        h('path', { d: 'M8 2.2a3.7 3.7 0 0 0-3.7 3.7c0 4.1-1.6 5-1.6 5h10.6s-1.6-.9-1.6-5A3.7 3.7 0 0 0 8 2.2Z' }),
        h('path', { d: 'M6.4 13a1.8 1.8 0 0 0 3.2 0' }),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, dictionaries), 'dsh-alert-trigger: dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'alert-trigger',
          order: 36,
          label: () => t('navLabel'),
          locale: NS,
        }, AlertTriggerSettings))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: 'alert-trigger',
          locale: NS,
        }, AlertIcon))
      },
    }
  },
})
