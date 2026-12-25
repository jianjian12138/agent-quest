# 《产测双雄：从 Python 小白到 AI Agent 架构师》学习游戏整套策划与 Antigravity 防跑偏开发蓝图

> **文档定位**：本蓝图包含两大部分——**第一部分**是把前面所有学习资料（57 章 Python + 5 大 Agent 实战项目 + 4 格漫画/滚雪球方法论）游戏化的完整产品与技术方案；**第二部分**是专为 **Google Antigravity** 设计的“零跑偏”工程交接配置包（含目录结构、开箱即用的 `GEMINI.md`、`.agents/rules/`、Skill 接入法与分阶段 `/plan` 提示词）。

---

# 第一部分：学习游戏整套策划与技术方案

## 1. 游戏定位与核心世界观

- **游戏名称**：《产测双雄：Agent 逆袭记》（英文代号：`AgentQuest`）
- **目标玩家**：零代码/弱代码基础的产品经理（PM）、测试工程师（QA）及转行 AI 应用开发的新手。
- **核心爽点**：**不背语法、不装环境、打开浏览器就能写代码打怪**，每通一关就给自己的数字员工“阿智”装上一个新器官，通关后直接带走 5 个能跑的真实 Agent 作品。
- **角色设定（沿用课程原班 IP）**：
  - **可选主角（二选一，决定剧情台词与职场视角）**：
    - **林小满（产品经理）**：擅长拆解需求、写 PRD、定验收标准，痛点是“研发排期永远满，想自己做个提效小工具”。
    - **陈大锤（测试工程师）**：擅长找边界、构造异常用例、抓线上 Bug，痛点是“回归测试测到吐，想让 AI 替自己值班”。
  - **毒舌导师**：**老 K**（资深架构师，只讲大白话和 4 格漫画，负责在玩家卡关时给“保底提示”和代码 Review）。
  - **养成伙伴**：**阿智（AI Agent 雏形）**——第 1 章只是个只会 `print("Hello")` 的笨蛋机器人，随着通关逐步解锁“记忆背包（列表/字典）”、“逻辑大脑（函数/类）”、“工具机械臂（Function Calling）”、“知识库外挂（RAG）”和“防越狱护盾（Eval）”。

---

## 2. 核心玩法循环（Core Loop）

每一关控制在 **3~5 分钟**，形成强正反馈闭环：

1. **职场接单（剧情引入，30 秒）**：弹出轻量对话气泡（如：“运营急着要上线，PRD 里漏了 3 个异常场景，老 K 让你用 Python 写个自动检查器”）。
2. **大白话技能卡（知识投喂，30 秒）**：左侧面板展示 **1 张大白话比喻卡 + 3 个核心知识点标签 + 1 段可点击“复制/对比”的极简范例**（直接来源于《learn-py.org 57 章大白话指南》）。
3. **浏览器实战编程（动手写码，2 分钟）**：右侧集成代码编辑器 + 一键运行按钮，支持 3 级渐进式提示（L1 思路提示 → L2 伪代码提示 → L3 填空模板，防止直接卡死劝退）。
4. **自动判题与阿智进化（即时验收，30 秒）**：
   - **Python 关卡**：浏览器内实时运行断言测试，逐条亮绿灯（✅ 输出格式正确 / ✅ 边界用例通过）。
   - **Agent 关卡**：实时可视化展示 **Thought（思考）→ Action（调工具）→ Observation（工具回传）** 的动画轨迹，并用“正常 / 缺参 / 越狱攻击”三类测试员自动轰炸玩家写的 Agent。
5. **掉落奖励**：获得经验值（XP）、解锁技能树节点、点亮“阿智”的对应装备图标，并可一键导出当前关卡的干净 `.py` 代码。

---

## 3. “骨·肉·尺”三层解耦技术架构

为了既做到**零服务器算力成本、零本地环境配置**，又保证后续新增关卡时“只增不删、绝不改坏引擎”，系统严格按三层解耦设计：

| 架构层 | 职责定位 | 推荐技术栈（轻量、免费部署、Antigravity 极擅长） | 关键设计原则 |
| :--- | :--- | :--- | :--- |
| **骨（Game Engine）** | 界面交互、剧情播放器、代码编辑器、Python/Agent 运行时沙箱、存档系统 | **Next.js (App Router) + TypeScript + Tailwind CSS**<br>• 代码编辑器：`CodeMirror 6`（轻量）或 `Monaco Editor`<br>• Python 运行时：**Pyodide (WebAssembly)**，直接在用户浏览器里跑真实 Python 3.12<br>• 存档：`localStorage` + JSON 导入/导出（MVP 阶段无需建后端数据库） | **引擎零业务逻辑**：引擎绝不写死任何一关的剧情、题目或判题逻辑，全部动态读取 `levels/` 数据。 |
| **肉（Curriculum Data）** | 62 关的剧情对话、大白话教学卡、初始模板代码、提示语、参考答案 | 纯结构化数据文件：`src/data/levels/<chapter>/<level_id>.json`（或 `.ts` 强类型对象） | **只增不删、数据驱动**：新增或微调关卡只需增加/修改 JSON 文件，由 Zod Schema 自动校验格式。 |
| **尺（Grader & Eval）** | 确定性代码判题器、Agent 轨迹断言引擎、3D 黄金测试集、红军越狱模拟器 | • Python 关：Pyodide 内置轻量测试运行器（捕获 `stdout` + 变量值 + 返回值断言）<br>• Agent 关：**双模沙箱**——默认 **Mock 确定性大脑（0 Token 费用、离线秒跑）**，玩家也可在设置里填入自己的 API Key 切换 **Real LLM 模式** | **确定性优先**：所有关卡必须有可自动判定的客观通过标准，避免纯主观评估导致卡关。 |

> **为什么选 Pyodide 而不是后端 Docker 跑 Python？**
> 1. **零运维零成本**：整个游戏可以免费托管在 Vercel / Cloudflare Pages / GitHub Pages，哪怕 1 万人同时写死循环也不会打挂你的服务器。
> 2. **安全隔离**：代码跑在玩家自己的浏览器沙箱里，不存在服务器被注入执行的风险。
> 3. **体验丝滑**：不需要让 PM/QA 折腾装 Python、配 `pip` 或虚拟环境，打开链接 3 秒开写。

---

## 4. 世界地图与 62 关分流设计（主线必通 + 支线藏宝）

直接把 57 章 Python 线性铺开容易劝退新手，因此采用 **“主线必通关 🔥 + 进阶支线关 ⭐ + 专家藏宝关 💡”** 的 RPG 地图分流：

| 地图章节 | 对应知识源 | 关卡构成 | 玩家通关收获（阿智进化） |
| :--- | :--- | :--- | :--- |
| **第 1 大陆：新手村·数据工坊** | `learn-py` 基础篇（1~16 章） | 12 个主线 🔥 + 4 个支线 ⭐ | 变量、列表、字典、条件循环、函数；阿智学会“读懂需求表单”。 |
| **第 2 大陆：工程城·积木工厂** | `learn-py` 面向对象与工程篇（17~29 章） | 7 个主线 🔥 + 6 个支线 ⭐ | 类与对象、模块、异常捕获、文件读写、JSON 解析；阿智拥有“防崩溃外壳”。 |
| **第 3 大陆：加速谷·黑魔法阵** | `learn-py` 进阶特性篇（30~41 章） | 5 个主线 🔥 + 7 个支线 ⭐/💡 | 推导式、生成器 `yield`、装饰器、异步 `async/await`；阿智解锁“流式输出”与“并发提速”。 |
| **第 4 大陆：数据港·炼金术堂** | `learn-py` 数据处理与生态（42~57 章） | 4 个主线 🔥 + 12 个藏宝 💡 | `pathlib`、正则、日期、日志、Pandas/数据分析；阿智学会“自动出验收报告”。 |
| **第 5 大陆：Agent 终极塔（5 大 Boss）** | 《5 大 Agent 实战手册》 | **5 大实战 Boss 关**（每关拆分为 v0.1 → v0.2 → v0.3 → v1.0 滚雪球 4 小节） | **Boss 1**：PRD 挑刺官（结构化 JSON）<br>**Boss 2**：线上排障侦探（35 行 ReAct 循环）<br>**Boss 3**：RAG 知识库守卫（分节混合检索）<br>**Boss 4**：毒舌主管双人舞（Multi-Agent + `yield`）<br>**Final Boss**：红军越狱攻防战（3D 黄金评测 + 异步并发） |
| **隐藏终章：交付飞船** | 4 种交付外壳 | 1 个自由装配关 | 把自己通关的 Agent 一键切换预览 CLI / Web UI / API / Pytest 4 种交付形态，生成结业证书与可下载代码包。 |

---

## 5. 滚雪球分阶段开发路线图（M1 → M4）

严格贯彻“小步快跑、每步可玩可验收”原则，切忌让 Antigravity 一次性写完 62 关：

- **Milestone 1（最小可玩骨架 v0.1）**：搭好 Next.js + Tailwind 项目骨架、左右分栏关卡页 UI、CodeMirror 编辑器、Pyodide 浏览器运行器，**跑通第 1 关（Hello Agent）的编写→运行→判题→通关弹窗全链路**。
- **Milestone 2（地图系统 + 第一大陆主线 v0.3）**：实现世界地图选关页、本地存档（XP/通关状态）、3 级渐进提示、对话气泡播放器，从 `docs/learn_py_57_chapters_guide.md` 批量导入第 1 大陆（前 16 关）的 JSON 关卡数据。
- **Milestone 3（Agent 双模沙箱 + 5 大 Boss 关 v0.7）**：实现 Agent 专用关卡界面（左侧增加 **Thought / Action / Observation 轨迹可视化面板** + 3D 测试用例自动回放器），内置 Mock LLM 引擎与可选 Real API 开关，完成第 5 大陆 5 大 Boss 关。
- **Milestone 4（全量关卡 + 成就与导出 v1.0）**：补全第 2~4 大陆关卡、阿智形象升级动画、错题本、以及“一键导出我的 Agent 工程 ZIP”功能。

---

# 第二部分：Antigravity 防跑偏工程交接全套方案

## 1. 为什么直接把聊天记录发给 Antigravity 一定会跑偏？

很多开发者习惯把几万字聊天记录直接贴进对话框，结果写到第 3 个文件就开始偏离需求。根本原因有三个：
1. **上下文压缩丢约束**：单次对话太长后，早期聊的架构红线会被自动摘要压缩掉。
2. **规则与素材混在一起**：需求文档、代码规范、当前任务搅成一团，模型分不清“哪些是不可违背的铁律，哪些是参考资料”。
3. **一次要的步子太大**：直接说“帮我做完整个学习游戏”，模型会自己脑补一堆不需要的后端数据库、登录鉴权和假数据。

**正确做法**：把咱们前面聊的精华，拆进 Antigravity 原生支持的 **4 层持久上下文体系**，让它每次开工自动按需加载、绝不失忆。

---

## 2. Antigravity 四层防跑偏资产布局（先建仓库再开工）

在本地新建项目文件夹 `agent-quest/`，把文件严格按下面的目录放好，再用 Antigravity 打开这个工作区：

```text
agent-quest/
├── GEMINI.md                                    # 【第1层：总宪法】常驻生效，定死目标、技术栈、红线与文档索引
├── .agents/
│   ├── rules/                                   # 【第2层：模块化规则】⚠️ 必须平铺，不可建子文件夹！
│   │   ├── game-architecture.md                 #   trigger: always_on（锁死骨肉尺解耦、Pyodide、零后端）
│   │   ├── level-content-schema.md              #   trigger: glob（改关卡数据时自动激活，锁死JSON格式与大白话风格）
│   │   └── ui-ux-standards.md                   #   trigger: model_decision（写前端界面时自动激活）
│   └── skills/                                  # 【第3层：技能包】⚠️ 替代已弃用的 .agents/workflows/
│       └── python-agent-builder/                #   直接放入咱们之前生成的 v2.0 技能包！
│           ├── SKILL.md
│           └── references/
│               ├── python-standards.md
│               ├── agent-templates.md
│               └── large-scale-architecture.md
├── docs/                                        # 【第4层：只读知识圣经】放入前面生成的 5 份完整文档
│   ├── 00_game_blueprint.md                     #   ← 本文档
│   ├── 01_ai_agent_training_curriculum.md       #   ← 产测双雄课程大纲与世界观
│   ├── 02_learn_py_57_chapters_guide.md         #   ← 57章大白话指南（关卡素材库）
│   ├── 03_agent_5_projects_practice_manual.md   #   ← 5大Agent实战手册（Boss关素材库）
│   └── PROGRESS.md                              #   ← 进度接力板（每做完一个里程碑更新，防切对话失忆）
└── src/                                         # Antigravity 即将编写的游戏源码目录
```

> **Antigravity 必须避开的 3 个官方暗坑（非常重要！）**：
> 1. **`.agents/rules/` 必须是平铺目录**：Antigravity 只扫描 `.agents/rules/` 下的直接 `.md` 文件，如果你建了 `.agents/rules/frontend/ui.md`，子文件夹里的规则会被**静默忽略**。
> 2. **规则文件的 YAML Frontmatter 必须用 `snake_case`**：根目录 `GEMINI.md` 不需要 frontmatter（默认常驻）；但 `.agents/rules/*.md` 顶部**必须**写合法的 `trigger: always_on` / `trigger: glob` / `trigger: model_decision` / `trigger: manual`。如果写成驼峰 `alwaysOn` 或漏写 frontmatter，规则会直接失效。
> 3. **控制常驻规则 Token 预算 & 别用旧 Workflows**：单个规则文件超过 24KB 会被截断，所有 `always_on` 规则共享 20,000 Token 预算——所以把长篇课程素材放 `docs/` 里按需 `@docs/...` 读取，千万不要把 57 章全文塞进 `GEMINI.md`！另外 `.agents/workflows/` 已被官方弃用，统一用 `.agents/skills/<name>/SKILL.md`（支持 `/python-agent-builder` 斜杠唤醒）。

---

## 3. 开箱即用的核心配置文件（直接复制保存）

### 文件 1：根目录 `GEMINI.md`（项目总宪法）

```markdown
# AgentQuest（《产测双雄：从 Python 小白到 AI Agent 架构师》）项目宪法

## 1. 项目一句话定位
这是一个纯前端运行的 RPG 交互式编程学习游戏，帮助零基础产品经理（林小满）与测试工程师（陈大锤），通过“剧情接单 → 大白话卡片 → 浏览器写 Python/Agent → 自动判题 → 升级数字员工阿智”的闯关玩法，完整掌握 57 章 Python 基础与 5 大 AI Agent 实战项目。

## 2. 强制技术栈（严禁私自更换或加后端）
- 框架：Next.js (App Router) + TypeScript + Tailwind CSS
- 代码编辑器：CodeMirror 6（支持 Python 语法高亮）
- Python 执行引擎：Pyodide (WebAssembly)，**100% 在浏览器端运行真实 Python，严禁搭建后端代码执行接口**
- 数据校验：Zod（校验所有关卡 JSON）
- 状态与存档：React Context / Zustand + `localStorage`（MVP 阶段**严禁**引入数据库、用户登录注册或鉴权系统）
- Agent 运行沙箱：默认 **Mock 确定性大脑（0 API 费用）**，预留可选 OpenAI 兼容 API Key 设置开关

## 3. 绝对不可违背的 5 条红线
1. **骨·肉·尺三层解耦**：游戏引擎代码（`src/components`, `src/engine`）绝不允许硬编码任何关卡的剧情、题目、提示或参考答案；所有关卡内容必须存放在 `src/data/levels/` 并符合 Zod Schema。
2. **只增不删原则**：扩展新关卡或新功能时，不得破坏已有已通过测试的关卡和核心组件接口。
3. **卡帕西极简原则（Simplicity First）**：只做当前里程碑要求的功能，严禁提前过度设计或自行脑补未要求的功能（如排行榜、付费墙、社交评论）。
4. **先计划后编码**：每个里程碑开始前必须先给出实现计划（Implementation Plan），经用户确认后再修改代码。
5. **每步可验证**：完成代码后必须运行类型检查/构建，并在浏览器中实际跑通交互流程。

## 4. 项目权威知识库索引（按需读取，禁止凭空编造课程内容）
- 游戏策划与里程碑：@docs/00_game_blueprint.md
- 人物设定与世界观（林小满/陈大锤/老K/阿智）：@docs/01_ai_agent_training_curriculum.md
- Python 57 章关卡素材源：@docs/02_learn_py_57_chapters_guide.md
- 5 大 Agent Boss 关素材源：@docs/03_agent_5_projects_practice_manual.md
- 当前开发进度与接力记录：@docs/PROGRESS.md

## 5. 开发 Agent 关卡时的强制规范
在编写或审查任何 Python/Agent 关卡代码与判题逻辑时，必须遵循工作区技能 `.agents/skills/python-agent-builder/SKILL.md` 中的编码规范、4 文件结构与 3D 黄金测试集标准。
```

---

### 文件 2：`.agents/rules/game-architecture.md`（常驻架构护栏）

```markdown
---
trigger: always_on
description: 强制执行《产测双雄》学习游戏的骨肉尺三层解耦架构、Pyodide 浏览器沙箱规范与防过度工程化红线
---

# 游戏架构开发护栏

1. **目录职责严禁越界**：
   - `src/engine/pyodideRunner.ts`：只负责加载 Pyodide WASM、捕获 stdout/stderr、执行用户代码与断言脚本、处理超时保护（如 5 秒超时提示）。
   - `src/engine/agentSandbox.ts`：只负责 Agent 关卡的 Mock/Real 双模执行，输出标准化的 `TraceStep[]`（包含 `thought` / `action` / `observation` / `error`）。
   - `src/data/levels/`：只存放纯关卡配置数据（JSON 或 TS 常量），不得包含 React 组件。
   - `src/components/`：纯展示与交互组件，通过 props 接收关卡对象，不直接 import 特定关卡文件。

2. **Pyodide 单例与容错**：
   - Pyodide 实例必须做全局单例缓存，切换关卡时仅重置用户命名空间（globals），禁止重复下载 WASM。
   - 必须提供清晰的加载进度条（如“正在唤醒阿智的 Python 大脑...”），禁止白屏卡死。

3. **Mock Agent 确定性要求**：
   - 第 5 大陆的 5 个 Agent Boss 关在无 API Key 时必须 100% 可玩可通关。
   - Mock 引擎通过检查玩家提交的 Prompt 关键词、工具函数定义和 JSON 解析容错代码，返回确定性的模拟工具调用轨迹，并能真实触发“缺参追问”和“越狱拦截”两种测试用例。
```

---

### 文件 3：`.agents/rules/level-content-schema.md`（按路径自动触发的关卡数据规范）

```markdown
---
trigger: glob
globs: "src/data/levels/**"
description: 当创建或修改关卡数据文件时，强制执行统一的数据结构、大白话教学风格与确定性判题断言
---

# 关卡内容编写与数据 Schema 规范

1. **素材忠实度**：
   - 所有 Python 关卡的“大白话比喻、3 个知识点标签、示例代码”必须严格提取自 `@docs/02_learn_py_57_chapters_guide.md`。
   - 所有 Agent Boss 关的业务场景与 3D 测试用例必须提取自 `@docs/03_agent_5_projects_practice_manual.md`。
   - 剧情对话严格符合人设：林小满（PM 视角）、陈大锤（QA 视角）、老 K（毒舌但暖心的大白话导师）、阿智（呆萌成长型机器人）。

2. **单关必填字段结构**：
   每个关卡对象必须包含：
   - `id`（如 `"ch1-01"`）、`chapterId`、`order`、`track`（`"main"` | `"side"` | `"treasure"`）
   - `title`、`knowledgeTags`（严格 3 个标签）
   - `storyIntro`（2~3 句对话数组，含角色名与台词）
   - `plainGuide`（大白话解释 + 1 个生活类比）
   - `starterCode`（带清晰中文 `# TODO` 注释的初始代码）
   - `hints`（严格 3 级：`[思路提示, 伪代码提示, 填空模板]`）
   - `solutionCode`（官方标准答案，必须能通过本关所有 `testCases`）
   - `testCases`（至少 2 条确定性 Python 断言脚本，返回结构化通过/失败原因）
   - `reward`（XP 数值 + 解锁的阿智装备名称）

3. **防卡死原则**：
   - 任何关卡的 `solutionCode` 必须保证在当前 Pyodide 环境下一次跑通，绝不允许引入未安装的第三方重型依赖。
```

---

### 文件 4：`docs/PROGRESS.md`（跨对话防失忆接力板模板）

每次开始前先在 `docs/` 里建好这份空进度表，要求 Antigravity **每做完一个里程碑必须更新它**：

```markdown
# AgentQuest 开发进度接力板

## 当前状态
- **当前所处里程碑**：Milestone 0（环境初始化）
- **已完成关卡数**：0 / 62

## 里程碑清单
- [ ] M1：项目骨架 + Pyodide 运行器 + 第 1 关（Hello Agent）全链路跑通
- [ ] M2：世界地图 + 本地存档 + 3 级提示 + 第 1 大陆（16 关）导入与验收
- [ ] M3：Agent 双模沙箱 + 轨迹可视化面板 + 第 5 大陆 5 大 Boss 关
- [ ] M4：第 2~4 大陆全量关卡 + 阿智养成升级 + 一键导出代码包

## 关键架构决策与踩坑记录（由 Antigravity 持续追加）
- （暂无）
```

---

## 4. Antigravity 防跑偏开发 SOP（4 条铁律 + 直接复制的 4 阶段 Prompt）

### 4 条防跑偏铁律
1. **一里程碑一新对话（严禁一个对话写到底）**：每次切新里程碑，直接开一个全新的 Antigravity 对话，只让它读 `docs/PROGRESS.md` 和对应 `docs/` 章节，彻底杜绝上下文膨胀带来的胡编乱造。
2. **每个任务必先 `/plan`**：发完需求后先让 Antigravity 输出 Implementation Plan Artifact；你花 1 分钟看一遍它要改哪些文件、有没有偷偷加后端或乱改架构，在计划上直接批注修改，满意再点批准执行。
3. **每个里程碑必用 `/browser` 实测**：不要只信它口头说“代码写完了”。让它启动 `npm run dev` 后调用 `/browser` 自己打开页面、点运行按钮、故意写错代码测报错、写对代码测通关，并把截图和控制台 0 报错作为验收标准。
4. **盯紧 `/context` 面板**：在 Antigravity 里随时看 `/context` 占用率；一旦单次对话上下文超过 60%，立刻让它把当前进度写入 `docs/PROGRESS.md`，然后开新对话接力。

---

### 可直接复制给 Antigravity 的 4 条分阶段启动 Prompt

#### 阶段 1 Prompt（新对话 #1：搭骨架 + 跑通第 1 关）
> `/plan` 请先阅读 `GEMINI.md`、`docs/00_game_blueprint.md` 和 `docs/PROGRESS.md`。
> 本次只完成 **Milestone 1（v0.1 最小可玩闭环）**：
> 1. 初始化 Next.js (App Router) + TypeScript + Tailwind CSS + Zod + CodeMirror 6 项目；
> 2. 实现 `src/engine/pyodideRunner.ts`（浏览器端单例运行真实 Python 并捕获 stdout 与断言结果）；
> 3. 定义关卡 Zod Schema，并从 `docs/02_learn_py_57_chapters_guide.md` 第 1 章提取生成第 1 关 JSON 数据（`ch1-01`）；
> 4. 做出左右分栏的闯关页（左：林小满/陈大锤剧情气泡 + 大白话卡片 + 3 级提示；右：编辑器 + 运行/提交按钮 + 判题结果区 + 通关弹窗）。
> **严格边界**：本次不做世界地图、不做多关卡、不做登录后端。完成后用 `/browser` 实测“故意写错报错 → 填入答案通关”全流程，并更新 `docs/PROGRESS.md`。

#### 阶段 2 Prompt（新对话 #2：世界地图 + 第一大陆 16 关）
> `/plan` 请先阅读 `docs/PROGRESS.md` 了解 M1 成果。本次完成 **Milestone 2**：
> 1. 新增首页“角色选择（林小满 PM / 陈大锤 QA）”与“世界地图选关页”，支持 `localStorage` 持久化进度、XP 经验值与主线 🔥 / 支线 ⭐ 标识；
> 2. 严格参考 `docs/02_learn_py_57_chapters_guide.md` 第 1~16 章，按 `level-content-schema.md` 规范生成第 1 大陆全部 16 关数据文件；
> 3. 编写一个自动化校验脚本，确保这 16 关全部通过 Zod 校验，且每一关的 `solutionCode` 都能 100% 通过自己的 `testCases`。
> 完成后用 `/browser` 验证选关、刷新保留进度和通关解锁下一关，并更新 `docs/PROGRESS.md`。

#### 阶段 3 Prompt（新对话 #3：Agent 双模沙箱 + 5 大 Boss 关）
> `/plan` 请先阅读 `docs/PROGRESS.md` 与技能 `.agents/skills/python-agent-builder/SKILL.md`。本次完成 **Milestone 3**：
> 1. 实现 `src/engine/agentSandbox.ts`，支持 **Mock 确定性大脑（默认 0 费用）** 与 **自定义 OpenAI 兼容 API Key（可选）** 双模切换；
> 2. 为 Agent 关卡新增可视化 **Thought → Action → Observation 轨迹面板** 与 **3D 黄金测试集自动轰炸面板**（正常/缺参/越狱攻击三类用例）；
> 3. 参考 `docs/03_agent_5_projects_practice_manual.md`，完成第 5 大陆 5 大 Boss 关的关卡数据（Boss 1 PRD 挑刺官 到 Final Boss 红军越狱攻防）。
> 完成后用 `/browser` 在 Mock 模式下通关全部 5 个 Boss 关并截图验收，更新 `docs/PROGRESS.md`。

#### 阶段 4 Prompt（新对话 #4：全量补齐 + 结业导出）
> `/plan` 请先阅读 `docs/PROGRESS.md`。本次完成 **Milestone 4（v1.0 发布）**：
> 1. 分批补齐第 2~4 大陆（对应 `docs/02_learn_py_57_chapters_guide.md` 第 17~57 章）的关卡数据并跑通自动化测试校验；
> 2. 增加“阿智成长档案”面板（随通关数展示解锁的装备与技能树）；
> 3. 增加“一键导出通关代码包（ZIP）”功能，让玩家能把自己在游戏里写好的 Agent 代码带回本地直接运行。
> 完成后做全量构建 `npm run build` 检查与 `/browser` 端到端回归测试，更新 `docs/PROGRESS.md`。
