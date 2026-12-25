import { notFound } from "next/navigation";
import {
  ALL_LEVELS,
  CONTINENT_1_LEVELS,
  CONTINENT_2_LEVELS,
  CONTINENT_3_LEVELS,
  CONTINENT_4_LEVELS,
  CONTINENT_5_LEVELS,
  getContinentLabel,
  getContinentLevels,
  getLevelById,
  getNextLevel,
} from "@/data/levels";
import { LevelPageClient } from "@/components/LevelPageClient";

interface LevelRouteProps {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return ALL_LEVELS.map((level) => ({ id: level.id }));
}

export default async function LevelPage({ params }: LevelRouteProps) {
  const { id } = await params;
  const level = getLevelById(id);
  if (!level) {
    notFound();
  }

  const nextLevel = getNextLevel(level.id);
  const continentLevels = getContinentLevels(level.chapterId);
  const continentLabel = getContinentLabel(level.chapterId);

  return (
    <LevelPageClient
      level={level}
      nextLevel={nextLevel}
      continentLabel={continentLabel}
      continentTotal={continentLevels.length}
      continentLevelIds={continentLevels.map((l) => l.id)}
      continent1LevelIds={CONTINENT_1_LEVELS.map((l) => l.id)}
      continent2LevelIds={CONTINENT_2_LEVELS.map((l) => l.id)}
      continent3LevelIds={CONTINENT_3_LEVELS.map((l) => l.id)}
      continent4LevelIds={CONTINENT_4_LEVELS.map((l) => l.id)}
      continent5LevelIds={CONTINENT_5_LEVELS.map((l) => l.id)}
    />
  );
}
