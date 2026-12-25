"use client";

import JSZip from "jszip";
import type { Level } from "./levelSchema";
import { ROLE_PROFILES, type GameProgress } from "./progressStore";

export interface PortfolioExportStats {
  totalFiles: number;
  pythonLevelCount: number;
  agentBossCount: number;
  filename: string;
}

function buildReadme(
  progress: GameProgress,
  allLevels: Level[],
  bossLevels: Level[],
  azhiStage: number,
  exportedPythonCount: number,
  exportedBossCount: number
): string {
  const roleLabel = progress.role
    ? `${ROLE_PROFILES[progress.role].name}（${ROLE_PROFILES[progress.role].title}）`
    : "未选择干员";
  const exportedDate = new Date().toISOString().slice(0, 10);

  return `# AgentQuest 个人实战工程包（Portfolio）

> 由 **AgentQuest《产测双雄：从 Python 小白到 AI Agent 架构师》** 纯前端一键导出 · ${exportedDate}

## 行动战报摘要
- **当前干员**：${roleLabel}
- **阿智进化阶段**：Stage ${azhiStage} / 5
- **通关进度**：${progress.clearedLevelIds.length} / ${allLevels.length} 关
- **总经验值**：${progress.xp} XP
- **算力币**：${progress.computeCoins} 枚
- **最高连击**：Combo x${progress.maxCombo}
- **盲打通关**：${progress.blindClearedLevelIds.length} 关
- **已解锁装备**：${progress.unlockedEquipments.length} 件

## 目录说明
- \`python-levels/\`：已通关的第 1~4 大陆 Python 实战代码（共 ${exportedPythonCount} 个文件）
- \`agent-projects/\`：已通关的第 5 大陆 AI Agent Boss 关工程代码（共 ${exportedBossCount} / ${bossLevels.length} 个文件）
- \`requirements.txt\`：依赖说明（全部核心关卡仅依赖 Python 3.11+ 标准库）

## 本地运行方式
\`\`\`bash
# 1. 确保安装 Python 3.11+
python --version

# 2. 直接运行任意关卡代码
python python-levels/ch1-01.py

# 3. 运行 AI Agent 实战工程（如有通关）
python agent-projects/ch5-01.py
\`\`\`
`;
}

function buildRequirements(): string {
  return `# AgentQuest 核心关卡全部基于 Python 3.11+ 标准库实现，零强制第三方依赖！
# 可直接运行任意 .py 文件。

# 若你想把第 5 大陆 Agent Boss 关接入真实大模型 API，可按需安装：
# openai>=1.0.0
# python-dotenv>=1.0.0
`;
}

function buildPythonHeader(level: Level, fromSaved: boolean): string {
  const sourceNote = fromSaved
    ? "来源：你在 AgentQuest 通关时保存的真实代码"
    : "来源：关卡标准参考代码（历史存档未记录代码快照）";
  return `"""
${level.id} - ${level.title}
${level.subtitle}
${sourceNote}
"""

`;
}

export async function exportPortfolioZip(
  progress: GameProgress,
  allLevels: Level[],
  bossLevels: Level[],
  azhiStage: number
): Promise<PortfolioExportStats> {
  const zip = new JSZip();
  const clearedSet = new Set(progress.clearedLevelIds);
  const bossIdSet = new Set(bossLevels.map((l) => l.id));

  const pythonFolder = zip.folder("python-levels");
  const agentFolder = zip.folder("agent-projects");

  let pythonLevelCount = 0;
  let agentBossCount = 0;

  for (const level of allLevels) {
    if (!clearedSet.has(level.id)) continue;

    const saved = progress.savedCodes[level.id];
    const fromSaved = Boolean(saved && saved.trim().length > 0);
    const code = fromSaved ? saved : level.solutionCode;
    const content = buildPythonHeader(level, fromSaved) + code.trimEnd() + "\n";

    if (bossIdSet.has(level.id)) {
      agentFolder?.file(`${level.id}.py`, content);
      agentBossCount += 1;
    } else {
      pythonFolder?.file(`${level.id}.py`, content);
      pythonLevelCount += 1;
    }
  }

  if (pythonLevelCount === 0) {
    pythonFolder?.file(
      "README.md",
      "# 暂未导出 Python 关卡\n\n通关第 1~4 大陆任意关卡后，你的真实通关代码会自动收录到这里。\n"
    );
  }

  if (agentBossCount < bossLevels.length) {
    const remaining = bossLevels
      .filter((b) => !clearedSet.has(b.id))
      .map((b) => `- ${b.id}：${b.title}（${b.subtitle}）`)
      .join("\n");
    agentFolder?.file(
      "README.md",
      `# 第 5 大陆 AI Agent 实战工程进度\n\n已导出 ${agentBossCount} / ${bossLevels.length} 个 Boss 关。\n\n## 待挑战 Boss\n${remaining}\n`
    );
  }

  zip.file(
    "README.md",
    buildReadme(
      progress,
      allLevels,
      bossLevels,
      azhiStage,
      pythonLevelCount,
      agentBossCount
    )
  );
  zip.file("requirements.txt", buildRequirements());

  const blob = await zip.generateAsync({ type: "blob" });
  const filename = "my-agent-quest-portfolio.zip";
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return {
    totalFiles: pythonLevelCount + agentBossCount + 2,
    pythonLevelCount,
    agentBossCount,
    filename,
  };
}
