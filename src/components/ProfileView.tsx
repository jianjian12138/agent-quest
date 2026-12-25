"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Coins,
  Download,
  Flame,
  Image as ImageIcon,
  Loader2,
  Lock,
  Sparkles,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import type { Level } from "@/lib/levelSchema";
import { OPERATOR_PROFILES } from "@/lib/operators";
import { generateBattlePosterDataUrl } from "@/lib/posterGenerator";
import {
  getOperatorProfile,
  getOperatorStar,
  useGameProgress,
} from "@/lib/progressStore";
import {
  exportPortfolioZip,
  type PortfolioExportStats,
} from "@/lib/portfolioExporter";
import { AzhiAvatar } from "./AzhiAvatar";
import { TacticalTopNav } from "./TacticalTopNav";

interface ProfileViewProps {
  continent1Levels: Level[];
  continent2Levels: Level[];
  continent3Levels: Level[];
  continent4Levels: Level[];
  bossLevels: Level[];
  allLevels: Level[];
}

const EVOLUTION_STAGES: {
  stage: 0 | 1 | 2 | 3 | 4 | 5;
  title: string;
  part: string;
  unlockHint: string;
}[] = [
  {
    stage: 0,
    title: "Stage 0 · print 萌新",
    part: "紫色圆角方块机身 + 闪烁双像素眼",
    unlockHint: "初始解锁",
  },
  {
    stage: 1,
    title: "Stage 1 · 记忆行者",
    part: "青色记忆背包",
    unlockHint: "通关第 1 大陆（16 关）",
  },
  {
    stage: 2,
    title: "Stage 2 · 工程铁甲",
    part: "金属防撞护框",
    unlockHint: "通关第 2 大陆（13 关）",
  },
  {
    stage: 3,
    title: "Stage 3 · 流式飞翼",
    part: "半透明流式光翼",
    unlockHint: "通关第 3 大陆（12 关）",
  },
  {
    stage: 4,
    title: "Stage 4 · 数据炼金",
    part: "琥珀色数据分析目镜",
    unlockHint: "通关第 4 大陆（16 关）",
  },
  {
    stage: 5,
    title: "Stage 5 · 生产级 Agent",
    part: "双机械工具臂 + 知识库光环 + 防越狱护盾",
    unlockHint: "通关第 5 大陆 5 大 Boss 关",
  },
];

export function ProfileView({
  continent1Levels,
  continent2Levels,
  continent3Levels,
  continent4Levels,
  bossLevels,
  allLevels,
}: ProfileViewProps) {
  const { progress, hydrated } = useGameProgress();
  const [exporting, setExporting] = useState(false);
  const [exportDone, setExportDone] = useState<PortfolioExportStats | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [posterGenerating, setPosterGenerating] = useState(false);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [posterError, setPosterError] = useState<string | null>(null);

  const clearedIds = hydrated ? progress.clearedLevelIds : [];
  const clearedSet = new Set(clearedIds);
  const operator = hydrated ? getOperatorProfile(progress.role) : null;

  const isDone = (levels: Level[]) =>
    levels.length > 0 && levels.every((l) => clearedSet.has(l.id));

  const azhiStage: 0 | 1 | 2 | 3 | 4 | 5 = isDone(bossLevels)
    ? 5
    : isDone(continent4Levels)
      ? 4
      : isDone(continent3Levels)
        ? 3
        : isDone(continent2Levels)
          ? 2
          : isDone(continent1Levels)
            ? 1
            : 0;

  const continentStats = [
    {
      id: "continent-1",
      name: "第 1 大陆 · 新手村数据工坊",
      part: "Stage 1 青色记忆背包",
      levels: continent1Levels,
      color: "bg-[#6EE7B7]",
    },
    {
      id: "continent-2",
      name: "第 2 大陆 · 工程城积木工厂",
      part: "Stage 2 金属防撞护框",
      levels: continent2Levels,
      color: "bg-teal-400",
    },
    {
      id: "continent-3",
      name: "第 3 大陆 · 加速谷黑魔法阵",
      part: "Stage 3 半透明流式光翼",
      levels: continent3Levels,
      color: "bg-sky-400",
    },
    {
      id: "continent-4",
      name: "第 4 大陆 · 数据港炼金术堂",
      part: "Stage 4 琥珀色数据分析目镜",
      levels: continent4Levels,
      color: "bg-amber-400",
    },
    {
      id: "continent-5",
      name: "第 5 大陆 · Agent 终极塔",
      part: "Stage 5 完整体生产级 Agent",
      levels: bossLevels,
      color: "bg-violet-400",
    },
  ];

  const unlockedEquipItems = allLevels.filter((lvl) =>
    progress.unlockedEquipments.includes(lvl.reward.equipmentName)
  );
  const bossClearedCount = bossLevels.filter((b) => clearedSet.has(b.id)).length;
  const totalPct =
    allLevels.length > 0
      ? Math.round((clearedIds.length / allLevels.length) * 100)
      : 0;

  const handleExportZip = async () => {
    if (exporting) return;
    setExporting(true);
    setExportError(null);
    setExportDone(null);
    try {
      const stats = await exportPortfolioZip(
        progress,
        allLevels,
        bossLevels,
        azhiStage
      );
      setExportDone(stats);
    } catch {
      setExportError("打包下载时发生异常，请稍后重试。");
    } finally {
      setExporting(false);
    }
  };

  const handleGeneratePoster = async () => {
    if (posterGenerating || !hydrated) return;
    setPosterGenerating(true);
    setPosterError(null);
    try {
      const activeOp = operator ?? OPERATOR_PROFILES.nova;
      const star = getOperatorStar(progress, activeOp.id);
      const stageInfo =
        EVOLUTION_STAGES.find((s) => s.stage === azhiStage) ??
        EVOLUTION_STAGES[0];
      const dataUrl = await generateBattlePosterDataUrl({
        operator: activeOp,
        operatorStar: star,
        progress,
        totalLevels: allLevels.length,
        bossClearedCount,
        totalBossLevels: bossLevels.length,
        azhiStage,
        azhiStageTitle: stageInfo.title,
      });
      setPosterUrl(dataUrl);
    } catch {
      setPosterError("海报生成失败，请稍后重试。");
    } finally {
      setPosterGenerating(false);
    }
  };

  const handleDownloadPoster = () => {
    if (!posterUrl) return;
    const activeOp = operator ?? OPERATOR_PROFILES.nova;
    const a = document.createElement("a");
    a.href = posterUrl;
    a.download = `agent-quest-poster-${activeOp.codename.toLowerCase()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="cyber-grid-bg min-h-screen text-[#E5ECE9]">
      <TacticalTopNav
        coins={hydrated ? progress.computeCoins : 0}
        combo={hydrated ? progress.combo : 0}
      />

      <main className="mx-auto w-full max-w-[1440px] space-y-5 px-5 py-5 sm:px-8 lg:py-6">
        {/* Hero Battle Report Card */}
        <section className="cyber-card rounded-2xl p-6">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/30 bg-[#0B0F0E]">
                <AzhiAvatar
                  mood={azhiStage >= 1 ? "level_up" : "idle"}
                  stage={azhiStage}
                  size={68}
                  title={`阿智 · Stage ${azhiStage}`}
                />
              </div>
              <div className="border-l-4 border-orange-500 pl-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#6EE7B7] px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[#06110D]">
                    Stage {azhiStage} / 5
                  </span>
                  {operator && (
                    <span
                      className={`rounded-full border border-current/30 px-2.5 py-0.5 text-[11px] font-semibold ${operator.accentBg} ${operator.accentText}`}
                    >
                      {operator.name} · {operator.codename}（被动：
                      {operator.passiveTitle}）
                    </span>
                  )}
                </div>
                <h1 className="mt-1.5 text-xl font-extrabold text-[#E5ECE9] sm:text-2xl">
                  干员成长档案 & 行动战报
                </h1>
                <p className="mt-0.5 text-xs text-[#9BB0A7] sm:text-sm">
                  {operator
                    ? operator.passiveDesc
                    : "前往「特战干员」大厅选择你的出战干员，激活专属实战被动技能。"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-xl border border-emerald-500/20 bg-[#0B0F0E]/85 px-4 py-3">
                <p className="text-xs font-medium text-[#8EA39A]">总通关</p>
                <p className="mt-1 font-mono text-xl font-extrabold text-[#E5ECE9]">
                  {clearedIds.length}
                  <span className="text-xs font-medium text-[#8EA39A]">
                    /{allLevels.length}
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-emerald-500/25 bg-[#0B0F0E]/85 px-4 py-3">
                <p className="flex items-center gap-1 text-xs font-medium text-[#6EE7B7]">
                  <Sparkles className="h-3.5 w-3.5" /> 总 XP
                </p>
                <p className="mt-1 font-mono text-xl font-extrabold text-[#6EE7B7]">
                  {hydrated ? progress.xp : 0}
                </p>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-[#0B0F0E]/85 px-4 py-3">
                <p className="flex items-center gap-1 text-xs font-medium text-amber-300">
                  <Coins className="h-3.5 w-3.5" /> 算力币
                </p>
                <p className="mt-1 font-mono text-xl font-extrabold text-amber-300">
                  {hydrated ? progress.computeCoins : 0}
                </p>
              </div>
              <div className="rounded-xl border border-orange-500/30 bg-[#0B0F0E]/85 px-4 py-3">
                <p className="flex items-center gap-1 text-xs font-medium text-orange-300">
                  <Flame className="h-3.5 w-3.5" /> 最高连击
                </p>
                <p className="mt-1 font-mono text-xl font-extrabold text-orange-300">
                  x{hydrated ? progress.maxCombo : 0}
                </p>
              </div>
              <div className="rounded-xl border border-rose-500/30 bg-[#0B0F0E]/85 px-4 py-3">
                <p className="flex items-center gap-1 text-xs font-medium text-rose-300">
                  <AlertTriangle className="h-3.5 w-3.5" /> 待复练错题
                </p>
                <p className="mt-1 font-mono text-xl font-extrabold text-rose-300">
                  {hydrated ? progress.mistakeLevelIds.length : 0}
                </p>
              </div>
              <div className="rounded-xl border border-violet-500/30 bg-[#0B0F0E]/85 px-4 py-3">
                <p className="flex items-center gap-1 text-xs font-medium text-violet-300">
                  <Zap className="h-3.5 w-3.5" /> 盲打通关
                </p>
                <p className="mt-1 font-mono text-xl font-extrabold text-violet-300">
                  {hydrated ? progress.blindClearedLevelIds.length : 0}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Export Portfolio ZIP Panel */}
        <section className="cyber-card rounded-2xl border-l-4 border-l-orange-500 p-5">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="space-y-1">
              <h2 className="text-base font-extrabold text-[#E5ECE9]">
                一键导出我的 Agent 工程包（ZIP）
              </h2>
              <p className="text-xs leading-relaxed text-[#9BB0A7] sm:text-sm">
                纯前端使用 JSZip 实时打包：收录你通关保存的全部代码（含已击破的{" "}
                <strong className="text-[#6EE7B7]">
                  {bossClearedCount}/{bossLevels.length} 个 Agent Boss 关
                </strong>
                ）、自动生成的 <code className="text-[#6EE7B7]">README.md</code> 与{" "}
                <code className="text-[#6EE7B7]">requirements.txt</code>，下载到本地即可用 Python 直接运行！
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleGeneratePoster}
                disabled={posterGenerating || !hydrated}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-orange-500/55 bg-orange-500/20 px-4 py-3 text-sm font-bold text-orange-200 transition-all hover:bg-orange-500/30 disabled:opacity-50"
              >
                {posterGenerating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImageIcon className="h-4 w-4" />
                )}
                <span>
                  {posterGenerating ? "生成中..." : "生成机械朋克战绩海报"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportZip}
                disabled={exporting || !hydrated}
                className="cyber-btn-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm"
              >
                {exporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>
                  {exporting
                    ? "正在打包工程..."
                    : "下载 my-agent-quest-portfolio.zip"}
                </span>
              </button>
            </div>
          </div>

          {posterError && (
            <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300">
              {posterError}
            </div>
          )}

          {exportDone && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-[#6EE7B7]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                已触发下载 <strong>{exportDone.filename}</strong>（含{" "}
                {exportDone.pythonLevelCount} 个 Python 关、
                {exportDone.agentBossCount} 个 Agent Boss 关、README.md 与
                requirements.txt）。
              </span>
            </div>
          )}

          {exportError && (
            <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300">
              {exportError}
            </div>
          )}
        </section>

        {/* Azhi 0~5 Stage Evolution Codex */}
        <section className="cyber-card rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#E5ECE9]">
                阿智 0~5 阶段完整进化图鉴
              </h2>
              <p className="text-xs text-[#8EA39A]">
                随着五大大陆逐一通关，纯 SVG 模块化装甲将实时贴合到阿智机身。
              </p>
            </div>
            <span className="rounded-full border border-emerald-500/30 bg-[#0B0F0E] px-3 py-1 font-mono text-xs font-bold text-[#6EE7B7]">
              当前 Stage {azhiStage}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {EVOLUTION_STAGES.map((item) => {
              const unlocked = azhiStage >= item.stage;
              const isCurrent = azhiStage === item.stage;
              return (
                <div
                  key={item.stage}
                  className={`flex items-center gap-3.5 rounded-xl border p-4 transition-all ${
                    isCurrent
                      ? "border-[#6EE7B7] bg-emerald-500/10 shadow-[0_0_16px_rgba(110,231,183,0.12)]"
                      : unlocked
                        ? "border-emerald-500/30 bg-[#0B0F0E]/80"
                        : "border-emerald-500/15 bg-[#0B0F0E]/50 opacity-70"
                  }`}
                >
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-[#111816]">
                    <AzhiAvatar
                      mood={isCurrent ? "level_up" : "idle"}
                      stage={item.stage}
                      size={52}
                      title={item.title}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-[#E5ECE9]">
                        {item.title}
                      </span>
                      {unlocked ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#6EE7B7]" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[#8EA39A]" />
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-[#6EE7B7]/90">
                      {item.part}
                    </p>
                    <p className="text-[11px] text-[#8EA39A]">
                      {item.unlockHint}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Five Continents Stats & Unlocked Equipment */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="cyber-card space-y-4 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#E5ECE9]">
                五大大陆完成度统计
              </h2>
              <span className="font-mono text-xs font-bold text-[#6EE7B7]">
                总进度 {totalPct}%
              </span>
            </div>

            <div className="space-y-3.5">
              {continentStats.map((c) => {
                const done = c.levels.filter((l) => clearedSet.has(l.id)).length;
                const total = c.levels.length;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                const finished = total > 0 && done >= total;
                return (
                  <div key={c.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-[#E5ECE9]">
                        {c.name}
                      </span>
                      <span className="shrink-0 font-mono text-[#9BB0A7]">
                        {done}/{total} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#192420]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          finished ? "bg-[#6EE7B7]" : c.color
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="flex items-center gap-1 text-[11px] text-[#8EA39A]">
                      {finished ? (
                        <Trophy className="h-3 w-3 text-[#6EE7B7]" />
                      ) : (
                        <Award className="h-3 w-3 text-[#8EA39A]" />
                      )}
                      解锁部件：{c.part}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="cyber-card space-y-4 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#E5ECE9]">
                已解锁装备清单
              </h2>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#6EE7B7]">
                {hydrated ? progress.unlockedEquipments.length : 0} /{" "}
                {allLevels.length}
              </span>
            </div>

            {!hydrated || unlockedEquipItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-emerald-500/25 bg-[#0B0F0E]/60 px-4 py-10 text-center">
                <Award className="h-8 w-8 text-[#8EA39A]/50" />
                <p className="mt-2 text-sm font-bold text-[#E5ECE9]">
                  还没有解锁装备
                </p>
                <p className="mt-1 text-xs text-[#8EA39A]">
                  前往学习中心任意关卡完成首通，即可为阿智收集专属装备！
                </p>
                <Link
                  href="/map"
                  className="cyber-btn-primary mt-4 rounded-lg px-4 py-2 text-xs"
                >
                  前往学习中心
                </Link>
              </div>
            ) : (
              <div className="grid max-h-[340px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                {unlockedEquipItems.map((lvl) => (
                  <div
                    key={lvl.id}
                    className="rounded-xl border border-emerald-500/20 bg-[#0B0F0E]/80 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-[#6EE7B7]">
                        🎁 {lvl.reward.equipmentName}
                      </span>
                      <span className="font-mono text-[10px] text-[#8EA39A]">
                        {lvl.id}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#9BB0A7]">
                      {lvl.reward.equipmentDesc}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Cyberpunk Battle Poster Preview Modal */}
      {posterUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060908]/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="机械朋克战绩海报预览"
        >
          <div className="cyber-card-solid relative flex max-h-[92vh] w-full max-w-[540px] flex-col overflow-hidden rounded-2xl p-5 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#6EE7B7]">
                  1080 × 1440 · 3:4 竖版高清战绩海报
                </p>
                <h3 className="text-base font-extrabold text-[#E5ECE9]">
                  特战行动档案预览
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPosterUrl(null)}
                className="rounded-lg p-1.5 text-[#8EA39A] transition-colors hover:bg-emerald-500/10 hover:text-[#E5ECE9]"
                aria-label="关闭海报预览"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-emerald-500/25 bg-[#080D0B] p-2">
              <img
                src={posterUrl}
                alt="机械朋克战绩海报预览"
                className="mx-auto h-auto w-full rounded-lg"
              />
            </div>

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleDownloadPoster}
                className="cyber-btn-primary inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm"
              >
                <Download className="h-4 w-4" />
                <span>一键下载高清 PNG</span>
              </button>
              <button
                type="button"
                onClick={() => setPosterUrl(null)}
                className="inline-flex items-center justify-center rounded-xl border border-emerald-500/25 bg-[#111816] px-5 py-3 text-sm font-bold text-[#CBD7D1] transition-colors hover:border-[#6EE7B7] hover:text-[#6EE7B7]"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
