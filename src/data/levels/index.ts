import { LevelSchema, type Level } from "@/lib/levelSchema";
import rawCh101 from "./ch1-01.json";
import rawCh102 from "./ch1-02.json";
import rawCh103 from "./ch1-03.json";
import rawCh104 from "./ch1-04.json";
import rawCh105 from "./ch1-05.json";
import rawCh106 from "./ch1-06.json";
import rawCh107 from "./ch1-07.json";
import rawCh108 from "./ch1-08.json";
import rawCh109 from "./ch1-09.json";
import rawCh110 from "./ch1-10.json";
import rawCh111 from "./ch1-11.json";
import rawCh112 from "./ch1-12.json";
import rawCh113 from "./ch1-13.json";
import rawCh114 from "./ch1-14.json";
import rawCh115 from "./ch1-15.json";
import rawCh116 from "./ch1-16.json";
import rawCh201 from "./ch2-01.json";
import rawCh202 from "./ch2-02.json";
import rawCh203 from "./ch2-03.json";
import rawCh204 from "./ch2-04.json";
import rawCh205 from "./ch2-05.json";
import rawCh206 from "./ch2-06.json";
import rawCh207 from "./ch2-07.json";
import rawCh208 from "./ch2-08.json";
import rawCh209 from "./ch2-09.json";
import rawCh210 from "./ch2-10.json";
import rawCh211 from "./ch2-11.json";
import rawCh212 from "./ch2-12.json";
import rawCh213 from "./ch2-13.json";
import rawCh301 from "./ch3-01.json";
import rawCh302 from "./ch3-02.json";
import rawCh303 from "./ch3-03.json";
import rawCh304 from "./ch3-04.json";
import rawCh305 from "./ch3-05.json";
import rawCh306 from "./ch3-06.json";
import rawCh307 from "./ch3-07.json";
import rawCh308 from "./ch3-08.json";
import rawCh309 from "./ch3-09.json";
import rawCh310 from "./ch3-10.json";
import rawCh311 from "./ch3-11.json";
import rawCh312 from "./ch3-12.json";
import rawCh401 from "./ch4-01.json";
import rawCh402 from "./ch4-02.json";
import rawCh403 from "./ch4-03.json";
import rawCh404 from "./ch4-04.json";
import rawCh405 from "./ch4-05.json";
import rawCh406 from "./ch4-06.json";
import rawCh407 from "./ch4-07.json";
import rawCh408 from "./ch4-08.json";
import rawCh409 from "./ch4-09.json";
import rawCh410 from "./ch4-10.json";
import rawCh411 from "./ch4-11.json";
import rawCh412 from "./ch4-12.json";
import rawCh413 from "./ch4-13.json";
import rawCh414 from "./ch4-14.json";
import rawCh415 from "./ch4-15.json";
import rawCh416 from "./ch4-16.json";
import rawCh501 from "./ch5-01.json";
import rawCh502 from "./ch5-02.json";
import rawCh503 from "./ch5-03.json";
import rawCh504 from "./ch5-04.json";
import rawCh505 from "./ch5-05.json";

export const LEVEL_CH1_01: Level = LevelSchema.parse(rawCh101);

export const CONTINENT_1_LEVELS: Level[] = [
  rawCh101,
  rawCh102,
  rawCh103,
  rawCh104,
  rawCh105,
  rawCh106,
  rawCh107,
  rawCh108,
  rawCh109,
  rawCh110,
  rawCh111,
  rawCh112,
  rawCh113,
  rawCh114,
  rawCh115,
  rawCh116,
]
  .map((raw) => LevelSchema.parse(raw))
  .sort((a, b) => a.order - b.order);

export const CONTINENT_2_LEVELS: Level[] = [
  rawCh201,
  rawCh202,
  rawCh203,
  rawCh204,
  rawCh205,
  rawCh206,
  rawCh207,
  rawCh208,
  rawCh209,
  rawCh210,
  rawCh211,
  rawCh212,
  rawCh213,
]
  .map((raw) => LevelSchema.parse(raw))
  .sort((a, b) => a.order - b.order);

export const CONTINENT_3_LEVELS: Level[] = [
  rawCh301,
  rawCh302,
  rawCh303,
  rawCh304,
  rawCh305,
  rawCh306,
  rawCh307,
  rawCh308,
  rawCh309,
  rawCh310,
  rawCh311,
  rawCh312,
]
  .map((raw) => LevelSchema.parse(raw))
  .sort((a, b) => a.order - b.order);

export const CONTINENT_4_LEVELS: Level[] = [
  rawCh401,
  rawCh402,
  rawCh403,
  rawCh404,
  rawCh405,
  rawCh406,
  rawCh407,
  rawCh408,
  rawCh409,
  rawCh410,
  rawCh411,
  rawCh412,
  rawCh413,
  rawCh414,
  rawCh415,
  rawCh416,
]
  .map((raw) => LevelSchema.parse(raw))
  .sort((a, b) => a.order - b.order);

export const CONTINENT_5_LEVELS: Level[] = [
  rawCh501,
  rawCh502,
  rawCh503,
  rawCh504,
  rawCh505,
]
  .map((raw) => LevelSchema.parse(raw))
  .sort((a, b) => a.order - b.order);

export const ALL_LEVELS: Level[] = [
  ...CONTINENT_1_LEVELS,
  ...CONTINENT_2_LEVELS,
  ...CONTINENT_3_LEVELS,
  ...CONTINENT_4_LEVELS,
  ...CONTINENT_5_LEVELS,
];

export function resolveContinentId(chapterId: string): string {
  if (chapterId.startsWith("chapter-")) return "continent-1";
  return chapterId;
}

export function getContinentLabel(chapterId: string): string {
  switch (resolveContinentId(chapterId)) {
    case "continent-1":
      return "第 1 大陆";
    case "continent-2":
      return "第 2 大陆";
    case "continent-3":
      return "第 3 大陆";
    case "continent-4":
      return "第 4 大陆";
    case "continent-5":
      return "第 5 大陆";
    default:
      return "第 1 大陆";
  }
}

export function getLevelById(id: string): Level | undefined {
  return ALL_LEVELS.find((lvl) => lvl.id === id);
}

export function getContinentLevels(chapterId: string): Level[] {
  const key = resolveContinentId(chapterId);
  switch (key) {
    case "continent-1":
      return CONTINENT_1_LEVELS;
    case "continent-2":
      return CONTINENT_2_LEVELS;
    case "continent-3":
      return CONTINENT_3_LEVELS;
    case "continent-4":
      return CONTINENT_4_LEVELS;
    case "continent-5":
      return CONTINENT_5_LEVELS;
    default:
      return ALL_LEVELS.filter((lvl) => lvl.chapterId === chapterId).sort(
        (a, b) => a.order - b.order
      );
  }
}

export function getNextLevel(id: string): Level | null {
  const current = getLevelById(id);
  if (!current) return null;
  const sameContinent = getContinentLevels(current.chapterId);
  const idx = sameContinent.findIndex((lvl) => lvl.id === id);
  if (idx === -1 || idx + 1 >= sameContinent.length) return null;
  return sameContinent[idx + 1];
}

export interface ContinentPreview {
  id: string;
  name: string;
  subtitle: string;
  levelCountText: string;
  unlocked: boolean;
  rewardText: string;
}

export const CONTINENT_PREVIEWS: ContinentPreview[] = [
  {
    id: "continent-2",
    name: "第 2 大陆：工程城·积木工厂",
    subtitle: "魔法方法、枚举、装饰器、异常处理与异步并发",
    levelCountText: "13 关（7 主线 + 6 支线）",
    unlocked: true,
    rewardText: "阿智 Stage 2：金属防撞护框",
  },
  {
    id: "continent-3",
    name: "第 3 大陆：加速谷·黑魔法阵",
    subtitle: "工程化配置、自动测试、日志与网页采集解析",
    levelCountText: "12 关（5 主线 + 4 支线 + 3 藏宝）",
    unlocked: true,
    rewardText: "阿智 Stage 3：半透明流式光翼",
  },
  {
    id: "continent-4",
    name: "第 4 大陆：数据港·炼金术堂",
    subtitle: "SQLite、CSV、清洗分组与自动化验收报告",
    levelCountText: "16 关（4 主线 + 12 藏宝）",
    unlocked: true,
    rewardText: "阿智 Stage 4：琥珀色数据分析目镜",
  },
];
