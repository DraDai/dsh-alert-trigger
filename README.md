# `@dradai/dsh-alert-trigger`

English | [中文](README.zh.md)

A DSH plugin that exposes a loopback HTTP endpoint for injecting a user message into a DSH session and starting an agent run. External systems such as alert hooks can use it to trigger an investigation without a manual mention in chat.

[![DSH](https://img.shields.io/badge/DSH-0.3.0--rc.1%2B-4d6bfe?style=flat-square)](https://github.com/deepseek-ai/deepseek-harness)

## Compatibility

| Item | Value |
|---|---|
| DSH (`engines.dsh`) | `^0.3.0-rc.1` |
| Verified DSH | `0.3.0-rc.2` |
| Node.js | 24 |

## Installation

Install into the `web` profile from GitHub:

```sh
dsh plugin --profile web add github:DraDai/dsh-alert-trigger
```

From a local checkout, or through **Plugins → Add plugin** with this directory:

```sh
dsh plugin --profile web add /path/to/dsh-alert-trigger
```

This is a host-only plugin. After changing `index.js`, restart DSH Web to load the new code.

## Endpoint

`POST /alert-trigger/prompt` — loopback-only.

> The path deliberately avoids the `/api` prefix: DSH's client-connection owns all `/api` routes and applies browser authentication there, so this plugin registers its own route at the root path.

```sh
curl -X POST http://127.0.0.1:8080/alert-trigger/prompt \
  -H 'content-type: application/json' \
  -d '{
    "sessionId": "session-xxxxxxxx-....",
    "text": "Investigate the staging API 502 and propose a concrete fix.",
    "mode": "queue",
    "clientTimeZone": "Asia/Shanghai"
  }'
```

Success response: `{"accepted":true,"sessionId":"...","requestId":"...","mode":"queue"}`.

| Field | Required | Description |
|---|---|---|
| `sessionId` | yes | Target DSH session ID. |
| `text` | yes | User message text to inject. |
| `mode` | no | `queue` (default) starts a new turn; `steer` inserts a message into a running turn. |
| `requestId` | no | Idempotency identifier; generated when omitted. |
| `clientTimeZone` | no | IANA time zone, for example `Asia/Shanghai`. |

Status codes: `200` accepted, `400` missing or invalid parameters, `401` token mismatch, `403` non-loopback source, `502` prompt failed (for example `session/not-found`).

## Configuration

The plugin's `cordis.patch.yml` row accepts:

- `path`: endpoint path, default `/alert-trigger/prompt`.
- `token`: optional shared token. When set, requests must send `Authorization: Bearer <token>` or `?token=<token>`.

## Security

- The endpoint accepts loopback sources only. Do not expose it to a public network.
- The endpoint does not authorize the target session: a caller may name any `sessionId`. Treat alert-triggered messages as messages from the user and use it for read-only investigation; require human confirmation for write actions.
- Prefer setting the shared token when another local process can send requests to the port.

## Relay

`relay/relay.mjs` is an optional Node.js relay for deployments where an external caller (for example a container on a tailnet) must reach the loopback DSH endpoint without exposing DSH itself. It listens on `RELAY_HOST:RELAY_PORT`, accepts only `POST /alert-trigger/prompt`, allows loopback and tailnet (`100.64.0.0/10`) sources, and forwards the request to `DSH_HOST:DSH_PORT`. Configure it with `relay/relay.env` (copy `relay/relay.env.example`):

- `RELAY_HOST`, `RELAY_PORT`: relay listen address and port.
- `DSH_HOST`, `DSH_PORT`: loopback DSH Web address and port.
- `RELAY_TOKEN`: optional shared token checked against `Authorization: Bearer <token>`.

`relay/relay.env` is local configuration and is excluded from version control.

## Requirements and limitations

- Host-only plugin: it has no browser bundle.
- The injected message runs as a user message; do not use it to bypass confirmation for writes.

## Development

No build step and no npm runtime dependencies. Files: `index.js` (endpoint implementation), `cordis.patch.yml` (row and default config), `locale/` (plugin metadata), `icon.svg`, `relay/relay.mjs`, `relay/relay.env.example`.

Verification probe without a real session:

```sh
curl -s -X POST http://127.0.0.1:8080/alert-trigger/prompt \
  -H 'content-type: application/json' -d '{}'
# {"error":"sessionId is required"}
```

## License

MIT