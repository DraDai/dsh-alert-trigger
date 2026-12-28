#!/usr/bin/env node
/**
 * alert-trigger 转发器
 *
 * 作用：让生产机上跑在容器里的 alert-hook 能打到本机 DSH 的 alert-trigger 端点，
 * 同时**不把 DSH 暴露出去**。
 *
 * 设计取舍：
 *   - DSH 继续只听 127.0.0.1:8080（安全边界不变，本机浏览器访问方式不变）
 *   - 本进程只听一个 tailnet 地址的高位端口
 *   - 只放行 POST /alert-trigger/prompt 一条路径，其余一律 404
 *   - 来源必须是 tailnet 网段（100.64.0.0/10），其他来源 403
 *   - 可选共享令牌，与插件 config.token 对应
 *
 * 它不做任何业务判断，只是把这一条请求原样转给 127.0.0.1:8080。
 */

import { createServer, request as httpRequest } from 'node:http'

const LISTEN_HOST = process.env.RELAY_HOST ?? '127.0.0.1'
const LISTEN_PORT = Number(process.env.RELAY_PORT ?? '18080')
const UPSTREAM_HOST = process.env.DSH_HOST ?? '127.0.0.1'
const UPSTREAM_PORT = Number(process.env.DSH_PORT ?? '8080')
const ALLOWED_PATH = '/alert-trigger/prompt'
const TOKEN = (process.env.RELAY_TOKEN ?? '').trim()

/** tailnet 的 CGNAT 网段 100.64.0.0/10 */
function isTailnet(addr) {
  if (typeof addr !== 'string') return false
  const v4 = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(addr.replace(/^::ffff:/, ''))
  if (!v4) return addr === '::1' || addr === '127.0.0.1'
  const a = Number(v4[1])
  const b = Number(v4[2])
  return a === 100 && b >= 64 && b <= 127
}

function reply(res, status, obj) {
  const body = JSON.stringify(obj)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://placeholder')
  const remote = req.socket?.remoteAddress ?? ''

  if (!isTailnet(remote)) {
    console.log(JSON.stringify({ t: new Date().toISOString(), deny: 'not-tailnet', remote }))
    reply(res, 403, { error: 'tailnet-only' })
    return
  }
  if (req.method !== 'POST' || url.pathname !== ALLOWED_PATH) {
    console.log(JSON.stringify({ t: new Date().toISOString(), deny: 'path', path: url.pathname, method: req.method }))
    reply(res, 404, { error: 'not found' })
    return
  }
  if (TOKEN) {
    const auth = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '').trim()
    if (auth !== TOKEN) {
      console.log(JSON.stringify({ t: new Date().toISOString(), deny: 'token', remote }))
      reply(res, 401, { error: 'unauthorized' })
      return
    }
  }

  const chunks = []
  req.on('data', (c) => chunks.push(c))
  req.on('end', () => {
    const payload = Buffer.concat(chunks)
    const upstream = httpRequest({
      host: UPSTREAM_HOST,
      port: UPSTREAM_PORT,
      path: ALLOWED_PATH,
      method: 'POST',
      headers: {
        'content-type': req.headers['content-type'] ?? 'application/json',
        'content-length': payload.length,
        host: `${UPSTREAM_HOST}:${UPSTREAM_PORT}`,
      },
    }, (up) => {
      const out = []
      up.on('data', (c) => out.push(c))
      up.on('end', () => {
        const body = Buffer.concat(out)
        console.log(JSON.stringify({ t: new Date().toISOString(), fwd: 'ok', status: up.statusCode, bytes: body.length }))
        res.writeHead(up.statusCode ?? 502, {
          'content-type': up.headers['content-type'] ?? 'application/json; charset=utf-8',
          'content-length': body.length,
        })
        res.end(body)
      })
    })
    upstream.on('error', (err) => {
      console.log(JSON.stringify({ t: new Date().toISOString(), fwd: 'error', message: err.message }))
      reply(res, 502, { error: 'upstream-unreachable', message: err.message })
    })
    upstream.end(payload)
  })
})

server.listen(LISTEN_PORT, LISTEN_HOST, () => {
  console.log(JSON.stringify({
    t: new Date().toISOString(),
    ready: true,
    listen: `${LISTEN_HOST}:${LISTEN_PORT}`,
    upstream: `${UPSTREAM_HOST}:${UPSTREAM_PORT}${ALLOWED_PATH}`,
    token: TOKEN ? 'required' : 'none',
  }))
})
