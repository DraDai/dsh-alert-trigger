/**
 * alert-trigger — inject a user message into a DSH session, with a Web settings panel.
 *
 * External callers POST to the loopback-only endpoint. DSH Web users can choose a
 * target session and send a test message from Settings → Alert trigger.
 */
import { chmodSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

// Deliberately outside /api: DSH's client-connection owns the /api browser-auth layer.
const DEFAULT_PATH = '/alert-trigger/prompt'
const SETTINGS_PATH = '/alert-trigger/settings'
const SEND_PATH = '/alert-trigger/send'
const MAX_BODY_BYTES = 64 * 1024
const MAX_SESSION_ID_BYTES = 256

export const name = 'alert-trigger'
export const inject = ['webServer', 'sessionController']

function isLoopbackHost(hostHeader) {
  if (typeof hostHeader !== 'string' || !hostHeader) return false
  const raw = hostHeader.trim().toLowerCase()
  const host = raw.startsWith('[') ? raw.slice(1, raw.indexOf(']')) : raw.split(':')[0]
  if (host === 'localhost' || host === '::1' || host === '0.0.0.0' || host === '') return true
  return /^127\./.test(host)
}

function isLoopbackRequest(req) {
  const remote = req.socket?.remoteAddress ?? ''
  const isLoop = remote === '::1' || /^127\./.test(remote) || /^::ffff:127\./.test(remote)
  return isLoop || isLoopbackHost(req.headers?.host)
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function parseSessionId(value) {
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (text === '') return ''
  if (text.length > MAX_SESSION_ID_BYTES || /\s/.test(text)) return null
  return text
}

function stateFilePath() {
  const home = process.env.DSH_HOME && process.env.DSH_HOME.trim()
    ? process.env.DSH_HOME.trim()
    : join(homedir(), '.dsh')
  return join(home, 'alert-trigger.json')
}

function readTargetSessionId() {
  try {
    const parsed = JSON.parse(readFileSync(stateFilePath(), 'utf8'))
    const value = typeof parsed?.targetSessionId === 'string' ? parsed.targetSessionId.trim() : ''
    return parseSessionId(value) || ''
  } catch {
    return ''
  }
}

function writeTargetSessionId(value) {
  const file = stateFilePath()
  mkdirSync(dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
  writeFileSync(tmp, JSON.stringify({ targetSessionId: value, updatedAt: new Date().toISOString() }, null, 2) + '\n', { mode: 0o600 })
  renameSync(tmp, file)
  try { chmodSync(file, 0o600) } catch {}
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
  })
  res.end(body)
}

function requireOwner(peer, res) {
  if (peer?.principal?.kind === 'owner') return true
  sendJson(res, 403, { error: 'forbidden' })
  return false
}

function requireJsonContentType(req, res) {
  const essence = String(req.headers?.['content-type'] ?? '').split(';', 1)[0].trim().toLowerCase()
  if (essence === 'application/json') return true
  sendJson(res, 415, { error: 'unsupported-media-type', message: 'content-type must be application/json' })
  return false
}

async function readJsonBody(req) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > MAX_BODY_BYTES) {
      const error = new Error('request body too large')
      error.code = 'BODY_TOO_LARGE'
      throw error
    }
    chunks.push(chunk)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  let value
  try {
    value = text.trim() === '' ? {} : JSON.parse(text)
  } catch {
    const error = new Error('invalid json')
    error.code = 'INVALID_JSON'
    throw error
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    const error = new Error('invalid json')
    error.code = 'INVALID_JSON'
    throw error
  }
  return value
}

function sendBodyError(res, error) {
  if (error?.code === 'BODY_TOO_LARGE') {
    sendJson(res, 413, { error: 'payload-too-large' })
    return
  }
  if (error?.code === 'INVALID_JSON') {
    sendJson(res, 400, { error: 'invalid-json' })
    return
  }
  sendJson(res, 400, { error: 'read-failed' })
}

async function promptSession(ctx, { sessionId, text, mode, requestId, clientTimeZone }) {
  const id = nonEmptyString(sessionId)
  if (!id) return { status: 400, body: { error: 'sessionId is required' } }
  const content = nonEmptyString(text)
  if (!content) return { status: 400, body: { error: 'text is required' } }
  const normalizedMode = mode === 'steer' ? 'steer' : 'queue'
  const rid = nonEmptyString(requestId) ?? `alert-trigger-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`
  const tz = nonEmptyString(clientTimeZone)
  try {
    const result = await ctx.sessionController.prompt({
      requestId: rid,
      sessionId: id,
      mode: normalizedMode,
      content: [{ type: 'text', text: content }],
      ...(tz ? { clientTimeZone: tz } : {}),
    }, AbortSignal.timeout(30_000))
    return { status: 200, body: { accepted: result?.accepted === true, sessionId: id, requestId: rid, mode: normalizedMode } }
  } catch (error) {
    return { status: 502, body: { error: 'prompt-failed', code: error?.code ?? null, message: error?.message ?? String(error) } }
  }
}

export function apply(ctx, config = {}) {
  const path = nonEmptyString(config.path) ?? DEFAULT_PATH
  const token = nonEmptyString(config.token)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path,
    // Loopback-only alert injection: the plugin's own optional token handles auth.
    auth: 'anonymous',
    async handler(req, res) {
      if (!isLoopbackRequest(req)) { sendJson(res, 403, { error: 'loopback-only' }); return }
      if (token) {
        const auth = String(req.headers?.authorization ?? '').replace(/^Bearer\s+/i, '').trim()
        const q = new URL(req.url ?? '/', 'http://127.0.0.1').searchParams.get('token') ?? ''
        if (auth !== token && q !== token) {
          sendJson(res, 401, { error: 'unauthorized' })
          return
        }
      }
      let body
      try {
        body = await readJsonBody(req)
      } catch (error) {
        sendBodyError(res, error)
        return
      }
      const configuredTarget = readTargetSessionId()
      const sessionId = configuredTarget || nonEmptyString(body?.sessionId)
      const result = await promptSession(ctx, {
        sessionId,
        text: body?.text,
        mode: body?.mode,
        requestId: body?.requestId,
        clientTimeZone: body?.clientTimeZone,
      })
      sendJson(res, result.status, result.body)
    },
  }), `alert-trigger: ${path} route`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SETTINGS_PATH,
    auth: 'required',
    handler: async (req, res, peer) => {
      if (!requireOwner(peer, res)) return
      if (req.method === 'GET') {
        sendJson(res, 200, { ok: true, targetSessionId: readTargetSessionId() })
        return
      }
      if (req.method !== 'POST') {
        res.setHeader('allow', 'GET, POST')
        sendJson(res, 405, { error: 'method-not-allowed' })
        return
      }
      if (!requireJsonContentType(req, res)) return
      let body
      try {
        body = await readJsonBody(req)
      } catch (error) {
        sendBodyError(res, error)
        return
      }
      if (!Object.prototype.hasOwnProperty.call(body, 'targetSessionId')) {
        sendJson(res, 400, { error: 'targetSessionId is required' })
        return
      }
      const targetSessionId = parseSessionId(body.targetSessionId)
      if (targetSessionId === null) {
        sendJson(res, 400, { error: 'invalid targetSessionId' })
        return
      }
      try {
        writeTargetSessionId(targetSessionId)
        sendJson(res, 200, { ok: true, targetSessionId })
      } catch (error) {
        sendJson(res, 500, { error: 'save-failed', message: error?.message ?? String(error) })
      }
    },
  }), `alert-trigger: ${SETTINGS_PATH} route`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SEND_PATH,
    auth: 'required',
    handler: async (req, res, peer) => {
      if (!requireOwner(peer, res)) return
      if (req.method !== 'POST') {
        res.setHeader('allow', 'POST')
        sendJson(res, 405, { error: 'method-not-allowed' })
        return
      }
      if (!requireJsonContentType(req, res)) return
      let body
      try {
        body = await readJsonBody(req)
      } catch (error) {
        sendBodyError(res, error)
        return
      }
      const configuredTarget = readTargetSessionId()
      const sessionId = configuredTarget || nonEmptyString(body?.sessionId)
      const result = await promptSession(ctx, {
        sessionId,
        text: body?.text,
        mode: body?.mode,
        requestId: body?.requestId,
        clientTimeZone: body?.clientTimeZone,
      })
      sendJson(res, result.status, result.body)
    },
  }), `alert-trigger: ${SEND_PATH} route`)

  ctx.logger?.info?.(`alert-trigger: POST ${path} ready (loopback only${token ? ', token required' : ''}); settings at ${SETTINGS_PATH}`)
}
