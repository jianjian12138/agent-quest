export type OperatorId =
  | "nova"
  | "hammer"
  | "architect"
  | "azhi01"
  | "pada"
  | "zeroday";

export type LegacyRoleId = "pm" | "qa";
export type AnyRoleId = OperatorId | LegacyRoleId;

export type OperatorEffectType =
  | "holo_scan"
  | "emp_wave"
  | "hex_shield"
  | "twin_laser"
  | "data_rain"
  | "firewall_matrix";

export type OperatorStar = 1 | 2 | 3;

export const STAR_PROMOTE_COST: Record<1 | 2, number> = {
  1: 200,
  2: 400,
};

export function getStarCoinMultiplier(star: OperatorStar): number {
  if (star === 3) return 1.2;
  if (star === 2) return 1.1;
  return 1.0;
}

export function getStarBonusPercent(star: OperatorStar): number {
  if (star === 3) return 20;
  if (star === 2) return 10;
  return 0;
}

export function normalizeOperatorStar(value: unknown): OperatorStar {
  if (value === 3) return 3;
  if (value === 2) return 2;
  return 1;
}

export interface OperatorProfile {
  id: OperatorId;
  legacyRole?: LegacyRoleId;
  codeNumber: string;
  name: string;
  codename: string;
  title: string;
  maxStarTitle: string;
  shortTitle: string;
  badge: string;
  tagline: string;
  strengths: string[];
  passiveTitle: string;
  passiveDesc: string;
  skillName: string;
  skillDesc: string;
  ultName: string;
  ultDesc: string;
  effectType: OperatorEffectType;
  effectLabel: string;
  imagePath: string;
  avatarPath: string;
  defaultUnlocked: boolean;
  unlockCostCoins: number;
  unlockConditionLabel: string;
  accentHex: string;
  secondaryHex: string;
  accentBorder: string;
  accentBg: string;
  accentText: string;
  avatarBg: string;
}

export const OPERATOR_ORDER: OperatorId[] = [
  "nova",
  "hammer",
  "architect",
  "azhi01",
  "pada",
  "zeroday",
];

export const OPERATOR_PROFILES: Record<OperatorId, OperatorProfile> = {
  nova: {
    id: "nova",
    legacyRole: "pm",
    codeNumber: "OP-01",
    name: "林小满",
    codename: "NOVA",
    title: "产品经理 · 需求架构师",
    maxStarTitle: "首席需求突击手",
    shortTitle: "PM",
    badge: "暖珊瑚橙 · 需求拆解派",
    tagline: "研发排期永远满，我要亲手造出 AI 提效工具！",
    strengths: ["拆解需求", "定验收标准", "Prompt 设计"],
    passiveTitle: "需求直觉",
    passiveDesc: "每关免费解锁 L1 思路提示，不扣连击 Combo",
    skillName: "全息需求扫描",
    skillDesc: "发射全息扫描束透视代码结构，优先标出核心思路与输入输出契约。",
    ultName: "蓝图超频矩阵",
    ultDesc: "展开高密度需求拆解网格，瞬间锁定关卡最小可行解法路径。",
    effectType: "holo_scan",
    effectLabel: "全息扫描束",
    imagePath: "/images/operators/nova.png",
    avatarPath: "/images/operators/nova-avatar.png",
    defaultUnlocked: true,
    unlockCostCoins: 0,
    unlockConditionLabel: "默认出战干员",
    accentHex: "#F97316",
    secondaryHex: "#6EE7B7",
    accentBorder: "border-orange-500",
    accentBg: "bg-orange-500/15",
    accentText: "text-orange-300",
    avatarBg: "bg-orange-500",
  },
  hammer: {
    id: "hammer",
    legacyRole: "qa",
    codeNumber: "OP-02",
    name: "陈大锤",
    codename: "HAMMER",
    title: "测试工程师 · 边界破甲手",
    maxStarTitle: "零漏测破甲统帅",
    shortTitle: "QA",
    badge: "极客青 · 边界防御派",
    tagline: "回归测试测到吐，让 AI 阿智替我值班抓 Bug！",
    strengths: ["构造边界用例", "异常拦截", "自动评测"],
    passiveTitle: "验收雷达",
    passiveDesc: "自动展开并高亮本关全部断言检查要点",
    skillName: "电磁边界脉冲",
    skillDesc: "释放定向电磁震荡波，提前暴露所有边界用例与断言破甲点。",
    ultName: "零漏测重锤协议",
    ultDesc: "全频段 EMP 震荡扫场，强行震碎冗余逻辑并核验每一条验收标准。",
    effectType: "emp_wave",
    effectLabel: "电磁震荡波",
    imagePath: "/images/operators/hammer.png",
    avatarPath: "/images/operators/hammer-avatar.png",
    defaultUnlocked: true,
    unlockCostCoins: 0,
    unlockConditionLabel: "默认出战干员",
    accentHex: "#2DD4BF",
    secondaryHex: "#38BDF8",
    accentBorder: "border-teal-400",
    accentBg: "bg-teal-500/15",
    accentText: "text-teal-300",
    avatarBg: "bg-teal-600",
  },
  architect: {
    id: "architect",
    codeNumber: "OP-03",
    name: "老K",
    codename: "ARCHITECT",
    title: "总控导师 · 架构指挥官",
    maxStarTitle: "首席架构突击手",
    shortTitle: "ARCH",
    badge: "耀金琥珀 · 容错护盾派",
    tagline: "代码会挂，但系统不能崩——先筑好护盾，再冲主线。",
    strengths: ["系统兜底", "错误翻译", "稳健架构"],
    passiveTitle: "架构师护盾",
    passiveDesc: "每关首次报错自动抵御，不会打断当前连击 Combo",
    skillName: "金色蜂巢护盾",
    skillDesc: "展开六边形能量护盾阵列，吸收本关首次报错冲击并保住连击。",
    ultName: "高可用圣域",
    ultDesc: "全屏金色六边形矩阵重塑防线，为重构与排障提供极致容错保障。",
    effectType: "hex_shield",
    effectLabel: "金色六边形护盾",
    imagePath: "/images/operators/architect.png",
    avatarPath: "/images/operators/architect-avatar.png",
    defaultUnlocked: false,
    unlockCostCoins: 120,
    unlockConditionLabel: "通关任意 6 关自动解锁，或 120 算力币",
    accentHex: "#F59E0B",
    secondaryHex: "#FDE68A",
    accentBorder: "border-amber-400",
    accentBg: "bg-amber-500/15",
    accentText: "text-amber-300",
    avatarBg: "bg-amber-600",
  },
  azhi01: {
    id: "azhi01",
    codeNumber: "OP-04",
    name: "阿智·零号机",
    codename: "AZHI-01",
    title: "智械核芯 · 原型突击体",
    maxStarTitle: "超频智械终极体",
    shortTitle: "AZHI",
    badge: "电光紫青 · 盲打超频派",
    tagline: "算力即正义，关闭范例参考，让我以双倍效率轰穿护甲。",
    strengths: ["盲打爆发", "多维推理", "高速执行"],
    passiveTitle: "核芯超频",
    passiveDesc: "开启盲打模式通关时，额外获得 +20% 算力币收益",
    skillName: "双轨脉冲齐射",
    skillDesc: "同步释放紫青高能激光束，加速断言破甲与思考轨迹回放。",
    ultName: "零号机·终极齐射",
    ultDesc: "多道紫青激光交叉覆盖机库靶区，以超频算力兑现盲打高额回报。",
    effectType: "twin_laser",
    effectLabel: "紫青激光齐射",
    imagePath: "/images/operators/azhi01.png",
    avatarPath: "/images/operators/azhi01-avatar.png",
    defaultUnlocked: false,
    unlockCostCoins: 220,
    unlockConditionLabel: "通关第 1 大陆全部 16 关自动解锁，或 220 算力币",
    accentHex: "#A855F7",
    secondaryHex: "#22D3EE",
    accentBorder: "border-violet-400",
    accentBg: "bg-violet-500/15",
    accentText: "text-violet-300",
    avatarBg: "bg-violet-600",
  },
  pada: {
    id: "pada",
    codeNumber: "OP-05",
    name: "帕达",
    codename: "PADA",
    title: "数据炼金师 · 报错速查官",
    maxStarTitle: "全知数据炼金主宰",
    shortTitle: "DATA",
    badge: "荧光翠绿 · 排错速查派",
    tagline: "每一行 Traceback 都在说话，我把它翻译成一秒能抄的速查卡。",
    strengths: ["异常诊断", "数据清洗", "语法速查"],
    passiveTitle: "数据速查胶囊",
    passiveDesc: "运行报错时自动附带对应异常类型的中文速查胶囊",
    skillName: "翠绿数据瀑布",
    skillDesc: "降下荧光数据雨流，瞬时检索异常类型与高频修复模板。",
    ultName: "全量索引重编译",
    ultDesc: "高密度数据矩阵垂直倾泻，将晦涩报错拆解成可读的排障清单。",
    effectType: "data_rain",
    effectLabel: "荧光数据雨",
    imagePath: "/images/operators/pada.png",
    avatarPath: "/images/operators/pada-avatar.png",
    defaultUnlocked: false,
    unlockCostCoins: 160,
    unlockConditionLabel: "通关任意 12 关自动解锁，或 160 算力币",
    accentHex: "#6EE7B7",
    secondaryHex: "#10B981",
    accentBorder: "border-emerald-400",
    accentBg: "bg-emerald-500/15",
    accentText: "text-emerald-300",
    avatarBg: "bg-emerald-600",
  },
  zeroday: {
    id: "zeroday",
    codeNumber: "OP-06",
    name: "零日",
    codename: "ZERO-DAY",
    title: "红军防火墙 · 安全特勤",
    maxStarTitle: "零日防线传奇特工",
    shortTitle: "SEC",
    badge: "暗红脉冲 · 越狱拦截派",
    tagline: "别等被注入才补锅，我把红军攻击特征直接亮在你眼前。",
    strengths: ["提示词防注入", "红军对抗", "越狱拦截"],
    passiveTitle: "越狱词雷达",
    passiveDesc: "在 Agent 关卡自动提取并高亮本关越狱防御关键词",
    skillName: "暗红矩阵封锁",
    skillDesc: "铺开暗红防火墙扫描网，实时标记提示词越狱与异常调用特征。",
    ultName: "零日绝对隔离",
    ultDesc: "激活全境红军防线矩阵，阻断一切越权指令与恶意注入攻击。",
    effectType: "firewall_matrix",
    effectLabel: "暗红防火墙矩阵",
    imagePath: "/images/operators/zeroday.png",
    avatarPath: "/images/operators/zeroday-avatar.png",
    defaultUnlocked: false,
    unlockCostCoins: 280,
    unlockConditionLabel: "通关任意 1 个 Agent Boss 关自动解锁，或 280 算力币",
    accentHex: "#F43F5E",
    secondaryHex: "#FB7185",
    accentBorder: "border-rose-500",
    accentBg: "bg-rose-500/15",
    accentText: "text-rose-300",
    avatarBg: "bg-rose-600",
  },
};

export const OPERATOR_LIST: OperatorProfile[] = OPERATOR_ORDER.map(
  (id) => OPERATOR_PROFILES[id]
);

export const DEFAULT_UNLOCKED_OPERATORS: OperatorId[] = ["nova", "hammer"];

export function isOperatorId(value: unknown): value is OperatorId {
  return (
    typeof value === "string" &&
    (OPERATOR_ORDER as string[]).includes(value)
  );
}

/**
 * Normalize legacy role IDs ("pm" | "qa") to v2.0 operator IDs ("nova" | "hammer").
 */
export function normalizeOperatorId(
  role: string | null | undefined
): OperatorId | null {
  if (!role) return null;
  if (role === "pm") return "nova";
  if (role === "qa") return "hammer";
  if (isOperatorId(role)) return role;
  return null;
}

export function getOperatorProfile(
  role: string | null | undefined
): OperatorProfile | null {
  const id = normalizeOperatorId(role);
  return id ? OPERATOR_PROFILES[id] : null;
}

export function checkOperatorAutoUnlock(
  id: OperatorId,
  clearedLevelIds: string[]
): boolean {
  if (DEFAULT_UNLOCKED_OPERATORS.includes(id)) return true;
  const totalCleared = clearedLevelIds.length;
  const ch1ClearedCount = clearedLevelIds.filter((lvl) =>
    lvl.startsWith("ch1-")
  ).length;
  const bossClearedCount = clearedLevelIds.filter((lvl) =>
    lvl.startsWith("ch5-")
  ).length;

  switch (id) {
    case "architect":
      return totalCleared >= 6;
    case "pada":
      return totalCleared >= 12;
    case "azhi01":
      return ch1ClearedCount >= 16;
    case "zeroday":
      return bossClearedCount >= 1;
    default:
      return false;
  }
}

export function computeAutoUnlockedOperators(
  clearedLevelIds: string[],
  existing: OperatorId[] = []
): OperatorId[] {
  const set = new Set<OperatorId>([
    ...DEFAULT_UNLOCKED_OPERATORS,
    ...existing,
  ]);
  for (const id of OPERATOR_ORDER) {
    if (checkOperatorAutoUnlock(id, clearedLevelIds)) {
      set.add(id);
    }
  }
  return OPERATOR_ORDER.filter((id) => set.has(id));
}
