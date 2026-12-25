"use client";

import { useCallback, useEffect, useState } from "react";

const SOUND_STORAGE_KEY = "agentquest_sound_enabled_v1";
const SOUND_EVENT_NAME = "agentquest:sound-updated";

declare global {
  // eslint-disable-next-line no-var
  var __agentQuestAudioCtx: AudioContext | undefined;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  try {
    if (!globalThis.__agentQuestAudioCtx) {
      globalThis.__agentQuestAudioCtx = new AudioCtx();
    }
    const ctx = globalThis.__agentQuestAudioCtx;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {
        // Auto-unlock happens on next user gesture
      });
    }
    return ctx;
  } catch {
    return null;
  }
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === null) return true;
    return raw === "1" || raw === "true";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? "1" : "0");
    window.dispatchEvent(
      new CustomEvent(SOUND_EVENT_NAME, { detail: { enabled } })
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function toggleSoundEnabled(): boolean {
  const next = !isSoundEnabled();
  setSoundEnabled(next);
  if (next) {
    playClick();
  }
  return next;
}

export function useSoundSetting() {
  const [enabled, setEnabled] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setEnabled(isSoundEnabled());
    setHydrated(true);

    const onUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent<{ enabled?: boolean }>).detail;
      if (typeof detail?.enabled === "boolean") {
        setEnabled(detail.enabled);
      } else {
        setEnabled(isSoundEnabled());
      }
    };

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === SOUND_STORAGE_KEY) {
        setEnabled(isSoundEnabled());
      }
    };

    window.addEventListener(SOUND_EVENT_NAME, onUpdate);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(SOUND_EVENT_NAME, onUpdate);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = useCallback(() => {
    const next = toggleSoundEnabled();
    setEnabled(next);
    return next;
  }, []);

  return { enabled: hydrated ? enabled : true, hydrated, toggle };
}

function canPlay(): AudioContext | null {
  if (!isSoundEnabled()) return null;
  return getAudioContext();
}

/** Mechanical tactical key click */
export function playClick(): void {
  const ctx = canPlay();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  } catch {
    // Graceful no-op
  }
}

/** Laser fire + armor crack; pitch climbs with combo */
export function playLaserHit(combo = 0): void {
  const ctx = canPlay();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const pitchBoost = Math.min(combo, 10) * 55;

    // Main laser sweep
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(920 + pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(180 + pitchBoost * 0.3, now + 0.14);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(3200, now);
    filter.frequency.exponentialRampToValueAtTime(600, now + 0.14);

    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);

    // Metallic armor ping
    const ping = ctx.createOscillator();
    const pingGain = ctx.createGain();
    ping.type = "square";
    ping.frequency.setValueAtTime(620 + pitchBoost * 0.8, now + 0.04);
    ping.frequency.exponentialRampToValueAtTime(1240 + pitchBoost, now + 0.12);

    pingGain.gain.setValueAtTime(0.035, now + 0.04);
    pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    ping.connect(pingGain);
    pingGain.connect(ctx.destination);
    ping.start(now + 0.04);
    ping.stop(now + 0.15);
  } catch {
    // Graceful no-op
  }
}

/** Low-frequency shield impact alert */
export function playShieldHit(): void {
  const ctx = canPlay();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    [0, 0.11].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(idx === 0 ? 185 : 140, now + offset);
      osc.frequency.exponentialRampToValueAtTime(72, now + offset + 0.11);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(520, now + offset);

      gain.gain.setValueAtTime(0.11, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.13);
    });
  } catch {
    // Graceful no-op
  }
}

/** Ultimate skill energy charge + release wave */
export function playUltimate(): void {
  const ctx = canPlay();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const sweep = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    sweep.type = "sawtooth";
    sweep.frequency.setValueAtTime(160, now);
    sweep.frequency.exponentialRampToValueAtTime(880, now + 0.36);
    sweep.frequency.exponentialRampToValueAtTime(440, now + 0.56);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + 0.36);
    filter.Q.setValueAtTime(2.8, now);

    gain.gain.setValueAtTime(0.015, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.32);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    sweep.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    sweep.start(now);
    sweep.stop(now + 0.64);

    // Sub harmonic drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(110, now + 0.3);
    sub.frequency.exponentialRampToValueAtTime(48, now + 0.62);
    subGain.gain.setValueAtTime(0.12, now + 0.3);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.64);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now + 0.3);
    sub.stop(now + 0.66);
  } catch {
    // Graceful no-op
  }
}

/** Bright synthesizer victory arpeggio chord (C5 - E5 - G5 - C6) */
export function playVictory(): void {
  const ctx = canPlay();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = idx === notes.length - 1 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.085, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.52);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.55);
    });
  } catch {
    // Graceful no-op
  }
}
