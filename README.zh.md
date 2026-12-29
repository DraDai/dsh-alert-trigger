# `@dradai/dsh-alert-trigger`

[English](README.md) | 中文

一个 DSH 插件：提供回环地址上的 HTTP 端点，把一条用户消息注入指定 DSH 会话并启动一轮 agent 运行。供告警钩子等外部系统使用，无需在群聊里手动 @ 机器人即可触发排查。插件同时在设置页提供「告警触发」面板，用于先选工作区再选择目标会话（或新建会话）并手动发送测试消息。

[![DSH](https://img.shields.io/badge/DSH-0.3.0--rc.2%20%7C%200.4.0--rc.1%20%7C%200.4.1--alpha.1-4d6bfe?style=flat-square)](https://github.com/deepseek-ai/deepseek-harness)

## 兼容性

| 项目 | 值 |
|---|---|
| DSH（`engines.dsh`） | `^0.3.0-rc.2 \|\| ^0.4.0-rc.1 \|\| ^0.4.1-alpha.1` |
| 已验证 DSH | `0.3.0-rc.2`、`0.3.0-rc.5`、`0.4.0-rc.1`、`0.4.0-rc.2`、`0.4.1-alpha.1` |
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

安装或修改插件代码后，需要重启 DSH Web（或通过插件管理器重新应用插件）以加载新的 Host 代码。

## 设置面板

在 DSH Web 打开 **设置 →「告警触发」**。

- **转发目标会话**：打开两级选择器，在左栏选择工作区，再在右栏选择该工作区下的会话（`displayTitle` 加短 id）。选中后立即保存，并显示完整会话 ID 与复制按钮；选择保存到 `$DSH_HOME/alert-trigger.json`（默认 `~/.dsh/alert-trigger.json`）。在右栏选择「新建会话」会在所选工作区创建会话并保存为目标。
- 保存目标会话后，`POST /alert-trigger/prompt` 会转发到所选会话并覆盖请求里的 `sessionId`。在工作区下拉框选择「不指定」可清除目标，回退到使用请求里的 `sessionId`。
- **手动发送测试消息**：通过 `POST /alert-trigger/send` 以 `queue` 模式向当前目标会话注入一条用户消息。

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
| `sessionId` | 仅未保存目标会话时必填 | 目标 DSH 会话 ID；已保存的目标会话会覆盖该字段。 |
| `text` | 是 | 要注入的用户消息正文。 |
| `mode` | 否 | `queue`（默认）排队开新一轮；`steer` 在运行中的任务里插话。 |
| `requestId` | 否 | 幂等标识，省略时自动生成。 |
| `clientTimeZone` | 否 | IANA 时区，例如 `Asia/Shanghai`。 |

返回码：`200` 已接受，`400` 参数缺失或无效，`401` token 不符，`403` 非回环来源，`502` 注入失败（例如 `session/not-found`）。

## HTTP 路由

| 方法 | 路径 | 访问 | 用途 |
|---|---|---|---|
| `POST` | `/alert-trigger/prompt` | 回环（+ 可选 token） | 注入用户消息；已保存目标会话时优先使用它，否则使用请求里的 `sessionId`。 |
| `GET` | `/alert-trigger/settings` | owner Peer | 返回 `{ ok, targetSessionId }`。 |
| `POST` | `/alert-trigger/settings` | owner Peer，JSON | 保存 `{ targetSessionId }`；空字符串清除目标。 |
| `POST` | `/alert-trigger/send` | owner Peer，JSON | 设置面板手动发送：`{ text, sessionId?, mode? }`。 |

## 配置

插件 `cordis.patch.yml` 行的配置项：

- `path`：端点路径，默认 `/alert-trigger/prompt`。
- `token`：可选共享令牌。设置后请求必须携带 `Authorization: Bearer <token>` 或 `?token=<token>`。

选中的目标会话保存在 `$DSH_HOME/alert-trigger.json`（默认 `~/.dsh/alert-trigger.json`）。

## 安全

- `/alert-trigger/prompt` 只接受回环来源，不要暴露到公网。
- `/alert-trigger/settings` 与 `/alert-trigger/send` 要求 owner Peer。
- 端点不校验目标会话归属：调用方可以指定任意 `sessionId`，已保存的目标会话会覆盖请求。注入的消息等价于本人发送的用户消息；只用它触发只读排查，需要写操作时仍应回到人确认。
- 本机其他进程也能访问注入端口，建议设置共享令牌。

## 转发器

`relay/relay.mjs` 是可选的 Node.js 转发器，用于外部调用方（例如 tailnet 上的容器）在不暴露 DSH 的情况下访问本机回环端点。它监听 `RELAY_HOST:RELAY_PORT`，只接受 `POST /alert-trigger/prompt`，允许回环和 tailnet（`100.64.0.0/10`）来源，并转发到 `DSH_HOST:DSH_PORT`。通过 `relay/relay.env` 配置（从 `relay/relay.env.example` 复制）：

- `RELAY_HOST`、`RELAY_PORT`：转发器监听地址和端口。
- `DSH_HOST`、`DSH_PORT`：回环上的 DSH Web 地址和端口。
- `RELAY_TOKEN`：可选共享令牌，校验 `Authorization: Bearer <token>`。

`relay/relay.env` 是本地配置，不纳入版本控制。

## 要求与限制

- 修改 `index.js` 后需要重启 DSH Web 才能加载新的 Host 代码。
- 注入的消息以用户消息身份运行；不要用它绕过写操作的确认。
- 设置面板按工作区列出当前 DSH profile 的会话；工作区没有会话时可选择「新建会话」。若已保存的目标不在可用工作区中，面板仍会显示它，便于修改或清除。

## 开发

无需构建步骤，也没有运行时 npm 依赖。文件：`index.js`（Host 路由与状态）、`client.js`（设置页 UI）、`cordis.patch.yml`（插件行与默认配置）、`locale/`（插件元数据）、`icon.svg`、`relay/relay.mjs`、`relay/relay.env.example`。

不指定真实会话的探测方式：

```sh
curl -s -X POST http://127.0.0.1:8080/alert-trigger/prompt \
  -H 'content-type: application/json' -d '{}'
# {"error":"sessionId is required"}
```

## 许可

MIT
