# AgentQuest — 零基础 PM/QA 的 Python 与 AI Agent 闯关训练场（v3.0）

纯前端可运行的暗黑机械朋克战术风学习游戏，把 **57 章 Python 基础到工程化/数据分析** 与 **5 大生产级 AI Agent Boss 关** 封装为 **62 个可交互闯关任务**，内置浏览器端 Pyodide Python 沙箱、闪电 Bug 狙击模式、6 名可升星特战干员与一键战绩海报/工程包导出。

## 核心特性（v3.0）

- **五大大陆 · 62 关全链路实战（`ch1-01` ~ `ch5-05`）**
  - 第 1 大陆（16 关）：Python 基础篇 — 新手村 · 数据工坊
  - 第 2 大陆（13 关）：Python 进阶与异步并发 — 工程城 · 积木工厂
  - 第 3 大陆（12 关）：工程化、测试、CLI 与网页解析 — 加速谷 · 黑魔法阵
  - 第 4 大陆（16 关）：SQLite、数据清洗与验收报告 — 数据港 · 炼金术堂
  - 第 5 大陆（5 大 Agent Boss 关）：PRD 挑刺官 / 线上排障侦探 / RAG 知识库守卫 / 毒舌主管双人舞 / 红军越狱攻防（支持 **Mock 零费用** 与 **自定义 OpenAI 兼容 API** 双模切换）
- **浏览器端真实 Python 沙箱（Pyodide v0.27.5）**
  - 每次执行创建隔离命名空间 + 超时保护 + 大白话错误翻译器，自动桥接顶层 `asyncio.run()`。
- **老 K 逐行代码透视（X-Ray 模式）**
  - 支持「点选透视」与「全部展开」，按 *精修注解 → 行内注释 → 确定性语法解析* 三级优先级给出大白话解读。
- **实景对峙战斗舞台与 Web Audio 战术音效**
  - 出战干员 vs 战区 Boss 破甲血条、激光打击与护盾掉格动效、老 K 加密无线电弹窗、原生 `AudioContext` 合成音效与语音开关。
- **60 秒闪电 Bug 狙击（`/blitz`）**
  - 36 题高频 Python / AI Agent 踩坑速答，支持键盘 `1/2/3/4` 秒答、答对 `+2s` 奖励、连击语音喊话与算力币结算。
- **特战干员大厅与升星晋升（`/operators`）**
  - 6 名专属干员（`nova`、`hammer`、`architect`、`azhi01`、`pada`、`zeroday`），各自拥有独立被动技能与机库战技/大招特效。
  - 支持消耗算力币从 **1★ → 2★（200 币，+10% 算力币）→ 3★（400 币，+20% 算力币 + 专属满星称号）**，边框同步进化。
- **每日作战打卡与连续火苗（Streak）**
  - 每日首通关卡、完成 1 局闪电狙击或在 `/map` 沙盘简报点击「今日报到」，自动累加连续打卡天数并发放每日算力币补给。
- **干员成长档案与纯前端导出（`/profile`）**
  - 阿智 `Stage 0 ~ Stage 5` 模块化 SVG 进化图鉴、五大大陆进度统计。
  - **一键生成 1080×1440 机械朋克战绩海报（PNG）**（原生 Canvas 绘制，零后端/零外部字体依赖）。
  - **一键打包下载 `my-agent-quest-portfolio.zip`**（JSZip 实时收录通关代码、`README.md` 与 `requirements.txt`）。

## 技术栈

- **框架**：Next.js `15.5` (App Router, SSG 70 静态页) + React `19` + TypeScript `5.8`
- **样式**：Tailwind CSS `v4` + 纯 CSS Keyframes / SVG 战术动效
- **编辑器**：CodeMirror 6（`@codemirror/lang-python` + `@codemirror/theme-one-dark`）
- **运行沙箱**：Pyodide `v0.27.5`（浏览器端 WebAssembly Python）
- **校验与导出**：Zod `3.24` + JSZip + 原生 HTML5 Canvas

## 快速开始

```bash
# 1. 安装依赖（国内网络可加 --registry=https://registry.npmmirror.com）
npm install

# 2. 校验全部 62 关数据契约与参考答案（需本地 Python 3）
npm run validate:levels

# 3. 类型检查与生产构建
npx tsc --noEmit
npm run build

# 4. 启动生产服务（默认 3000 端口）
npm run start -- -p 3000
```

开发模式可使用 `npm run dev`，详细操作指引见 [USAGE.md](./USAGE.md)，版本演进记录见 [docs/PROGRESS.md](./docs/PROGRESS.md)。

## 目录结构

```text
agent-quest/
├── .agents/             # 工程护栏与 UI/UX 视觉规范
├── docs/                # 蓝图、课程手册与进度接力板 (PROGRESS.md)
├── public/images/       # 干员立绘/头像与 5 大战区 Boss 实景图
├── scripts/
│   └── validate-levels.mjs  # 全量 62 关 Zod + solutionCode + Mock 3D 自动化校验
├── src/
│   ├── app/             # Next.js App Router 路由 (/, /map, /blitz, /operators, /profile, /level/[id])
│   ├── components/      # 战术 UI、战斗舞台、干员大厅、成长档案、代码编辑器等组件
│   ├── data/            # 62 关 JSON 数据与闪电狙击题库
│   ├── engine/          # Pyodide 运行器与 Agent 双模沙箱
│   └── lib/             # 存档 Store、干员/Boss 配置、X-Ray 解析、音效/语音、海报/ZIP 导出
├── README.md
└── USAGE.md
```

## 存档与兼容说明

所有学习进度、算力币、连签打卡、干员星级、错题池与代码快照均保存在浏览器 `localStorage`（键名：`agentquest_progress_v1`），并通过 Zod `.default(...)` 保持向后兼容。Agent Real API 设置单独保存在 `agentquest_llm_settings_v1`。
