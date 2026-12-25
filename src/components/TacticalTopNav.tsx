"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Coins, Flame, Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import {
  getOperatorProfile,
  getOperatorStar,
  useGameProgress,
} from "@/lib/progressStore";
import { useSoundSetting } from "@/lib/soundEffects";
import { useVoiceSetting } from "@/lib/voiceAnnouncer";
import { OperatorAvatarThumb } from "./OperatorAvatarThumb";

interface TacticalTopNavProps {
  /** Override coins display if parent already tracks it */
  coins?: number;
  combo?: number;
}

const NAV_ITEMS = [
  { href: "/map", label: "学习中心" },
  { href: "/blitz", label: "闪电狙击" },
  { href: "/operators", label: "特战干员" },
  { href: "/profile", label: "干员成长" },
] as const;

export function TacticalTopNav({ coins, combo }: TacticalTopNavProps) {
  const pathname = usePathname();
  const { progress, hydrated } = useGameProgress();
  const { enabled: soundEnabled, toggle: toggleSound } = useSoundSetting();
  const { enabled: voiceEnabled, toggle: toggleVoice } = useVoiceSetting();

  const displayedCoins =
    coins !== undefined ? coins : hydrated ? progress.computeCoins : 0;
  const displayedCombo =
    combo !== undefined ? combo : hydrated ? progress.combo : 0;
  const activeOp = hydrated ? getOperatorProfile(progress.role) : null;
  const activeStar = hydrated && activeOp ? getOperatorStar(progress, activeOp.id) : 1;
  const streakDays = hydrated ? progress.streakDays : 0;

  const isActive = (href: string) => {
    if (href === "/operators") {
      return pathname === "/operators" || pathname === "/";
    }
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-30 h-14 w-full overflow-x-clip border-b border-emerald-500/20 bg-[#0B0F0E]">
      <div className="mx-auto flex h-full w-full max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-5 lg:px-8">
      {/* Left: Brand */}
      <Link
        href="/operators"
        className="flex shrink-0 items-center gap-2 group"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-400/50 bg-emerald-500/15 font-mono text-xs font-extrabold text-[#6EE7B7] shadow-[0_0_12px_rgba(110,231,183,0.18)] transition-shadow group-hover:shadow-[0_0_18px_rgba(110,231,183,0.35)]">
          AQ
        </div>
        <div className="hidden lg:block">
          <div className="flex items-center gap-1.5">
            <span className="whitespace-nowrap text-sm font-extrabold tracking-wide text-[#E5ECE9]">
              AgentQuest
            </span>
            <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.2 font-mono text-[9px] font-bold text-[#6EE7B7]">
              v3.0
            </span>
          </div>
          <p className="whitespace-nowrap font-mono text-[9px] uppercase tracking-widest text-emerald-300/55">
            Tactical AI Deck
          </p>
        </div>
      </Link>

      {/* Center: Main Tactical Navigation Tabs */}
      <nav
        aria-label="主导航"
        className="flex h-full min-w-0 items-center gap-0.5 overflow-x-auto sm:gap-2 lg:gap-4"
      >
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex h-full shrink-0 items-center whitespace-nowrap px-2 text-xs font-bold tracking-wide transition-colors sm:px-3 sm:text-sm ${
                active
                  ? "text-[#6EE7B7]"
                  : "text-[#8EA39A] hover:text-[#E5ECE9]"
              }`}
            >
              <span>{item.label}</span>
              {active && (
                <span className="absolute inset-x-1 bottom-0 h-[2.5px] rounded-t-full bg-[#6EE7B7] shadow-[0_0_10px_rgba(110,231,183,0.8)]" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Right: Sound + Voice Toggles + Streak + Coins Balance + Combo + Active Operator Mini */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={soundEnabled}
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 font-mono text-[10px] font-bold transition-colors ${
            soundEnabled
              ? "border-emerald-500/35 bg-emerald-500/10 text-[#6EE7B7] hover:bg-emerald-500/20"
              : "border-emerald-500/20 bg-[#111816] text-[#6F857C] hover:border-emerald-500/40 hover:text-[#CBD7D1]"
          }`}
          title={soundEnabled ? "声音已开启（点击静音）" : "声音已关闭（点击开启）"}
        >
          {soundEnabled ? (
            <Volume2 className="h-3.5 w-3.5" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" />
          )}
          <span className="hidden whitespace-nowrap xl:inline">
            {soundEnabled ? "音效开" : "音效关"}
          </span>
        </button>

        <button
          type="button"
          onClick={toggleVoice}
          aria-pressed={voiceEnabled}
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 font-mono text-[10px] font-bold transition-colors ${
            voiceEnabled
              ? "border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
              : "border-emerald-500/20 bg-[#111816] text-[#6F857C] hover:border-emerald-500/40 hover:text-[#CBD7D1]"
          }`}
          title={
            voiceEnabled
              ? "老K语音喊话已开启（点击关闭）"
              : "老K语音喊话已关闭（点击开启）"
          }
        >
          {voiceEnabled ? (
            <Mic className="h-3.5 w-3.5" />
          ) : (
            <MicOff className="h-3.5 w-3.5" />
          )}
          <span className="hidden whitespace-nowrap xl:inline">
            {voiceEnabled ? "语音开" : "语音关"}
          </span>
        </button>

        {streakDays > 0 && (
          <Link
            href="/map"
            className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-orange-500/45 bg-orange-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-orange-300 transition-colors hover:bg-orange-500/25 md:inline-flex"
            title={`连续作战打卡 ${streakDays} 天`}
          >
            <span className="streak-flame-pulse inline-flex text-xs leading-none" aria-hidden="true">
              🔥
            </span>
            <span>连签 {streakDays} 天</span>
          </Link>
        )}

        {displayedCombo > 0 && (
          <span
            className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-orange-500/40 bg-orange-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-orange-300 lg:inline-flex"
            title="当前连击"
          >
            <Flame className="h-3 w-3" />
            x{displayedCombo}
          </span>
        )}

        <span
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-emerald-500/30 bg-[#111816] px-2.5 py-1 font-mono text-xs font-bold text-[#6EE7B7]"
          title="算力币余额"
        >
          <Coins className="h-3.5 w-3.5 text-amber-400" />
          <span>{displayedCoins}</span>
          <span className="hidden text-[10px] font-medium text-[#8EA39A] lg:inline">
            算力币
          </span>
        </span>

        {activeOp && (
          <Link
            href="/operators"
            title={`当前出战：${activeOp.name}（${activeOp.codename}）· ${activeStar}★`}
            className={`hidden h-8 w-8 shrink-0 overflow-hidden rounded-lg border bg-[#111816] sm:block ${
              activeStar === 3
                ? "operator-star-3 border-amber-400"
                : activeStar === 2
                  ? "operator-star-2 border-[#6EE7B7]"
                  : "border-emerald-400/40"
            }`}
          >
            <OperatorAvatarThumb
              operator={activeOp}
              variant="thumb"
              className="h-full w-full"
            />
          </Link>
        )}
      </div>
      </div>
    </header>
  );
}
