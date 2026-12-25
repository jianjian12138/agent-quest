"use client";

import { useEffect, useState } from "react";
import type { OperatorProfile } from "@/lib/operators";

interface OperatorAvatarThumbProps {
  operator: OperatorProfile;
  variant: "thumb" | "hangar";
  className?: string;
}

export function OperatorAvatarThumb({
  operator,
  variant,
  className = "",
}: OperatorAvatarThumbProps) {
  const src = variant === "hangar" ? operator.imagePath : operator.avatarPath;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!failed) {
    return (
      <img
        src={src}
        alt={`${operator.name} (${operator.codename})`}
        onError={() => setFailed(true)}
        draggable={false}
        className={`select-none object-cover ${
          variant === "hangar" ? "object-center" : "object-top"
        } ${className}`}
      />
    );
  }

  // Graceful Cyberpunk Mech Silhouette Fallback (zero broken images)
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-[#0D1412] ${className}`}
      aria-label={`${operator.name} 机甲剪影占位`}
    >
      <div
        className="absolute inset-0 opacity-25"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${operator.accentHex}, transparent 62%)`,
        }}
      />
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(rgba(110,231,183,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(110,231,183,0.22) 1px, transparent 1px)",
          backgroundSize: variant === "hangar" ? "32px 32px" : "10px 10px",
        }}
      />

      <svg
        viewBox={variant === "hangar" ? "0 0 320 180" : "0 0 64 64"}
        className="relative z-10 h-full w-full"
        aria-hidden="true"
      >
        {variant === "hangar" ? (
          <g>
            {/* Outer tactical rings */}
            <circle
              cx="160"
              cy="92"
              r="62"
              fill="none"
              stroke={operator.accentHex}
              strokeOpacity="0.35"
              strokeWidth="1.2"
              strokeDasharray="6 6"
            />
            <circle
              cx="160"
              cy="92"
              r="46"
              fill="none"
              stroke={operator.secondaryHex}
              strokeOpacity="0.3"
              strokeWidth="1"
            />
            {/* Mech shoulders */}
            <path
              d="M96 176 L112 126 L138 112 L182 112 L208 126 L224 176 Z"
              fill="#111A17"
              stroke={operator.accentHex}
              strokeWidth="1.8"
            />
            {/* Mech helmet */}
            <polygon
              points="160,36 184,52 180,92 160,104 140,92 136,52"
              fill="#14201C"
              stroke={operator.accentHex}
              strokeWidth="2"
            />
            {/* Glowing visor */}
            <polygon
              points="144,64 176,64 172,76 148,76"
              fill={operator.accentHex}
              opacity="0.9"
            />
            <line
              x1="146"
              y1="70"
              x2="174"
              y2="70"
              stroke="#FFFFFF"
              strokeWidth="1.2"
              opacity="0.7"
            />
            {/* Codename watermark */}
            <text
              x="160"
              y="156"
              textAnchor="middle"
              fill={operator.secondaryHex}
              fontSize="11"
              fontFamily="monospace"
              fontWeight="700"
              letterSpacing="3"
              opacity="0.85"
            >
              {operator.codename}
            </text>
          </g>
        ) : (
          <g>
            <polygon
              points="32,10 48,20 46,42 32,50 18,42 16,20"
              fill="#14201C"
              stroke={operator.accentHex}
              strokeWidth="2.2"
            />
            <rect
              x="21"
              y="26"
              width="22"
              height="6"
              rx="2"
              fill={operator.accentHex}
            />
            <path
              d="M12 60 L18 48 L46 48 L52 60 Z"
              fill="#101816"
              stroke={operator.secondaryHex}
              strokeWidth="1.5"
              strokeOpacity="0.65"
            />
          </g>
        )}
      </svg>

      {variant === "hangar" && (
        <span className="absolute bottom-3 left-3 z-20 rounded border border-emerald-500/30 bg-[#0B0F0E]/80 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-emerald-300/80">
          {operator.codeNumber} · STANDBY SILHOUETTE
        </span>
      )}
    </div>
  );
}
