"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  Check,
  Code2,
  Copy,
  ChevronDown,
  ChevronUp,
  EyeOff,
  ScanEye,
} from "lucide-react";
import type { Level, LineNote } from "@/lib/levelSchema";
import { CodeXrayViewer, type XrayViewMode } from "./CodeXrayViewer";

const XRAY_ENABLED_KEY = "agentquest_xray_enabled_v1";
const XRAY_MODE_KEY = "agentquest_xray_mode_v1";

interface PlainGuideCardProps {
  knowledgeTags: Level["knowledgeTags"];
  plainGuide: Level["plainGuide"];
  exampleLineNotes?: LineNote[];
  hideExampleCode?: boolean;
}

export function PlainGuideCard({
  knowledgeTags,
  plainGuide,
  exampleLineNotes,
  hideExampleCode = false,
}: PlainGuideCardProps) {
  const [showExample, setShowExample] = useState(true);
  const [copied, setCopied] = useState(false);
  const [xrayEnabled, setXrayEnabled] = useState(false);
  const [xrayMode, setXrayMode] = useState<XrayViewMode>("inspect");

  useEffect(() => {
    try {
      const savedEnabled = window.localStorage.getItem(XRAY_ENABLED_KEY);
      if (savedEnabled === "true") setXrayEnabled(true);
      const savedMode = window.localStorage.getItem(XRAY_MODE_KEY);
      if (savedMode === "inspect" || savedMode === "expanded") {
        setXrayMode(savedMode);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleXray = () => {
    setXrayEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(XRAY_ENABLED_KEY, String(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  };

  const handleXrayModeChange = (nextMode: XrayViewMode) => {
    setXrayMode(nextMode);
    try {
      window.localStorage.setItem(XRAY_MODE_KEY, nextMode);
    } catch {
      // Ignore storage access errors
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainGuide.exampleCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored on non-HTTPS contexts
    }
  };

  return (
    <section className="cyber-card space-y-3.5 rounded-xl p-4">
      <div className="flex items-center gap-2 border-l-4 border-orange-500 pl-2.5">
        <BookOpen className="h-4 w-4 text-[#6EE7B7]" />
        <h2 className="text-sm font-bold text-[#E5ECE9]">大白话技能卡</h2>
      </div>

      {/* Strictly 3 knowledge tags */}
      <div className="flex flex-wrap gap-1.5">
        {knowledgeTags.map((tag, idx) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-[#6EE7B7]"
          >
            <span className="font-mono text-[10px] opacity-75">#{idx + 1}</span>
            {tag}
          </span>
        ))}
      </div>

      {/* Plain language summary */}
      <p className="text-[13px] leading-relaxed text-[#CBD7D1]">
        {plainGuide.summary}
      </p>

      {/* Highlighted Analogy Box */}
      <div className="rounded-lg border border-orange-500/30 bg-orange-500/10 p-3">
        <p className="mb-1 font-mono text-[10px] font-bold uppercase tracking-wider text-orange-300">
          生活类比 · 一秒听懂
        </p>
        <p className="text-[13px] leading-relaxed text-[#F3E5D8]">
          {plainGuide.analogy}
        </p>
      </div>

      {/* Collapsible Example Code Block (hidden in Blind Mode) */}
      {hideExampleCode ? (
        <div className="flex items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200">
          <EyeOff className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            <strong>独立盲打模式已开启：</strong>极简范例代码已隐藏，通关奖励
            <strong>双倍算力币</strong>！
          </span>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-emerald-500/20">
          <div className="flex items-center justify-between bg-[#0B0F0E] px-3 py-2">
            <button
              type="button"
              onClick={() => setShowExample((prev) => !prev)}
              className="flex items-center gap-1.5 text-xs font-medium text-[#E5ECE9] hover:text-[#6EE7B7]"
            >
              <Code2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
              <span>{showExample ? "收起极简范例" : "查看极简范例"}</span>
              {showExample ? (
                <ChevronUp className="h-3.5 w-3.5 text-[#8EA39A]" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-[#8EA39A]" />
              )}
            </button>

            {showExample && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleXray}
                  aria-pressed={xrayEnabled}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                    xrayEnabled
                      ? "border-[#6EE7B7] bg-emerald-500/20 text-[#6EE7B7]"
                      : "border-emerald-500/25 bg-[#111816] text-[#CBD7D1] hover:border-[#6EE7B7] hover:text-[#6EE7B7]"
                  }`}
                >
                  <ScanEye className="h-3 w-3" />
                  <span>老 K 逐行透视</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-[#111816] px-2 py-0.5 text-[11px] font-medium text-[#CBD7D1] transition-colors hover:border-[#6EE7B7] hover:text-[#6EE7B7]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-[#6EE7B7]" />
                      <span className="text-[#6EE7B7]">已复制</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>复制范例</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {showExample && (
            <div>
              {xrayEnabled ? (
                <CodeXrayViewer
                  code={plainGuide.exampleCode}
                  customNotes={exampleLineNotes}
                  mode={xrayMode}
                  onModeChange={handleXrayModeChange}
                  compact
                />
              ) : (
                <pre className="overflow-x-auto bg-[#070B0A] p-3 text-xs leading-relaxed text-[#E2E8F0]">
                  <code>{plainGuide.exampleCode}</code>
                </pre>
              )}
              <div className="border-t border-emerald-500/15 bg-[#0D1412] px-3 py-2 text-xs leading-relaxed text-[#9BB0A7]">
                {plainGuide.exampleExplanation}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
