# `@dradai/dsh-alert-trigger`

[English](README.md) | 中文

一个 DSH 插件：提供回环地址上的 HTTP 端点，把一条用户消息注入指定 DSH 会话并启动一轮 agent 运行。供告警钩子等外部系统使用，无需在群聊里手动 @ 机器人即可触发排查。

[![DSH](https://img.shields.io/badge/DSH-0.3.0--rc.1%2B-4d6bfe?style=flat-square)](https://github.com/deepseek-ai/deepseek-harness)

## 兼容性

| 项目 | 值 |
|---|---|
| DSH（`engines.dsh`） | `^0.3.0-rc.1` |
| 已验证 DSH | `0.3.0-rc.2` |
| Node.js | 24 |

## 安装

从 GitHub 安装进 `web` profile：

```sh
dsh plugin --profile web add github:DraDai/dsh-alert-trigger
```

使用本地目录，或在 **插件 → 添加插件** 中选择本目录：

```sh
dsh plugin --profile web add /path/to/dsh-alert-trigger
```

这是纯 Host 侧插件。修改 `index.js` 后需要重启 DSH Web 才能加载新代码。

## 端点

`POST /alert-trigger/prompt`，仅接受回环来源。

> 路径刻意不使用 `/api` 前缀：DSH 的 client-connection 拥有整个 `/api` 路由并执行浏览器鉴权，因此本插件在根路径注册自己的路由。

```sh
curl -X POST http://127.0.0.1:8080/alert-trigger/prompt \
  -H 'content-type: application/json' \
  -d '{
    "sessionId": "session-xxxxxxxx-....",
    "text": "请排查 staging API 返回 502 的根因并给出可执行的处理方案。",
    "mode": "queue",
    "clientTimeZone": "Asia/Shanghai"
  }'
```

成功响应：`{"accepted":true,"sessionId":"...","requestId":"...","mode":"queue"}`。

| 字段 | 必填 | 说明 |
|---|---|---|
| `sessionId` | 是 | 目标 DSH 会话 ID。 |
| `text` | 是 | 要注入的用户消息正文。 |
| `mode` | 否 | `queue`（默认）排队开新一轮；`steer` 在运行中的任务里插话。 |
| `requestId` | 否 | 幂等标识，省略时自动生成。 |
| `clientTimeZone` | 否 | IANA 时区，例如 `Asia/Shanghai`。 |

返回码：`200` 已接受，`400` 参数缺失或无效，`401` token 不符，`403` 非回环来源，`502` 注入失败（例如 `session/not-found`）。

## 配置

插件 `cordis.patch.yml` 行的配置项：

- `path`：端点路径，默认 `/alert-trigger/prompt`。
- `token`：可选共享令牌。设置后请求必须携带 `Authorization: Bearer <token>` 或 `?token=<token>`。

## 安全

- 端点只接受回环来源，不要暴露到公网。
- 端点不校验目标会话归属：调用方可以指定任意 `sessionId`。注入的消息等价于本人发送的用户消息；只用它触发只读排查，需要写操作时仍应回到人确认。
- 本机其他进程也能访问该端口，建议设置共享令牌。

## 转发器

`relay/relay.mjs` 是可选的 Node.js 转发器，用于外部调用方（例如 tailnet 上的容器）在不暴露 DSH 的情况下访问本机回环端点。它监听 `RELAY_HOST:RELAY_PORT`，只接受 `POST /alert-trigger/prompt`，允许回环和 tailnet（`100.64.0.0/10`）来源，并转发到 `DSH_HOST:DSH_PORT`。通过 `relay/relay.env` 配置（从 `relay/relay.env.example` 复制）：

- `RELAY_HOST`、`RELAY_PORT`：转发器监听地址和端口。
- `DSH_HOST`、`DSH_PORT`：回环上的 DSH Web 地址和端口。
- `RELAY_TOKEN`：可选共享令牌，校验 `Authorization: Bearer <token>`。

`relay/relay.env` 是本地配置，不纳入版本控制。

## 要求与限制

- 纯 Host 侧插件，没有浏览器端产物。
- 注入的消息以用户消息身份运行；不要用它绕过写操作的确认。

## 开发

无需构建步骤，也没有运行时 npm 依赖。文件：`index.js`（端点实现）、`cordis.patch.yml`（插件行与默认配置）、`locale/`（插件元数据）、`icon.svg`、`relay/relay.mjs`、`relay/relay.env.example`。

不指定真实会话的探测方式：

```sh
curl -s -X POST http://127.0.0.1:8080/alert-trigger/prompt \
  -H 'content-type: application/json' -d '{}'
# {"error":"sessionId is required"}
```

## 许可

MIT