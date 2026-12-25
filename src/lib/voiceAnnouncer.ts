"use client";

import { useCallback, useEffect, useState } from "react";

export const VOICE_STORAGE_KEY = "agentquest_voice_enabled_v1";
const VOICE_EVENT_NAME = "agentquest:voice-updated";

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
}

const RADIO_FALLBACK_LINES = [
  "老K提醒：别慌，先看红字最后一行。",
  "注意护盾！检查一下冒号、缩进和变量名。",
  "稳住节奏，对着报错逐行排查就能过。",
  "小失误而已，看看控制台提示再轰一炮。",
] as const;

const LEVEL_CLEAR_LINES = [
  "漂亮！这关直接拿下，继续推进！",
  "干得干净利落，Boss 护甲碎一地！",
  "稳！你的代码越来越有老K的风范了。",
  "全绿通关！算力币到账，下一关走起！",
] as const;

const BLITZ_COMBO_3_LINES = [
  "三连击！手感起来了，继续狙击！",
  "漂亮三连！语法无人机开始冒烟了。",
] as const;

const BLITZ_COMBO_5_LINES = [
  "五连暴击！老K看得直拍大腿！",
  "五连斩！这就是零基础逆袭的速度！",
] as const;

const BLITZ_COMBO_10_LINES = [
  "十连超神！全场 Bug 见你绕道走！",
  "十连击！你已经是生产级狙击手了！",
] as const;

function pickLine(lines: readonly string[]): string {
  return lines[Math.floor(Math.random() * lines.length)] ?? lines[0];
}

function getSpeechSynthesis(): SpeechSynthesis | null {
  if (typeof window === "undefined") return null;
  try {
    return "speechSynthesis" in window && window.speechSynthesis
      ? window.speechSynthesis
      : null;
  } catch {
    return null;
  }
}

function selectChineseVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
  try {
    const voices = synth.getVoices();
    if (!voices || voices.length === 0) return null;
    const exactZhCn = voices.find((v) => v.lang.toLowerCase() === "zh-cn");
    if (exactZhCn) return exactZhCn;
    const anyZhCn = voices.find((v) => v.lang.toLowerCase().startsWith("zh-cn"));
    if (anyZhCn) return anyZhCn;
    const anyZh = voices.find((v) => v.lang.toLowerCase().startsWith("zh"));
    if (anyZh) return anyZh;
    return null;
  } catch {
    return null;
  }
}

export function isVoiceEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(VOICE_STORAGE_KEY);
    if (raw === null) return true;
    return raw === "1" || raw === "true";
  } catch {
    return true;
  }
}

export function setVoiceEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(VOICE_STORAGE_KEY, enabled ? "1" : "0");
    if (!enabled) {
      getSpeechSynthesis()?.cancel();
    }
    window.dispatchEvent(
      new CustomEvent(VOICE_EVENT_NAME, { detail: { enabled } })
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function toggleVoiceEnabled(): boolean {
  const next = !isVoiceEnabled();
  setVoiceEnabled(next);
  if (next) {
    speak("语音指挥已上线，老K随时待命。", { rate: 1.08 });
  }
  return next;
}

export function useVoiceSetting() {
  const [enabled, setEnabled] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setEnabled(isVoiceEnabled());
    setHydrated(true);

    // Warm up voice list asynchronously on browsers that load voices lazily
    const synth = getSpeechSynthesis();
    if (synth) {
      try {
        synth.getVoices();
      } catch {
        // Graceful no-op
      }
    }

    const onUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent<{ enabled?: boolean }>).detail;
      if (typeof detail?.enabled === "boolean") {
        setEnabled(detail.enabled);
      } else {
        setEnabled(isVoiceEnabled());
      }
    };

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === VOICE_STORAGE_KEY) {
        setEnabled(isVoiceEnabled());
      }
    };

    window.addEventListener(VOICE_EVENT_NAME, onUpdate);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(VOICE_EVENT_NAME, onUpdate);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = useCallback(() => {
    const next = toggleVoiceEnabled();
    setEnabled(next);
    return next;
  }, []);

  return { enabled: hydrated ? enabled : true, hydrated, toggle };
}

/**
 * Speak a short Chinese tactical line using browser native speechSynthesis.
 * Cancels any queued utterance first to avoid audio backlog.
 * Fails silently in SSR or unsupported environments.
 */
export function speak(text: string, options?: SpeakOptions): void {
  const cleaned = text.trim();
  if (!cleaned || !isVoiceEnabled()) return;

  const synth = getSpeechSynthesis();
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") return;

  try {
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = "zh-CN";
    utterance.rate = options?.rate ?? 1.08;
    utterance.pitch = options?.pitch ?? 1.0;
    utterance.volume = options?.volume ?? 0.9;

    const zhVoice = selectChineseVoice(synth);
    if (zhVoice) {
      utterance.voice = zhVoice;
    }

    synth.speak(utterance);
  } catch {
    // Silent graceful degradation
  }
}

export function cancelSpeech(): void {
  try {
    getSpeechSynthesis()?.cancel();
  } catch {
    // Graceful no-op
  }
}

/** Scenario 1: Level workbench error / encrypted radio reminder */
export function announceRadioWarning(hint?: string): void {
  const trimmed = (hint ?? "")
    .replace(/老\s*K\s*喊话[:：]?/g, "")
    .replace(/[`*_#]/g, "")
    .trim();

  if (!trimmed) {
    speak(pickLine(RADIO_FALLBACK_LINES), { rate: 1.08, pitch: 0.95 });
    return;
  }

  const shortText =
    trimmed.length > 38 ? `${trimmed.slice(0, 38)}。` : trimmed;
  speak(`老K提醒：${shortText}`, { rate: 1.1, pitch: 0.96 });
}

/** Scenario 2a: Operator casts ultimate skill */
export function announceUltimate(ultName: string): void {
  const cleanName = ultName.trim() || "终极战术";
  speak(`全功率展开！${cleanName}！`, { rate: 1.12, pitch: 1.05 });
}

/** Scenario 2b: Level cleared */
export function announceLevelClear(): void {
  speak(pickLine(LEVEL_CLEAR_LINES), { rate: 1.08, pitch: 1.04 });
}

/** Scenario 3a: Blitz 3 / 5 / 10 combo milestone */
export function announceBlitzCombo(combo: number): void {
  if (combo === 10) {
    speak(pickLine(BLITZ_COMBO_10_LINES), { rate: 1.15, pitch: 1.12 });
  } else if (combo === 5) {
    speak(pickLine(BLITZ_COMBO_5_LINES), { rate: 1.12, pitch: 1.08 });
  } else if (combo === 3) {
    speak(pickLine(BLITZ_COMBO_3_LINES), { rate: 1.1, pitch: 1.04 });
  }
}

/** Scenario 3b: Blitz round finished */
export function announceBlitzFinish(accuracyPct: number, score: number): void {
  if (score <= 0) {
    speak("热身结束！再来一局，看准破绽果断出枪。", { rate: 1.05 });
  } else if (accuracyPct >= 85) {
    speak(`战报出炉！总分 ${score}，命中率高达百分之${accuracyPct}，堪称神枪手！`, {
      rate: 1.08,
      pitch: 1.06,
    });
  } else if (accuracyPct >= 60) {
    speak(`行动结束！总分 ${score}，稳住准确率，下次刷新纪录！`, {
      rate: 1.06,
      pitch: 1.02,
    });
  } else {
    speak(`战报已同步！总分 ${score}，先看老K解析复盘，马上再战！`, {
      rate: 1.06,
      pitch: 0.98,
    });
  }
}
