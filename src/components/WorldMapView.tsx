"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Compass,
  Crosshair,
  Flame,
  Lightbulb,
  Lock,
  Play,
  Radar,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import type { Level } from "@/lib/levelSchema";
import type { ContinentPreview } from "@/data/levels";
import { BOSS_PROFILES, type ContinentKey } from "@/lib/bosses";
import { OPERATOR_PROFILES } from "@/lib/operators";
import { playClick } from "@/lib/soundEffects";
import {
  getLocalDateKey,
  getOperatorProfile,
  isLevelUnlocked,
  useGameProgress,
} from "@/lib/progressStore";
import { OperatorAvatarThumb } from "./OperatorAvatarThumb";
import { TacticalTopNav } from "./TacticalTopNav";

interface WorldMapViewProps {
  levels: Level[];
  continent2Levels?: Level[];
  continent3Levels?: Level[];
  continent4Levels?: Level[];
  bossLevels?: Level[];
  previews: ContinentPreview[];
}

type TrackFilter = "all" | "main" | "side" | "treasure";
type BaseTab = "expedition" | "boss-tower" | "mistakes";

interface ContinentSectionConfig {
  id: string;
  badge: string;
  rangeLabel: string;
  title: string;
  description: string;
  rewardLabel: string;
  accentClass: string;
  badgeClass: string;
  levels: Level[];
}

export function WorldMapView({
  levels,
  continent2Levels = [],
  continent3Levels = [],
  continent4Levels = [],
  bossLevels = [],
}: WorldMapViewProps) {
  const { progress, hydrated, checkInToday, resetAllProgress } = useGameProgress();
  const [baseTab, setBaseTab] = useState<BaseTab>("expedition");
  const [selectedZoneId, setSelectedZoneId] = useState<ContinentKey>("continent-1");
  const [filterByContinent, setFilterByContinent] = useState<
    Record<string, TrackFilter>
  >({});
  const [confirmReset, setConfirmReset] = useState(false);
  const [checkInToast, setCheckInToast] = useState<string | null>(null);

  const todayKey = hydrated ? getLocalDateKey() : "";
  const checkedInToday = hydrated && progress.lastCheckInDate === todayKey;
  const streakDays = hydrated ? progress.streakDays : 0;

  const handleCheckIn = () => {
    playClick();
    const res = checkInToday();
    if (res.checkedIn) {
      setCheckInToast(
        `报到成功！连签 ${res.streakDays} 天，已领取每日补给 +${res.coinsEarned} 算力币` +
          (res.bonusCoins > 0 ? `（含连签奖励 +${res.bonusCoins}）` : "")
      );
      window.setTimeout(() => setCheckInToast(null), 4000);
    }
  };

  const clearedIds = hydrated ? progress.clearedLevelIds : [];
  const mistakeIds = hydrated ? progress.mistakeLevelIds : [];
  const mistakeSet = new Set(mistakeIds);
  const xp = hydrated ? progress.xp : 0;
  const coins = hydrated ? progress.computeCoins : 0;
  const combo = hydrated ? progress.combo : 0;
  const operator = hydrated ? getOperatorProfile(progress.role) : null;
  const displayOperator = operator ?? OPERATOR_PROFILES.nova;

  const pythonContinents: ContinentSectionConfig[] = useMemo(
    () =>
      [
        {
          id: "continent-1",
          badge: "第 1 大陆 · 当前开放",
          rangeLabel: "Python 基础篇 1~16 章",
          title: "新手村 · 数据工坊",
          description:
            "通关主线 🔥 即可解锁下一道主线；遇到支线 ⭐ 可随时挑战，也可跳过继续推进主线！",
          rewardLabel: "Stage 1：青色记忆背包",
          accentClass: "bg-[#6EE7B7]",
          badgeClass: "bg-[#6EE7B7] text-[#06110D]",
          levels,
        },
        {
          id: "continent-2",
          badge: "第 2 大陆 · 已开放",
          rangeLabel: "Python 进阶篇 17~29 章",
          title: "工程城 · 积木工厂",
          description:
            "魔法方法、枚举、正则、装饰器、异常处理与 async/await 并发。本大陆第 1 关默认可直通进入！",
          rewardLabel: "Stage 2：金属防撞护框",
          accentClass: "bg-teal-400",
          badgeClass: "bg-teal-500/20 text-teal-300 border border-teal-400/35",
          levels: continent2Levels,
        },
        {
          id: "continent-3",
          badge: "第 3 大陆 · 已开放",
          rangeLabel: "工程化与采集篇 30~41 章",
          title: "加速谷 · 黑魔法阵",
          description:
            "pyproject 配置、自动测试、分级日志、CLI 工具与礼貌网页解析。本大陆第 1 关默认可直通进入！",
          rewardLabel: "Stage 3：半透明流式光翼",
          accentClass: "bg-sky-400",
          badgeClass: "bg-sky-500/20 text-sky-300 border border-sky-400/35",
          levels: continent3Levels,
        },
        {
          id: "continent-4",
          badge: "第 4 大陆 · 已开放",
          rangeLabel: "数据与报表篇 42~57 章",
          title: "数据港 · 炼金术堂",
          description:
            "SQLite、CSV 导出、数据清洗、groupby 分组汇总与自动化验收报告。本大陆第 1 关默认可直通进入！",
          rewardLabel: "Stage 4：琥珀色数据分析目镜",
          accentClass: "bg-amber-400",
          badgeClass: "bg-amber-500/20 text-amber-300 border border-amber-400/35",
          levels: continent4Levels,
        },
      ].filter((c) => c.levels.length > 0),
    [levels, continent2Levels, continent3Levels, continent4Levels]
  );

  const allLevelsFlat = useMemo(
    () => [
      ...levels,
      ...continent2Levels,
      ...continent3Levels,
      ...continent4Levels,
      ...bossLevels,
    ],
    [levels, continent2Levels, continent3Levels, continent4Levels, bossLevels]
  );
  const totalCleared = useMemo(
    () => allLevelsFlat.filter((l) => clearedIds.includes(l.id)).length,
    [allLevelsFlat, clearedIds]
  );
  const totalProgressPct =
    allLevelsFlat.length > 0
      ? Math.round((totalCleared / allLevelsFlat.length) * 100)
      : 0;

  const bossClearedCount = useMemo(
    () => bossLevels.filter((l) => clearedIds.includes(l.id)).length,
    [bossLevels, clearedIds]
  );
  const ch5Done = bossLevels.length > 0 && bossClearedCount >= bossLevels.length;

  const mistakeLevels = useMemo(
    () => allLevelsFlat.filter((l) => mistakeSet.has(l.id)),
    [allLevelsFlat, mistakeSet]
  );

  const recommendedLevel = useMemo(() => {
    if (mistakeLevels.length > 0) return mistakeLevels[0];
    const nextInC1 = levels.find(
      (l) => !clearedIds.includes(l.id) && isLevelUnlocked(l, clearedIds, levels)
    );
    if (nextInC1) return nextInC1;
    const groups = [continent2Levels, continent3Levels, continent4Levels, bossLevels];
    for (const group of groups) {
      const candidate = group.find(
        (l) => !clearedIds.includes(l.id) && isLevelUnlocked(l, clearedIds, group)
      );
      if (candidate) return candidate;
    }
    return levels[0] ?? bossLevels[0] ?? null;
  }, [
    bossLevels,
    clearedIds,
    continent2Levels,
    continent3Levels,
    continent4Levels,
    levels,
    mistakeLevels,
  ]);

  const radarZones = useMemo(() => {
    const configs: {
      id: ContinentKey;
      code: string;
      x: number;
      y: number;
      zoneLevels: Level[];
    }[] = [
      { id: "continent-1", code: "C1", x: 11, y: 66, zoneLevels: levels },
      { id: "continent-2", code: "C2", x: 30, y: 34, zoneLevels: continent2Levels },
      { id: "continent-3", code: "C3", x: 50, y: 62, zoneLevels: continent3Levels },
      { id: "continent-4", code: "C4", x: 70, y: 30, zoneLevels: continent4Levels },
      { id: "continent-5", code: "C5", x: 89, y: 50, zoneLevels: bossLevels },
    ];
    return configs.map((cfg) => {
      const total = cfg.zoneLevels.length;
      const done = cfg.zoneLevels.filter((l) => clearedIds.includes(l.id)).length;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      return {
        ...cfg,
        boss: BOSS_PROFILES[cfg.id],
        total,
        done,
        pct,
      };
    });
  }, [bossLevels, clearedIds, continent2Levels, continent3Levels, continent4Levels, levels]);

  const handleSelectZone = (zoneId: ContinentKey) => {
    playClick();
    setSelectedZoneId(zoneId);
    setBaseTab(zoneId === "continent-5" ? "boss-tower" : "expedition");
    window.setTimeout(() => {
      const el = document.getElementById(zoneId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 60);
  };

  const handleConfirmReset = () => {
    resetAllProgress();
    setConfirmReset(false);
  };

  return (
    <div className="cyber-grid-bg min-h-screen text-[#E5ECE9]">
      <TacticalTopNav coins={coins} combo={combo} />

      <main className="mx-auto w-full max-w-[1440px] space-y-6 px-5 py-5 sm:px-8 lg:py-6">
        {/* Hero Strip */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="border-l-4 border-orange-500 pl-3.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#6EE7B7]">
              Learning Center // 行动基地
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-[#E5ECE9] sm:text-3xl">
              五大大陆 · 62 关实战路线
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {operator && (
              <Link
                href="/operators"
                className={`inline-flex items-center gap-1.5 rounded-full border border-current/30 px-3 py-1 text-xs font-semibold transition-opacity hover:opacity-90 ${operator.accentBg} ${operator.accentText}`}
              >
                {operator.name} · {operator.codename}
              </Link>
            )}
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-[#111816] px-3 py-1 font-mono text-xs font-bold text-[#6EE7B7]">
              <Sparkles className="h-3.5 w-3.5" />
              XP {xp}
            </span>
            <div className="flex items-center gap-2 rounded-full border border-emerald-500/25 bg-[#111816] px-3 py-1">
              <span className="font-mono text-[11px] text-[#8EA39A]">
                {totalCleared}/{allLevelsFlat.length}
              </span>
              <div className="h-2 w-20 overflow-hidden rounded-full bg-[#192420]">
                <div
                  className="h-full rounded-full bg-[#6EE7B7] transition-all duration-500"
                  style={{ width: `${totalProgressPct}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Tactical Sandbox Command Room Banner */}
        <section className="cyber-card overflow-hidden rounded-2xl border border-emerald-500/30">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left: 16:9 Operator Hangar Crop + Daily Briefing */}
            <div className="relative flex flex-col justify-between gap-3 border-b border-emerald-500/20 p-4 lg:col-span-5 lg:border-b-0 lg:border-r">
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-emerald-500/25 bg-[#090D0C]">
                <OperatorAvatarThumb
                  operator={displayOperator}
                  variant="hangar"
                  className="h-full w-full"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080C0B] via-[#080C0B]/30 to-transparent" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between p-3">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded border border-emerald-400/40 bg-[#070B0A]/85 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#6EE7B7]">
                      ACTIVE OPERATOR // {displayOperator.codeNumber}
                    </span>
                    <h2 className="mt-1 text-base font-extrabold text-[#E5ECE9]">
                      {displayOperator.name} · {displayOperator.codename}
                    </h2>
                  </div>
                  <span className="rounded-full border border-orange-500/50 bg-orange-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-orange-200">
                    Combo x{combo}
                  </span>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-emerald-500/15 bg-[#0A0F0D]/90 px-3 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#6EE7B7]">
                        今日作战简报
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-px font-mono text-[10px] font-bold ${
                          streakDays > 0
                            ? "border-orange-500/45 bg-orange-500/15 text-orange-300"
                            : "border-emerald-500/20 bg-[#111816] text-[#8EA39A]"
                        }`}
                      >
                        <span
                          className={streakDays > 0 ? "streak-flame-pulse inline-flex" : "inline-flex opacity-60"}
                          aria-hidden="true"
                        >
                          🔥
                        </span>
                        {streakDays > 0 ? `连签 ${streakDays} 天` : "今日未报到"}
                      </span>
                    </div>
                    <p className="text-xs text-[#CBD7D1]">
                      待清错题{" "}
                      <span
                        className={`font-mono font-bold ${
                          mistakeLevels.length > 0 ? "text-orange-300" : "text-[#6EE7B7]"
                        }`}
                      >
                        {mistakeLevels.length}
                      </span>{" "}
                      关 · 已推进{" "}
                      <span className="font-mono font-bold text-[#6EE7B7]">
                        {totalCleared}/{allLevelsFlat.length}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCheckIn}
                      disabled={!hydrated || checkedInToday}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-all ${
                        checkedInToday
                          ? "cursor-default border-emerald-500/25 bg-emerald-500/10 text-[#6EE7B7]/85"
                          : "border-orange-500/55 bg-orange-500/20 text-orange-200 hover:bg-orange-500/30"
                      }`}
                    >
                      <span>{checkedInToday ? "✓ 今日已报到" : "🔥 今日报到"}</span>
                    </button>

                    {recommendedLevel && (
                      <Link
                        href={`/level/${recommendedLevel.id}`}
                        onClick={() => playClick()}
                        className="cyber-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>
                          {mistakeLevels.length > 0 ? "复练推荐关" : "立即出击"}
                        </span>
                      </Link>
                    )}
                  </div>
                </div>

                {checkInToast && (
                  <p className="rounded-lg border border-orange-500/35 bg-orange-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-orange-200">
                    {checkInToast}
                  </p>
                )}
              </div>
            </div>

            {/* Right: 5-Zone SVG Tactical Radar Topology Map */}
            <div className="relative flex flex-col justify-between bg-[#080C0B] p-4 lg:col-span-7">
              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Radar className="h-4 w-4 text-[#6EE7B7]" />
                  <span className="font-mono text-xs font-bold tracking-wider text-[#E5ECE9]">
                    五大战区雷达拓扑沙盘
                  </span>
                </div>
                <span className="font-mono text-[10px] text-[#8EA39A]">
                  点击战区节点平滑定位任务列表
                </span>
              </div>

              <div className="relative mt-2 h-[220px] w-full overflow-hidden rounded-xl border border-emerald-500/20 bg-[#060A09] sm:h-[236px]">
                {/* Ambient radar rings & rotating sweep */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-40 w-40 rounded-full border border-emerald-500/15" />
                  <div className="absolute h-64 w-64 rounded-full border border-emerald-500/10" />
                  <div className="radar-sweep absolute h-[420px] w-[420px] rounded-full opacity-25"
                    style={{
                      background:
                        "conic-gradient(from 0deg, rgba(110,231,183,0.45), rgba(110,231,183,0.02) 22%, transparent 32%)",
                    }}
                  />
                </div>

                {/* SVG Connecting Links */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="tacticalLink" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.65" />
                      <stop offset="65%" stopColor="#38BDF8" stopOpacity="0.55" />
                      <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.7" />
                    </linearGradient>
                  </defs>
                  <polyline
                    fill="none"
                    stroke="url(#tacticalLink)"
                    strokeWidth="0.8"
                    strokeDasharray="2 1.5"
                    points={radarZones.map((z) => `${z.x},${z.y}`).join(" ")}
                  />
                </svg>

                {/* Interactive Zone Nodes */}
                {radarZones.map((zone) => {
                  const selected = selectedZoneId === zone.id;
                  const ringRadius = 26;
                  const circumference = 2 * Math.PI * ringRadius;
                  const dashOffset =
                    circumference - (zone.pct / 100) * circumference;

                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => handleSelectZone(zone.id)}
                      style={{ left: `${zone.x}%`, top: `${zone.y}%` }}
                      className={`group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 focus:outline-none`}
                      title={`定位到 ${zone.code}：${zone.boss.shortLabel}（${zone.done}/${zone.total}）`}
                    >
                      <div className="relative flex h-14 w-14 items-center justify-center sm:h-16 sm:w-16">
                        <svg
                          viewBox="0 0 60 60"
                          className="absolute inset-0 h-full w-full -rotate-90"
                          aria-hidden="true"
                        >
                          <circle
                            cx="30"
                            cy="30"
                            r={ringRadius}
                            fill="rgba(7,11,10,0.88)"
                            stroke="rgba(16,185,129,0.2)"
                            strokeWidth="3"
                          />
                          <circle
                            cx="30"
                            cy="30"
                            r={ringRadius}
                            fill="none"
                            stroke={zone.boss.accentHex}
                            strokeWidth="3.5"
                            strokeDasharray={circumference}
                            strokeDashoffset={dashOffset}
                            strokeLinecap="round"
                          />
                        </svg>

                        <div
                          className={`relative h-10 w-10 overflow-hidden rounded-full border-2 transition-transform duration-200 group-hover:scale-110 sm:h-11 sm:w-11 ${
                            selected
                              ? "scale-110 border-[#6EE7B7] shadow-[0_0_16px_rgba(110,231,183,0.55)]"
                              : "border-emerald-500/35"
                          }`}
                        >
                          <img
                            src={zone.boss.imagePath}
                            alt={zone.boss.name}
                            draggable={false}
                            className="h-full w-full select-none object-cover object-center"
                          />
                        </div>
                      </div>

                      <div
                        className={`rounded-md border px-1.5 py-0.5 text-center backdrop-blur-sm transition-colors ${
                          selected
                            ? "border-[#6EE7B7]/70 bg-emerald-500/20 text-[#6EE7B7]"
                            : "border-emerald-500/20 bg-[#0A0F0D]/90 text-[#CBD7D1] group-hover:border-[#6EE7B7]/50"
                        }`}
                      >
                        <div className="font-mono text-[10px] font-extrabold leading-tight">
                          {zone.code}{" "}
                          <span className="font-normal opacity-80">
                            {zone.done}/{zone.total}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8EA39A]">
                <span>
                  当前聚焦：
                  <strong className="ml-1 text-[#E5ECE9]">
                    {BOSS_PROFILES[selectedZoneId].shortLabel}
                  </strong>
                  <span className={`ml-1.5 font-mono text-[10px] ${BOSS_PROFILES[selectedZoneId].accentText}`}>
                    ({BOSS_PROFILES[selectedZoneId].name})
                  </span>
                </span>
                <span className="font-mono text-[10px] text-[#6EE7B7]">
                  RADAR ONLINE // 5 ZONES
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Action Base Tabs */}
        <section className="cyber-card flex flex-col justify-between gap-3 rounded-xl p-3.5 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 font-mono text-[11px] font-bold text-[#8EA39A]">
              行动基地
            </span>
            <button
              type="button"
              onClick={() => setBaseTab("expedition")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                baseTab === "expedition"
                  ? "bg-[#6EE7B7] text-[#06110D]"
                  : "border border-emerald-500/20 bg-[#0B0F0E] text-[#CBD7D1] hover:border-[#6EE7B7]"
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              远征路线
            </button>

            <button
              type="button"
              onClick={() => setBaseTab("boss-tower")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                baseTab === "boss-tower"
                  ? "bg-violet-500 text-white"
                  : "border border-violet-500/35 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20"
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Agent 终极塔
              <span className="font-mono text-[10px] opacity-85">
                {bossClearedCount}/{bossLevels.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setBaseTab("mistakes")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                baseTab === "mistakes"
                  ? "bg-orange-500 text-white"
                  : "border border-orange-500/35 bg-orange-500/10 text-orange-300 hover:bg-orange-500/20"
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              错题复练池
              <span
                className={`rounded-full px-1.5 font-mono text-[10px] font-bold ${
                  baseTab === "mistakes"
                    ? "bg-white/25 text-white"
                    : mistakeIds.length > 0
                      ? "bg-orange-500 text-white"
                      : "bg-orange-500/20 text-orange-300"
                }`}
              >
                {mistakeIds.length}
              </span>
            </button>

            <Link
              href="/blitz"
              onClick={() => playClick()}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/15 px-3.5 py-1.5 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/25"
            >
              <Crosshair className="h-3.5 w-3.5" />
              闪电狙击
              {hydrated && progress.blitzBestScore > 0 && (
                <span className="rounded-full bg-amber-400/20 px-1.5 font-mono text-[10px] text-amber-200">
                  {progress.blitzBestScore}
                </span>
              )}
            </Link>

            <Link
              href="/profile"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-bold text-[#6EE7B7] transition-colors hover:bg-emerald-500/20"
            >
              <Award className="h-3.5 w-3.5" />
              干员成长档案
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {baseTab === "expedition" &&
              pythonContinents.map((c, idx) => {
                const done = c.levels.filter((l) =>
                  clearedIds.includes(l.id)
                ).length;
                return (
                  <a
                    key={c.id}
                    href={`#${c.id}`}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-[#0B0F0E] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#9BB0A7] transition-colors hover:border-[#6EE7B7] hover:text-[#6EE7B7]"
                  >
                    <span>C{idx + 1}</span>
                    <span className="text-[10px] opacity-75">
                      {done}/{c.levels.length}
                    </span>
                  </a>
                );
              })}

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/20 bg-[#0B0F0E] px-3 py-1.5 text-xs font-medium text-[#9BB0A7] transition-colors hover:border-rose-400/50 hover:text-rose-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                重置进度
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1">
                <span className="text-xs font-medium text-rose-300">
                  确认清空存档？
                </span>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="rounded-md bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  确认
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-md border border-emerald-500/25 bg-[#0B0F0E] px-2 py-0.5 text-xs font-medium text-[#CBD7D1]"
                >
                  取消
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Mistake Review Pool Tab */}
        {baseTab === "mistakes" && (
          <section className="cyber-card space-y-4 rounded-xl border-l-4 border-l-orange-500 p-5">
            <div>
              <h2 className="text-lg font-extrabold text-[#E5ECE9]">
                错题复练池（待清 {mistakeLevels.length} 关）
              </h2>
              <p className="mt-0.5 text-xs text-[#9BB0A7] sm:text-sm">
                任意关卡累计报错 ≥ 2 次将自动标橙进入这里；重新挑战并通过判题后，自动从池中毕业移除！
              </p>
            </div>

            {mistakeLevels.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-emerald-500/30 bg-[#0B0F0E]/60 px-4 py-12 text-center">
                <CheckCircle2 className="h-9 w-9 text-[#6EE7B7]" />
                <p className="mt-2 text-sm font-bold text-[#E5ECE9]">
                  当前没有待复练的错题！
                </p>
                <p className="mt-1 text-xs text-[#8EA39A]">
                  继续保持连击 Combo，或者切换回「远征路线」挑战新关卡。
                </p>
                <button
                  type="button"
                  onClick={() => setBaseTab("expedition")}
                  className="cyber-btn-primary mt-4 rounded-lg px-4 py-2 text-xs"
                >
                  返回远征路线
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {mistakeLevels.map((lvl) => (
                  <Link
                    key={lvl.id}
                    href={`/level/${lvl.id}`}
                    className="flex h-full flex-col rounded-xl border border-orange-500/50 bg-orange-500/10 p-4 transition-all hover:-translate-y-0.5 hover:border-orange-400"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-orange-300">
                        {lvl.id}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
                        <AlertTriangle className="h-2.5 w-2.5" />
                        失误 {progress.mistakeCounts[lvl.id] ?? 2} 次
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-sm font-bold text-[#E5ECE9]">
                      {lvl.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-[#9BB0A7]">
                      {lvl.subtitle}
                    </p>
                    <div className="mt-auto flex items-center justify-between border-t border-orange-500/25 pt-3 text-[11px]">
                      <span className="font-semibold text-orange-300">
                        点击立即复练
                      </span>
                      <span className="font-mono font-bold text-[#6EE7B7]">
                        +{lvl.reward.xp} XP
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Continents 1~4 */}
        {baseTab === "expedition" &&
          pythonContinents.map((continent) => {
            const activeFilter = filterByContinent[continent.id] ?? "all";
            const mainCount = continent.levels.filter(
              (l) => l.track === "main"
            ).length;
            const sideCount = continent.levels.filter(
              (l) => l.track === "side"
            ).length;
            const treasureCount = continent.levels.filter(
              (l) => l.track === "treasure"
            ).length;
            const clearedCount = continent.levels.filter((l) =>
              clearedIds.includes(l.id)
            ).length;
            const pct = Math.round(
              (clearedCount / continent.levels.length) * 100
            );
            const doneAll = clearedCount >= continent.levels.length;

            const filtered =
              activeFilter === "all"
                ? continent.levels
                : continent.levels.filter((l) => l.track === activeFilter);

            const filterTabs: { id: TrackFilter; label: string }[] = [
              { id: "all", label: `全部 (${continent.levels.length})` },
              { id: "main", label: `🔥 主线 (${mainCount})` },
              ...(sideCount > 0
                ? [{ id: "side" as const, label: `⭐ 支线 (${sideCount})` }]
                : []),
              ...(treasureCount > 0
                ? [
                    {
                      id: "treasure" as const,
                      label: `💡 藏宝 (${treasureCount})`,
                    },
                  ]
                : []),
            ];

            return (
              <section
                key={continent.id}
                id={continent.id}
                className="scroll-mt-20 space-y-4"
              >
                <div className="cyber-card rounded-xl border-l-4 border-l-orange-500 p-5">
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${continent.badgeClass}`}
                        >
                          {continent.badge}
                        </span>
                        <span className="rounded-full border border-emerald-500/20 bg-[#0B0F0E] px-2.5 py-0.5 text-[11px] font-medium text-[#9BB0A7]">
                          {continent.rangeLabel}
                        </span>
                        <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-medium text-violet-300">
                          🎁 {continent.rewardLabel}
                        </span>
                      </div>
                      <h2 className="mt-2 text-xl font-extrabold text-[#E5ECE9] sm:text-2xl">
                        {continent.title}
                      </h2>
                      <p className="mt-1 text-sm text-[#9BB0A7]">
                        {continent.description}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-start gap-1.5 md:items-end">
                      {doneAll ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-[#6EE7B7]">
                          <Trophy className="h-3.5 w-3.5" />
                          本大陆全通！
                        </span>
                      ) : (
                        <span className="font-mono text-xs font-semibold text-[#9BB0A7]">
                          进度 {clearedCount}/{continent.levels.length}（{pct}%）
                        </span>
                      )}
                      <div className="h-2 w-40 overflow-hidden rounded-full bg-[#192420]">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            doneAll ? "bg-[#6EE7B7]" : continent.accentClass
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Track Filter Tabs */}
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-emerald-500/15 pt-4">
                    {filterTabs.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() =>
                          setFilterByContinent((prev) => ({
                            ...prev,
                            [continent.id]: tab.id,
                          }))
                        }
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                          activeFilter === tab.id
                            ? "bg-[#6EE7B7] text-[#06110D]"
                            : "border border-emerald-500/20 bg-[#0B0F0E] text-[#9BB0A7] hover:border-[#6EE7B7] hover:text-[#6EE7B7]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Level Grid */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {filtered.map((level) => {
                    const cleared = clearedIds.includes(level.id);
                    const inMistakes = mistakeSet.has(level.id);
                    const unlocked = isLevelUnlocked(
                      level,
                      clearedIds,
                      continent.levels
                    );
                    const isSide = level.track === "side";
                    const isTreasure = level.track === "treasure";

                    const badgeStyle = isTreasure
                      ? "border-violet-400/35 bg-violet-500/15 text-violet-300"
                      : isSide
                        ? "border-amber-400/35 bg-amber-500/15 text-amber-300"
                        : "border-emerald-500/35 bg-emerald-500/15 text-[#6EE7B7]";

                    const cardContent = (
                      <div
                        className={`flex h-full flex-col rounded-xl border p-4 transition-all ${
                          inMistakes
                            ? "border-orange-500/60 bg-orange-500/10 hover:-translate-y-0.5 hover:border-orange-400"
                            : cleared
                              ? "border-emerald-500/40 bg-[#13201B]/90 hover:-translate-y-0.5 hover:border-[#6EE7B7]"
                              : unlocked
                                ? "border-emerald-500/25 bg-[#111816]/90 hover:-translate-y-0.5 hover:border-[#6EE7B7]"
                                : "cursor-not-allowed border-emerald-500/10 bg-[#0D1311]/70 opacity-60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-[#8EA39A]">
                              #{String(level.order).padStart(2, "0")}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeStyle}`}
                            >
                              {isTreasure ? (
                                <Lightbulb className="h-2.5 w-2.5" />
                              ) : isSide ? (
                                <Star className="h-2.5 w-2.5" />
                              ) : (
                                <Flame className="h-2.5 w-2.5" />
                              )}
                              {isTreasure ? "藏宝" : isSide ? "支线" : "主线"}
                            </span>
                          </div>

                          {inMistakes ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
                              <AlertTriangle className="h-3 w-3" />
                              待复练
                            </span>
                          ) : cleared ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                              <CheckCircle2 className="h-3 w-3" />
                              已通关
                            </span>
                          ) : unlocked ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#6EE7B7] px-2 py-0.5 text-[10px] font-bold text-[#06110D]">
                              <Play className="h-2.5 w-2.5" />
                              可挑战
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#1B2622] px-2 py-0.5 text-[10px] font-medium text-[#8EA39A]">
                              <Lock className="h-2.5 w-2.5" />
                              未解锁
                            </span>
                          )}
                        </div>

                        <h3 className="mt-3 text-sm font-bold leading-snug text-[#E5ECE9]">
                          {level.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#9BB0A7]">
                          {level.subtitle}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1">
                          {level.knowledgeTags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full border border-emerald-500/15 bg-[#0B0F0E] px-2 py-0.5 text-[10px] font-medium text-[#9BB0A7]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <div className="mt-auto flex items-center justify-between border-t border-emerald-500/15 pt-3 text-[11px]">
                          <span className="truncate font-medium text-violet-300">
                            🎁 {level.reward.equipmentName}
                          </span>
                          <span className="shrink-0 font-mono font-bold text-[#6EE7B7]">
                            +{level.reward.xp} XP
                          </span>
                        </div>
                      </div>
                    );

                    if (unlocked) {
                      return (
                        <Link
                          key={level.id}
                          href={`/level/${level.id}`}
                          className="block h-full focus:outline-none focus:ring-2 focus:ring-[#6EE7B7] focus:rounded-xl"
                        >
                          {cardContent}
                        </Link>
                      );
                    }

                    return (
                      <div key={level.id} className="h-full" aria-disabled="true">
                        {cardContent}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

        {/* Continent 5: Agent Final Tower */}
        {bossLevels.length > 0 &&
          (baseTab === "expedition" || baseTab === "boss-tower") && (
            <section
              id="continent-5"
              className="cyber-card scroll-mt-20 rounded-xl border border-violet-500/35 border-l-4 border-l-orange-500 p-5"
            >
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-violet-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      第 5 大陆 · 直通体验已开放
                    </span>
                    <span className="rounded-full border border-violet-500/35 bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-medium text-violet-300">
                      Mock 零费用 / Real API 双模沙箱
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-extrabold text-[#E5ECE9] sm:text-xl">
                    Agent 终极塔 · 5 大实战 Boss
                  </h2>
                  <p className="mt-1 text-xs text-[#9BB0A7] sm:text-sm">
                    无需通关前置大陆，直接挑战 Boss 1！每击破一位 Boss 即可解锁下一位，集齐 5 枚勋章进化阿智 Stage 5 完整体。
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {ch5Done ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-[#6EE7B7]">
                      <Trophy className="h-3.5 w-3.5" />
                      Agent 终极塔全通！
                    </span>
                  ) : (
                    <span className="rounded-full border border-violet-400/35 bg-violet-500/15 px-3 py-1 font-mono text-xs font-bold text-violet-300">
                      进度 {bossClearedCount}/{bossLevels.length}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {bossLevels.map((boss, idx) => {
                  const cleared = clearedIds.includes(boss.id);
                  const inMistakes = mistakeSet.has(boss.id);
                  const unlocked = isLevelUnlocked(
                    boss,
                    clearedIds,
                    bossLevels
                  );

                  const card = (
                    <div
                      className={`flex h-full flex-col rounded-xl border p-4 transition-all ${
                        inMistakes
                          ? "border-orange-500/60 bg-orange-500/10 hover:-translate-y-0.5 hover:border-orange-400"
                          : cleared
                            ? "border-emerald-400/45 bg-[#13201B]/90 hover:-translate-y-0.5"
                            : unlocked
                              ? "border-violet-400/45 bg-violet-500/10 hover:-translate-y-0.5 hover:border-violet-300"
                              : "cursor-not-allowed border-emerald-500/10 bg-[#0D1311]/70 opacity-60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full border border-violet-400/40 bg-violet-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-violet-200">
                          <ShieldAlert className="h-2.5 w-2.5" />
                          B{idx + 1}
                        </span>

                        {inMistakes ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
                            <AlertTriangle className="h-3 w-3" />
                            待复练
                          </span>
                        ) : cleared ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                            <CheckCircle2 className="h-3 w-3" />
                            已击破
                          </span>
                        ) : unlocked ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#6EE7B7] px-2 py-0.5 text-[10px] font-bold text-[#06110D]">
                            <Play className="h-2.5 w-2.5" />
                            可挑战
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#1B2622] px-2 py-0.5 text-[10px] font-medium text-[#8EA39A]">
                            <Lock className="h-2.5 w-2.5" />
                            待解锁
                          </span>
                        )}
                      </div>

                      <h3 className="mt-3 text-sm font-bold leading-snug text-[#E5ECE9]">
                        {boss.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#9BB0A7]">
                        {boss.subtitle}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-1">
                        {boss.knowledgeTags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-emerald-500/15 bg-[#0B0F0E] px-2 py-0.5 text-[10px] font-medium text-[#9BB0A7]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div className="mt-auto flex items-center justify-between border-t border-emerald-500/15 pt-3 text-[11px]">
                        <span className="truncate font-medium text-violet-300">
                          🏆 {boss.reward.equipmentName}
                        </span>
                        <span className="shrink-0 font-mono font-bold text-[#6EE7B7]">
                          +{boss.reward.xp} XP
                        </span>
                      </div>
                    </div>
                  );

                  if (unlocked) {
                    return (
                      <Link
                        key={boss.id}
                        href={`/level/${boss.id}`}
                        className="block h-full focus:outline-none focus:ring-2 focus:ring-violet-400 focus:rounded-xl"
                      >
                        {card}
                      </Link>
                    );
                  }

                  return (
                    <div key={boss.id} className="h-full" aria-disabled="true">
                      {card}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
      </main>
    </div>
  );
}
