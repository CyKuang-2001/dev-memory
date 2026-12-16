# dsh-dev-memory

> dsh（DeepSeek Harness）插件：**开发问题记录与修复闭环**。

借鉴成熟的 issue-tracker 工作流，把「开发中遇到的问题」从零散记录升级成有状态的闭环：**按轮次记录 → 只改代码不部署 → 累积后一次性部署 → 用户手动验证 → 逐项销项或流转下一轮**。既避免每改一个问题就重部署一次的低效循环，也让问题与修复过程可追溯、可核对。

## 核心工作流

```
记录问题(proposed) → 改完代码(execute→fixed) → 部署(deploy→deployed)
     → 用户验证 → 已修复(verified 销项) / 未修复(flowed 流转下一轮置顶)
```

五态严格不可跳级；Agent 不会自行宣称问题已修复——**只有用户反馈验证通过才销项**。未修好的问题不覆盖旧记录，标记 `flowed` 后带着来源与新方案进入新轮次。

## 功能

- **轮次化记录**：问题按轮组织，新轮置顶，每轮可含多个问题。
- **五态状态机**：`proposed / fixed / deployed / verified / flowed`，脚本硬校验流转合法性。
- **批量部署验证**：改代码与部署解耦，累积后一次性部署并验证。
- **HTML 展示页**：统计卡片、轮次/问题状态徽章、秒级时间、来源标注、配图灯箱，按血缘去重统计。
- **右侧面板 UI**：在 dsh 右侧边栏「开始」页一张卡片，点开即是问题看板，可直接推进状态（改完了/部署/验证通过/未修复）。
- **显式登记为主**：由 `memory_*` 工具记录对话里确认的问题与修复方案。
- **过程失败捕获（默认关闭）**：监听 `session/event`，可把工具失败、agent 错误自动登记；该能力默认关闭，避免过程噪声淹没真正的问题，需要时在配置里设 `autoRecord: true` 打开。
- **旧数据迁移**：自动把旧版 `.dev-memory` 卡片迁移为第 1 轮记录。
- **会话隔离**：状态落在 `<项目>/.dev-issues/<scope>/`，不同项目/会话互不串记录。

## 安装

```sh
# 打包产物后安装（lib/ 已含构建结果）
dsh plugin add github:CyKuang-2001/dev-memory
# 本地开发
dsh plugin add /绝对路径/dev-memory
```

## 开发

```sh
npm install       # 安装 esbuild
npm run build     # 构建 lib/index.js（宿主）+ lib/client.js（面板 UI）
npm run check     # 语法检查
npm test          # 运行测试
```

## 目录结构

```
dev-memory/
├── src/
│   ├── index.js              # 宿主入口：注册工具/捕获/路由
│   ├── tools.js              # memory_* 工具集
│   ├── capture.js            # 过程失败捕获 session/event（默认关闭）
│   ├── route.js              # 面板数据路由（回环限定）
│   ├── format.js / redact.js # 输出格式约定 / 脱敏
│   ├── client/index.js       # 右侧面板 UI（React）
│   └── tracker/              # 状态机核心
│       ├── tracker.js        # init/add/execute/deploy/next/flow
│       ├── doc.js            # MD 解析与渲染、锚点、lineage
│       ├── render.js         # HTML 展示页
│       ├── migrate.js        # 旧数据迁移
│       └── constants.js      # 五态定义
├── lib/                      # 构建产物（宿主 + client.js）
├── scripts/build.mjs         # 构建脚本
└── tests/run.mjs             # 测试
```

## 数据文件

```
<项目>/.dev-issues/<scope>/
├── DEV_ISSUES.md           # 真源：轮次 + 五态锚点
├── DEV_ISSUES.html         # 展示页
├── archive/                # 超出 keep 轮次的归档（默认 20）
├── assets/dev-issues/      # 配图
└── .dev-issues.json        # 配置（keep 等）
```

## 工具

| 工具 | 作用 |
| --- | --- |
| `memory_init` | 初始化并迁移旧数据 |
| `memory_add` | 记录问题（必须带 solution 方案） |
| `memory_list` | 查看轮次与状态 |
| `memory_execute` | 代码改完，proposed→fixed |
| `memory_deploy` | 已部署，fixed→deployed |
| `memory_next` | 验证后销项/流转并开新轮（主命令） |
| `memory_resolve` | 仅销项 |
| `memory_image` | 保存配图 |
| `memory_html` | 生成展示页 |

## License

MIT
