/**
 * alert-trigger —— 把一条消息注入指定 DSH 会话，从而真正让 agent 跑一轮。
 *
 * 为什么需要它：dsh-im 的 `/api/dsh-im/delivery/messages` 只做「投递」
 * （往会话地址发一条文本），不创建也不驱动 turn；DSH 内部真正能驱动一轮的是
 * `sessionController.prompt()`（dsh-api-session-controller 上 @Remote('prompt') 的公开方法），
 * 它不对 HTTP 暴露。本插件不改 dsh-im，只把那一个能力包成本地 HTTP 端点，
 * 让 alert_hook 这类外部程序也能触发会话。
 *
 * 安全边界：只接受 loopback 请求；配置了 token 时额外要求匹配。
 * 调用方可以指定任意 sessionId，所以**不要把它暴露到公网**。
 */

// 刻意不用 /api 前缀：client-connection 已把整个 /api 注册为自己的路由，
// 其下的请求都会先过 DSH 的浏览器鉴权，轮不到本插件。
const DEFAULT_PATH = '/alert-trigger/prompt'

export const name = 'alert-trigger'

/** 注册 WebServer 精确路由（不走 /api 认证层），以及驱动会话的那一个方法。 */
export const inject = ['webServer', 'sessionController']

function isLoopbackHost(hostHeader) {
  if (typeof hostHeader !== 'string' || !hostHeader) return false
  // Host 可能是 "127.0.0.1:8080"、"[::1]:8080"、"localhost:8080"
  const raw = hostHeader.trim().toLowerCase()
  const host = raw.startsWith('[')
    ? raw.slice(1, raw.indexOf(']'))
    : raw.split(':')[0]
  if (host === 'localhost' || host === '::1' || host === '0.0.0.0' || host === '') return true
  return /^127\./.test(host)
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

export function apply(ctx, config = {}) {
  const path = nonEmptyString(config.path) ?? DEFAULT_PATH
  const token = nonEmptyString(config.token)

  const route = {
    kind: 'exact',
    path,
    // DSH 0.3.0-rc.1 起 webServer 对注册路由默认执行 auth:'required'（host token）准入。
    // 本端点是 loopback-only 的告警注入口，凭据由插件自己的 token 处理，
    // 故声明 anonymous 跳过 host token 校验；来源检查仍由 Connection 对匿名路由执行。
    auth: 'anonymous',
    async handler(req, res) {
      const send = (status, value) => {
        const body = JSON.stringify(value)
        res.writeHead(status, {
          'content-type': 'application/json; charset=utf-8',
          'content-length': Buffer.byteLength(body),
          'cache-control': 'no-store',
        })
        res.end(body)
      }

      // 只接受回环地址：外部物理上到不了，这里是纵深防御
      const remote = req.socket?.remoteAddress ?? ''
      const isLoop = remote === '::1' || /^127\./.test(remote) || /^::ffff:127\./.test(remote)
      if (!isLoop && !isLoopbackHost(req.headers?.host)) {
        send(403, { error: 'loopback-only' })
        return
      }

      if (token) {
        const auth = String(req.headers?.authorization ?? '').replace(/^Bearer\s+/i, '').trim()
        const q = new URL(req.url ?? '/', 'http://127.0.0.1').searchParams.get('token') ?? ''
        if (auth !== token && q !== token) {
          send(401, { error: 'unauthorized' })
          return
        }
      }

      // 读 body
      let raw = ''
      try {
        for await (const chunk of req) raw += chunk
      } catch {
        send(400, { error: 'read-failed' })
        return
      }
      let body
      try {
        body = raw ? JSON.parse(raw) : {}
      } catch {
        send(400, { error: 'invalid-json' })
        return
      }

      const sessionId = nonEmptyString(body?.sessionId)
      const text = nonEmptyString(body?.text)
      if (!sessionId) { send(400, { error: 'sessionId is required' }); return }
      if (!text) { send(400, { error: 'text is required' }); return }

      const mode = body?.mode === 'steer' ? 'steer' : 'queue'
      const requestId = nonEmptyString(body?.requestId)
        ?? `alert-trigger-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`
      const clientTimeZone = nonEmptyString(body?.clientTimeZone)

      try {
        const result = await ctx.sessionController.prompt({
          requestId,
          sessionId,
          mode,
          content: [{ type: 'text', text }],
          ...(clientTimeZone ? { clientTimeZone } : {}),
        }, AbortSignal.timeout(30_000))
        send(200, { accepted: result?.accepted === true, sessionId, requestId, mode })
      } catch (error) {
        send(502, {
          error: 'prompt-failed',
          code: error?.code ?? null,
          message: error?.message ?? String(error),
        })
      }
    },
  }

  ctx.effect(() => ctx.webServer.register(route), `alert-trigger: ${path} route`)
  ctx.logger?.info?.(`alert-trigger: POST ${path} ready (loopback only${token ? ', token required' : ''})`)
}