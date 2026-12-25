"use client";

import { useEffect, useState, type CSSProperties } from "react";
import {
  ChevronDown,
  ChevronUp,
  Coins,
  EyeOff,
  Flame,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Zap,
} from "lucide-react";
import type { BossProfile } from "@/lib/bosses";
import type { OperatorProfile } from "@/lib/operators";
import { OperatorAvatarThumb } from "./OperatorAvatarThumb";
import { OperatorSkillVfx } from "./OperatorSkillVfx";

export interface CritFloatItem {
  id: number;
  text: string;
  isOverkill?: boolean;
  offsetX?: number;
}

interface LiveBattleStageProps {
  operator: OperatorProfile;
  boss: BossProfile;
  isAgentLevel: boolean;
  armorBroken: number;
  armorTotal: number;
  hpPercent: number;
  playerShield: number;
  maxPlayerShield?: number;
  combo: number;
  mistakeCount: number;
  inMistakePool: boolean;
  blindMode: boolean;
  onToggleBlindMode: () => void;
  coinReward: number;
  azhiBlindBonus?: boolean;
  /** Increment to trigger player lunge + laser + boss hit flash + sparks */
  laserPulseKey: number;
  /** Increment to trigger enemy counterattack laser + player shield shake */
  shieldShakeKey: number;
  /** True when all assertions/golden tests passed */
  bossExploded: boolean;
  /** Active floating damage texts */
  critFloats: CritFloatItem[];
  /** Ultimate state & trigger */
  ultimateUsed: boolean;
  ultimateVfxKey: number;
  ultimateBuffLabel?: string | null;
  onCastUltimate: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const SPARK_VECTORS = [
  { sx: "28px", sy: "-26px", delay: "0ms" },
  { sx: "-22px", sy: "-30px", delay: "35ms" },
  { sx: "36px", sy: "8px", delay: "20ms" },
  { sx: "-28px", sy: "18px", delay: "55ms" },
  { sx: "18px", sy: "28px", delay: "15ms" },
  { sx: "4px", sy: "-38px", delay: "40ms" },
];

export function LiveBattleStage({
  operator,
  boss,
  isAgentLevel,
  armorBroken,
  armorTotal,
  hpPercent,
  playerShield,
  maxPlayerShield = 3,
  combo,
  mistakeCount,
  inMistakePool,
  blindMode,
  onToggleBlindMode,
  coinReward,
  azhiBlindBonus = false,
  laserPulseKey,
  shieldShakeKey,
  bossExploded,
  critFloats,
  ultimateUsed,
  ultimateVfxKey,
  ultimateBuffLabel = null,
  onCastUltimate,
  collapsed,
  onToggleCollapse,
}: LiveBattleStageProps) {
  const [bossImgFailed, setBossImgFailed] = useState(false);

  useEffect(() => {
    setBossImgFailed(false);
  }, [boss.imagePath]);

  const safeTotal = Math.max(1, armorTotal);
  const safeBroken = Math.min(safeTotal, Math.max(0, armorBroken));
  const clampedHp = Math.min(100, Math.max(0, Math.round(hpPercent)));
  const isDefeated = bossExploded || clampedHp <= 0;
  const laserColor = isAgentLevel ? "#A855F7" : operator.accentHex || "#6EE7B7";
  const laserSecondary = isAgentLevel ? "#22D3EE" : "#6EE7B7";

  return (
    <div
      className={`relative shrink-0 overflow-hidden border-b border-emerald-500/25 bg-[#070B0A] text-[#E5ECE9] ${
        shieldShakeKey > 0 ? "stage-player-hit" : ""
      }`}
      key={`stage-wrap-${shieldShakeKey > 0 ? `hit-${shieldShakeKey}` : "idle"}`}
    >
      {/* Top compact telemetry & collapse strip */}
      <div className="relative z-30 flex items-center justify-between gap-2 border-b border-emerald-500/15 bg-[#0A0F0D]/95 px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#6EE7B7]">
            <Swords className="h-3 w-3" />
            VS
          </span>
          <span className="truncate font-mono text-[10px] font-bold text-[#CBD7D1]">
            {operator.codename}
            <span className="mx-1 text-[#5A7067]">//</span>
            <span className={isDefeated ? "text-[#6EE7B7]" : boss.accentText}>
              {boss.name}
            </span>
          </span>

          {collapsed && (
            <div className="hidden items-center gap-2 sm:flex">
              <div className="flex items-center gap-0.5" title="我方护盾">
                {Array.from({ length: maxPlayerShield }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2 w-2.5 rounded-sm ${
                      idx < playerShield
                        ? "bg-[#6EE7B7] shadow-[0_0_6px_rgba(110,231,183,0.7)]"
                        : "bg-[#1A2521]"
                    }`}
                  />
                ))}
              </div>
              <span
                className={`font-mono text-[10px] font-bold ${
                  isDefeated ? "text-[#6EE7B7]" : "text-rose-300"
                }`}
              >
                BOSS {clampedHp}%
              </span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
              combo > 0
                ? "border-orange-500/50 bg-orange-500/15 text-orange-300"
                : "border-emerald-500/20 bg-[#111816] text-[#8EA39A]"
            }`}
          >
            <Flame className="h-3 w-3" />
            x{combo}
          </span>

          {(mistakeCount > 0 || inMistakePool) && (
            <span className="hidden items-center gap-1 rounded-full border border-orange-500/50 bg-orange-500/15 px-2 py-0.5 text-[10px] font-semibold text-orange-300 sm:inline-flex">
              {inMistakePool ? "错题池" : `失误 ${mistakeCount}/2`}
            </span>
          )}

          <span
            className={`hidden items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold md:inline-flex ${
              blindMode
                ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                : "border-emerald-500/20 bg-[#111816] text-[#CBD7D1]"
            }`}
          >
            <Coins className="h-3 w-3 text-amber-400" />+{coinReward}
            {blindMode && azhiBlindBonus && (
              <span className="text-[9px] text-violet-300">+20%</span>
            )}
          </span>

          {collapsed && (
            <button
              type="button"
              onClick={onCastUltimate}
              disabled={ultimateUsed}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold transition-colors ${
                ultimateUsed
                  ? "cursor-not-allowed border-emerald-500/15 bg-[#111816] text-[#647870]"
                  : "border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30"
              }`}
              title={ultimateUsed ? "本关大招已释放" : `释放大招：${operator.ultName}`}
            >
              <Zap className="h-3 w-3" />
              <span>{ultimateUsed ? "已释放" : "大招"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleBlindMode}
            aria-pressed={blindMode}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
              blindMode
                ? "border-amber-400 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30"
                : "border-emerald-500/25 bg-[#111816] text-[#CBD7D1] hover:border-[#6EE7B7]"
            }`}
            title="开启后隐藏左侧范例代码，通关奖励双倍算力币"
          >
            <EyeOff className="h-3 w-3" />
            <span className="hidden sm:inline">
              {blindMode ? (azhiBlindBonus ? "盲打 2.4×" : "盲打 2×") : "盲打"}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            className="inline-flex items-center gap-0.5 rounded-md border border-emerald-500/25 bg-[#111816] px-1.5 py-0.5 text-[10px] font-medium text-[#9BB0A7] transition-colors hover:border-[#6EE7B7] hover:text-[#6EE7B7]"
            title={collapsed ? "展开实景战斗舞台" : "收起战斗舞台以扩大写码空间"}
            aria-expanded={!collapsed}
          >
            {collapsed ? (
              <>
                <ChevronDown className="h-3 w-3" />
                <span className="hidden sm:inline">展开舞台</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3 w-3" />
                <span className="hidden sm:inline">收起</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Expanded Live Confrontation Stage (~168px total with header) */}
      {!collapsed && (
        <div className="cyber-hangar-bg relative flex h-[136px] items-center justify-between gap-2 overflow-hidden px-3 py-2 sm:px-5">
          {/* Ambient battlefield radial glow */}
          <div
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              background: `radial-gradient(circle at 18% 55%, ${operator.accentHex}33, transparent 42%), radial-gradient(circle at 82% 50%, ${boss.accentHex}33, transparent 44%)`,
            }}
          />

          {/* Subtle perspective floor grid line */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-emerald-500/10 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-7 h-px bg-gradient-to-r from-transparent via-emerald-400/35 to-transparent" />

          {/* Operator Ultimate VFX Overlay */}
          <OperatorSkillVfx
            operator={operator}
            tier={ultimateVfxKey > 0 ? "ult" : null}
            triggerKey={ultimateVfxKey}
          />

          {/* LEFT: Player Operator Camp */}
          <div className="relative z-10 flex min-w-0 flex-[0_0_auto] items-center gap-2.5 sm:gap-3">
            <div
              key={`op-lunge-${laserPulseKey}`}
              className={`relative h-[86px] w-[72px] shrink-0 overflow-hidden rounded-xl border-2 bg-[#0B1210] shadow-lg sm:h-[96px] sm:w-[82px] ${
                operator.accentBorder
              } ${laserPulseKey > 0 ? "stage-lunge-right" : ""}`}
            >
              <OperatorAvatarThumb
                operator={operator}
                variant="thumb"
                className="h-full w-full"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#060A09] via-[#060A09]/70 to-transparent px-1 py-0.5 text-center font-mono text-[8px] font-bold tracking-wider text-[#6EE7B7]">
                {operator.codeNumber}
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-extrabold text-[#E5ECE9] sm:text-sm">
                    {operator.name}
                  </span>
                </div>
                <span className="font-mono text-[10px] font-bold tracking-wider text-[#8EA39A]">
                  {operator.codename}
                </span>
              </div>

              {/* 3 Player Shield Segments */}
              <div className="flex flex-col gap-0.5">
                <span className="flex items-center gap-1 font-mono text-[9px] text-[#8EA39A]">
                  <Shield className="h-2.5 w-2.5 text-[#6EE7B7]" />
                  护盾 {playerShield}/{maxPlayerShield}
                </span>
                <div className="flex items-center gap-1">
                  {Array.from({ length: maxPlayerShield }).map((_, idx) => {
                    const active = idx < playerShield;
                    return (
                      <span
                        key={idx}
                        className={`h-2 w-6 rounded-sm border transition-all duration-300 ${
                          active
                            ? "border-[#6EE7B7]/80 bg-[#6EE7B7] shadow-[0_0_8px_rgba(110,231,183,0.6)]"
                            : "border-rose-500/35 bg-[#1B1214]"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Ultimate Charge Button (1x per level) */}
              <button
                type="button"
                onClick={onCastUltimate}
                disabled={ultimateUsed}
                className={`inline-flex w-fit items-center gap-1 rounded-lg border px-2.5 py-1 text-[10px] font-extrabold transition-all ${
                  ultimateUsed
                    ? "cursor-not-allowed border-emerald-500/20 bg-[#0F1714] text-[#647870]"
                    : "border-amber-400 bg-gradient-to-r from-amber-500/25 to-orange-500/25 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.28)] hover:scale-[1.03] hover:brightness-110"
                }`}
                title={
                  ultimateUsed
                    ? "本关大招已释放"
                    : `释放大招「${operator.ultName}」：展开护盾并激活实战增益`
                }
              >
                <Zap
                  className={`h-3 w-3 ${ultimateUsed ? "" : "animate-pulse text-amber-300"}`}
                />
                <span>{ultimateUsed ? "大招已释放" : "释放大招"}</span>
              </button>
            </div>
          </div>

          {/* CENTER: Real-time Combat VFX Track (Lasers, Sparks, Crit Floats) */}
          <div className="pointer-events-none relative flex h-full min-w-[60px] flex-1 items-center justify-center">
            {/* Baseline tactical sight line */}
            <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-emerald-500/25" />

            {/* Player -> Boss Laser Beam */}
            {laserPulseKey > 0 && (
              <div
                key={`laser-p-${laserPulseKey}`}
                className="stage-laser-player absolute inset-x-0 top-[44%] h-[6px] -translate-y-1/2 rounded-full"
                style={{
                  background: `linear-gradient(90deg, ${laserColor}, ${laserSecondary}, #ECFDF5)`,
                  boxShadow: `0 0 14px ${laserSecondary}, 0 0 28px ${laserColor}`,
                }}
              />
            )}

            {/* Boss -> Player Red Counterattack Laser Beam */}
            {shieldShakeKey > 0 && (
              <div
                key={`laser-e-${shieldShakeKey}`}
                className="stage-laser-enemy absolute inset-x-0 top-[56%] h-[6px] -translate-y-1/2 rounded-full bg-gradient-to-l from-rose-500 via-red-400 to-amber-200 shadow-[0_0_16px_rgba(244,63,94,0.9)]"
              />
            )}

            {/* Ultimate Buff Badge */}
            {ultimateBuffLabel && (
              <div className="absolute top-1.5 rounded-full border border-amber-400/60 bg-amber-500/15 px-2 py-0.5 font-mono text-[9px] font-bold text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.3)]">
                <Sparkles className="mr-0.5 inline h-2.5 w-2.5" />
                {ultimateBuffLabel}
              </div>
            )}

            {/* Sparks at Boss impact side */}
            {laserPulseKey > 0 && (
              <div
                key={`sparks-${laserPulseKey}`}
                className="absolute right-[6%] top-1/2 h-0 w-0 -translate-y-1/2"
              >
                {SPARK_VECTORS.map((vec, i) => (
                  <span
                    key={i}
                    className="stage-spark absolute h-1.5 w-1.5 rounded-full"
                    style={
                      {
                        backgroundColor: i % 2 === 0 ? "#ECFDF5" : laserSecondary,
                        boxShadow: `0 0 8px ${laserSecondary}`,
                        "--sx": vec.sx,
                        "--sy": vec.sy,
                        animationDelay: vec.delay,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
            )}

            {/* Floating Critical Damage Numbers */}
            <div className="absolute inset-0 overflow-visible">
              {critFloats.map((item) => (
                <div
                  key={item.id}
                  className={`stage-crit-float absolute top-[46%] whitespace-nowrap font-mono font-black tracking-tight ${
                    item.isOverkill
                      ? "text-base text-[#6EE7B7] drop-shadow-[0_0_12px_rgba(110,231,183,0.95)] sm:text-lg"
                      : "text-sm text-amber-300 drop-shadow-[0_0_10px_rgba(245,158,11,0.9)] sm:text-base"
                  }`}
                  style={{ left: `${56 + (item.offsetX ?? 0)}%` }}
                >
                  {item.text}
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: Enemy Boss Camp */}
          <div className="relative z-10 flex min-w-0 flex-[0_0_auto] items-center gap-2.5 sm:gap-3">
            <div className="flex w-[112px] flex-col items-end gap-1.5 sm:w-[144px]">
              <div className="max-w-full text-right">
                <div className="flex items-center justify-end gap-1">
                  {isAgentLevel && (
                    <ShieldAlert className="h-3 w-3 shrink-0 text-violet-300" />
                  )}
                  <span className="truncate text-xs font-extrabold text-[#E5ECE9]">
                    {boss.name}
                  </span>
                </div>
                <span className={`font-mono text-[9px] font-bold ${boss.accentText}`}>
                  {boss.code}
                </span>
              </div>

              {/* Boss HP Bar */}
              <div className="w-full space-y-1">
                <div className="flex items-center justify-between font-mono text-[9px]">
                  <span
                    className={`font-bold ${
                      isDefeated ? "text-[#6EE7B7]" : "text-rose-300"
                    }`}
                  >
                    {isDefeated ? "OVERLOAD" : `HP ${clampedHp}%`}
                  </span>
                  <span className="text-[#8EA39A]">
                    护甲 {safeTotal - safeBroken}/{safeTotal}
                  </span>
                </div>

                <div
                  key={`boss-hp-${laserPulseKey}`}
                  className={`h-2 w-full overflow-hidden rounded-full border border-emerald-500/20 bg-[#151D1B] ${
                    laserPulseKey > 0 ? "battle-hit-flash" : ""
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isDefeated
                        ? "bg-[#6EE7B7]"
                        : isAgentLevel
                          ? "bg-gradient-to-l from-rose-500 via-violet-500 to-fuchsia-400"
                          : "bg-gradient-to-l from-rose-500 via-orange-500 to-amber-400"
                    }`}
                    style={{ width: `${isDefeated ? 0 : clampedHp}%` }}
                  />
                </div>

                {/* Armor Segments */}
                <div className="flex gap-1">
                  {Array.from({ length: safeTotal }).map((_, idx) => {
                    const broken = idx < safeBroken;
                    return (
                      <span
                        key={idx}
                        className={`h-1.5 flex-1 rounded-sm transition-all duration-300 ${
                          broken
                            ? "bg-[#6EE7B7]/20"
                            : isAgentLevel
                              ? "bg-violet-400 shadow-[0_0_5px_rgba(167,139,250,0.6)]"
                              : "bg-orange-400 shadow-[0_0_5px_rgba(251,146,60,0.6)]"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Boss Portrait Container */}
            <div className="relative h-[86px] w-[86px] shrink-0 sm:h-[96px] sm:w-[96px]">
              {/* Explosion ring on defeat */}
              {bossExploded && (
                <div className="stage-explode-ring pointer-events-none absolute left-1/2 top-1/2 z-20 h-20 w-20 rounded-full border-4 border-[#6EE7B7] bg-amber-300/25 shadow-[0_0_32px_rgba(110,231,183,0.95)]" />
              )}

              <div
                key={`boss-art-${bossExploded ? "dead" : laserPulseKey}`}
                className={`relative h-full w-full overflow-hidden rounded-xl border-2 bg-[#0D1112] shadow-lg ${
                  isDefeated ? "border-[#6EE7B7]/60" : boss.accentBorder
                } ${
                  bossExploded
                    ? "stage-boss-explode"
                    : laserPulseKey > 0
                      ? "stage-boss-hit"
                      : ""
                }`}
              >
                {!bossImgFailed ? (
                  <img
                    src={boss.imagePath}
                    alt={`${boss.name} (${boss.codename})`}
                    onError={() => setBossImgFailed(true)}
                    draggable={false}
                    className="h-full w-full select-none object-cover object-center"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#121917] font-mono text-xs font-bold text-rose-300">
                    {boss.code}
                  </div>
                )}

                {isDefeated && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#06110D]/55">
                    <span className="-rotate-12 rounded border border-[#6EE7B7] bg-[#06110D]/90 px-1.5 py-0.5 font-mono text-[9px] font-black tracking-widest text-[#6EE7B7]">
                      DEFEATED
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
