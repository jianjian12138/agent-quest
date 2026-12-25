"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import type { Level } from "./levelSchema";
import {
  DEFAULT_UNLOCKED_OPERATORS,
  OPERATOR_PROFILES,
  checkOperatorAutoUnlock,
  computeAutoUnlockedOperators,
  getStarCoinMultiplier,
  normalizeOperatorId,
  normalizeOperatorStar,
  STAR_PROMOTE_COST,
  type AnyRoleId,
  type OperatorId,
  type OperatorProfile,
  type OperatorStar,
} from "./operators";

export type { OperatorId, OperatorProfile, AnyRoleId, OperatorStar };
export {
  OPERATOR_LIST,
  OPERATOR_ORDER,
  OPERATOR_PROFILES,
  DEFAULT_UNLOCKED_OPERATORS,
  STAR_PROMOTE_COST,
  checkOperatorAutoUnlock,
  computeAutoUnlockedOperators,
  getOperatorProfile,
  getStarBonusPercent,
  getStarCoinMultiplier,
  normalizeOperatorId,
  normalizeOperatorStar,
} from "./operators";

// Backward-compatible alias (supports legacy "pm" | "qa" and all 6 new OperatorIds)
export type PlayerRole = AnyRoleId;
export type RoleProfile = OperatorProfile;

export const ROLE_PROFILES: Record<AnyRoleId, OperatorProfile> = {
  pm: OPERATOR_PROFILES.nova,
  qa: OPERATOR_PROFILES.hammer,
  nova: OPERATOR_PROFILES.nova,
  hammer: OPERATOR_PROFILES.hammer,
  architect: OPERATOR_PROFILES.architect,
  azhi01: OPERATOR_PROFILES.azhi01,
  pada: OPERATOR_PROFILES.pada,
  zeroday: OPERATOR_PROFILES.zeroday,
};

const OperatorIdSchema = z.enum([
  "nova",
  "hammer",
  "architect",
  "azhi01",
  "pada",
  "zeroday",
]);

const AnyRoleIdSchema = z.enum([
  "pm",
  "qa",
  "nova",
  "hammer",
  "architect",
  "azhi01",
  "pada",
  "zeroday",
]);

export const GameProgressSchema = z.object({
  role: AnyRoleIdSchema.nullable(),
  clearedLevelIds: z.array(z.string()),
  xp: z.number().int().nonnegative(),
  unlockedEquipments: z.array(z.string()),
  lastPlayedLevelId: z.string().nullable(),
  updatedAt: z.string(),
  // Milestone 4-B additive fields (backwards compatible defaults)
  computeCoins: z.number().int().nonnegative().default(0),
  combo: z.number().int().nonnegative().default(0),
  maxCombo: z.number().int().nonnegative().default(0),
  mistakeLevelIds: z.array(z.string()).default([]),
  mistakeCounts: z.record(z.string(), z.number().int().nonnegative()).default({}),
  savedCodes: z.record(z.string(), z.string()).default({}),
  blindClearedLevelIds: z.array(z.string()).default([]),
  // v2.0 Operator Hall additive field
  unlockedOperators: z
    .array(OperatorIdSchema)
    .default([...DEFAULT_UNLOCKED_OPERATORS]),
  // v3.0-A Blitz mode additive fields (backwards compatible defaults)
  blitzBestScore: z.number().int().nonnegative().default(0),
  blitzTotalCleared: z.number().int().nonnegative().default(0),
  // v3.0-B Daily streak & operator star promotion additive fields
  streakDays: z.number().int().nonnegative().default(0),
  lastCheckInDate: z.string().nullable().default(null),
  totalCheckInDays: z.number().int().nonnegative().default(0),
  operatorStars: z.record(z.string(), z.number().int().min(1).max(3)).default({}),
});

export type GameProgress = Omit<
  z.infer<typeof GameProgressSchema>,
  "role" | "unlockedOperators"
> & {
  role: OperatorId | null;
  unlockedOperators: OperatorId[];
};

export interface CompleteLevelOptions {
  userCode?: string;
  blindMode?: boolean;
  operatorId?: AnyRoleId | null;
}

export interface UnlockOperatorResult {
  ok: boolean;
  reason?: "already_unlocked" | "insufficient_coins";
  method?: "auto" | "coins";
  spentCoins: number;
}

export interface DailyCheckInResult {
  checkedIn: boolean;
  alreadyCheckedIn: boolean;
  streakDays: number;
  coinsEarned: number;
  bonusCoins: number;
  dateKey: string;
}

export interface PromoteOperatorResult {
  ok: boolean;
  reason?: "locked" | "max_star" | "insufficient_coins";
  fromStar: OperatorStar;
  toStar: OperatorStar;
  spentCoins: number;
}

export const DAILY_BASE_SUPPLY_COINS = 30;

export const PROGRESS_STORAGE_KEY = "agentquest_progress_v1";

export function createEmptyProgress(): GameProgress {
  return {
    role: null,
    clearedLevelIds: [],
    xp: 0,
    unlockedEquipments: [],
    lastPlayedLevelId: null,
    updatedAt: new Date().toISOString(),
    computeCoins: 0,
    combo: 0,
    maxCombo: 0,
    mistakeLevelIds: [],
    mistakeCounts: {},
    savedCodes: {},
    blindClearedLevelIds: [],
    unlockedOperators: [...DEFAULT_UNLOCKED_OPERATORS],
    blitzBestScore: 0,
    blitzTotalCleared: 0,
    streakDays: 0,
    lastCheckInDate: null,
    totalCheckInDays: 0,
    operatorStars: {},
  };
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

export function getOperatorStar(
  progress: Pick<GameProgress, "operatorStars">,
  operatorId: AnyRoleId | null | undefined
): OperatorStar {
  const normalized = normalizeOperatorId(operatorId);
  if (!normalized) return 1;
  return normalizeOperatorStar(progress.operatorStars?.[normalized]);
}

export function computeDailyCheckIn(
  prev: GameProgress,
  dateKey: string = getLocalDateKey()
): { next: GameProgress; result: DailyCheckInResult } {
  if (prev.lastCheckInDate === dateKey) {
    return {
      next: prev,
      result: {
        checkedIn: false,
        alreadyCheckedIn: true,
        streakDays: prev.streakDays,
        coinsEarned: 0,
        bonusCoins: 0,
        dateKey,
      },
    };
  }

  const yesterdayKey = getPreviousDateKey(dateKey);
  const nextStreak =
    prev.lastCheckInDate === yesterdayKey ? prev.streakDays + 1 : 1;
  const bonusCoins = Math.min(50, Math.max(0, (nextStreak - 1) * 5));
  const coinsEarned = DAILY_BASE_SUPPLY_COINS + bonusCoins;

  const next: GameProgress = {
    ...prev,
    computeCoins: prev.computeCoins + coinsEarned,
    streakDays: nextStreak,
    lastCheckInDate: dateKey,
    totalCheckInDays: prev.totalCheckInDays + 1,
    updatedAt: new Date().toISOString(),
  };

  return {
    next,
    result: {
      checkedIn: true,
      alreadyCheckedIn: false,
      streakDays: nextStreak,
      coinsEarned,
      bonusCoins,
      dateKey,
    },
  };
}

export function applyPromoteOperator(
  prev: GameProgress,
  operatorId: OperatorId
): { next: GameProgress; result: PromoteOperatorResult } {
  const currentStar = getOperatorStar(prev, operatorId);
  if (!prev.unlockedOperators.includes(operatorId)) {
    return {
      next: prev,
      result: {
        ok: false,
        reason: "locked",
        fromStar: currentStar,
        toStar: currentStar,
        spentCoins: 0,
      },
    };
  }
  if (currentStar === 3) {
    return {
      next: prev,
      result: {
        ok: false,
        reason: "max_star",
        fromStar: 3,
        toStar: 3,
        spentCoins: 0,
      },
    };
  }

  const cost = STAR_PROMOTE_COST[currentStar];
  if (prev.computeCoins < cost) {
    return {
      next: prev,
      result: {
        ok: false,
        reason: "insufficient_coins",
        fromStar: currentStar,
        toStar: currentStar,
        spentCoins: 0,
      },
    };
  }

  const nextStar = (currentStar + 1) as OperatorStar;
  const next: GameProgress = {
    ...prev,
    computeCoins: prev.computeCoins - cost,
    operatorStars: {
      ...prev.operatorStars,
      [operatorId]: nextStar,
    },
    updatedAt: new Date().toISOString(),
  };

  return {
    next,
    result: {
      ok: true,
      fromStar: currentStar,
      toStar: nextStar,
      spentCoins: cost,
    },
  };
}

function normalizeLoadedProgress(
  raw: z.infer<typeof GameProgressSchema>
): GameProgress {
  const normalizedRole = normalizeOperatorId(raw.role);
  const unlockedOperators = computeAutoUnlockedOperators(
    raw.clearedLevelIds,
    raw.unlockedOperators
  );
  return {
    ...raw,
    role: normalizedRole,
    unlockedOperators,
  };
}

export function loadProgress(): GameProgress {
  if (typeof window === "undefined") {
    return createEmptyProgress();
  }
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = GameProgressSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return createEmptyProgress();
    return normalizeLoadedProgress(parsed.data);
  } catch {
    return createEmptyProgress();
  }
}

const PROGRESS_SYNC_EVENT = "agentquest:progress-updated";

export function saveProgress(progress: GameProgress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    window.dispatchEvent(new Event(PROGRESS_SYNC_EVENT));
  } catch {
    // Ignore quota / privacy mode errors gracefully
  }
}

export function clearProgress(): GameProgress {
  const empty = createEmptyProgress();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
    } catch {
      // Ignore storage errors gracefully
    }
  }
  return empty;
}

/**
 * Compute coin reward for a level.
 * Blind mode doubles the base coin reward.
 * Operator `azhi01` grants an extra +20% bonus in blind mode.
 * Operator star level adds +10% (2★) or +20% (3★) coin bonus.
 */
export function computeRewardCoins(
  level: Level,
  blindMode = false,
  operatorId?: AnyRoleId | null,
  operatorStar: OperatorStar = 1
): number {
  const base = Math.max(20, Math.round(level.reward.xp * 0.6));
  const blindTotal = blindMode ? base * 2 : base;
  const normalizedOp = normalizeOperatorId(operatorId);
  const azhiAdjusted =
    blindMode && normalizedOp === "azhi01"
      ? Math.round(blindTotal * 1.2)
      : blindTotal;
  const starMultiplier = getStarCoinMultiplier(operatorStar);
  return Math.round(azhiAdjusted * starMultiplier);
}

/**
 * Unlock rule:
 * 1. The first level (lowest order) is always unlocked.
 * 2. Any already-cleared level stays unlocked.
 * 3. If the immediately preceding level is cleared, this level is unlocked.
 * 4. Side quests never block main quests: if the nearest preceding `main` level
 *    is cleared, any subsequent contiguous `side` quests AND the very next
 *    `main` level are all unlocked simultaneously.
 */
export function isLevelUnlocked(
  level: Level,
  clearedLevelIds: string[],
  allLevels: Level[]
): boolean {
  if (clearedLevelIds.includes(level.id)) return true;

  const sorted = [...allLevels].sort((a, b) => a.order - b.order);
  const idx = sorted.findIndex((item) => item.id === level.id);
  if (idx <= 0) return true;

  const clearedSet = new Set(clearedLevelIds);

  // Immediately previous level cleared
  if (clearedSet.has(sorted[idx - 1].id)) {
    return true;
  }

  // Nearest preceding main level cleared (allows skipping side quests to continue main)
  for (let i = idx - 1; i >= 0; i--) {
    if (sorted[i].track === "main") {
      return clearedSet.has(sorted[i].id);
    }
  }

  return false;
}

export function recordLevelMistake(
  prev: GameProgress,
  levelId: string,
  options?: { preserveCombo?: boolean }
): GameProgress {
  const nextCount = (prev.mistakeCounts[levelId] ?? 0) + 1;
  const mistakeCounts = {
    ...prev.mistakeCounts,
    [levelId]: nextCount,
  };
  const shouldFlag = nextCount >= 2 && !prev.mistakeLevelIds.includes(levelId);
  const mistakeLevelIds = shouldFlag
    ? [...prev.mistakeLevelIds, levelId]
    : prev.mistakeLevelIds;

  return {
    ...prev,
    combo: options?.preserveCombo ? prev.combo : 0,
    mistakeCounts,
    mistakeLevelIds,
    lastPlayedLevelId: levelId,
    updatedAt: new Date().toISOString(),
  };
}

export function markLevelCleared(
  prev: GameProgress,
  level: Level,
  options?: CompleteLevelOptions
): GameProgress {
  const alreadyCleared = prev.clearedLevelIds.includes(level.id);
  const alreadyBlindCleared = prev.blindClearedLevelIds.includes(level.id);
  const blindMode = Boolean(options?.blindMode);
  const activeOp = normalizeOperatorId(options?.operatorId ?? prev.role);

  const clearedLevelIds = alreadyCleared
    ? prev.clearedLevelIds
    : [...prev.clearedLevelIds, level.id];
  const xp = alreadyCleared ? prev.xp : prev.xp + level.reward.xp;

  const equipmentName = level.reward.equipmentName;
  const unlockedEquipments = prev.unlockedEquipments.includes(equipmentName)
    ? prev.unlockedEquipments
    : [...prev.unlockedEquipments, equipmentName];

  // Coins: full reward on first clear; bonus difference if newly cleared in blind mode
  const activeStar = getOperatorStar(prev, activeOp);
  let coinsDelta = 0;
  if (!alreadyCleared) {
    coinsDelta = computeRewardCoins(level, blindMode, activeOp, activeStar);
  } else if (blindMode && !alreadyBlindCleared) {
    coinsDelta = computeRewardCoins(level, false, activeOp, activeStar);
    if (activeOp === "azhi01") {
      coinsDelta = Math.round(coinsDelta * 1.2);
    }
  }

  const nextCombo = prev.combo + 1;
  const nextMaxCombo = Math.max(prev.maxCombo, nextCombo);

  // Remove from mistake pool once cleared
  const mistakeLevelIds = prev.mistakeLevelIds.filter((id) => id !== level.id);
  const mistakeCounts = { ...prev.mistakeCounts };
  delete mistakeCounts[level.id];

  const savedCodes =
    options?.userCode !== undefined
      ? { ...prev.savedCodes, [level.id]: options.userCode }
      : prev.savedCodes;

  const blindClearedLevelIds =
    blindMode && !alreadyBlindCleared
      ? [...prev.blindClearedLevelIds, level.id]
      : prev.blindClearedLevelIds;

  // Auto-unlock operators if newly cleared levels meet conditions
  const unlockedOperators = computeAutoUnlockedOperators(
    clearedLevelIds,
    prev.unlockedOperators
  );

  const clearedState: GameProgress = {
    ...prev,
    clearedLevelIds,
    xp,
    unlockedEquipments,
    computeCoins: prev.computeCoins + coinsDelta,
    combo: nextCombo,
    maxCombo: nextMaxCombo,
    mistakeLevelIds,
    mistakeCounts,
    savedCodes,
    blindClearedLevelIds,
    unlockedOperators,
    lastPlayedLevelId: level.id,
    updatedAt: new Date().toISOString(),
  };

  // Auto daily check-in on first level clear of the day
  return computeDailyCheckIn(clearedState).next;
}

export function applyUnlockOperator(
  prev: GameProgress,
  operatorId: OperatorId
): { next: GameProgress; result: UnlockOperatorResult } {
  if (prev.unlockedOperators.includes(operatorId)) {
    return {
      next: prev,
      result: { ok: false, reason: "already_unlocked", spentCoins: 0 },
    };
  }

  const autoEligible = checkOperatorAutoUnlock(
    operatorId,
    prev.clearedLevelIds
  );
  if (autoEligible) {
    const next: GameProgress = {
      ...prev,
      unlockedOperators: computeAutoUnlockedOperators(prev.clearedLevelIds, [
        ...prev.unlockedOperators,
        operatorId,
      ]),
      updatedAt: new Date().toISOString(),
    };
    return {
      next,
      result: { ok: true, method: "auto", spentCoins: 0 },
    };
  }

  const cost = OPERATOR_PROFILES[operatorId].unlockCostCoins;
  if (prev.computeCoins < cost) {
    return {
      next: prev,
      result: { ok: false, reason: "insufficient_coins", spentCoins: 0 },
    };
  }

  const next: GameProgress = {
    ...prev,
    computeCoins: prev.computeCoins - cost,
    unlockedOperators: computeAutoUnlockedOperators(prev.clearedLevelIds, [
      ...prev.unlockedOperators,
      operatorId,
    ]),
    updatedAt: new Date().toISOString(),
  };
  return {
    next,
    result: { ok: true, method: "coins", spentCoins: cost },
  };
}

export interface BlitzResultInput {
  score: number;
  correctCount: number;
  coinsEarned: number;
}

export function applyBlitzResult(
  prev: GameProgress,
  result: BlitzResultInput
): GameProgress {
  const safeScore = Math.max(0, Math.round(result.score));
  const safeCorrect = Math.max(0, Math.round(result.correctCount));
  const safeCoins = Math.max(0, Math.round(result.coinsEarned));
  const updated: GameProgress = {
    ...prev,
    computeCoins: prev.computeCoins + safeCoins,
    blitzBestScore: Math.max(prev.blitzBestScore, safeScore),
    blitzTotalCleared: prev.blitzTotalCleared + safeCorrect,
    updatedAt: new Date().toISOString(),
  };
  // Auto daily check-in on completing 1 blitz round
  return computeDailyCheckIn(updated).next;
}

export function useGameProgress() {
  const [progress, setProgress] = useState<GameProgress>(() =>
    createEmptyProgress()
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setProgress(loadProgress());
    setHydrated(true);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === PROGRESS_STORAGE_KEY) {
        setProgress(loadProgress());
      }
    };
    const handleSameTabSync = () => {
      setProgress(loadProgress());
    };
    window.addEventListener("storage", handleStorage);
    window.addEventListener(PROGRESS_SYNC_EVENT, handleSameTabSync);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(PROGRESS_SYNC_EVENT, handleSameTabSync);
    };
  }, []);

  const selectRole = useCallback((role: AnyRoleId) => {
    const normalized = normalizeOperatorId(role) ?? "nova";
    setProgress((prev) => {
      const next: GameProgress = {
        ...prev,
        role: normalized,
        unlockedOperators: computeAutoUnlockedOperators(prev.clearedLevelIds, [
          ...prev.unlockedOperators,
        ]),
        updatedAt: new Date().toISOString(),
      };
      saveProgress(next);
      return next;
    });
  }, []);

  const unlockOperator = useCallback(
    (operatorId: OperatorId): UnlockOperatorResult => {
      const current = loadProgress();
      const { next, result } = applyUnlockOperator(current, operatorId);
      if (result.ok) {
        saveProgress(next);
        setProgress(next);
      }
      return result;
    },
    []
  );

  const completeLevel = useCallback(
    (level: Level, options?: CompleteLevelOptions) => {
      setProgress((prev) => {
        const next = markLevelCleared(prev, level, options);
        saveProgress(next);
        return next;
      });
    },
    []
  );

  const recordMistake = useCallback(
    (levelId: string, options?: { preserveCombo?: boolean }) => {
      setProgress((prev) => {
        const next = recordLevelMistake(prev, levelId, options);
        saveProgress(next);
        return next;
      });
    },
    []
  );

  const breakCombo = useCallback(() => {
    setProgress((prev) => {
      if (prev.combo === 0) return prev;
      const next: GameProgress = {
        ...prev,
        combo: 0,
        updatedAt: new Date().toISOString(),
      };
      saveProgress(next);
      return next;
    });
  }, []);

  const recordBlitzResult = useCallback((result: BlitzResultInput) => {
    setProgress((prev) => {
      const next = applyBlitzResult(prev, result);
      saveProgress(next);
      return next;
    });
  }, []);

  const checkInToday = useCallback((): DailyCheckInResult => {
    const current = loadProgress();
    const { next, result } = computeDailyCheckIn(current);
    if (result.checkedIn) {
      saveProgress(next);
      setProgress(next);
    }
    return result;
  }, []);

  const promoteOperator = useCallback(
    (operatorId: OperatorId): PromoteOperatorResult => {
      const current = loadProgress();
      const { next, result } = applyPromoteOperator(current, operatorId);
      if (result.ok) {
        saveProgress(next);
        setProgress(next);
      }
      return result;
    },
    []
  );

  const resetAllProgress = useCallback(() => {
    const empty = clearProgress();
    setProgress(empty);
  }, []);

  return {
    progress,
    hydrated,
    selectRole,
    unlockOperator,
    promoteOperator,
    checkInToday,
    completeLevel,
    recordMistake,
    breakCombo,
    recordBlitzResult,
    resetAllProgress,
  };
}
