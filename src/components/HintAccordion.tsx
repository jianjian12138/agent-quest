"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Lightbulb, Lock } from "lucide-react";
import type { HintItem } from "@/lib/levelSchema";

interface HintAccordionProps {
  hints: HintItem[];
  freeFirstHint?: boolean;
  onHintOpened?: (level: number) => void;
  onApplyTemplate?: (code: string) => void;
}

export function HintAccordion({
  hints,
  freeFirstHint = false,
  onHintOpened,
  onApplyTemplate,
}: HintAccordionProps) {
  const [unlockedLevel, setUnlockedLevel] = useState<number>(0);
  const [openLevel, setOpenLevel] = useState<number | null>(null);

  const handleToggle = (level: number) => {
    if (level > unlockedLevel + 1) return;

    if (openLevel === level) {
      setOpenLevel(null);
      return;
    }

    if (level > unlockedLevel) {
      setUnlockedLevel(level);
      onHintOpened?.(level);
    }
    setOpenLevel(level);
  };

  return (
    <section className="cyber-card space-y-2.5 rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-bold text-[#E5ECE9]">
            老 K 的 3 级渐进提示
          </h2>
        </div>
        {freeFirstHint ? (
          <span className="rounded-full border border-orange-500/35 bg-orange-500/15 px-2 py-0.5 text-[10px] font-semibold text-orange-300">
            林小满被动：L1 免费不扣连击
          </span>
        ) : (
          <span className="text-[11px] text-[#8EA39A]">按顺序逐级解锁</span>
        )}
      </div>

      <div className="space-y-2">
        {hints.map((hint) => {
          const isOpen = openLevel === hint.level;
          const isLocked = hint.level > unlockedLevel + 1;
          const isTemplate = hint.level === 3;

          return (
            <div
              key={hint.level}
              className={`overflow-hidden rounded-lg border transition-colors ${
                isOpen
                  ? "border-amber-400/50 bg-amber-500/10"
                  : isLocked
                    ? "border-emerald-500/10 bg-[#0B0F0E]/60 opacity-65"
                    : "border-emerald-500/20 bg-[#0B0F0E]/75 hover:border-amber-400/40"
              }`}
            >
              <button
                type="button"
                disabled={isLocked}
                onClick={() => handleToggle(hint.level)}
                className="flex w-full items-center justify-between px-3 py-2.5 text-left disabled:cursor-not-allowed"
              >
                <span className="flex items-center gap-2 text-xs font-medium text-[#E5ECE9]">
                  {isLocked ? (
                    <Lock className="h-3.5 w-3.5 text-[#8EA39A]" />
                  ) : (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/20 font-mono text-[10px] font-bold text-amber-300">
                      L{hint.level}
                    </span>
                  )}
                  <span>{hint.label}</span>
                  {isLocked && (
                    <span className="text-[10px] text-[#8EA39A]">
                      （先看 L{hint.level - 1}）
                    </span>
                  )}
                </span>
                {!isLocked &&
                  (isOpen ? (
                    <ChevronUp className="h-4 w-4 text-amber-300" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#8EA39A]" />
                  ))}
              </button>

              {isOpen && (
                <div className="space-y-2 border-t border-amber-400/25 px-3 py-2.5">
                  {hint.level === 1 ? (
                    <p className="text-xs leading-relaxed text-[#E5ECE9]">
                      {hint.content}
                    </p>
                  ) : (
                    <pre className="overflow-x-auto rounded-md bg-[#070B0A] p-2.5 text-xs leading-relaxed text-[#E2E8F0]">
                      <code>{hint.content}</code>
                    </pre>
                  )}

                  {isTemplate && onApplyTemplate && (
                    <button
                      type="button"
                      onClick={() => onApplyTemplate(hint.content)}
                      className="cyber-btn-primary rounded-lg px-3 py-1.5 text-xs"
                    >
                      填入编辑器
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
