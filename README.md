# `@dradai/dsh-alert-trigger`

English | [中文](README.zh.md)

A DSH plugin that exposes a loopback HTTP endpoint for injecting a user message into a DSH session and starting an agent run. External systems such as alert hooks can use it to trigger an investigation without a manual mention in chat. It also adds a Settings panel for choosing a workspace and target session (or creating a new session) and sending a test message.

[![DSH](https://img.shields.io/badge/DSH-0.3.0--rc.2%20%7C%200.4.0--rc.1%20%7C%200.4.1--alpha.1-4d6bfe?style=flat-square)](https://github.com/deepseek-ai/deepseek-harness)

## Compatibility

| Item | Value |
|---|---|
| DSH (`engines.dsh`) | `^0.3.0-rc.2 \|\| ^0.4.0-rc.1 \|\| ^0.4.1-alpha.1` |
| Verified DSH | `0.3.0-rc.2`, `0.3.0-rc.5`, `0.4.0-rc.1`, `0.4.0-rc.2`, `0.4.1-alpha.1` |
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

After installing or changing the plugin code, restart DSH Web (or re-apply the plugin through Plugin Manager) to load the new Host code.

## Settings panel

Open **Settings → Alert trigger** in DSH Web.

- **Target session**: open the two-level selector, choose a workspace in the left column, then a session in the right column (`displayTitle` plus a short id). Selecting a session saves it immediately and shows the full session ID with a Copy button. Choose **New session** in the right column to create a session in the selected workspace and save it as the target. The selection is stored in `$DSH_HOME/alert-trigger.json` (default `~/.dsh/alert-trigger.json`).
- While a target session is saved, `POST /alert-trigger/prompt` forwards to it and overrides any `sessionId` in the request. Select **Not set** in the workspace selector to clear the target and fall back to the request's `sessionId`.
- **Send a test message**: injects a user message into the saved target session in `queue` mode through `POST /alert-trigger/send`.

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
| `sessionId` | Only when no target is saved | Target DSH session ID; a saved target session overrides this field. |
| `text` | yes | User message text to inject. |
| `mode` | no | `queue` (default) starts a new turn; `steer` inserts a message into a running turn. |
| `requestId` | no | Idempotency identifier; generated when omitted. |
| `clientTimeZone` | no | IANA time zone, for example `Asia/Shanghai`. |

Status codes: `200` accepted, `400` missing or invalid parameters, `401` token mismatch, `403` non-loopback source, `502` prompt failed (for example `session/not-found`).

## HTTP routes

| Method | Path | Access | Purpose |
|---|---|---|---|
| `POST` | `/alert-trigger/prompt` | loopback (+ optional token) | Inject a user message; uses the saved target session when set, otherwise `sessionId` from the request. |
| `GET` | `/alert-trigger/settings` | owner peer | Return `{ ok, targetSessionId }`. |
| `POST` | `/alert-trigger/settings` | owner peer, JSON | Save `{ targetSessionId }`; an empty string clears the target. |
| `POST` | `/alert-trigger/send` | owner peer, JSON | Manual send from the settings panel: `{ text, sessionId?, mode? }`. |

## Configuration

The plugin's `cordis.patch.yml` row accepts:

- `path`: endpoint path, default `/alert-trigger/prompt`.
- `token`: optional shared token. When set, requests must send `Authorization: Bearer <token>` or `?token=<token>`.

The selected target session is stored in `$DSH_HOME/alert-trigger.json` (default `~/.dsh/alert-trigger.json`).

## Security

- `/alert-trigger/prompt` accepts loopback sources only. Do not expose it to a public network.
- `/alert-trigger/settings` and `/alert-trigger/send` require an owner peer.
- The endpoint does not authorize the target session: a caller may name any `sessionId`, and a saved target session overrides the request. Treat alert-triggered messages as messages from the user and use it for read-only investigation; require human confirmation for write actions.
- Prefer setting the shared token when another local process can send requests to the port.

## Relay

`relay/relay.mjs` is an optional Node.js relay for deployments where an external caller (for example a container on a tailnet) must reach the loopback DSH endpoint without exposing DSH itself. It listens on `RELAY_HOST:RELAY_PORT`, accepts only `POST /alert-trigger/prompt`, allows loopback and tailnet (`100.64.0.0/10`) sources, and forwards the request to `DSH_HOST:DSH_PORT`. Configure it with `relay/relay.env` (copy `relay/relay.env.example`):

- `RELAY_HOST`, `RELAY_PORT`: relay listen address and port.
- `DSH_HOST`, `DSH_PORT`: loopback DSH Web address and port.
- `RELAY_TOKEN`: optional shared token checked against `Authorization: Bearer <token>`.

`relay/relay.env` is local configuration and is excluded from version control.

## Requirements and limitations

- Changing `index.js` requires restarting DSH Web to load the new Host code.
- The injected message runs as a user message; do not use it to bypass confirmation for writes.
- The Settings panel groups sessions by workspace from the current DSH profile; a workspace without sessions offers **New session**. If a saved target is not in an available workspace, the panel still shows it so it can be changed or cleared.

## Development

No build step and no npm runtime dependencies. Files: `index.js` (Host routes and state), `client.js` (Settings section UI), `cordis.patch.yml` (row and default config), `locale/` (plugin metadata), `icon.svg`, `relay/relay.mjs`, `relay/relay.env.example`.

Verification probe without a real session:

```sh
curl -s -X POST http://127.0.0.1:8080/alert-trigger/prompt \
  -H 'content-type: application/json' -d '{}'
# {"error":"sessionId is required"}
```

## License

MIT
