"use client";

import { useEffect, useState } from "react";
import { Radio, X } from "lucide-react";

export interface TacticalCommsPayload {
  id: number;
  title: string;
  message: string;
  severity?: "error" | "warn";
}

interface TacticalCommsToastProps {
  comms: TacticalCommsPayload | null;
  onDismiss: () => void;
  autoHideMs?: number;
}

const WAVE_BARS = [
  { height: 14, delay: "0ms" },
  { height: 22, delay: "120ms" },
  { height: 10, delay: "240ms" },
  { height: 24, delay: "60ms" },
  { height: 16, delay: "180ms" },
  { height: 12, delay: "300ms" },
];

export function TacticalCommsToast({
  comms,
  onDismiss,
  autoHideMs = 5000,
}: TacticalCommsToastProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    if (!comms) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, autoHideMs);
    return () => window.clearTimeout(timer);
  }, [comms, autoHideMs, onDismiss]);

  if (!comms) return null;

  const isWarn = comms.severity === "warn";

  return (
    <div
      key={comms.id}
      role="status"
      aria-live="assertive"
      className={`toast-radio-enter fixed bottom-4 right-4 z-40 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-xl border bg-[#0B1210]/95 shadow-[0_12px_36px_rgba(0,0,0,0.65)] backdrop-blur-md ${
        isWarn ? "border-amber-400/60" : "border-rose-500/60"
      }`}
    >
      {/* Top tactical header bar */}
      <div
        className={`flex items-center justify-between border-b px-3 py-1.5 ${
          isWarn
            ? "border-amber-500/25 bg-amber-500/10"
            : "border-rose-500/25 bg-rose-500/10"
        }`}
      >
        <div className="flex items-center gap-2">
          <Radio
            className={`h-3.5 w-3.5 animate-pulse ${
              isWarn ? "text-amber-300" : "text-rose-400"
            }`}
          />
          <span
            className={`font-mono text-[10px] font-bold tracking-wider ${
              isWarn ? "text-amber-200" : "text-rose-300"
            }`}
          >
            ENCRYPTED RADIO // 老K 加密通讯
          </span>
        </div>

        {/* Animated radio waveform */}
        <div className="flex items-end gap-0.5 pr-1" aria-hidden="true">
          {WAVE_BARS.map((bar, idx) => (
            <span
              key={idx}
              className={`radio-wave-bar w-1 rounded-full ${
                isWarn ? "bg-amber-300" : "bg-rose-400"
              }`}
              style={{
                height: `${Math.round(bar.height * 0.6)}px`,
                animationDelay: bar.delay,
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="rounded p-0.5 text-[#8EA39A] transition-colors hover:bg-white/10 hover:text-[#E5ECE9]"
          aria-label="关闭老K无线电通讯"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex items-start gap-3 p-3">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 border-amber-400/70 bg-[#111816]">
          {!avatarFailed ? (
            <img
              src="/images/operators/architect-avatar.png"
              alt="老K (ARCHITECT)"
              onError={() => setAvatarFailed(true)}
              draggable={false}
              className="h-full w-full select-none object-cover object-top"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-mono text-xs font-extrabold text-amber-300">
              老K
            </div>
          )}
          <span className="absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full border border-[#0B1210] bg-amber-400" />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-extrabold text-amber-200">
              {comms.title}
            </span>
            <span className="shrink-0 font-mono text-[9px] text-[#7A9087]">
              5s
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#E5ECE9]">
            {comms.message}
          </p>
        </div>
      </div>
    </div>
  );
}
