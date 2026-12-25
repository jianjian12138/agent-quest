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
