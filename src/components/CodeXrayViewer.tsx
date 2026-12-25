"use client";

import { useMemo, useState } from "react";
import { AlignLeft, MousePointerClick, ScanEye } from "lucide-react";
import type { LineNote } from "@/lib/levelSchema";
import { parseCodeXrayLines, type XraySource } from "@/lib/codeXrayParser";

export type XrayViewMode = "inspect" | "expanded";

interface CodeXrayViewerProps {
  code: string;
  customNotes?: LineNote[];
  mode?: XrayViewMode;
  defaultMode?: XrayViewMode;
  onModeChange?: (nextMode: XrayViewMode) => void;
  compact?: boolean;
  title?: string;
}

const SOURCE_META: Record<
  XraySource,
  { label: string; badgeClass: string }
> = {
  curated: {
    label: "老K精修",
    badgeClass:
      "border-orange-500/40 bg-orange-500/15 text-orange-300",
  },
  comment: {
    label: "行内注释",
    badgeClass:
      "border-teal-400/35 bg-teal-500/15 text-teal-300",
  },
  auto: {
    label: "自动解析",
    badgeClass:
      "border-emerald-500/30 bg-emerald-500/10 text-[#6EE7B7]",
  },
};

export function CodeXrayViewer({
  code,
  customNotes,
  mode,
  defaultMode = "inspect",
  onModeChange,
  compact = false,
  title = "老 K 逐行透视",
}: CodeXrayViewerProps) {
  const lines = useMemo(
    () => parseCodeXrayLines(code, customNotes),
    [code, customNotes]
  );

  const [internalMode, setInternalMode] = useState<XrayViewMode>(defaultMode);
  const activeMode = mode ?? internalMode;

  const firstMeaningfulLine = useMemo(() => {
    const found = lines.find((l) => l.code.trim().length > 0);
    return found ? found.lineNumber : 1;
  }, [lines]);

  const [selectedLine, setSelectedLine] = useState<number>(firstMeaningfulLine);
  const [hoveredLine, setHoveredLine] = useState<number | null>(null);

  const setViewMode = (next: XrayViewMode) => {
    if (mode === undefined) {
      setInternalMode(next);
    }
    onModeChange?.(next);
  };

  const activeLineNumber = hoveredLine ?? selectedLine;
  const activeLineObj =
    lines.find((l) => l.lineNumber === activeLineNumber) ??
    lines.find((l) => l.lineNumber === firstMeaningfulLine) ??
    lines[0];

  const sourceCounts = useMemo(() => {
    let curated = 0;
    let comment = 0;
    let auto = 0;
    for (const l of lines) {
      if (l.code.trim().length === 0) continue;
      if (l.source === "curated") curated++;
      else if (l.source === "comment") comment++;
      else auto++;
    }
    return { curated, comment, auto };
  }, [lines]);

  return (
    <div className="overflow-hidden border-t border-emerald-500/20 bg-[#070B0A]">
      {/* Tactical Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/15 bg-[#0C1311] px-3 py-1.5">
        <div className="flex items-center gap-1.5">
          <ScanEye className="h-3.5 w-3.5 text-[#6EE7B7]" />
          <span className="font-mono text-[11px] font-bold text-[#E5ECE9]">
            {title}
          </span>
          {sourceCounts.curated > 0 ? (
            <span className="rounded-full border border-orange-500/35 bg-orange-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-orange-300">
              含精修讲解
            </span>
          ) : (
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-[#6EE7B7]">
              实时语法透视
            </span>
          )}
        </div>

        {/* Mode Toggle */}
        <div className="inline-flex rounded-md border border-emerald-500/25 bg-[#070B0A] p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("inspect")}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold transition-colors ${
              activeMode === "inspect"
                ? "bg-[#6EE7B7] text-[#06110D]"
                : "text-[#8EA39A] hover:text-[#E5ECE9]"
            }`}
          >
            <MousePointerClick className="h-3 w-3" />
            点选透视
          </button>
          <button
            type="button"
            onClick={() => setViewMode("expanded")}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold transition-colors ${
              activeMode === "expanded"
                ? "bg-[#6EE7B7] text-[#06110D]"
                : "text-[#8EA39A] hover:text-[#E5ECE9]"
            }`}
          >
            <AlignLeft className="h-3 w-3" />
            全部展开
          </button>
        </div>
      </div>

      {/* Code Lines Area */}
      <div
        className={`overflow-x-auto font-mono ${
          compact ? "text-[11px]" : "text-xs"
        }`}
        onMouseLeave={() => setHoveredLine(null)}
      >
        <div className="min-w-full divide-y divide-emerald-500/5">
          {lines.map((item) => {
            const isBlank = item.code.trim().length === 0;
            const isHighlighted =
              activeMode === "inspect" &&
              !isBlank &&
              item.lineNumber === activeLineNumber;
            const meta = SOURCE_META[item.source];

            return (
              <div
                key={item.lineNumber}
                onMouseEnter={() => {
                  if (activeMode === "inspect" && !isBlank) {
                    setHoveredLine(item.lineNumber);
                  }
                }}
                onClick={() => {
                  if (activeMode === "inspect" && !isBlank) {
                    setSelectedLine(item.lineNumber);
                  }
                }}
                className={`border-l-2 transition-colors ${
                  isHighlighted
                    ? "border-l-[#6EE7B7] bg-emerald-500/12"
                    : "border-l-transparent hover:bg-emerald-500/5"
                } ${activeMode === "inspect" && !isBlank ? "cursor-pointer" : ""}`}
              >
                <div className="flex items-start px-2.5 py-1">
                  <span
                    className={`mr-3 w-5 shrink-0 select-none text-right font-mono text-[10px] leading-relaxed ${
                      isHighlighted ? "font-bold text-[#6EE7B7]" : "text-[#546B62]"
                    }`}
                  >
                    {item.lineNumber}
                  </span>
                  <code className="whitespace-pre leading-relaxed text-[#E2E8F0]">
                    {item.code || " "}
                  </code>
                </div>

                {/* Expanded Inline Tactical Strip */}
                {activeMode === "expanded" && !isBlank && (
                  <div className="ml-8 mr-2.5 mb-1.5 flex items-start gap-1.5 rounded border border-emerald-500/15 bg-[#0E1815]/90 px-2 py-1 font-sans text-[11px] leading-snug text-[#B9CEC5]">
                    <span
                      className={`mt-0.5 shrink-0 rounded border px-1 py-px font-mono text-[9px] font-semibold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <span className="text-[#D4E3DC]">{item.plain}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Inspect Mode Active Plain-Language Card */}
      {activeMode === "inspect" && activeLineObj && (
        <div className="border-t border-emerald-500/20 bg-[#0D1513] px-3 py-2.5">
          <div className="rounded-lg border border-orange-500/30 border-l-4 border-l-orange-500 bg-[#121D1A] px-3 py-2">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <span className="rounded bg-[#6EE7B7] px-1.5 py-px font-mono text-[10px] font-extrabold text-[#06110D]">
                  L{activeLineObj.lineNumber}
                </span>
                <span className="text-[11px] font-bold text-orange-300">
                  老 K 大白话透视
                </span>
              </div>
              <span
                className={`rounded-full border px-2 py-px font-mono text-[9px] font-semibold ${SOURCE_META[activeLineObj.source].badgeClass}`}
              >
                {SOURCE_META[activeLineObj.source].label}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[#E5ECE9]">
              {activeLineObj.plain}
            </p>
            <p className="mt-1 text-[10px] text-[#7D948B]">
              悬停或点击上方任意代码行，即可切换查看该行的逐行讲解。
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
