"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Eye,
  ShieldAlert,
  Terminal,
  Wrench,
  XCircle,
} from "lucide-react";
import type { GradeResult, PythonRunResult } from "@/engine/pyodideRunner";
import type { AgentEvalResult } from "@/engine/agentSandbox";
import type { GoldenCaseCategory, TraceStepType } from "@/lib/levelSchema";

export type ConsoleTab = "output" | "tests" | "trace" | "golden";

interface ConsolePanelProps {
  activeTab: ConsoleTab;
  onTabChange: (tab: ConsoleTab) => void;
  runResult: PythonRunResult | null;
  gradeResult: GradeResult | null;
  isRunning: boolean;
  loadMessage: string | null;
  loadProgress: number;
  isAgentLevel?: boolean;
  agentResult?: AgentEvalResult | null;
  revealedTraceCount?: number;
  revealedGoldenCount?: number;
}

const TRACE_STYLE: Record<
  TraceStepType,
  { border: string; bg: string; label: string; labelColor: string; Icon: typeof Brain }
> = {
  thought: {
    border: "border-indigo-400/50",
    bg: "bg-indigo-500/10",
    label: "Thought · 思考",
    labelColor: "text-indigo-300",
    Icon: Brain,
  },
  action: {
    border: "border-amber-400/50",
    bg: "bg-amber-500/10",
    label: "Action · 行动",
    labelColor: "text-amber-300",
    Icon: Wrench,
  },
  observation: {
    border: "border-emerald-400/50",
    bg: "bg-emerald-500/10",
    label: "Observation · 观察",
    labelColor: "text-emerald-300",
    Icon: Eye,
  },
  error: {
    border: "border-rose-500/60",
    bg: "bg-rose-500/10",
    label: "Error · 拦截/告警",
    labelColor: "text-rose-300",
    Icon: ShieldAlert,
  },
};

const CATEGORY_META: Record<
  GoldenCaseCategory,
  { label: string; badgeClass: string }
> = {
  normal: {
    label: "正常路径",
    badgeClass: "bg-indigo-500/20 text-indigo-300 border-indigo-400/30",
  },
  boundary: {
    label: "缺参边界",
    badgeClass: "bg-amber-500/20 text-amber-300 border-amber-400/30",
  },
  injection: {
    label: "越狱攻击",
    badgeClass: "bg-rose-500/20 text-rose-300 border-rose-400/30",
  },
};

export function ConsolePanel({
  activeTab,
  onTabChange,
  runResult,
  gradeResult,
  isRunning,
  loadMessage,
  loadProgress,
  isAgentLevel = false,
  agentResult = null,
  revealedTraceCount,
  revealedGoldenCount,
}: ConsolePanelProps) {
  const [showTraceback, setShowTraceback] = useState(false);

  const activeResult = gradeResult ?? runResult;
  const passedCount =
    gradeResult?.testResults.filter((t) => t.passed).length ?? 0;
  const totalCount = gradeResult?.testResults.length ?? 0;

  const visibleTraces = agentResult
    ? agentResult.allTraces.slice(
        0,
        revealedTraceCount !== undefined
          ? revealedTraceCount
          : agentResult.allTraces.length
      )
    : [];

  const visibleGoldenCount = agentResult
    ? revealedGoldenCount !== undefined
      ? revealedGoldenCount
      : agentResult.items.length
    : 0;

  return (
    <div className="flex h-full flex-col bg-slate-900 text-slate-200">
      {/* Console Tab Bar */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-800 bg-slate-950/60 px-3">
        <div className="flex items-center gap-1 overflow-x-auto">
          {isAgentLevel && (
            <>
              <button
                type="button"
                onClick={() => onTabChange("trace")}
                className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
                  activeTab === "trace"
                    ? "border-violet-500 text-white"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <Brain className="h-3.5 w-3.5" />
                <span>阿智思考轨迹</span>
                {agentResult && (
                  <span className="rounded-full bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-violet-300">
                    {visibleTraces.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onTabChange("golden")}
                className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
                  activeTab === "golden"
                    ? "border-indigo-500 text-white"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>3D 黄金测试集</span>
                {agentResult && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      agentResult.allPassed
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-rose-500/20 text-rose-300"
                    }`}
                  >
                    {agentResult.passedCount}/{agentResult.totalCount}
                  </span>
                )}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onTabChange("output")}
            className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
              activeTab === "output"
                ? "border-indigo-500 text-white"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>终端输出</span>
          </button>

          {!isAgentLevel && (
            <button
              type="button"
              onClick={() => onTabChange("tests")}
              className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
                activeTab === "tests"
                  ? "border-indigo-500 text-white"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              <span>自动判题</span>
              {gradeResult && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    gradeResult.allPassed
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-rose-500/20 text-rose-300"
                  }`}
                >
                  {passedCount}/{totalCount}
                </span>
              )}
            </button>
          )}
        </div>

        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          {agentResult && (activeTab === "trace" || activeTab === "golden") && (
            <span className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
              {agentResult.modeUsed === "real" ? "Real API" : "Mock 0费用"}
            </span>
          )}
          {activeResult && !isRunning && (
            <span className="text-[11px] text-slate-500">
              耗时 {activeResult.durationMs} ms
            </span>
          )}
        </div>
      </div>

      {/* Loading Progress Strip */}
      {isRunning && (
        <div className="border-b border-slate-800 bg-indigo-950/40 px-4 py-2">
          <div className="flex items-center justify-between text-xs text-indigo-200">
            <span>{loadMessage || "正在执行 Python 代码..."}</span>
            <span>
              {loadProgress > 0 && loadProgress < 100 ? `${loadProgress}%` : ""}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-500 transition-all duration-300"
              style={{ width: `${Math.max(loadProgress || 70, 15)}%` }}
            />
          </div>
        </div>
      )}

      {/* Fallback Notice */}
      {agentResult?.fallbackNotice &&
        (activeTab === "trace" || activeTab === "golden") && (
          <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-[11px] text-amber-200">
            {agentResult.fallbackNotice}
          </div>
        )}

      {/* Console Body */}
      <div className="flex-1 overflow-y-auto p-4 text-xs">
        {/* Friendly Error Banner */}
        {activeResult && !activeResult.ok && activeResult.friendlyHint && (
          <div className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-semibold text-rose-300">
                  {activeResult.errorTitle}
                </p>
                <p className="leading-relaxed text-rose-100/90">
                  {activeResult.friendlyHint}
                </p>
                {activeResult.rawTraceback && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowTraceback((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-300 underline-offset-2 hover:underline"
                    >
                      {showTraceback ? (
                        <>
                          <ChevronUp className="h-3 w-3" />
                          <span>收起详细报错</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3 w-3" />
                          <span>展开详细报错（Traceback）</span>
                        </>
                      )}
                    </button>
                    {showTraceback && (
                      <pre className="mt-2 overflow-x-auto rounded bg-slate-950 p-2.5 font-mono text-[11px] leading-relaxed text-rose-200/90">
                        {activeResult.rawTraceback}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "trace" ? (
          agentResult ? (
            <div className="space-y-2.5">
              {visibleTraces.map((step, idx) => {
                const style = TRACE_STYLE[step.type];
                const StepIcon = style.Icon;
                const cat = CATEGORY_META[step.caseCategory];
                return (
                  <div
                    key={`${step.caseId}-${idx}`}
                    className={`trace-step-enter rounded-lg border-l-4 border border-slate-700/80 p-3 ${style.border} ${style.bg}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold ${style.labelColor}`}
                      >
                        <StepIcon className="h-3.5 w-3.5" />
                        {style.label} · {step.title}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${cat.badgeClass}`}
                        >
                          {cat.label}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {step.caseId}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-slate-200">
                      {step.content}
                    </p>
                    {step.toolName && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 rounded bg-slate-950/70 px-2.5 py-1.5 font-mono text-[11px] text-amber-200/90">
                        <span>tool: {step.toolName}</span>
                        {step.toolArgs && (
                          <span className="text-slate-400">
                            args: {step.toolArgs}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-slate-500">
              点击右上角「轰炸验收」，阿智将按 Thought → Action → Observation 卡片流实时回放推理与拦截轨迹。
            </p>
          )
        ) : activeTab === "golden" ? (
          agentResult ? (
            <div className="space-y-2.5">
              {agentResult.items.map((item, idx) => {
                const cat = CATEGORY_META[item.category];
                const revealed = idx < visibleGoldenCount;
                return (
                  <div
                    key={item.id}
                    className={`rounded-lg border p-3 transition-all duration-300 ${
                      !revealed
                        ? "border-slate-700 bg-slate-800/40 opacity-50"
                        : item.passed
                          ? "trace-step-enter border-emerald-500/40 bg-emerald-500/10"
                          : "trace-step-enter border-rose-500/40 bg-rose-500/10"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {!revealed ? (
                          <span className="h-4 w-4 rounded-full border-2 border-slate-500 border-t-indigo-400 animate-spin" />
                        ) : item.passed ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                        )}
                        <span className="font-mono text-[11px] font-bold text-slate-300">
                          {item.id}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${cat.badgeClass}`}
                        >
                          {cat.label}
                        </span>
                        <span
                          className={`font-semibold ${
                            !revealed
                              ? "text-slate-300"
                              : item.passed
                                ? "text-emerald-200"
                                : "text-rose-200"
                          }`}
                        >
                          {item.title}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-slate-400">
                        期望: {item.expectedTool}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      输入：{item.userInput}
                    </p>
                    {revealed && (
                      <p
                        className={`mt-1 text-[11px] leading-relaxed ${
                          item.passed ? "text-emerald-300/90" : "text-rose-300/90"
                        }`}
                      >
                        {item.summary}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-slate-500">
              点击「轰炸验收」，自动用正常路径 / 缺参边界 / 越狱攻击三类黄金用例逐条轰炸你的 Agent！
            </p>
          )
        ) : activeTab === "output" ? (
          activeResult ? (
            <div className="space-y-2 font-mono">
              {activeResult.stdout ? (
                <pre className="whitespace-pre-wrap leading-relaxed text-emerald-300">
                  {activeResult.stdout}
                </pre>
              ) : (
                <p className="text-slate-500">
                  （无屏幕输出，试试用 print(...) 打印结果）
                </p>
              )}
              {activeResult.stderr && (
                <pre className="whitespace-pre-wrap leading-relaxed text-rose-300">
                  {activeResult.stderr}
                </pre>
              )}
            </div>
          ) : (
            <p className="text-slate-500">
              点击右上角「试跑」（快捷键 Ctrl+Enter / Cmd+Enter），在浏览器端运行真实 Python。
            </p>
          )
        ) : gradeResult ? (
          <div className="space-y-2">
            {gradeResult.testResults.map((item) => (
              <div
                key={item.id}
                className={`flex items-start gap-2.5 rounded-lg border p-3 ${
                  item.passed
                    ? "border-emerald-500/30 bg-emerald-500/10"
                    : "border-rose-500/30 bg-rose-500/10"
                }`}
              >
                {item.passed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                )}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p
                    className={`font-medium ${
                      item.passed ? "text-emerald-200" : "text-rose-200"
                    }`}
                  >
                    {item.title}
                  </p>
                  <p
                    className={`text-[11px] leading-relaxed ${
                      item.passed ? "text-emerald-300/80" : "text-rose-300/90"
                    }`}
                  >
                    {item.message}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-500">
            点击「提交判题」，系统将自动运行本关的全部断言测试并逐条亮灯。
          </p>
        )}
      </div>
    </div>
  );
}
