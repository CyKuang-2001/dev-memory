# dev-memory 需求理解与前期调研

> 记录时间：2026-12-14
> 目的：在动手写代码前，先把需求、dsh 插件机制和可参考的开源实现对齐，作为后续开发的共同基线。

## 一、需求理解

目标是一个 **dsh 插件**，帮开发者做「记忆管理」和「迅速理解模型输出」。拆开是两个能力支柱：

### 支柱 A：开发问题的记忆与跟踪

- 在开发者用 dsh 开发项目的过程中，把对话里出现的**问题**摘取出来并结构化记录：报错信息、触发场景、排查过程、最终结论、规避方法。
- 形成可检索、可回顾的开发记忆库，服务「开发问题跟踪」，而不是泛泛的聊天记录存档。
- 期望具备：按项目/主题归档、同类问题去重与计数、时间线/趋势、长期留存。

### 支柱 B：AI 输出的可读化排版

- 按一定格式把模型输出重新组织，帮助开发者理解 AI 输出的内容，解决「AI 输出难读」的问题。
- 候选格式：结论先行 → 问题 → 原因 → 方案 → 验证 → 注意事项；或对长输出做分段摘要与结构化呈现。

### 关键设计取向（建议）

- **捕获方式双通道**：被动观察（会话轨迹里的问题自动记录）+ 主动工具（模型/用户显式沉淀结论）。只靠其中一种都不完整。
- **人可读优先**：记忆落成 Markdown 文件，开发者能直接打开、修改、版本管理；状态数据用 JSON 辅助去重计数。
- **可逆、可关闭**：所有注册走 Cordis 的可撤销 effect；敏感信息脱敏；不干扰 dsh 正常执行（纯观察者优先）。

## 二、dsh 插件机制（调研结论）

- **dsh = DeepSeek Harness**，DeepSeek 开源的 agent harness，底层是 **Cordis** 插件内核，「一切皆插件」：模型、工具、会话、沙箱、agent loop 都是插件。当前是 `0.1.0-rc.x` developer preview，API 仍会变动。
- **一个插件的最小三件套**：
  1. `package.json`：声明 `"dsh": { "bundle": { "patch": "./cordis.patch.yml" } }`；
  2. `cordis.patch.yml`：`- insert:` 一行挂到 profile 层，形如 `- id: xxx / name: '包名'`；
  3. 入口模块：导出 `name`、`inject`（依赖的服务数组）、`apply(ctx, config)`，返回 disposer 或用 `ctx.on('dispose')` 清理。
- **ctx 服务**：`ctx.tools`、`ctx.systemPrompt`、`ctx.sessions`、`ctx.webServer`、`ctx.settings` 等；`inject` 声明硬依赖，`ctx.inject([...], cb)` 可选挂载。
- **事件**：`ctx.on('session/event', handler)` 是核心观察点，会话轨迹里包含 `tool/call`、`tool/result`、`tool/code-dispatch`、`agent/error`、`agent/assistant-stream` 等事件；派发模式有 `emit`/`waterfall`/`parallel`/`serial`/`bail`。
- **注入与撤销**：`ctx.systemPrompt.section({ name, order, text })` 注入常驻提示；`ctx.effect()` 注册可撤销贡献；工具用 `defineTool()` 注册。
- **安装**：`dsh plugin --profile web add <package>`，装完需重启 `dsh web`。Node 要求 `^22.19.0 || >=24.0.0`。
- **版本风险**：`dsh-fail-logger` 等插件用 `dsh.plugin.json` 声明 `engines.dsh`，可借鉴做兼容性约束。

## 三、已下载到工作区的参考项目

目录：`/home/Lenovo/WorkBuddy/spaces/2026_12_14_10-05-13/references/`

| 项目 | 参考价值 |
| --- | --- |
| `deepseek-harness` | 官方文档与教程：`docs/cordis-tutorial/`（第一个插件、lifecycle、services、events）、`docs/cordis-primer.md`、`docs/event-producer-consumer.md`（事件矩阵）。权威一手资料。 |
| `dsh-fail-logger` | **最贴合需求**：纯观察 `session/event`，捕获工具失败 → 归一化去重、计数、脱敏、防指令注入、归类排序、TTL → 写入 skill 的机器维护区段。它的架构几乎可以直接迁移为「问题记忆」骨架。 |
| `dsh-noema` | 工具化长期记忆：`defineTool` 注册 `noema_*` 工具、settings 命名空间、`systemPrompt.section` guidance、Web 设置页、`ctx.effect`/`ctx.inject` 的正确用法。参考「主动工具」通道与完整工程结构。 |
| `engramory` | 文件式记忆纪律：Markdown 索引 + guard 强制索引上限、零依赖纯 ESM、技能运行时注册。参考「人可读记忆 + 索引治理」。 |
| `co-engram` | 团队/多宿主记忆架构与数据格式文档（`docs/data-format*`、`docs/architecture*`），参考记忆的数据结构分层设计。 |

## 四、建议技术路线（初版，待确认）

1. **形态**：纯 ESM、零构建依赖（参考 fail-logger / engramory），文件为 `package.json` + `cordis.patch.yml` + `lib/index.js`（+ 可选 `dsh.plugin.json`）。
2. **记忆存储**：工作区 `.dev-memory/` 下放 `MEMORY.md` 索引与 `issues/*.md` 问题卡片；JSON 状态文件做去重键、计数、时间线。
3. **捕获通道**：
   - 被动：`ctx.on('session/event')` 监听工具失败、`agent/error` 等，自动建问题卡片（借鉴 fail-logger 的去重/脱敏/锁/原子写）。
   - 主动：`memory_record` / `memory_recall` / `memory_search` 等工具，让模型把结论和方案显式沉淀、检索。
4. **输出排版**：`systemPrompt.section` 注入输出格式约定（结论先行 + 问题/原因/方案/验证/注意事项），并可提供一个 `format` 技能或工具按需调用。
5. **安全与稳健**：脱敏、指令注入防御、原子写 + 跨进程锁、可配置开关与忽略列表，纯观察者不影响主流程。

## 五、已确认的决策（2026-12-14）

- **存储作用域**：项目级 + 全局两级。项目记忆落在当前工作区，全局记忆落在 `~/.dsh/dev-memory/`。
- **界面**：第一版不做 Web 设置页/浏览页，先做纯文件 + CLI（工具）形态，把捕获/检索/排版做扎实。
- **捕获方式**：被动自动捕获 + 主动工具沉淀结合。
- **共享**：纯本地单人，不引入网络/后端同步依赖。

## 六、待办实现清单

（见下一阶段实施计划）
