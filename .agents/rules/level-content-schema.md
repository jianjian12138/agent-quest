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
