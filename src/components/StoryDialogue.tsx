"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, MessageSquare } from "lucide-react";
import type { Speaker, StoryLine } from "@/lib/levelSchema";

interface StoryDialogueProps {
  lines: StoryLine[];
}

const SPEAKER_STYLES: Record<
  Speaker,
  {
    border: string;
    badge: string;
    avatarBg: string;
    short: string;
  }
> = {
  林小满: {
    border: "border-l-orange-500",
    badge: "bg-orange-500/15 text-orange-300 border-orange-500/35",
    avatarBg: "bg-orange-500 text-white",
    short: "满",
  },
  陈大锤: {
    border: "border-l-teal-400",
    badge: "bg-teal-500/15 text-teal-300 border-teal-500/35",
    avatarBg: "bg-teal-600 text-white",
    short: "锤",
  },
  老K: {
    border: "border-l-amber-400",
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/35",
    avatarBg: "bg-amber-600 text-white",
    short: "K",
  },
  阿智: {
    border: "border-l-violet-400",
    badge: "bg-violet-500/15 text-violet-300 border-violet-500/35",
    avatarBg: "bg-violet-600 text-white",
    short: "智",
  },
};

export function StoryDialogue({ lines }: StoryDialogueProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <section className="cyber-card overflow-hidden rounded-xl">
      <button
        type="button"
        onClick={() => setCollapsed((prev) => !prev)}
        className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-emerald-500/5"
      >
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#6EE7B7]" />
          <h2 className="text-sm font-bold text-[#E5ECE9]">职场接单剧情</h2>
          <span className="rounded-full border border-emerald-500/20 bg-[#0B0F0E] px-2 py-0.5 font-mono text-[10px] font-medium text-[#8EA39A]">
            {lines.length} 句对话
          </span>
        </div>
        {collapsed ? (
          <ChevronDown className="h-4 w-4 text-[#8EA39A]" />
        ) : (
          <ChevronUp className="h-4 w-4 text-[#8EA39A]" />
        )}
      </button>

      {!collapsed && (
        <div className="space-y-2.5 border-t border-emerald-500/15 px-4 py-3">
          {lines.map((line, index) => {
            const style = SPEAKER_STYLES[line.speaker];
            return (
              <div
                key={`${line.speaker}-${index}`}
                className={`flex gap-3 rounded-lg border border-emerald-500/15 border-l-4 bg-[#0B0F0E]/75 p-3 ${style.border}`}
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-xs ${style.avatarBg}`}
                >
                  {style.short}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-[#E5ECE9]">
                      {line.speaker}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${style.badge}`}
                    >
                      {line.role}
                    </span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[#CBD7D1]">
                    {line.text}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
