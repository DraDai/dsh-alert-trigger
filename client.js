window.__ModuleLoader__.load({
  id: '@dradai/dsh-alert-trigger',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useRef, useState } = React

    const NS = 'dsh-alert-trigger'
    const SETTINGS_PATH = '/alert-trigger/settings'
    const SEND_PATH = '/alert-trigger/send'

    const dictionaries = {
      zh: {
        navLabel: '告警触发',
        targetTitle: '转发目标会话',
        targetDescription: '通过两级选择器先选择工作区，再选择会话；也可直接新建会话。设置后，外部发送到 /alert-trigger/prompt 的告警会转发到所选会话，并覆盖请求里的 sessionId；未选择目标时仍使用请求里的 sessionId。',
        targetLabel: '目标会话',
        targetPlaceholder: '选择工作区和会话',
        workspaceLabel: '工作区',
        sessionLabel: '会话',
        noTarget: '不指定（使用请求里的 sessionId）',
        newSession: '新建会话',
        savedMissing: '已保存的目标（不在当前列表）',
        noSessionsInWorkspace: '该工作区暂无会话，可选择「新建会话」。',
        noWorkspaces: '暂无可用工作区',
        savedWorkspaceUnavailable: '已保存的目标会话不在可用工作区中，请重新选择工作区或清除目标。',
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
        targetDescription: 'Use the two-level picker to choose a workspace first, then a session, or create a new session. When set, alerts posted to /alert-trigger/prompt are forwarded to the selected session, overriding any sessionId in the request. Clear the selection to use the request sessionId again.',
        targetLabel: 'Target session',
        targetPlaceholder: 'Choose a workspace and session',
        workspaceLabel: 'Workspace',
        sessionLabel: 'Session',
        noTarget: 'Not set (use sessionId from the request)',
        newSession: 'New session',
        savedMissing: 'Saved target (not in the current list)',
        noSessionsInWorkspace: 'This workspace has no sessions yet. Choose "New session".',
        noWorkspaces: 'No workspaces available',
        savedWorkspaceUnavailable: 'The saved target session is not in an available workspace. Choose a workspace again or clear the target.',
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
      '.dsh-alert-trigger-textarea { box-sizing: border-box; width: 100%; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-base, transparent); padding: 7px 10px; resize: vertical; min-height: 88px; }',
      '.dsh-alert-trigger-cascader { position: relative; }',
      '.dsh-alert-trigger-cascaderTrigger { box-sizing: border-box; width: 100%; height: 36px; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 10px; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-base, transparent); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; text-align: left; cursor: pointer; }',
      '.dsh-alert-trigger-cascaderTrigger:focus-visible, .dsh-alert-trigger-textarea:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }',
      '.dsh-alert-trigger-cascaderTrigger:disabled { opacity: 0.5; cursor: not-allowed; }',
      '.dsh-alert-trigger-cascaderValue, .dsh-alert-trigger-cascaderPlaceholder { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.dsh-alert-trigger-cascaderPlaceholder { color: var(--dsw-alias-label-tertiary); }',
      '.dsh-alert-trigger-cascaderArrow { width: 14px; height: 14px; flex: none; color: var(--dsw-alias-label-tertiary); transition: transform 0.15s ease; }',
      '.dsh-alert-trigger-cascaderTrigger[aria-expanded="true"] .dsh-alert-trigger-cascaderArrow { transform: rotate(180deg); }',
      '.dsh-alert-trigger-cascaderPanel { position: absolute; z-index: 20; top: calc(100% + 6px); left: 0; display: flex; box-sizing: border-box; width: min(560px, 100%); max-height: 280px; padding: 6px; border: 0.5px solid var(--dsw-alias-settings-card-stroke); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-settings-card-fill)); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18); }',
      '.dsh-alert-trigger-cascaderColumn { display: flex; flex-direction: column; gap: 2px; min-width: 0; max-height: 268px; overflow-y: auto; padding: 0 2px; }',
      '.dsh-alert-trigger-cascaderColumn:first-child { flex: 0 0 48%; }',
      '.dsh-alert-trigger-cascaderColumn:last-child { flex: 1 1 52%; border-left: 0.5px solid var(--dsw-alias-border-l4); padding-left: 6px; }',
      '.dsh-alert-trigger-cascaderColumnTitle { padding: 4px 8px; font-size: 12px; color: var(--dsw-alias-label-tertiary); }',
      '.dsh-alert-trigger-cascaderOption { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; box-sizing: border-box; padding: 7px 8px; border: 0; border-radius: var(--dsw-radius-sm); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; text-align: left; cursor: pointer; }',
      '.dsh-alert-trigger-cascaderOption:hover, .dsh-alert-trigger-cascaderOption.is-active { background: var(--dsw-alias-interactive-bg-hover); }',
      '.dsh-alert-trigger-cascaderOption.is-selected { background: var(--dsw-alias-interactive-bg-hover); font-weight: 500; }',
      '.dsh-alert-trigger-cascaderOption.is-action { color: var(--dsw-alias-state-business-primary, var(--dsw-alias-label-primary)); font-weight: 500; }',
      '.dsh-alert-trigger-cascaderOptionLabel { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.dsh-alert-trigger-cascaderOptionMeta { flex: none; color: var(--dsw-alias-label-tertiary); font-size: 11px; }',
      '.dsh-alert-trigger-cascaderCheck { flex: none; color: var(--dsw-alias-state-business-primary, var(--dsw-alias-label-secondary)); font-size: 12px; }',
      '.dsh-alert-trigger-cascaderEmpty { padding: 7px 8px; color: var(--dsw-alias-label-tertiary); font-size: 12px; }',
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
      const [savedTargetWorkspaceId, setSavedTargetWorkspaceId] = useState('')
      const [panelOpen, setPanelOpen] = useState(false)
      const [activeWorkspaceId, setActiveWorkspaceId] = useState('')
      const [loading, setLoading] = useState(true)
      const [saving, setSaving] = useState(false)
      const [creating, setCreating] = useState(false)
      const [saveStatus, setSaveStatus] = useState(null)
      const [message, setMessage] = useState('')
      const [sending, setSending] = useState(false)
      const [sendStatus, setSendStatus] = useState(null)
      const [copied, setCopied] = useState(false)
      const cascaderRef = useRef(null)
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

      useEffect(() => {
        if (!panelOpen) return
        function handlePointerDown(event) {
          if (cascaderRef.current && !cascaderRef.current.contains(event.target)) setPanelOpen(false)
        }
        function handleKeyDown(event) {
          if (event.key === 'Escape') setPanelOpen(false)
        }
        document.addEventListener('pointerdown', handlePointerDown)
        document.addEventListener('keydown', handleKeyDown)
        return () => {
          document.removeEventListener('pointerdown', handlePointerDown)
          document.removeEventListener('keydown', handleKeyDown)
        }
      }, [panelOpen])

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
          if (workspace) setSavedTargetWorkspaceId(workspace.id)
        }
        initialWorkspaceSynced.current = true
      }, [loading, workspaceState, workspaces, savedTargetId, sessionById])

      const activeWorkspace = workspaces.find(row => row.id === activeWorkspaceId) || null
      const visibleSessions = useMemo(() => {
        if (!activeWorkspace) return []
        const rows = []
        for (const id of activeWorkspace.activeSessionIds) {
          const row = sessionById.get(id)
          if (row && !row.blank) rows.push(row)
        }
        return rows
      }, [activeWorkspace, sessionById])

      async function saveTarget(nextId, workspaceId) {
        if (saving) return false
        const previousTarget = savedTargetId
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
          setSavedTargetWorkspaceId(nextId === '' ? '' : workspaceId)
          setSaveStatus({ kind: 'ok', text: t('saved') })
          return true
        } catch (error) {
          setTargetId(previousTarget)
          setSaveStatus({ kind: 'error', text: `${t('saveFailed')}: ${error?.message ?? String(error)}` })
          return false
        } finally {
          setSaving(false)
        }
      }

      function openPanel() {
        if (loading || saving || creating) return
        const valid = id => workspaces.some(row => row.id === id)
        if (savedTargetWorkspaceId && valid(savedTargetWorkspaceId)) setActiveWorkspaceId(savedTargetWorkspaceId)
        else if (activeWorkspaceId && valid(activeWorkspaceId)) setActiveWorkspaceId(activeWorkspaceId)
        else setActiveWorkspaceId(workspaces[0]?.id ?? '')
        setPanelOpen(true)
      }

      async function createNewSession(workspaceId) {
        if (loading || saving || creating) return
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
      const targetRow = targetId !== '' ? sessionById.get(targetId) : null
      const targetWorkspace = targetId !== '' ? (
        workspaces.find(row => row.id === savedTargetWorkspaceId)
        || workspaces.find(row => row.sessionIds.includes(targetId))
        || workspaces.find(row => row.path && row.path === targetRow?.cwd)
      ) : null
      const targetSessionLabel = targetRow ? (targetRow.blank ? t('newSession') : targetRow.title) : t('savedMissing')
      const triggerText = loading
        ? t('loading')
        : targetId === ''
          ? t('targetPlaceholder')
          : targetWorkspace
            ? `${targetWorkspace.title} / ${targetSessionLabel}`
            : `${t('savedMissing')} — ${shortId(targetId)}`
      const activeTargetOptionNeeded = targetId !== '' && activeWorkspace && savedTargetWorkspaceId === activeWorkspace.id && !visibleSessions.some(row => row.id === targetId)
      const sendDisabled = busy || sending || targetId === '' || message.trim() === ''

      return h(React.Fragment, null,
        h('style', null, CSS),
        h('div', { className: 'dsh-alert-trigger-settings' },
          h('section', { className: 'dsh-alert-trigger-card' },
            h('h2', { className: 'dsh-alert-trigger-heading' }, t('targetTitle')),
            h('p', { className: 'dsh-alert-trigger-desc' }, t('targetDescription')),
            h('div', { className: 'dsh-alert-trigger-field' },
              h('label', { className: 'dsh-alert-trigger-fieldLabel', htmlFor: 'dsh-alert-trigger-target' }, t('targetLabel')),
              h('div', { className: 'dsh-alert-trigger-cascader', ref: cascaderRef },
                h('button', {
                  type: 'button',
                  id: 'dsh-alert-trigger-target',
                  className: 'dsh-alert-trigger-cascaderTrigger',
                  disabled: busy,
                  'aria-haspopup': 'listbox',
                  'aria-expanded': panelOpen,
                  onClick: () => { if (panelOpen) setPanelOpen(false); else openPanel() },
                },
                  h('span', { className: targetId === '' ? 'dsh-alert-trigger-cascaderPlaceholder' : 'dsh-alert-trigger-cascaderValue' }, triggerText),
                  h('svg', { className: 'dsh-alert-trigger-cascaderArrow', viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
                    h('path', { d: 'M4 6l4 4 4-4' }),
                  ),
                ),
                panelOpen ? h('div', { className: 'dsh-alert-trigger-cascaderPanel', role: 'listbox', 'aria-label': t('targetLabel') },
                  h('div', { className: 'dsh-alert-trigger-cascaderColumn', role: 'group', 'aria-label': t('workspaceLabel') },
                    h('div', { className: 'dsh-alert-trigger-cascaderColumnTitle' }, t('workspaceLabel')),
                    h('button', {
                      type: 'button',
                      role: 'option',
                      'aria-selected': targetId === '',
                      className: `dsh-alert-trigger-cascaderOption${targetId === '' ? ' is-selected' : ''}`,
                      onClick: () => { setPanelOpen(false); void saveTarget('', '') },
                    },
                      h('span', { className: 'dsh-alert-trigger-cascaderOptionLabel' }, t('noTarget')),
                      targetId === '' ? h('span', { className: 'dsh-alert-trigger-cascaderCheck', 'aria-hidden': 'true' }, '✓') : null,
                    ),
                    workspaces.length === 0 && !workspacesLoading
                      ? h('div', { className: 'dsh-alert-trigger-cascaderEmpty' }, t('noWorkspaces'))
                      : null,
                    workspaces.map(row => h('button', {
                      key: row.id,
                      type: 'button',
                      role: 'option',
                      'aria-selected': savedTargetWorkspaceId === row.id,
                      className: `dsh-alert-trigger-cascaderOption${activeWorkspaceId === row.id ? ' is-active' : ''}`,
                      onClick: () => { setActiveWorkspaceId(row.id) },
                      onMouseEnter: () => { setActiveWorkspaceId(row.id) },
                    },
                      h('span', { className: 'dsh-alert-trigger-cascaderOptionLabel' }, row.title),
                      h('span', { className: 'dsh-alert-trigger-cascaderOptionMeta' }, shortId(row.id)),
                    )),
                  ),
                  h('div', { className: 'dsh-alert-trigger-cascaderColumn', role: 'group', 'aria-label': t('sessionLabel') },
                    h('div', { className: 'dsh-alert-trigger-cascaderColumnTitle' }, t('sessionLabel')),
                    !activeWorkspace
                      ? h('div', { className: 'dsh-alert-trigger-cascaderEmpty' }, workspacesLoading ? t('loadingWorkspaces') : t('noWorkspaces'))
                      : [
                          ...visibleSessions.map(row => h('button', {
                            key: row.id,
                            type: 'button',
                            role: 'option',
                            'aria-selected': targetId === row.id,
                            className: `dsh-alert-trigger-cascaderOption${targetId === row.id ? ' is-selected' : ''}`,
                            onClick: () => { setPanelOpen(false); void saveTarget(row.id, activeWorkspace.id) },
                          },
                            h('span', { className: 'dsh-alert-trigger-cascaderOptionLabel' }, row.title),
                            h('span', { className: 'dsh-alert-trigger-cascaderOptionMeta' }, shortId(row.id)),
                            targetId === row.id ? h('span', { className: 'dsh-alert-trigger-cascaderCheck', 'aria-hidden': 'true' }, '✓') : null,
                          )),
                          activeTargetOptionNeeded ? h('button', {
                            key: targetId,
                            type: 'button',
                            role: 'option',
                            'aria-selected': true,
                            className: 'dsh-alert-trigger-cascaderOption is-selected',
                            onClick: () => { setPanelOpen(false) },
                          },
                            h('span', { className: 'dsh-alert-trigger-cascaderOptionLabel' }, targetRow && !targetRow.blank ? targetRow.title : t('newSession')),
                            h('span', { className: 'dsh-alert-trigger-cascaderOptionMeta' }, shortId(targetId)),
                            h('span', { className: 'dsh-alert-trigger-cascaderCheck', 'aria-hidden': 'true' }, '✓'),
                          ) : null,
                          visibleSessions.length === 0 && !activeTargetOptionNeeded
                            ? h('div', { className: 'dsh-alert-trigger-cascaderEmpty' }, t('noSessionsInWorkspace'))
                            : null,
                          h('button', {
                            type: 'button',
                            role: 'option',
                            'aria-selected': false,
                            className: 'dsh-alert-trigger-cascaderOption is-action',
                            onClick: () => { setPanelOpen(false); void createNewSession(activeWorkspace.id) },
                          },
                            h('span', { className: 'dsh-alert-trigger-cascaderOptionLabel' }, `+ ${t('newSession')}`),
                          ),
                        ],
                  ),
                ) : null,
              ),
            ),
            loading ? h('div', { className: 'dsh-alert-trigger-hint' }, t('loading')) : null,
            !loading && workspacesLoading ? h('div', { className: 'dsh-alert-trigger-hint' }, t('loadingWorkspaces')) : null,
            !loading && targetId !== '' && !targetWorkspace && !workspacesLoading
              ? h('div', { className: 'dsh-alert-trigger-hint' }, t('savedWorkspaceUnavailable'))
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
