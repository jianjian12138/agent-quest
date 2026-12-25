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
