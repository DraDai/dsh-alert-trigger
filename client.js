window.__ModuleLoader__.load({
  id: '@dradai/dsh-alert-trigger',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useRef, useState } = React

    const NS = 'dsh-alert-trigger'
    const SETTINGS_PATH = '/alert-trigger/settings'
    const SEND_PATH = '/alert-trigger/send'
    const NEW_SESSION_OPTION = '__new__'
    const SAVED_TARGET_OPTION = '__saved__'

    const dictionaries = {
      zh: {
        navLabel: '告警触发',
        targetTitle: '转发目标会话',
        targetDescription: '先选择工作区，再选择会话。设置后，外部发送到 /alert-trigger/prompt 的告警会转发到所选会话，并覆盖请求里的 sessionId；未选择目标时仍使用请求里的 sessionId。',
        workspaceLabel: '工作区',
        sessionLabel: '会话',
        noTarget: '不指定（使用请求里的 sessionId）',
        selectSession: '请选择会话',
        newSession: '新建会话',
        savedMissing: '已保存的目标（不在当前列表）',
        noSessions: '暂无会话',
        noSessionsInWorkspace: '该工作区暂无会话，选择「新建会话」即可创建。',
        noWorkspaces: '暂无可用工作区',
        savedWorkspaceUnavailable: '已保存的目标会话不在可用工作区中，请重新选择工作区或清除目标。',
        workspacePendingHint: '已选择其他工作区，选择会话后将替换当前目标。',
        loading: '加载中…',
        loadingWorkspaces: '加载工作区…',
        saving: '保存中…',
        creatingSession: '正在新建会话…',
        saved: '已保存',
        saveFailed: '保存失败',
        createFailed: '新建会话失败',
        createUnavailable: '当前环境不支持新建会话',
        workspaceRequired: '请先选择工作区',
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
        targetDescription: 'Choose a workspace first, then a session. When set, alerts posted to /alert-trigger/prompt are forwarded to the selected session, overriding any sessionId in the request. Clear the selection to use the request sessionId again.',
        workspaceLabel: 'Workspace',
        sessionLabel: 'Session',
        noTarget: 'Not set (use sessionId from the request)',
        selectSession: 'Select a session',
        newSession: 'New session',
        savedMissing: 'Saved target (not in the current list)',
        noSessions: 'No sessions',
        noSessionsInWorkspace: 'This workspace has no sessions yet. Choose "New session" to create one.',
        noWorkspaces: 'No workspaces available',
        savedWorkspaceUnavailable: 'The saved target session is not in an available workspace. Choose a workspace again or clear the target.',
        workspacePendingHint: 'Another workspace is selected; choosing a session will replace the current target.',
        loading: 'Loading…',
        loadingWorkspaces: 'Loading workspaces…',
        saving: 'Saving…',
        creatingSession: 'Creating session…',
        saved: 'Saved',
        saveFailed: 'Save failed',
        createFailed: 'Could not create session',
        createUnavailable: 'Creating a session is not available in this environment',
        workspaceRequired: 'Select a workspace first',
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
      '.dsh-alert-trigger-field { display: flex; flex-direction: column; gap: 6px; }',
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

    function shortId(id) {
      return typeof id === 'string' && id.length > 10 ? '…' + id.slice(-8) : id
    }

    function AlertTriggerSettings(props) {
      const t = props.t
      const sessionsService = props.sessionsService
      const sessionState = typeof props.useSessions === 'function' ? props.useSessions(state => state) : null
      const workspaceState = typeof props.useWorkspaces === 'function' ? props.useWorkspaces(state => state) : null
      const [targetId, setTargetId] = useState('')
      const [savedTargetId, setSavedTargetId] = useState('')
      const [selectedWorkspaceId, setSelectedWorkspaceId] = useState('')
      const [savedTargetWorkspaceId, setSavedTargetWorkspaceId] = useState('')
      const [loading, setLoading] = useState(true)
      const [saving, setSaving] = useState(false)
      const [creating, setCreating] = useState(false)
      const [saveStatus, setSaveStatus] = useState(null)
      const [message, setMessage] = useState('')
      const [sending, setSending] = useState(false)
      const [sendStatus, setSendStatus] = useState(null)
      const [copied, setCopied] = useState(false)
      const initialWorkspaceSynced = useRef(false)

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

      const allSessions = useMemo(() => {
        if (!sessionState || !Array.isArray(sessionState.ids) || !sessionState.byId) return []
        const rows = []
        for (const id of sessionState.ids) {
          const row = sessionState.byId[id]
          if (!row) continue
          rows.push({
            id,
            title: row.displayTitle || row.title || id,
            blank: row.blank === true,
            cwd: row.cwd,
          })
        }
        return rows
      }, [sessionState])

      const sessionById = useMemo(() => {
        const map = new Map()
        for (const row of allSessions) map.set(row.id, row)
        return map
      }, [allSessions])

      const workspaces = useMemo(() => {
        if (!workspaceState || !Array.isArray(workspaceState.items)) return []
        const archived = new Set(Array.isArray(workspaceState.archivedSessionIds) ? workspaceState.archivedSessionIds : [])
        return workspaceState.items.map(item => {
          const sessionIds = Array.isArray(item.sessionIds) ? item.sessionIds : []
          return {
            id: item.workspaceId,
            title: item.title || item.path || item.workspaceId,
            path: item.path,
            sessionIds,
            activeSessionIds: sessionIds.filter(id => !archived.has(id)),
          }
        })
      }, [workspaceState])

      useEffect(() => {
        if (loading || initialWorkspaceSynced.current) return
        if (workspaceState !== null) {
          const ready = workspaceState.phase === 'ready' || workspaceState.state === 'error' || workspaces.length > 0
          if (!ready) return
        }
        if (savedTargetId !== '') {
          const workspace = workspaces.find(row => row.sessionIds.includes(savedTargetId))
            || workspaces.find(row => row.path && row.path === sessionById.get(savedTargetId)?.cwd)
          if (workspace) {
            setSelectedWorkspaceId(workspace.id)
            setSavedTargetWorkspaceId(workspace.id)
          }
        }
        initialWorkspaceSynced.current = true
      }, [loading, workspaceState, workspaces, savedTargetId, sessionById])

      const selectedWorkspace = workspaces.find(row => row.id === selectedWorkspaceId) || null
      const visibleSessions = useMemo(() => {
        if (!selectedWorkspace) return []
        const rows = []
        for (const id of selectedWorkspace.activeSessionIds) {
          const row = sessionById.get(id)
          if (row && !row.blank) rows.push(row)
        }
        return rows
      }, [selectedWorkspace, sessionById])

      async function saveTarget(nextId, workspaceId) {
        if (saving) return false
        const previousTarget = savedTargetId
        const previousWorkspace = selectedWorkspaceId
        setTargetId(nextId)
        setSelectedWorkspaceId(nextId === '' ? '' : workspaceId)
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
          setSavedTargetWorkspaceId(nextId === '' ? '' : workspaceId)
          setSaveStatus({ kind: 'ok', text: t('saved') })
          return true
        } catch (error) {
          setTargetId(previousTarget)
          setSelectedWorkspaceId(previousWorkspace)
          setSaveStatus({ kind: 'error', text: `${t('saveFailed')}: ${error?.message ?? String(error)}` })
          return false
        } finally {
          setSaving(false)
        }
      }

      function handleWorkspaceChange(event) {
        const next = event.target.value
        if (saving || creating) return
        if (next === '') {
          void saveTarget('', '')
          return
        }
        if (next === SAVED_TARGET_OPTION) return
        setSelectedWorkspaceId(next)
        setSaveStatus(null)
      }

      async function createNewSession() {
        if (loading || saving || creating) return
        const workspaceId = selectedWorkspaceId
        if (!workspaceId) {
          setSaveStatus({ kind: 'error', text: t('workspaceRequired') })
          return
        }
        if (!sessionsService || typeof sessionsService.create !== 'function') {
          setSaveStatus({ kind: 'error', text: t('createUnavailable') })
          return
        }
        setCreating(true)
        setSaveStatus(null)
        try {
          const createdId = await sessionsService.create({ workspaceId })
          if (typeof createdId !== 'string' || createdId === '') throw new Error(t('createFailed'))
          await saveTarget(createdId, workspaceId)
        } catch (error) {
          setSaveStatus({ kind: 'error', text: `${t('createFailed')}: ${error?.message ?? String(error)}` })
        } finally {
          setCreating(false)
        }
      }

      function handleSessionChange(event) {
        const next = event.target.value
        if (saving || creating) return
        if (next === NEW_SESSION_OPTION) {
          void createNewSession()
          return
        }
        if (next === '') return
        void saveTarget(next, selectedWorkspaceId)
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

      const busy = loading || saving || creating
      const workspacesLoading = workspaceState?.phase === 'pending'
      const targetInSelectedWorkspace = targetId !== '' && selectedWorkspaceId !== '' && savedTargetWorkspaceId === selectedWorkspaceId
      const targetRow = targetId !== '' ? sessionById.get(targetId) : null
      const targetOptionNeeded = targetInSelectedWorkspace && !visibleSessions.some(row => row.id === targetId)
      const sessionSelectValue = targetInSelectedWorkspace ? targetId : ''
      const workspaceSelectValue = selectedWorkspaceId || (targetId !== '' && savedTargetWorkspaceId === '' ? SAVED_TARGET_OPTION : '')
      const sendDisabled = busy || sending || targetId === '' || message.trim() === ''

      return h(React.Fragment, null,
        h('style', null, CSS),
        h('div', { className: 'dsh-alert-trigger-settings' },
          h('section', { className: 'dsh-alert-trigger-card' },
            h('h2', { className: 'dsh-alert-trigger-heading' }, t('targetTitle')),
            h('p', { className: 'dsh-alert-trigger-desc' }, t('targetDescription')),
            h('div', { className: 'dsh-alert-trigger-field' },
              h('label', { className: 'dsh-alert-trigger-fieldLabel', htmlFor: 'dsh-alert-trigger-workspace' }, t('workspaceLabel')),
              h('select', {
                id: 'dsh-alert-trigger-workspace',
                className: 'dsh-alert-trigger-select',
                value: workspaceSelectValue,
                disabled: busy,
                onChange: handleWorkspaceChange,
              },
                h('option', { value: '' }, t('noTarget')),
                targetId !== '' && savedTargetWorkspaceId === ''
                  ? h('option', { key: SAVED_TARGET_OPTION, value: SAVED_TARGET_OPTION }, `${t('savedMissing')} — ${shortId(targetId)}`)
                  : null,
                workspaces.map(row => h('option', { key: row.id, value: row.id }, `${row.title} · ${shortId(row.id)}`)),
              ),
            ),
            h('div', { className: 'dsh-alert-trigger-field' },
              h('label', { className: 'dsh-alert-trigger-fieldLabel', htmlFor: 'dsh-alert-trigger-target' }, t('sessionLabel')),
              h('select', {
                id: 'dsh-alert-trigger-target',
                className: 'dsh-alert-trigger-select',
                value: sessionSelectValue,
                disabled: busy || !selectedWorkspace,
                onChange: handleSessionChange,
              },
                h('option', { value: '', disabled: true }, t('selectSession')),
                targetOptionNeeded
                  ? h('option', { key: targetId, value: targetId }, `${targetRow && !targetRow.blank ? targetRow.title : t('newSession')} · ${shortId(targetId)}`)
                  : null,
                visibleSessions.map(row => h('option', { key: row.id, value: row.id }, `${row.title} · ${shortId(row.id)}`)),
                h('option', { key: NEW_SESSION_OPTION, value: NEW_SESSION_OPTION }, t('newSession')),
              ),
            ),
            loading ? h('div', { className: 'dsh-alert-trigger-hint' }, t('loading')) : null,
            !loading && workspacesLoading ? h('div', { className: 'dsh-alert-trigger-hint' }, t('loadingWorkspaces')) : null,
            !loading && !workspacesLoading && workspaces.length === 0 ? h('div', { className: 'dsh-alert-trigger-hint' }, t('noWorkspaces')) : null,
            !loading && selectedWorkspace && visibleSessions.length === 0 && !targetInSelectedWorkspace
              ? h('div', { className: 'dsh-alert-trigger-hint' }, t('noSessionsInWorkspace'))
              : null,
            !loading && targetId !== '' && savedTargetWorkspaceId === ''
              ? h('div', { className: 'dsh-alert-trigger-hint' }, t('savedWorkspaceUnavailable'))
              : null,
            !loading && targetId !== '' && selectedWorkspaceId !== '' && savedTargetWorkspaceId !== '' && selectedWorkspaceId !== savedTargetWorkspaceId
              ? h('div', { className: 'dsh-alert-trigger-hint' }, t('workspacePendingHint'))
              : null,
            creating ? h('div', { className: 'dsh-alert-trigger-hint' }, t('creatingSession')) : null,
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
      inject: ['slots', 'locale', 'sessions'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, dictionaries), 'dsh-alert-trigger: dictionaries')
        const t = ctx.locale.bind(NS)
        const BoundAlertTriggerSettings = props => h(AlertTriggerSettings, { ...props, sessionsService: ctx.sessions })
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'alert-trigger',
          order: 36,
          label: () => t('navLabel'),
          locale: NS,
        }, BoundAlertTriggerSettings))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: 'alert-trigger',
          locale: NS,
        }, AlertIcon))
      },
    }
  },
})
