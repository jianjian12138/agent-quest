"use client";

import type { OperatorProfile } from "@/lib/operators";

export type VfxTier = "skill" | "ult";

interface OperatorSkillVfxProps {
  operator: OperatorProfile;
  tier: VfxTier | null;
  triggerKey: number;
}

const DATA_RAIN_COLUMNS = [
  { left: "6%", text: "01\nDF\n9A\n{}\n=>", delay: "0ms" },
  { left: "16%", text: "OK\n7F\n[]\nPY\n0x", delay: "80ms" },
  { left: "26%", text: "11\nJSON\n4E\n->\nOK", delay: "40ms" },
  { left: "38%", text: "RE\n0A\n8B\nPD\n01", delay: "130ms" },
  { left: "50%", text: "AQ\n2C\n::\n10\nOK", delay: "20ms" },
  { left: "62%", text: "09\n[]\n5D\nIF\n{}", delay: "110ms" },
  { left: "74%", text: "1F\nSQL\n00\n9E\n->", delay: "60ms" },
  { left: "86%", text: "A7\n01\nDF\nEX\nOK", delay: "150ms" },
];

export function OperatorSkillVfx({
  operator,
  tier,
  triggerKey,
}: OperatorSkillVfxProps) {
  if (!tier || triggerKey === 0) return null;

  const isUlt = tier === "ult";
  const label = isUlt ? operator.ultName : operator.skillName;

  return (
    <div
      key={`${operator.id}-${tier}-${triggerKey}`}
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      aria-live="polite"
    >
      {/* Subtle tint flash */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background: isUlt
            ? `radial-gradient(circle at center, ${operator.accentHex}38, ${operator.secondaryHex}18 55%, transparent 85%)`
            : `radial-gradient(circle at center, ${operator.accentHex}24, transparent 70%)`,
        }}
      />

      {/* 1. Nova: Holo Scan Beam */}
      {operator.effectType === "holo_scan" && (
        <>
          <div
            className="vfx-scan-beam absolute inset-y-0 w-1/3"
            style={{
              background: isUlt
                ? "linear-gradient(90deg, transparent, rgba(249,115,22,0.45), rgba(110,231,183,0.75), rgba(249,115,22,0.2), transparent)"
                : "linear-gradient(90deg, transparent, rgba(110,231,183,0.55), transparent)",
            }}
          />
          <div
            className="vfx-scan-vert absolute inset-x-0 h-[3px]"
            style={{
              backgroundColor: "#6EE7B7",
              boxShadow: "0 0 18px #6EE7B7, 0 0 36px #F97316",
            }}
          />
          {isUlt && (
            <svg
              viewBox="0 0 640 360"
              className="vfx-hex-shield absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <g stroke="#6EE7B7" strokeOpacity="0.65" strokeWidth="1" fill="none">
                <line x1="0" y1="90" x2="640" y2="90" strokeDasharray="8 6" />
                <line x1="0" y1="180" x2="640" y2="180" strokeDasharray="12 4" />
                <line x1="0" y1="270" x2="640" y2="270" strokeDasharray="8 6" />
                <rect x="120" y="54" width="400" height="252" rx="12" stroke="#F97316" strokeWidth="2" />
              </g>
            </svg>
          )}
        </>
      )}

      {/* 2. Hammer: EMP Shockwave */}
      {operator.effectType === "emp_wave" && (
        <div className="absolute inset-0">
          {[0, 1, 2].map((idx) => {
            if (!isUlt && idx === 2) return null;
            return (
              <div
                key={idx}
                className="vfx-emp-ring absolute left-1/2 top-1/2 h-44 w-44 rounded-full border-2"
                style={{
                  borderColor: idx % 2 === 0 ? "#2DD4BF" : "#38BDF8",
                  boxShadow:
                    idx % 2 === 0
                      ? "0 0 28px rgba(45,212,191,0.75), inset 0 0 24px rgba(56,189,248,0.4)"
                      : "0 0 22px rgba(56,189,248,0.7)",
                  animationDelay: `${idx * 160}ms`,
                }}
              />
            );
          })}
        </div>
      )}

      {/* 3. Architect: Golden Hex Shield */}
      {operator.effectType === "hex_shield" && (
        <svg
          viewBox="0 0 640 360"
          className="vfx-hex-shield absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="archGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <g fill="rgba(245,158,11,0.12)" stroke="url(#archGold)" strokeWidth={isUlt ? "3" : "2.2"}>
            <polygon points="320,56 410,108 410,212 320,264 230,212 230,108" />
            <polygon
              points="320,86 382,122 382,198 320,234 258,198 258,122"
              fill="rgba(253,230,138,0.14)"
            />
            {isUlt && (
              <>
                <polygon points="180,80 230,108 230,166 180,194 130,166 130,108" />
                <polygon points="460,80 510,108 510,166 460,194 410,166 410,108" />
                <polygon points="180,180 230,208 230,266 180,294 130,266 130,208" />
                <polygon points="460,180 510,208 510,266 460,294 410,266 410,208" />
              </>
            )}
          </g>
        </svg>
      )}

      {/* 4. Azhi-01: Twin Purple/Cyan Laser Volley */}
      {operator.effectType === "twin_laser" && (
        <div className="absolute inset-0">
          {(isUlt
            ? [
                { top: "24%", color: "#A855F7", delay: "0ms", h: "6px" },
                { top: "38%", color: "#22D3EE", delay: "70ms", h: "5px" },
                { top: "52%", color: "#C084FC", delay: "130ms", h: "8px" },
                { top: "66%", color: "#22D3EE", delay: "190ms", h: "5px" },
                { top: "78%", color: "#A855F7", delay: "250ms", h: "6px" },
              ]
            : [
                { top: "38%", color: "#A855F7", delay: "0ms", h: "6px" },
                { top: "58%", color: "#22D3EE", delay: "90ms", h: "6px" },
              ]
          ).map((beam, i) => (
            <div
              key={i}
              className="vfx-twin-laser absolute inset-x-0 rounded-full"
              style={{
                top: beam.top,
                height: beam.h,
                animationDelay: beam.delay,
                background: `linear-gradient(90deg, ${beam.color}, #FFFFFF, ${beam.color})`,
                boxShadow: `0 0 18px ${beam.color}, 0 0 36px ${beam.color}`,
              }}
            />
          ))}
        </div>
      )}

      {/* 5. Pada: Fluorescent Data Rain */}
      {operator.effectType === "data_rain" && (
        <div className="absolute inset-0 overflow-hidden font-mono text-xs font-extrabold leading-7 text-[#6EE7B7]">
          {DATA_RAIN_COLUMNS.map((col, idx) => (
            <pre
              key={idx}
              className="vfx-data-column absolute top-0 whitespace-pre select-none"
              style={{
                left: col.left,
                animationDelay: col.delay,
                textShadow: "0 0 10px rgba(110,231,183,0.9)",
                fontSize: isUlt ? "14px" : "12px",
                opacity: isUlt ? 1 : 0.85,
              }}
            >
              {col.text}
            </pre>
          ))}
        </div>
      )}

      {/* 6. Zero-Day: Dark Red Firewall Matrix */}
      {operator.effectType === "firewall_matrix" && (
        <div
          className="vfx-firewall-overlay absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(rgba(244,63,94,0.34) 1px, transparent 1px), linear-gradient(90deg, rgba(244,63,94,0.34) 1px, transparent 1px)",
            backgroundSize: isUlt ? "26px 26px" : "40px 40px",
            boxShadow: "inset 0 0 60px rgba(244,63,94,0.55)",
          }}
        >
          <div className="flex h-full items-center justify-center">
            <div className="rounded-lg border-2 border-rose-500/80 bg-[#1B0A0E]/80 px-5 py-2 font-mono text-xs font-extrabold tracking-[0.22em] text-rose-300 shadow-[0_0_24px_rgba(244,63,94,0.6)]">
              {isUlt ? "FIREWALL LOCKDOWN // ACCESS DENIED" : "RED-TEAM SHIELD ACTIVE"}
            </div>
          </div>
        </div>
      )}

      {/* Top Tactical Banner */}
      <div className="vfx-banner absolute left-1/2 top-4 -translate-x-1/2">
        <div
          className="inline-flex items-center gap-2 rounded-full border px-4 py-1 font-mono text-xs font-extrabold tracking-wider backdrop-blur-md"
          style={{
            borderColor: operator.accentHex,
            backgroundColor: "rgba(11, 15, 14, 0.86)",
            color: operator.accentHex,
            boxShadow: `0 0 18px ${operator.accentHex}55`,
          }}
        >
          <span>{isUlt ? "ULTIMATE" : "SKILL"}</span>
          <span className="h-3 w-px bg-current opacity-40" />
          <span className="text-[#E5ECE9]">{label}</span>
          <span className="hidden text-[10px] opacity-80 sm:inline">
            · {operator.effectLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
