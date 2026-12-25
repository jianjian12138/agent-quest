"use client";

export type AzhiMood = "idle" | "running" | "thinking" | "error" | "level_up";

interface AzhiAvatarProps {
  mood?: AzhiMood;
  size?: number;
  stage?: 0 | 1 | 2 | 3 | 4 | 5;
  title?: string;
  className?: string;
}

export function AzhiAvatar({
  mood = "idle",
  size = 36,
  stage = 0,
  title = "阿智 · Stage 0（print 萌新）",
  className = "",
}: AzhiAvatarProps) {
  const containerMotion =
    mood === "error"
      ? "azhi-error"
      : mood === "level_up"
        ? "azhi-level-up"
        : mood === "idle" || mood === "thinking"
          ? "azhi-idle"
          : "";

  return (
    <div
      className={`inline-flex items-center justify-center ${containerMotion} ${className}`}
      title={title}
      aria-label={title}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Stage 5: Knowledge Halo above head */}
        {stage >= 5 && (
          <ellipse
            cx="32"
            cy="8"
            rx="16"
            ry="3.5"
            stroke="#F59E0B"
            strokeWidth="2"
            fill="#FEF3C7"
            fillOpacity="0.35"
          />
        )}

        {/* Antenna */}
        <line
          x1="32"
          y1="8"
          x2="32"
          y2="17"
          stroke="#7C3AED"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {(mood === "running" || mood === "thinking") && (
          <circle
            cx="32"
            cy="7"
            r="7"
            fill={mood === "thinking" ? "#818CF8" : "#A78BFA"}
            className="azhi-antenna-glow"
          />
        )}
        <circle
          cx="32"
          cy="7"
          r="4"
          fill={
            mood === "error"
              ? "#F43F5E"
              : mood === "level_up"
                ? "#10B981"
                : mood === "thinking"
                  ? "#6366F1"
                  : "#7C3AED"
          }
        />

        {/* Stage 3+: Translucent Streaming Light Wings (behind body) */}
        {stage >= 3 && (
          <g>
            <path
              d="M14 27 C4 18, 0 26, 3 36 C5 41, 10 42, 14 40 Z"
              fill="#38BDF8"
              fillOpacity="0.32"
              stroke="#0EA5E9"
              strokeWidth="1.2"
              strokeOpacity="0.7"
            />
            <path
              d="M50 27 C60 18, 64 26, 61 36 C59 41, 54 42, 50 40 Z"
              fill="#A78BFA"
              fillOpacity="0.32"
              stroke="#7C3AED"
              strokeWidth="1.2"
              strokeOpacity="0.7"
            />
          </g>
        )}

        {/* Stage 1+: Cyan Memory Backpack */}
        {stage >= 1 && (
          <g>
            <rect
              x="2"
              y="22"
              width="11"
              height="24"
              rx="4"
              fill="#06B6D4"
              stroke="#0E7490"
              strokeWidth="1.5"
            />
            <rect x="4.5" y="26" width="6" height="3" rx="1.5" fill="#CFFAFE" />
            <rect x="4.5" y="32" width="6" height="3" rx="1.5" fill="#67E8F9" />
            <rect x="4.5" y="38" width="6" height="3" rx="1.5" fill="#CFFAFE" />
          </g>
        )}

        {/* Stage 5: Dual Mechanical Tool Arms */}
        {stage >= 5 && (
          <g stroke="#475569" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 40 L4 44 L4 51" />
            <circle cx="4" cy="52" r="2.5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" />
            <path d="M52 40 L60 44 L60 51" />
            <circle cx="60" cy="52" r="2.5" fill="#10B981" stroke="#047857" strokeWidth="1.2" />
          </g>
        )}

        {/* Side Ears */}
        <rect x="7" y="29" width="6" height="12" rx="3" fill="#6D28D9" />
        <rect x="51" y="29" width="6" height="12" rx="3" fill="#6D28D9" />

        {/* Body (Purple Rounded Square) */}
        <rect
          x="12"
          y="17"
          width="40"
          height="36"
          rx="11"
          fill="#7C3AED"
          stroke={mood === "level_up" ? "#10B981" : stage >= 5 ? "#F59E0B" : "#5B21B6"}
          strokeWidth="2.5"
        />

        {/* Stage 2+: Metallic Crash Bumper Frame */}
        {stage >= 2 && (
          <g>
            <rect
              x="10.5"
              y="15.5"
              width="43"
              height="39"
              rx="12.5"
              fill="none"
              stroke="#64748B"
              strokeWidth="2"
              strokeDasharray={stage >= 5 ? undefined : "none"}
            />
            <circle cx="15" cy="20" r="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
            <circle cx="49" cy="20" r="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
            <circle cx="15" cy="50" r="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
            <circle cx="49" cy="50" r="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
          </g>
        )}

        {/* Face Visor */}
        <rect x="18" y="24" width="28" height="18" rx="6" fill="#0F172A" />

        {/* Eyes based on mood */}
        {mood === "idle" && (
          <g className="azhi-eye-blink">
            <rect x="23" y="29" width="6" height="8" rx="2" fill="#A78BFA" />
            <rect x="35" y="29" width="6" height="8" rx="2" fill="#A78BFA" />
          </g>
        )}

        {(mood === "running" || mood === "thinking") && (
          <g className="azhi-eye-scan">
            <rect
              x="21"
              y="31"
              width="22"
              height="4"
              rx="2"
              fill={mood === "thinking" ? "#818CF8" : "#38BDF8"}
            />
          </g>
        )}

        {mood === "error" && (
          <g stroke="#F43F5E" strokeWidth="2.5" strokeLinecap="round">
            <line x1="23" y1="30" x2="29" y2="36" />
            <line x1="29" y1="30" x2="23" y2="36" />
            <line x1="35" y1="30" x2="41" y2="36" />
            <line x1="41" y1="30" x2="35" y2="36" />
          </g>
        )}

        {mood === "level_up" && (
          <g stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" fill="none">
            <path d="M22 34 C24 29, 28 29, 30 34" />
            <path d="M34 34 C36 29, 40 29, 42 34" />
          </g>
        )}

        {/* Stage 4+: Amber Data Analytics Goggles */}
        {stage >= 4 && (
          <g>
            <rect
              x="19.5"
              y="26.5"
              width="11.5"
              height="12.5"
              rx="4"
              fill="#F59E0B"
              fillOpacity="0.18"
              stroke="#F59E0B"
              strokeWidth="1.6"
            />
            <rect
              x="33"
              y="26.5"
              width="11.5"
              height="12.5"
              rx="4"
              fill="#F59E0B"
              fillOpacity="0.18"
              stroke="#F59E0B"
              strokeWidth="1.6"
            />
            <line x1="31" y1="32.5" x2="33" y2="32.5" stroke="#F59E0B" strokeWidth="1.8" />
            <line x1="22" y1="29" x2="25" y2="29" stroke="#FEF3C7" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="35.5" y1="29" x2="38.5" y2="29" stroke="#FEF3C7" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        )}

        {/* Mouth LED */}
        <rect
          x="27"
          y="46"
          width="10"
          height="3"
          rx="1.5"
          fill={
            mood === "error"
              ? "#FDA4AF"
              : mood === "level_up"
                ? "#6EE7B7"
                : "#DDD6FE"
          }
        />

        {/* Stage 5: Front Anti-Jailbreak Shield Badge */}
        {stage >= 5 && (
          <path
            d="M32 50 L37 52 V56.5 C37 59.5 34.7 61.5 32 62.5 C29.3 61.5 27 59.5 27 56.5 V52 L32 50 Z"
            fill="#10B981"
            stroke="#ECFDF5"
            strokeWidth="1.2"
          />
        )}
      </svg>
    </div>
  );
}
