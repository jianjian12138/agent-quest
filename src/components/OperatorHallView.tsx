"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Crosshair,
  Lock,
  Shield,
  Sparkles,
  Star,
  Unlock,
  Zap,
} from "lucide-react";
import {
  OPERATOR_LIST,
  OPERATOR_PROFILES,
  STAR_PROMOTE_COST,
  checkOperatorAutoUnlock,
  getStarBonusPercent,
  type OperatorId,
  type OperatorStar,
} from "@/lib/operators";
import { getOperatorStar, useGameProgress } from "@/lib/progressStore";
import { TacticalTopNav } from "./TacticalTopNav";
import { OperatorAvatarThumb } from "./OperatorAvatarThumb";
import { OperatorSkillVfx, type VfxTier } from "./OperatorSkillVfx";

export function OperatorHallView() {
  const { progress, hydrated, selectRole, unlockOperator, promoteOperator } =
    useGameProgress();
  const [selectedId, setSelectedId] = useState<OperatorId>("nova");
  const [vfxTier, setVfxTier] = useState<VfxTier | null>(null);
  const [vfxKey, setVfxKey] = useState(0);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);
  const vfxTimerRef = useRef<number | null>(null);

  const activeOperatorId: OperatorId =
    hydrated && progress.role ? progress.role : "nova";
  const unlockedSet = new Set<OperatorId>(
    hydrated ? progress.unlockedOperators : ["nova", "hammer"]
  );
  const coins = hydrated ? progress.computeCoins : 0;
  const clearedIds = hydrated ? progress.clearedLevelIds : [];

  const selectedOperator = OPERATOR_PROFILES[selectedId];
  const isSelectedUnlocked = unlockedSet.has(selectedId);
  const isSelectedDeployed = activeOperatorId === selectedId;
  const selectedStar: OperatorStar = hydrated
    ? getOperatorStar(progress, selectedId)
    : 1;
  const nextPromoteCost =
    selectedStar === 1 || selectedStar === 2
      ? STAR_PROMOTE_COST[selectedStar]
      : null;
  const canAffordPromote =
    isSelectedUnlocked && nextPromoteCost !== null && coins >= nextPromoteCost;
  const selectedBonusPct = getStarBonusPercent(selectedStar);
  const isAutoUnlockReady =
    !isSelectedUnlocked && checkOperatorAutoUnlock(selectedId, clearedIds);
  const canAfford = coins >= selectedOperator.unlockCostCoins;

  const getStarFrameClass = (star: OperatorStar) =>
    star === 3
      ? "operator-star-3 border-amber-400"
      : star === 2
        ? "operator-star-2 border-[#6EE7B7]"
        : "border-emerald-500/30";

  const handlePromote = () => {
    setFeedback(null);
    const result = promoteOperator(selectedId);
    if (result.ok) {
      triggerVfx("ult");
      setFeedback({
        type: "ok",
        text:
          result.toStar === 3
            ? `晋升成功！「${selectedOperator.name}」达成满星 3★ 殿堂，解锁专属称号「${selectedOperator.maxStarTitle}」，通关算力币 +20%！`
            : `晋升成功！「${selectedOperator.name}」升至 ${result.toStar}★，边框进化为荧光绿呼吸霓虹，通关算力币 +10%！`,
      });
    } else if (result.reason === "insufficient_coins") {
      const needed = nextPromoteCost ?? 0;
      setFeedback({
        type: "error",
        text: `算力币不足：晋升需要 ${needed} 算力币，当前仅有 ${coins}。`,
      });
    }
  };

  useEffect(() => {
    return () => {
      if (vfxTimerRef.current) {
        window.clearTimeout(vfxTimerRef.current);
      }
    };
  }, []);

  const triggerVfx = (tier: VfxTier) => {
    if (vfxTimerRef.current) {
      window.clearTimeout(vfxTimerRef.current);
    }
    setVfxTier(tier);
    setVfxKey((k) => k + 1);
    vfxTimerRef.current = window.setTimeout(() => {
      setVfxTier(null);
    }, 1700);
  };

  const handleSelectOperator = (id: OperatorId) => {
    setSelectedId(id);
    setVfxTier(null);
    setFeedback(null);
  };

  const handlePrimaryAction = () => {
    setFeedback(null);
    if (isSelectedUnlocked) {
      if (!isSelectedDeployed) {
        selectRole(selectedId);
        setFeedback({
          type: "ok",
          text: `已切换出战干员为「${selectedOperator.name} (${selectedOperator.codename})」，被动技能已在闯关页生效！`,
        });
      }
      return;
    }

    const result = unlockOperator(selectedId);
    if (result.ok) {
      selectRole(selectedId);
      setFeedback({
        type: "ok",
        text:
          result.method === "auto"
            ? `已满足解锁条件，免费解锁并出战「${selectedOperator.name}」！`
            : `消耗 ${result.spentCoins} 算力币解锁并出战「${selectedOperator.name}」！`,
      });
      triggerVfx("ult");
    } else if (result.reason === "insufficient_coins") {
      setFeedback({
        type: "error",
        text: `算力币不足：需要 ${selectedOperator.unlockCostCoins}，当前仅有 ${coins}。去「学习中心」通关或开启盲打双倍赚币吧！`,
      });
    }
  };

  return (
    <div className="cyber-grid-bg min-h-screen text-[#E5ECE9]">
      <TacticalTopNav coins={coins} combo={hydrated ? progress.combo : 0} />

      <main className="mx-auto max-w-[1380px] px-4 py-4 sm:px-6 lg:py-5">
        {/* Compact Header Strip */}
        <div className="mb-4 flex flex-col justify-between gap-2.5 sm:flex-row sm:items-end">
          <div className="border-l-4 border-orange-500 pl-3.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#6EE7B7]">
              Operator Hangar // 特战干员大厅
            </p>
            <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-[#E5ECE9] sm:text-2xl">
              选择你的出战特战干员
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-[#111816] px-3 py-1 text-xs text-[#9BB0A7]">
              <Sparkles className="h-3.5 w-3.5 text-[#6EE7B7]" />
              已解锁{" "}
              <strong className="font-mono text-[#E5ECE9]">
                {unlockedSet.size}/{OPERATOR_LIST.length}
              </strong>
            </span>
            <Link
              href="/map"
              className="cyber-btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs"
            >
              <span>进入学习中心</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Main Split Layout: Left 2x3 Roster + Right 16:9 Hangar (balanced height) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
          {/* Left Column (5/12): 2x3 Symmetrical Operator Cards + VFX Demo Buttons */}
          <section className="flex flex-col gap-3.5 lg:col-span-5">
            <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
              {OPERATOR_LIST.map((op) => {
                const isSelected = op.id === selectedId;
                const isUnlocked = unlockedSet.has(op.id);
                const isDeployed = activeOperatorId === op.id;
                const opStar: OperatorStar = hydrated
                  ? getOperatorStar(progress, op.id)
                  : 1;

                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => handleSelectOperator(op.id)}
                    aria-pressed={isSelected}
                    className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-xl border p-3.5 text-left transition-all ${
                      isSelected
                        ? "border-[#6EE7B7] bg-[#14221D] shadow-[0_0_20px_rgba(110,231,183,0.18)]"
                        : "border-emerald-500/20 bg-[#111816] hover:border-emerald-400/50 hover:bg-[#141E1B]"
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute right-0 top-0 h-0 w-0 border-l-[14px] border-t-[14px] border-l-transparent border-t-[#6EE7B7]" />
                    )}

                    <div className="flex items-center gap-3">
                      <div
                        className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 ${
                          isUnlocked
                            ? getStarFrameClass(opStar)
                            : isSelected
                              ? "border-[#6EE7B7]"
                              : "border-emerald-500/25"
                        }`}
                      >
                        <OperatorAvatarThumb
                          operator={op}
                          variant="thumb"
                          className="h-full w-full"
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="font-mono text-[10px] font-bold tracking-widest text-[#8EA39A]">
                          {op.codename}
                        </p>
                        <p className="truncate text-base font-extrabold text-[#E5ECE9]">
                          {op.name}
                        </p>
                        <p className="truncate text-[11px] text-[#8EA39A]">
                          {op.passiveTitle}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-emerald-500/15 pt-2.5">
                      {isDeployed ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#6EE7B7]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#6EE7B7]">
                          <CheckCircle2 className="h-3 w-3" />
                          当前出战
                        </span>
                      ) : isUnlocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                          <Unlock className="h-2.5 w-2.5" />
                          已解锁
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                          <Lock className="h-2.5 w-2.5" />
                          算力币解锁
                        </span>
                      )}

                      <span className="font-mono text-[11px] font-semibold text-[#9BB0A7]">
                        {isUnlocked ? (
                          <span
                            className={`inline-flex items-center gap-0.5 ${
                              opStar === 3
                                ? "text-amber-300"
                                : opStar === 2
                                  ? "text-[#6EE7B7]"
                                  : "text-[#9BB0A7]"
                            }`}
                            title={`${opStar}★`}
                          >
                            {Array.from({ length: opStar }).map((_, i) => (
                              <Star key={i} className="h-3 w-3 fill-current" />
                            ))}
                          </span>
                        ) : (
                          `${op.unlockCostCoins}`
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Tactical VFX Demo Buttons */}
            <div className="cyber-card rounded-xl p-3.5">
              <p className="mb-2.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#9BB0A7]">
                <Crosshair className="h-3.5 w-3.5 text-[#6EE7B7]" />
                机库战术特效预览 · {selectedOperator.effectLabel}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => triggerVfx("skill")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/12 px-3 py-2.5 text-xs font-bold text-[#6EE7B7] transition-all hover:border-[#6EE7B7] hover:bg-emerald-500/20"
                >
                  <Shield className="h-3.5 w-3.5" />
                  演示战技
                </button>
                <button
                  type="button"
                  onClick={() => triggerVfx("ult")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-orange-500/55 bg-orange-500/15 px-3 py-2.5 text-xs font-bold text-orange-300 transition-all hover:border-orange-400 hover:bg-orange-500/25"
                >
                  <Zap className="h-3.5 w-3.5" />
                  演示大招
                </button>
              </div>
            </div>
          </section>

          {/* Right Column (7/12): 16:9 Hangar Stage + Info Panel */}
          <section className="flex flex-col gap-3.5 lg:col-span-7">
            {/* 16:9 Mechanical Hangar Stage (native ratio preserved, clean height cap) */}
            <div
              className={`cyber-hangar-bg relative aspect-video max-h-[52vh] w-full overflow-hidden rounded-2xl border-2 transition-all ${getStarFrameClass(
                isSelectedUnlocked ? selectedStar : 1
              )}`}
            >
              <OperatorAvatarThumb
                operator={selectedOperator}
                variant="hangar"
                className="h-full w-full"
              />

              {/* Dark bottom vignette for crisp readability */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0B0F0E] via-[#0B0F0E]/55 to-transparent" />

              {/* Four corner tactical brackets */}
              <span className="pointer-events-none absolute left-3 top-3 h-4 w-4 border-l-2 border-t-2 border-[#6EE7B7]/65" />
              <span className="pointer-events-none absolute right-3 top-3 h-4 w-4 border-r-2 border-t-2 border-[#6EE7B7]/65" />
              <span className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b-2 border-l-2 border-[#6EE7B7]/65" />
              <span className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-[#6EE7B7]/65" />

              {/* Top-left Status Chip */}
              <div className="absolute left-5 top-4 z-10 flex flex-wrap items-center gap-2">
                <span className="rounded border border-emerald-400/35 bg-[#0B0F0E]/75 px-2 py-0.5 font-mono text-[10px] font-bold tracking-widest text-[#6EE7B7] backdrop-blur-sm">
                  {selectedOperator.codeNumber}
                </span>
                <span className="rounded border border-white/15 bg-[#0B0F0E]/70 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#E5ECE9] backdrop-blur-sm">
                  {selectedOperator.codename}
                </span>
                {isSelectedUnlocked && (
                  <span
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-bold backdrop-blur-sm ${
                      selectedStar === 3
                        ? "border-amber-400/80 bg-amber-500/25 text-amber-200"
                        : selectedStar === 2
                          ? "border-emerald-400/70 bg-emerald-500/20 text-[#6EE7B7]"
                          : "border-white/20 bg-[#0B0F0E]/75 text-[#CBD7D1]"
                    }`}
                  >
                    <span className="inline-flex items-center">
                      {Array.from({ length: selectedStar }).map((_, i) => (
                        <Star key={i} className="h-2.5 w-2.5 fill-current" />
                      ))}
                    </span>
                    {selectedStar === 3
                      ? selectedOperator.maxStarTitle
                      : `${selectedStar}★`}
                  </span>
                )}
              </div>

              {/* Bottom tagline overlay */}
              <div className="pointer-events-none absolute bottom-3.5 left-5 right-5 z-10 flex items-end justify-between gap-3">
                <p className="max-w-lg text-xs font-medium text-[#E5ECE9]/90 drop-shadow sm:text-sm">
                  “{selectedOperator.tagline}”
                </p>
                <span className="hidden shrink-0 rounded-full border border-emerald-500/35 bg-[#0B0F0E]/80 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#6EE7B7] sm:inline-flex">
                  {selectedOperator.effectLabel}
                </span>
              </div>

              {/* Pure CSS/SVG Skill & Ult VFX Overlay */}
              <OperatorSkillVfx
                operator={selectedOperator}
                tier={vfxTier}
                triggerKey={vfxKey}
              />
            </div>

            {/* Detail Info Card with Orange Vertical Accent */}
            <div className="cyber-card space-y-3 rounded-2xl p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="border-l-4 border-orange-500 pl-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-extrabold text-[#E5ECE9]">
                      {selectedOperator.name}
                    </h2>
                    <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-[#6EE7B7]">
                      {selectedOperator.codename}
                    </span>
                    <span
                      className={`rounded-full border border-current/25 px-2.5 py-0.5 text-[11px] font-semibold ${selectedOperator.accentBg} ${selectedOperator.accentText}`}
                    >
                      {selectedOperator.title}
                    </span>
                    {isSelectedUnlocked && selectedStar === 3 && (
                      <span className="rounded-full border border-amber-400/60 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                        ★ {selectedOperator.maxStarTitle}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-[#8EA39A]">
                    解锁条件：{selectedOperator.unlockConditionLabel}
                    {isSelectedUnlocked && selectedBonusPct > 0 && (
                      <span className="ml-2 font-mono font-bold text-[#6EE7B7]">
                        · 当前星级通关算力币 +{selectedBonusPct}%
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {selectedOperator.strengths.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-emerald-500/20 bg-[#0B0F0E]/70 px-2.5 py-0.5 text-[11px] font-medium text-[#B8C7C0]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Passive / Skill / Ult Cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-500/20 bg-[#0B0F0E]/75 p-3">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#6EE7B7]">
                    PASSIVE · 实战被动
                  </p>
                  <p className="mt-1 text-xs font-bold text-[#E5ECE9]">
                    {selectedOperator.passiveTitle}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#8EA39A]">
                    {selectedOperator.passiveDesc}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-500/20 bg-[#0B0F0E]/75 p-3">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-teal-300">
                    SKILL · 战术战技
                  </p>
                  <p className="mt-1 text-xs font-bold text-[#E5ECE9]">
                    {selectedOperator.skillName}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#8EA39A]">
                    {selectedOperator.skillDesc}
                  </p>
                </div>

                <div className="rounded-xl border border-orange-500/25 bg-[#0B0F0E]/75 p-3">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-orange-300">
                    ULTIMATE · 终极大招
                  </p>
                  <p className="mt-1 text-xs font-bold text-[#E5ECE9]">
                    {selectedOperator.ultName}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#8EA39A]">
                    {selectedOperator.ultDesc}
                  </p>
                </div>
              </div>

              {feedback && (
                <div
                  className={`rounded-lg border px-3.5 py-2 text-xs font-medium ${
                    feedback.type === "ok"
                      ? "border-emerald-500/40 bg-emerald-500/10 text-[#6EE7B7]"
                      : "border-rose-500/40 bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {/* Primary Deploy/Unlock + Operator Star Promotion Actions */}
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  disabled={isSelectedDeployed}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm transition-all ${
                    isSelectedDeployed
                      ? "cursor-default border border-emerald-500/40 bg-emerald-500/15 font-bold text-[#6EE7B7]"
                      : isSelectedUnlocked || isAutoUnlockReady || canAfford
                        ? "cyber-btn-primary"
                        : "cursor-not-allowed border border-amber-500/35 bg-amber-500/10 font-bold text-amber-300/80"
                  }`}
                >
                  {isSelectedDeployed ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>当前出战中</span>
                    </>
                  ) : isSelectedUnlocked ? (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>设为出战干员</span>
                    </>
                  ) : isAutoUnlockReady ? (
                    <>
                      <Unlock className="h-4 w-4" />
                      <span>已达标 · 立即免费解锁</span>
                    </>
                  ) : (
                    <>
                      <Coins className="h-4 w-4" />
                      <span>
                        消耗 {selectedOperator.unlockCostCoins} 算力币解锁
                      </span>
                    </>
                  )}
                </button>

                {isSelectedUnlocked && (
                  <button
                    type="button"
                    onClick={handlePromote}
                    disabled={selectedStar >= 3 || !canAffordPromote}
                    className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-3.5 text-sm font-bold transition-all sm:min-w-[230px] ${
                      selectedStar >= 3
                        ? "cursor-default border-amber-400/60 bg-amber-500/20 text-amber-200"
                        : canAffordPromote
                          ? "border-amber-400/75 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 hover:shadow-[0_0_16px_rgba(245,158,11,0.3)]"
                          : "cursor-not-allowed border-emerald-500/20 bg-[#0B0F0E] text-[#6F857C]"
                    }`}
                  >
                    <Star
                      className={`h-4 w-4 ${
                        selectedStar >= 3 ? "fill-amber-300 text-amber-300" : ""
                      }`}
                    />
                    {selectedStar >= 3 ? (
                      <span>已达满星殿堂 (3★)</span>
                    ) : (
                      <span>
                        干员晋升 → {selectedStar + 1}★（{nextPromoteCost} 币）
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
