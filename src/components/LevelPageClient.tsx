"use client";

import type { Level } from "@/lib/levelSchema";
import { normalizeOperatorId, useGameProgress } from "@/lib/progressStore";
import { QuestWorkbench } from "./QuestWorkbench";

interface LevelPageClientProps {
  level: Level;
  nextLevel: Level | null;
  continentLabel: string;
  continentTotal: number;
  continentLevelIds: string[];
  continent1LevelIds: string[];
  continent2LevelIds?: string[];
  continent3LevelIds?: string[];
  continent4LevelIds?: string[];
  continent5LevelIds: string[];
}

export function LevelPageClient({
  level,
  nextLevel,
  continentLabel,
  continentTotal,
  continentLevelIds,
  continent1LevelIds,
  continent2LevelIds = [],
  continent3LevelIds = [],
  continent4LevelIds = [],
  continent5LevelIds,
}: LevelPageClientProps) {
  const { progress, hydrated, completeLevel, recordMistake, breakCombo } =
    useGameProgress();

  const continentCleared = hydrated
    ? progress.clearedLevelIds.filter((id) => continentLevelIds.includes(id))
        .length
    : 0;

  const isDone = (ids: string[]) =>
    hydrated &&
    ids.length > 0 &&
    ids.every((id) => progress.clearedLevelIds.includes(id));

  const azhiStage: 0 | 1 | 2 | 3 | 4 | 5 = isDone(continent5LevelIds)
    ? 5
    : isDone(continent4LevelIds)
      ? 4
      : isDone(continent3LevelIds)
        ? 3
        : isDone(continent2LevelIds)
          ? 2
          : isDone(continent1LevelIds)
            ? 1
            : 0;

  const activeOperatorId = hydrated
    ? normalizeOperatorId(progress.role)
    : null;

  return (
    <QuestWorkbench
      key={level.id}
      level={level}
      initialXp={hydrated ? progress.xp : 0}
      initialCleared={
        hydrated ? progress.clearedLevelIds.includes(level.id) : false
      }
      playerRole={activeOperatorId}
      initialCoins={hydrated ? progress.computeCoins : 0}
      initialCombo={hydrated ? progress.combo : 0}
      initialMistakeCount={hydrated ? progress.mistakeCounts[level.id] ?? 0 : 0}
      inMistakePool={
        hydrated ? progress.mistakeLevelIds.includes(level.id) : false
      }
      continentLabel={continentLabel}
      continentCleared={continentCleared}
      continentTotal={continentTotal}
      azhiStage={azhiStage}
      backToMapHref="/map"
      nextLevelHref={nextLevel ? `/level/${nextLevel.id}` : null}
      nextLevelTitle={nextLevel ? nextLevel.title : null}
      onLevelCleared={completeLevel}
      onLevelMistake={recordMistake}
      onComboBreak={breakCombo}
    />
  );
}
