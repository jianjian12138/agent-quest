"use client";

import { Coins, EyeOff, Flame, Shield, ShieldAlert, Zap } from "lucide-react";

interface BattleHudBarProps {
  isAgentLevel: boolean;
  targetLabel: string;
  armorBroken: number;
  armorTotal: number;
  hpPercent: number;
  combo: number;
  mistakeCount: number;
  inMistakePool: boolean;
  blindMode: boolean;
  onToggleBlindMode: () => void;
  coinReward: number;
  laserPulseKey: number;
  shieldShakeKey: number;
  azhiBlindBonus?: boolean;
}

export function BattleHudBar({
  isAgentLevel,
  targetLabel,
  armorBroken,
  armorTotal,
  hpPercent,
  combo,
  mistakeCount,
  inMistakePool,
  blindMode,
  onToggleBlindMode,
  coinReward,
  laserPulseKey,
  shieldShakeKey,
  azhiBlindBonus = false,
}: BattleHudBarProps) {
  const safeTotal = Math.max(1, armorTotal);
  const safeBroken = Math.min(safeTotal, Math.max(0, armorBroken));
  const clampedHp = Math.min(100, Math.max(0, Math.round(hpPercent)));
  const isDefeated = clampedHp <= 0;

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-emerald-500/20 bg-[#080C0B] px-3 py-2 text-[#E5ECE9]">
      {/* Left: Target HP + Armor Segments + Pure SVG Laser */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <div
          key={`shield-${shieldShakeKey}`}
          className={`flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold ${
            isDefeated
              ? "border-emerald-400/50 bg-emerald-500/15 text-[#6EE7B7]"
              : isAgentLevel
                ? "border-violet-500/50 bg-violet-500/15 text-violet-300"
                : "border-rose-500/40 bg-rose-500/10 text-rose-300"
          } ${shieldShakeKey > 0 ? "battle-shield-shake" : ""}`}
        >
          {isAgentLevel ? (
            <ShieldAlert className="h-3 w-3 shrink-0" />
          ) : (
            <Shield className="h-3 w-3 shrink-0" />
          )}
          <span className="max-w-[110px] truncate">{targetLabel}</span>
        </div>

        {/* Pure SVG Laser Track */}
        <svg
          width="36"
          height="14"
          viewBox="0 0 36 14"
          className="hidden shrink-0 sm:block"
          aria-hidden="true"
        >
          <circle cx="3" cy="7" r="2.2" fill="#6EE7B7" />
          <line
            x1="6"
            y1="7"
            x2="33"
            y2="7"
            stroke="#1E2925"
            strokeWidth="1.5"
            strokeDasharray="2 2"
          />
          {laserPulseKey > 0 && (
            <g key={laserPulseKey} className="battle-laser-beam">
              <line
                x1="6"
                y1="7"
                x2="34"
                y2="7"
                stroke="#6EE7B7"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.45"
              />
              <line
                x1="6"
                y1="7"
                x2="34"
                y2="7"
                stroke="#ECFDF5"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <circle cx="33" cy="7" r="3" fill="#6EE7B7" opacity="0.9" />
            </g>
          )}
        </svg>

        {/* HP & Armor bars */}
        <div className="min-w-[120px] max-w-[260px] flex-1 space-y-1">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-medium text-[#8EA39A]">
              {isDefeated
                ? "已破甲击破"
                : `护甲 ${safeTotal - safeBroken}/${safeTotal}`}
            </span>
            <span
              className={`font-mono font-bold ${
                isDefeated ? "text-[#6EE7B7]" : "text-rose-300"
              }`}
            >
              HP {clampedHp}%
            </span>
          </div>

          <div
            key={`hp-${laserPulseKey}`}
            className={`h-1.5 w-full overflow-hidden rounded-full bg-[#192420] ${
              laserPulseKey > 0 ? "battle-hit-flash" : ""
            }`}
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isDefeated
                  ? "bg-[#6EE7B7]"
                  : isAgentLevel
                    ? "bg-gradient-to-r from-violet-500 to-rose-500"
                    : "bg-gradient-to-r from-orange-500 to-rose-500"
              }`}
              style={{ width: `${clampedHp}%` }}
            />
          </div>

          <div className="flex gap-1">
            {Array.from({ length: safeTotal }).map((_, idx) => {
              const broken = idx < safeBroken;
              return (
                <span
                  key={idx}
                  className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                    broken
                      ? "bg-[#6EE7B7]/30"
                      : isAgentLevel
                        ? "bg-violet-400"
                        : "bg-orange-400"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Combo, Mistake badge, Coins & Blind Mode toggle */}
      <div className="flex shrink-0 items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
            combo > 0
              ? "border-orange-500/50 bg-orange-500/15 text-orange-300"
              : "border-emerald-500/20 bg-[#111816] text-[#8EA39A]"
          }`}
          title="连续通关不失误可叠加 Combo 连击"
        >
          <Flame className="h-3 w-3" />
          Combo x{combo}
        </span>

        {(mistakeCount > 0 || inMistakePool) && (
          <span
            className="inline-flex items-center gap-1 rounded-full border border-orange-500/50 bg-orange-500/15 px-2 py-0.5 text-[10px] font-semibold text-orange-300"
            title="本关累计报错 ≥ 2 次将自动标橙进入错题复练池，复练通关后移除"
          >
            {inMistakePool ? "已入错题池" : `失误 ${mistakeCount}/2`}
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
          {blindMode && <Zap className="h-2.5 w-2.5 text-amber-300" />}
          {blindMode && azhiBlindBonus && (
            <span className="text-[9px] text-violet-300">+20%</span>
          )}
        </span>

        <button
          type="button"
          onClick={onToggleBlindMode}
          aria-pressed={blindMode}
          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors ${
            blindMode
              ? "border-amber-400 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30"
              : "border-emerald-500/25 bg-[#111816] text-[#CBD7D1] hover:border-[#6EE7B7]"
          }`}
          title="开启后隐藏左侧范例代码，通关奖励双倍算力币（阿智·零号机额外 +20%）"
        >
          <EyeOff className="h-3 w-3" />
          <span>
            {blindMode ? (azhiBlindBonus ? "盲打 2.4×" : "盲打 2×") : "盲打模式"}
          </span>
        </button>
      </div>
    </div>
  );
}
