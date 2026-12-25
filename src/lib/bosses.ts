export type ContinentKey =
  | "continent-1"
  | "continent-2"
  | "continent-3"
  | "continent-4"
  | "continent-5";

export interface BossProfile {
  continentId: ContinentKey;
  code: string;
  name: string;
  codename: string;
  imagePath: string;
  accentHex: string;
  accentBorder: string;
  accentText: string;
  accentBg: string;
  shortLabel: string;
}

export const BOSS_ORDER: ContinentKey[] = [
  "continent-1",
  "continent-2",
  "continent-3",
  "continent-4",
  "continent-5",
];

export const BOSS_PROFILES: Record<ContinentKey, BossProfile> = {
  "continent-1": {
    continentId: "continent-1",
    code: "C1-BOSS",
    name: "语法断路无人机",
    codename: "SYNTAX DRONE",
    imagePath: "/images/bosses/boss-c1.png",
    accentHex: "#6EE7B7",
    accentBorder: "border-emerald-400/50",
    accentText: "text-[#6EE7B7]",
    accentBg: "bg-emerald-500/15",
    shortLabel: "新手村·数据工坊",
  },
  "continent-2": {
    continentId: "continent-2",
    code: "C2-BOSS",
    name: "异常崩坏构装体",
    codename: "EXCEPTION CONSTRUCT",
    imagePath: "/images/bosses/boss-c2.png",
    accentHex: "#2DD4BF",
    accentBorder: "border-teal-400/50",
    accentText: "text-teal-300",
    accentBg: "bg-teal-500/15",
    shortLabel: "工程城·积木工厂",
  },
  "continent-3": {
    continentId: "continent-3",
    code: "C3-BOSS",
    name: "阻塞风暴哨兵",
    codename: "ASYNC SENTINEL",
    imagePath: "/images/bosses/boss-c3.png",
    accentHex: "#38BDF8",
    accentBorder: "border-sky-400/50",
    accentText: "text-sky-300",
    accentBg: "bg-sky-500/15",
    shortLabel: "加速谷·黑魔法阵",
  },
  "continent-4": {
    continentId: "continent-4",
    code: "C4-BOSS",
    name: "脏数据巨像",
    codename: "DIRTY-DATA COLOSSUS",
    imagePath: "/images/bosses/boss-c4.png",
    accentHex: "#F59E0B",
    accentBorder: "border-amber-400/50",
    accentText: "text-amber-300",
    accentBg: "bg-amber-500/15",
    shortLabel: "数据港·炼金术堂",
  },
  "continent-5": {
    continentId: "continent-5",
    code: "C5-FINAL",
    name: "越狱红军终极机甲",
    codename: "RED-TEAM TITAN",
    imagePath: "/images/bosses/boss-c5.png",
    accentHex: "#F43F5E",
    accentBorder: "border-rose-500/55",
    accentText: "text-rose-300",
    accentBg: "bg-rose-500/15",
    shortLabel: "Agent 终极塔",
  },
};

export function resolveContinentKeySafe(
  chapterId?: string,
  levelId?: string
): ContinentKey {
  const ch = (chapterId ?? "").toLowerCase();
  const id = (levelId ?? "").toLowerCase();

  if (ch === "continent-5" || id.startsWith("ch5-")) return "continent-5";
  if (ch === "continent-4" || id.startsWith("ch4-")) return "continent-4";
  if (ch === "continent-3" || id.startsWith("ch3-")) return "continent-3";
  if (ch === "continent-2" || id.startsWith("ch2-")) return "continent-2";
  if (ch === "continent-1" || ch.startsWith("chapter-") || id.startsWith("ch1-")) {
    return "continent-1";
  }
  return "continent-1";
}

export function getBossProfileByLevel(
  chapterId?: string,
  levelId?: string
): BossProfile {
  return BOSS_PROFILES[resolveContinentKeySafe(chapterId, levelId)];
}
