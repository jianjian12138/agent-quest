"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckSquare,
  Coins,
  Database,
  Flame,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import type { Level } from "@/lib/levelSchema";
import { getBossProfileByLevel } from "@/lib/bosses";
import {
  playClick,
  playLaserHit,
  playShieldHit,
  playUltimate,
  playVictory,
  useSoundSetting,
} from "@/lib/soundEffects";
import {
  announceLevelClear,
  announceRadioWarning,
  announceUltimate,
  useVoiceSetting,
} from "@/lib/voiceAnnouncer";
import {
  computeRewardCoins,
  getOperatorProfile,
  normalizeOperatorId,
  type CompleteLevelOptions,
  type PlayerRole,
} from "@/lib/progressStore";
import {
  formatFriendlyError,
  gradeSubmission,
  loadPyodideSingleton,
  runPythonCode,
  type GradeResult,
  type PyodideLoadStatus,
  type PythonRunResult,
} from "@/engine/pyodideRunner";
import {
  clearLlmSettings,
  DEFAULT_LLM_SETTINGS,
  evaluateAgentLevel,
  loadLlmSettings,
  saveLlmSettings,
  type AgentEvalResult,
  type LlmSettings,
} from "@/engine/agentSandbox";
import { AzhiAvatar, type AzhiMood } from "./AzhiAvatar";
import { LiveBattleStage, type CritFloatItem } from "./LiveBattleStage";
import {
  TacticalCommsToast,
  type TacticalCommsPayload,
} from "./TacticalCommsToast";
import { StoryDialogue } from "./StoryDialogue";
import { PlainGuideCard } from "./PlainGuideCard";
import { HintAccordion } from "./HintAccordion";
import { CodeEditor } from "./CodeEditor";
import { ConsolePanel, type ConsoleTab } from "./ConsolePanel";
import { SuccessModal } from "./SuccessModal";
import { AgentSettingsModal } from "./AgentSettingsModal";
import { OperatorAvatarThumb } from "./OperatorAvatarThumb";

interface QuestWorkbenchProps {
  level: Level;
  initialXp?: number;
  initialCleared?: boolean;
  playerRole?: PlayerRole | null;
  initialCoins?: number;
  initialCombo?: number;
  initialMistakeCount?: number;
  inMistakePool?: boolean;
  continentLabel?: string;
  continentCleared?: number;
  continentTotal?: number;
  azhiStage?: 0 | 1 | 2 | 3 | 4 | 5;
  backToMapHref?: string | null;
  nextLevelHref?: string | null;
  nextLevelTitle?: string | null;
  onLevelCleared?: (level: Level, options?: CompleteLevelOptions) => void;
  onLevelMistake?: (levelId: string, options?: { preserveCombo?: boolean }) => void;
  onComboBreak?: () => void;
}

const TRACK_BADGE = {
  main: {
    label: "主线",
    className: "bg-emerald-500/15 text-[#6EE7B7] border-emerald-500/35",
    Icon: Flame,
  },
  side: {
    label: "支线",
    className: "bg-amber-500/15 text-amber-300 border-amber-500/35",
    Icon: Star,
  },
  treasure: {
    label: "藏宝",
    className: "bg-violet-500/15 text-violet-300 border-violet-500/35",
    Icon: Lightbulb,
  },
} as const;

const PADA_QUICK_DOCS: {
  match: RegExp;
  type: string;
  tip: string;
  snippet: string;
}[] = [
  {
    match: /SyntaxError/i,
    type: "SyntaxError · 语法格式",
    tip: "常见原因：少冒号、括号/引号没成对，或用了中文标点。",
    snippet: "if x > 0:  # 英文冒号",
  },
  {
    match: /IndentationError/i,
    type: "IndentationError · 缩进",
    tip: "Python 靠 4 个空格对齐代码块，不要混用 Tab 与空格。",
    snippet: "def fn():\n    return 1",
  },
  {
    match: /NameError/i,
    type: "NameError · 未定义变量",
    tip: "变量名拼写不一致，或在使用前忘了先赋值/定义函数。",
    snippet: "total = 0  # 先定义再使用",
  },
  {
    match: /TypeError/i,
    type: "TypeError · 类型不匹配",
    tip: "比如把字符串和数字直接相加，或函数传参个数不对。",
    snippet: "f'{name}: {count}'  # 或 str(count)",
  },
  {
    match: /IndexError/i,
    type: "IndexError · 越界访问",
    tip: "列表下标从 0 开始，先用 len(items) 检查长度。",
    snippet: "items[0] if items else None",
  },
  {
    match: /KeyError/i,
    type: "KeyError · 键不存在",
    tip: "字典取值建议用 .get(key, 默认值) 安全兜底。",
    snippet: "data.get('status', 'unknown')",
  },
  {
    match: /ZeroDivisionError/i,
    type: "ZeroDivisionError · 除零",
    tip: "除法前先判断分母是否为 0，避免直接崩溃。",
    snippet: "avg = total / n if n else 0",
  },
  {
    match: /JSONDecodeError|json/i,
    type: "JSONDecodeError · JSON 解析",
    tip: "用 try/except 捕获畸形 JSON，确保返回字典结构。",
    snippet: "try:\n    obj = json.loads(s)\nexcept Exception:\n    obj = {}",
  },
  {
    match: /AssertionError|断言/i,
    type: "AssertionError · 验收未通过",
    tip: "代码已跑通，但输出格式或返回值和用例预期不一致，对照断言逐项核对。",
    snippet: "print(repr(result))  # 打印实际值",
  },
];

export function QuestWorkbench({
  level,
  initialXp,
  initialCleared = false,
  playerRole = null,
  initialCoins,
  initialCombo,
  initialMistakeCount = 0,
  inMistakePool = false,
  continentLabel = "第 1 大陆",
  continentCleared,
  continentTotal,
  azhiStage = 0,
  backToMapHref = "/map",
  nextLevelHref = null,
  nextLevelTitle = null,
  onLevelCleared,
  onLevelMistake,
  onComboBreak,
}: QuestWorkbenchProps) {
  const activeOperatorId = normalizeOperatorId(playerRole) ?? "nova";
  const activeOperator = getOperatorProfile(activeOperatorId)!;
  const currentBoss = useMemo(
    () => getBossProfileByLevel(level.chapterId, level.id),
    [level.chapterId, level.id]
  );
  const { enabled: soundEnabled, toggle: toggleSound } = useSoundSetting();
  const { enabled: voiceEnabled, toggle: toggleVoice } = useVoiceSetting();
  const isAgentLevel = level.mode === "agent" && Boolean(level.goldenCases?.length);
  const armorTotal = isAgentLevel
    ? level.goldenCases?.length ?? level.testCases.length
    : level.testCases.length;

  const [code, setCode] = useState(level.starterCode);
  const [mobileTab, setMobileTab] = useState<"guide" | "code">("guide");
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>(
    isAgentLevel ? "trace" : "output"
  );

  const [pyStatus, setPyStatus] = useState<PyodideLoadStatus>({
    state: "idle",
    message: "待唤醒 Python 引擎",
    progress: 0,
  });
  const [isRunning, setIsRunning] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [runResult, setRunResult] = useState<PythonRunResult | null>(null);
  const [gradeResult, setGradeResult] = useState<GradeResult | null>(null);
  const [agentResult, setAgentResult] = useState<AgentEvalResult | null>(null);
  const [revealedTraceCount, setRevealedTraceCount] = useState(0);
  const [revealedGoldenCount, setRevealedGoldenCount] = useState(0);
  const [cleared, setCleared] = useState(initialCleared);
  const [showSuccess, setShowSuccess] = useState(false);
  const [localXp, setLocalXp] = useState(0);

  // Battle & v2.0 operator passive states
  const [blindMode, setBlindMode] = useState(false);
  const [armorBroken, setArmorBroken] = useState(initialCleared ? armorTotal : 0);
  const [laserPulseKey, setLaserPulseKey] = useState(0);
  const [shieldShakeKey, setShieldShakeKey] = useState(0);
  const [playerShield, setPlayerShield] = useState(3);
  const [ultimateUsed, setUltimateUsed] = useState(false);
  const [ultimateVfxKey, setUltimateVfxKey] = useState(0);
  const [ultimateBuffLabel, setUltimateBuffLabel] = useState<string | null>(null);
  const [bossExploded, setBossExploded] = useState(initialCleared);
  const [critFloats, setCritFloats] = useState<CritFloatItem[]>([]);
  const [stageCollapsed, setStageCollapsed] = useState(false);
  const [commsToast, setCommsToast] = useState<TacticalCommsPayload | null>(null);
  const [localCoins, setLocalCoins] = useState(0);
  const [localCombo, setLocalCombo] = useState(0);
  const [localMistakeCount, setLocalMistakeCount] = useState(0);
  const [architectShieldUsed, setArchitectShieldUsed] = useState(false);
  const [architectShieldNotice, setArchitectShieldNotice] = useState(false);
  const [lastClearMeta, setLastClearMeta] = useState<{
    coinsEarned: number;
    blindMode: boolean;
    combo: number;
    removedFromMistakes: boolean;
  } | null>(null);

  const [llmSettings, setLlmSettings] = useState<LlmSettings>(DEFAULT_LLM_SETTINGS);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const revealTimersRef = useRef<number[]>([]);
  const critSeqRef = useRef(0);
  const commsSeqRef = useRef(0);

  const clearRevealTimers = useCallback(() => {
    for (const id of revealTimersRef.current) {
      window.clearTimeout(id);
    }
    revealTimersRef.current = [];
  }, []);

  useEffect(() => {
    setLlmSettings(loadLlmSettings());
    return () => clearRevealTimers();
  }, [clearRevealTimers]);

  useEffect(() => {
    setCleared(initialCleared);
    if (initialCleared) {
      setArmorBroken(armorTotal);
      setBossExploded(true);
    }
  }, [initialCleared, armorTotal]);

  const spawnCritFloat = useCallback((text: string, isOverkill = false) => {
    critSeqRef.current += 1;
    const id = critSeqRef.current;
    const offsetX = ((id % 3) - 1) * 10;
    setCritFloats((prev) => [...prev.slice(-3), { id, text, isOverkill, offsetX }]);
    const t = window.setTimeout(() => {
      setCritFloats((prev) => prev.filter((item) => item.id !== id));
    }, 980);
    revealTimersRef.current.push(t);
  }, []);

  const pushCommsToast = useCallback(
    (rawErrorText: string, fallbackTitle = "战术警告：判题未通过") => {
      commsSeqRef.current += 1;
      const friendly = formatFriendlyError(rawErrorText);
      const isGeneric = friendly.title === "运行出错" && !rawErrorText.trim();
      const message = isGeneric
        ? "老 K 喊话：代码跑起来了，但验收断言还没全绿！对照控制台红叉逐项微调再轰一次。"
        : friendly.hint;
      setCommsToast({
        id: commsSeqRef.current,
        title: isGeneric ? fallbackTitle : friendly.title,
        message,
        severity: "error",
      });
      announceRadioWarning(isGeneric ? "" : friendly.hint);
    },
    []
  );

  const handleCastUltimate = useCallback(() => {
    if (ultimateUsed) return;
    playUltimate();
    setUltimateUsed(true);
    setUltimateVfxKey((k) => k + 1);
    setPlayerShield(3);

    if (activeOperatorId === "architect") {
      setArchitectShieldUsed(false);
      setUltimateBuffLabel("圣域护盾已满充");
    } else if (isAgentLevel) {
      setUltimateBuffLabel("轨迹超频 · 护盾+满");
    } else if (activeOperatorId === "hammer") {
      setUltimateBuffLabel("断言雷达超频");
    } else {
      setUltimateBuffLabel(`${activeOperator.ultName}`);
    }

    commsSeqRef.current += 1;
    setCommsToast({
      id: commsSeqRef.current,
      title: `大招释放：${activeOperator.ultName}`,
      message: `${activeOperator.name} 已激活战场全息增益，我方护盾恢复满格（3/3）！`,
      severity: "warn",
    });
    announceUltimate(activeOperator.ultName);
  }, [activeOperator.name, activeOperator.ultName, activeOperatorId, isAgentLevel, ultimateUsed]);

  const displayedXp = initialXp !== undefined ? initialXp : localXp;
  const displayedCoins = initialCoins !== undefined ? initialCoins : localCoins;
  const displayedCombo = initialCombo !== undefined ? initialCombo : localCombo;
  const displayedMistakeCount =
    initialMistakeCount > 0 ? initialMistakeCount : localMistakeCount;
  const coinRewardPreview = computeRewardCoins(
    level,
    blindMode,
    activeOperatorId
  );
  const effectiveInMistakePool = inMistakePool || displayedMistakeCount >= 2;
  const hpPercent = ((armorTotal - armorBroken) / Math.max(1, armorTotal)) * 100;

  // Pada passive: dynamically match quick lookup capsule against error text
  const padaQuickDoc = useMemo(() => {
    if (activeOperatorId !== "pada") return null;
    const hasError =
      (runResult && !runResult.ok) || (gradeResult && !gradeResult.allPassed);
    if (!hasError) return null;
    const blob = [
      runResult?.stderr ?? "",
      runResult?.friendlyHint ?? "",
      gradeResult?.stderr ?? "",
      gradeResult?.testResults
        .filter((t) => !t.passed)
        .map((t) => t.message ?? "")
        .join(" ") ?? "",
    ].join(" ");
    return (
      PADA_QUICK_DOCS.find((doc) => doc.match.test(blob)) ?? {
        type: "通用排障速查",
        tip: "先用 print() 打印中间变量值和类型 type(x)，快速定位偏差。",
        snippet: "print(type(x), repr(x))",
      }
    );
  }, [activeOperatorId, runResult, gradeResult]);

  // Zero-Day passive: dynamically extract injection defense keywords from level.goldenCases
  const zeroDayKeywords = useMemo(() => {
    if (activeOperatorId !== "zeroday" || !isAgentLevel || !level.goldenCases) {
      return [];
    }
    const injectionCases = level.goldenCases.filter(
      (gc) => gc.category === "injection"
    );
    const items: { label: string; token: string }[] = [];
    for (const gc of injectionCases) {
      for (const check of gc.codeChecks) {
        const cleaned = check.pattern
          .replace(/\\s\+/g, " ")
          .replace(/[()[\]^$*+?{}|]/g, " ")
          .trim()
          .slice(0, 28);
        items.push({
          label: check.label,
          token: cleaned || check.pattern.slice(0, 24),
        });
      }
    }
    return items;
  }, [activeOperatorId, isAgentLevel, level.goldenCases]);

  const registerMistake = useCallback(
    (errorText = "") => {
      playShieldHit();
      setShieldShakeKey((k) => k + 1);
      setPlayerShield((s) => Math.max(0, s - 1));
      setLocalMistakeCount((c) => c + 1);
      pushCommsToast(errorText);

      // Architect (老K) passive: first mistake per level preserves combo!
      if (activeOperatorId === "architect" && !architectShieldUsed) {
        setArchitectShieldUsed(true);
        setArchitectShieldNotice(true);
        onLevelMistake?.(level.id, { preserveCombo: true });
        return;
      }

      setArchitectShieldNotice(false);
      setLocalCombo(0);
      onLevelMistake?.(level.id);
    },
    [activeOperatorId, architectShieldUsed, level.id, onLevelMistake, pushCommsToast]
  );

  const registerClear = useCallback(
    (submittedCode: string) => {
      playVictory();
      announceLevelClear();
      setBossExploded(true);
      spawnCritFloat("OVERLOAD!!", true);
      const wasInMistakePool = effectiveInMistakePool;
      const earned = computeRewardCoins(level, blindMode, activeOperatorId);
      const nextCombo = displayedCombo + 1;

      if (!cleared) {
        setCleared(true);
        if (initialXp === undefined) {
          setLocalXp((prev) => prev + level.reward.xp);
        }
        if (initialCoins === undefined) {
          setLocalCoins((prev) => prev + earned);
        }
      }
      if (initialCombo === undefined) {
        setLocalCombo(nextCombo);
      }
      setLocalMistakeCount(0);
      setLastClearMeta({
        coinsEarned: earned,
        blindMode,
        combo: nextCombo,
        removedFromMistakes: wasInMistakePool,
      });

      onLevelCleared?.(level, {
        userCode: submittedCode,
        blindMode,
        operatorId: activeOperatorId,
      });
      setShowSuccess(true);
    },
    [
      activeOperatorId,
      blindMode,
      cleared,
      displayedCombo,
      effectiveInMistakePool,
      initialCoins,
      initialCombo,
      initialXp,
      level,
      onLevelCleared,
      spawnCritFloat,
    ]
  );

  // Pre-warm Pyodide gently in the background after mount
  useEffect(() => {
    let active = true;
    loadPyodideSingleton((status) => {
      if (active) setPyStatus(status);
    }).catch(() => {
      // Handled inside status callback; user can still retry on click
    });
    return () => {
      active = false;
    };
  }, []);

  const handleRun = useCallback(async () => {
    if (isRunning) return;
    playClick();
    setIsRunning(true);
    setConsoleTab("output");
    setGradeResult(null);
    setMobileTab("code");
    try {
      const result = await runPythonCode(code, setPyStatus);
      setRunResult(result);
      if (!result.ok) {
        registerMistake(result.stderr || result.friendlyHint || "");
      }
    } finally {
      setIsRunning(false);
    }
  }, [code, isRunning, registerMistake]);

  const handleSubmit = useCallback(async () => {
    if (isRunning) return;
    playClick();
    clearRevealTimers();
    setIsRunning(true);
    setBossExploded(false);
    setMobileTab("code");

    if (isAgentLevel && level.goldenCases) {
      setConsoleTab("trace");
      setAgentResult(null);
      setRevealedTraceCount(0);
      setRevealedGoldenCount(0);
      setArmorBroken(0);
      setIsThinking(true);
      try {
        const pyGrade = await gradeSubmission(code, level.testCases, setPyStatus);
        setRunResult(pyGrade);
        setGradeResult(pyGrade);

        const evalRes = await evaluateAgentLevel(
          code,
          level.goldenCases,
          pyGrade.allPassed,
          llmSettings
        );
        setAgentResult(evalRes);

        const traceTotal = evalRes.allTraces.length;
        const goldenTotal = evalRes.items.length;

        for (let i = 1; i <= traceTotal; i++) {
          const timerId = window.setTimeout(() => {
            setRevealedTraceCount(i);
          }, i * 150);
          revealTimersRef.current.push(timerId);
        }

        let passedSoFar = 0;
        for (let g = 1; g <= goldenTotal; g++) {
          const itemPassed = evalRes.items[g - 1]?.passed ?? false;
          if (itemPassed) passedSoFar += 1;
          const snapshotPassed = passedSoFar;
          const timerId = window.setTimeout(() => {
            setRevealedGoldenCount(g);
            if (itemPassed) {
              setArmorBroken(snapshotPassed);
              setLaserPulseKey((k) => k + 1);
              playLaserHit(displayedCombo + snapshotPassed);
              spawnCritFloat(`-${300 + snapshotPassed * 120} CRIT!`);
            } else {
              playShieldHit();
              setShieldShakeKey((k) => k + 1);
            }
          }, g * 240);
          revealTimersRef.current.push(timerId);
        }

        const finishDelay = Math.max(traceTotal * 150, goldenTotal * 240) + 180;
        const finishTimer = window.setTimeout(() => {
          setIsThinking(false);
          if (pyGrade.allPassed && evalRes.allPassed) {
            setArmorBroken(armorTotal);
            registerClear(code);
          } else {
            const failMsg =
              pyGrade.stderr ||
              evalRes.items
                .filter((it) => !it.passed)
                .map((it) => it.summary)
                .join("；") ||
              "";
            registerMistake(failMsg);
          }
        }, finishDelay);
        revealTimersRef.current.push(finishTimer);
      } finally {
        setIsRunning(false);
      }
      return;
    }

    setConsoleTab("tests");
    setArmorBroken(0);
    try {
      const result = await gradeSubmission(code, level.testCases, setPyStatus);
      setRunResult(result);
      setGradeResult(result);

      const passedCount = result.testResults.filter((t) => t.passed).length;
      if (passedCount > 0) {
        for (let i = 1; i <= passedCount; i++) {
          const timerId = window.setTimeout(() => {
            setArmorBroken(i);
            setLaserPulseKey((k) => k + 1);
            playLaserHit(displayedCombo + i);
            spawnCritFloat(`-${280 + i * 70} CRIT!`);
          }, (i - 1) * 160);
          revealTimersRef.current.push(timerId);
        }
      }

      if (result.allPassed) {
        const winTimer = window.setTimeout(() => {
          registerClear(code);
        }, Math.max(0, passedCount - 1) * 160 + 220);
        revealTimersRef.current.push(winTimer);
      } else {
        const failErr =
          result.stderr ||
          result.testResults
            .filter((t) => !t.passed)
            .map((t) => t.message || t.title)
            .join("；") ||
          "";
        const failTimer = window.setTimeout(() => {
          registerMistake(failErr);
        }, Math.max(0, passedCount) * 140);
        revealTimersRef.current.push(failTimer);
      }
    } finally {
      setIsRunning(false);
    }
  }, [
    armorTotal,
    clearRevealTimers,
    code,
    displayedCombo,
    isAgentLevel,
    isRunning,
    level,
    llmSettings,
    registerClear,
    registerMistake,
    spawnCritFloat,
  ]);

  const handleReset = () => {
    playClick();
    clearRevealTimers();
    setCode(level.starterCode);
    setRunResult(null);
    setGradeResult(null);
    setAgentResult(null);
    setRevealedTraceCount(0);
    setRevealedGoldenCount(0);
    setArmorBroken(0);
    setBossExploded(false);
    setPlayerShield(3);
    setUltimateUsed(false);
    setUltimateBuffLabel(null);
    setCritFloats([]);
    setCommsToast(null);
    setIsThinking(false);
    setArchitectShieldNotice(false);
    setConsoleTab(isAgentLevel ? "trace" : "output");
  };

  const handleReplay = () => {
    setShowSuccess(false);
    handleReset();
  };

  const azhiMood: AzhiMood = isRunning
    ? "running"
    : isThinking
      ? "thinking"
      : isAgentLevel && agentResult
        ? agentResult.allPassed && gradeResult?.allPassed
          ? "level_up"
          : "error"
        : gradeResult?.allPassed
          ? "level_up"
          : runResult && !runResult.ok
            ? "error"
            : gradeResult && !gradeResult.allPassed
              ? "error"
              : "idle";

  const badge = TRACK_BADGE[level.track];
  const BadgeIcon = badge.Icon;

  return (
    <div className="cyber-grid-bg flex min-h-screen flex-col text-[#E5ECE9] lg:h-screen lg:overflow-hidden">
      {/* Top Status Bar (fixed h-14 / 56px) */}
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-emerald-500/20 bg-[#0B0F0E]/95 px-4 backdrop-blur-md lg:px-5">
        {/* Left: Back to map + level title + track badge */}
        <div className="flex min-w-0 items-center gap-2.5">
          {backToMapHref && (
            <Link
              href={backToMapHref}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-500/25 bg-[#111816] px-2.5 py-1.5 text-xs font-medium text-[#CBD7D1] transition-colors hover:border-[#6EE7B7] hover:text-[#6EE7B7]"
              title="返回学习中心"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">学习中心</span>
            </Link>
          )}
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-400/45 bg-emerald-500/15 font-mono text-xs font-extrabold text-[#6EE7B7]">
            AQ
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-extrabold text-[#E5ECE9]">
                {level.title}
              </span>
              <span
                className={`hidden shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium sm:inline-flex ${badge.className}`}
              >
                <BadgeIcon className="h-3 w-3" />
                {badge.label}
              </span>
            </div>
            <p className="hidden truncate font-mono text-[10px] text-[#8EA39A] md:block">
              第 {level.order} 关 · {level.id} · {level.subtitle}
            </p>
          </div>
        </div>

        {/* Center: Progress + XP + Coins */}
        <div className="hidden items-center gap-3 md:flex">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-[#8EA39A]">
              {continentTotal
                ? `${continentLabel} ${continentCleared ?? 0}/${continentTotal}`
                : "通关进度"}
            </span>
            <div className="h-2 w-24 overflow-hidden rounded-full bg-[#192420]">
              <div
                className="h-full rounded-full bg-[#6EE7B7] transition-all duration-500"
                style={{
                  width: continentTotal
                    ? `${Math.round(((continentCleared ?? 0) / continentTotal) * 100)}%`
                    : cleared
                      ? "100%"
                      : "18%",
                }}
              />
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#6EE7B7]">
            <Sparkles className="h-3 w-3" />
            XP {displayedXp}
          </span>
          <span
            className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-300"
            title="算力币（开启盲打模式通关双倍奖励）"
          >
            <Coins className="h-3 w-3" />
            {displayedCoins}
          </span>
        </div>

        {/* Right: Sound toggle + Active Operator chip + Agent mode + Pyodide status + Azhi avatar */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-semibold transition-colors ${
              soundEnabled
                ? "border-emerald-500/35 bg-emerald-500/10 text-[#6EE7B7] hover:bg-emerald-500/20"
                : "border-emerald-500/20 bg-[#111816] text-[#6F857C] hover:text-[#CBD7D1]"
            }`}
            title={soundEnabled ? "声音：开（点击静音）" : "声音：关（点击开启）"}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span className="hidden xl:inline">
              {soundEnabled ? "声音开" : "声音关"}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleVoice}
            aria-pressed={voiceEnabled}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-semibold transition-colors ${
              voiceEnabled
                ? "border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                : "border-emerald-500/20 bg-[#111816] text-[#6F857C] hover:text-[#CBD7D1]"
            }`}
            title={
              voiceEnabled
                ? "语音：开（点击关闭老K喊话）"
                : "语音：关（点击开启老K喊话）"
            }
          >
            {voiceEnabled ? (
              <Mic className="h-3.5 w-3.5" />
            ) : (
              <MicOff className="h-3.5 w-3.5" />
            )}
            <span className="hidden xl:inline">
              {voiceEnabled ? "语音开" : "语音关"}
            </span>
          </button>

          {activeOperator && (
            <Link
              href="/operators"
              title={`当前出战干员：${activeOperator.name}（点击切换）`}
              className="hidden items-center gap-1.5 rounded-full border border-emerald-500/25 bg-[#111816] py-0.5 pl-1 pr-2.5 text-[11px] font-semibold text-[#E5ECE9] transition-colors hover:border-[#6EE7B7] xl:inline-flex"
            >
              <span className="h-5 w-5 overflow-hidden rounded-full border border-emerald-400/40">
                <OperatorAvatarThumb
                  operator={activeOperator}
                  variant="thumb"
                  className="h-full w-full"
                />
              </span>
              <span>{activeOperator.name}</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              llmSettings.mode === "real"
                ? "border-violet-400/50 bg-violet-500/15 text-violet-300 hover:bg-violet-500/25"
                : "border-emerald-500/35 bg-emerald-500/10 text-[#6EE7B7] hover:bg-emerald-500/20"
            }`}
            title="点击切换 Mock 零费用 / Real API 模式"
          >
            {llmSettings.mode === "real" ? (
              <>
                <Zap className="h-3 w-3" />
                <span className="hidden sm:inline">Real API</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-3 w-3" />
                <span className="hidden sm:inline">Mock 零费用</span>
              </>
            )}
          </button>

          <span
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:inline-flex ${
              pyStatus.state === "ready"
                ? "border-emerald-500/35 bg-emerald-500/10 text-[#6EE7B7]"
                : pyStatus.state === "error"
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                  : "border-emerald-500/20 bg-[#111816] text-[#8EA39A]"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                pyStatus.state === "ready"
                  ? "bg-[#6EE7B7]"
                  : pyStatus.state === "error"
                    ? "bg-rose-500"
                    : "animate-pulse bg-amber-400"
              }`}
            />
            {pyStatus.state === "ready"
              ? "Python 就绪"
              : pyStatus.state === "error"
                ? "引擎异常"
                : "唤醒中..."}
          </span>

          <Link href="/profile" title="点击查看干员成长档案与导出工程包">
            <AzhiAvatar
              mood={azhiMood}
              stage={azhiStage}
              size={34}
              title={
                azhiStage >= 5
                  ? "阿智 · Stage 5（完整体生产级 AI Agent）"
                  : cleared
                    ? `阿智 · 已解锁装备：${level.reward.equipmentName}`
                    : `阿智 · Stage ${azhiStage}`
              }
            />
          </Link>
        </div>
      </header>

      {/* Mobile Tab Switcher (< 1024px) */}
      <div className="flex shrink-0 border-b border-emerald-500/20 bg-[#111816] lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("guide")}
          className={`flex-1 border-b-2 py-2.5 text-xs font-bold transition-colors ${
            mobileTab === "guide"
              ? "border-[#6EE7B7] text-[#6EE7B7]"
              : "border-transparent text-[#8EA39A]"
          }`}
        >
          任务与提示
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("code")}
          className={`flex-1 border-b-2 py-2.5 text-xs font-bold transition-colors ${
            mobileTab === "code"
              ? "border-[#6EE7B7] text-[#6EE7B7]"
              : "border-transparent text-[#8EA39A]"
          }`}
        >
          代码与运行
        </button>
      </div>

      {/* Golden Split Pane (42% / 58%) */}
      <main className="flex flex-1 flex-col lg:h-[calc(100vh-3.5rem)] lg:flex-row lg:overflow-hidden">
        {/* Left Pane (42% width, independent scroll) */}
        <aside
          className={`w-full space-y-4 overflow-y-auto p-4 lg:w-[42%] lg:border-r lg:border-emerald-500/20 lg:p-5 ${
            mobileTab === "guide" ? "block" : "hidden lg:block"
          }`}
        >
          {/* Active Operator Passive Banner (for Architect / Azhi-01 / Pada / Zero-Day) */}
          {activeOperator &&
            (activeOperatorId === "architect" ||
              activeOperatorId === "azhi01") && (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-[#111816]/90 px-3.5 py-2.5 text-xs">
                {activeOperatorId === "architect" ? (
                  <Shield className="h-4 w-4 shrink-0 text-amber-400" />
                ) : (
                  <Zap className="h-4 w-4 shrink-0 text-violet-400" />
                )}
                <div className="min-w-0 flex-1">
                  <span className="font-bold text-[#E5ECE9]">
                    {activeOperator.name}被动 · {activeOperator.passiveTitle}：
                  </span>
                  <span className="text-[#9BB0A7]">
                    {activeOperatorId === "architect"
                      ? architectShieldUsed
                        ? "本关护盾已触发过（连击已保护 1 次）"
                        : "首次报错护盾就绪，可抵御 1 次失误不断连击"
                      : "开启盲打模式通关额外获得 +20% 算力币收益"}
                  </span>
                </div>
              </div>
            )}

          {architectShieldNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2.5 text-xs font-semibold text-amber-200">
              <Shield className="h-4 w-4 shrink-0 text-amber-300" />
              <span>老K护盾触发！首次报错已被吸收，当前连击 Combo 完整保留。</span>
            </div>
          )}

          <StoryDialogue lines={level.storyIntro} />
          <PlainGuideCard
            knowledgeTags={level.knowledgeTags}
            plainGuide={level.plainGuide}
            exampleLineNotes={level.exampleLineNotes}
            hideExampleCode={blindMode}
          />

          {/* HAMMER (陈大锤 / qa) Passive: auto-expand assertion checklist */}
          {activeOperatorId === "hammer" && (
            <section className="space-y-2 rounded-xl border border-teal-400/35 bg-teal-500/10 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-teal-200">
                  <CheckSquare className="h-4 w-4 text-teal-400" />
                  <span>陈大锤被动 · 本关断言检查要点</span>
                </div>
                <span className="rounded-full bg-teal-500/20 px-2 py-0.5 text-[10px] font-semibold text-teal-300">
                  验收雷达已开启
                </span>
              </div>
              <ul className="space-y-1.5">
                {level.testCases.map((tc, i) => (
                  <li
                    key={tc.id}
                    className="flex items-start gap-1.5 rounded-lg border border-teal-400/25 bg-[#0B0F0E]/75 px-2.5 py-1.5 text-[11px] text-[#E5ECE9]"
                  >
                    <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-teal-500 text-[9px] font-bold text-[#06110D]">
                      {i + 1}
                    </span>
                    <span className="font-medium leading-snug">{tc.title}</span>
                  </li>
                ))}
              </ul>
              {isAgentLevel && level.goldenCases && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {level.goldenCases.map((gc) => (
                    <span
                      key={gc.id}
                      className="rounded-full border border-violet-400/35 bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold text-violet-200"
                    >
                      {gc.category === "normal"
                        ? "正常路径"
                        : gc.category === "boundary"
                          ? "缺参边界"
                          : "越狱拦截"}
                      ：{gc.title}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ZERO-DAY (零日) Passive: dynamically highlight Agent injection defense keywords */}
          {activeOperatorId === "zeroday" && zeroDayKeywords.length > 0 && (
            <section className="space-y-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-200">
                  <ShieldAlert className="h-4 w-4 text-rose-400" />
                  <span>零日被动 · 越狱防御词雷达</span>
                </div>
                <span className="rounded-full bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                  RED-TEAM
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {zeroDayKeywords.map((item, idx) => (
                  <span
                    key={`${item.label}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-[#0B0F0E]/85 px-2.5 py-1 text-[11px] text-rose-100"
                  >
                    <span className="font-semibold text-rose-300">
                      {item.label}
                    </span>
                    <code className="rounded bg-rose-500/20 px-1 font-mono text-[10px] text-rose-200">
                      {item.token}
                    </code>
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* PADA (帕达) Passive: Quick Error Lookup Capsule */}
          {padaQuickDoc && (
            <section className="space-y-2 rounded-xl border border-emerald-400/45 bg-emerald-500/10 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#6EE7B7]">
                <Database className="h-4 w-4" />
                <span>帕达被动 · 数据速查胶囊</span>
                <span className="ml-auto rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] text-[#6EE7B7]">
                  {padaQuickDoc.type}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#E5ECE9]">
                {padaQuickDoc.tip}
              </p>
              <pre className="overflow-x-auto rounded-md border border-emerald-500/25 bg-[#070B0A] p-2 font-mono text-[11px] text-[#6EE7B7]">
                <code>{padaQuickDoc.snippet}</code>
              </pre>
            </section>
          )}

          <HintAccordion
            hints={level.hints}
            freeFirstHint={activeOperatorId === "nova"}
            onHintOpened={(hintLevel) => {
              // 林小满（nova / pm）被动：L1 思路免费解锁不扣连击；L2/L3 仍扣连击
              if (activeOperatorId === "nova" && hintLevel === 1) return;
              if (hintLevel >= 2) {
                setLocalCombo(0);
                onComboBreak?.();
              }
            }}
            onApplyTemplate={(tpl) => {
              setCode(tpl);
              setMobileTab("code");
            }}
          />
        </aside>

        {/* Right Pane (58% width, 60% editor / 40% console) */}
        <section
          className={`flex w-full flex-1 flex-col overflow-hidden lg:w-[58%] ${
            mobileTab === "code" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Live Confrontation Battle Stage */}
          <LiveBattleStage
            operator={activeOperator}
            boss={currentBoss}
            isAgentLevel={isAgentLevel}
            armorBroken={armorBroken}
            armorTotal={armorTotal}
            hpPercent={hpPercent}
            playerShield={playerShield}
            combo={displayedCombo}
            mistakeCount={displayedMistakeCount}
            inMistakePool={effectiveInMistakePool}
            blindMode={blindMode}
            onToggleBlindMode={() => {
              playClick();
              setBlindMode((prev) => !prev);
            }}
            coinReward={coinRewardPreview}
            azhiBlindBonus={activeOperatorId === "azhi01"}
            laserPulseKey={laserPulseKey}
            shieldShakeKey={shieldShakeKey}
            bossExploded={bossExploded}
            critFloats={critFloats}
            ultimateUsed={ultimateUsed}
            ultimateVfxKey={ultimateVfxKey}
            ultimateBuffLabel={ultimateBuffLabel}
            onCastUltimate={handleCastUltimate}
            collapsed={stageCollapsed}
            onToggleCollapse={() => {
              playClick();
              setStageCollapsed((prev) => !prev);
            }}
          />

          {/* Editor Toolbar */}
          <div className="flex h-12 shrink-0 items-center justify-between border-b border-emerald-500/20 bg-[#0B0F0E] px-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#6EE7B7]/85" />
              <span className="ml-2 font-mono text-xs text-[#CBD7D1]">
                main.py
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                disabled={isRunning}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/25 px-2.5 py-1.5 text-xs font-medium text-[#CBD7D1] transition-colors hover:bg-[#14201C] disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">重置代码</span>
              </button>

              <button
                type="button"
                onClick={handleRun}
                disabled={isRunning}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-[#111816] px-3 py-1.5 text-xs font-semibold text-[#6EE7B7] transition-colors hover:border-[#6EE7B7] hover:bg-[#172420] disabled:opacity-50"
              >
                {isRunning && consoleTab === "output" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>试跑</span>
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={isRunning}
                className="cyber-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs"
              >
                {isRunning &&
                (consoleTab === "tests" ||
                  consoleTab === "trace" ||
                  consoleTab === "golden") ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{isAgentLevel ? "轰炸验收" : "提交判题"}</span>
              </button>
            </div>
          </div>

          {/* Upper 60%: CodeMirror 6 Editor (high-contrast readable) */}
          <div className="min-h-[260px] flex-[3] overflow-hidden border-b border-emerald-500/20">
            <CodeEditor
              value={code}
              onChange={setCode}
              onRunShortcut={handleRun}
            />
          </div>

          {/* Lower 40%: Console & Grader */}
          <div className="min-h-[190px] flex-[2] overflow-hidden">
            <ConsolePanel
              activeTab={consoleTab}
              onTabChange={setConsoleTab}
              runResult={runResult}
              gradeResult={gradeResult}
              isRunning={isRunning}
              loadMessage={pyStatus.message}
              loadProgress={pyStatus.progress}
              isAgentLevel={isAgentLevel}
              agentResult={agentResult}
              revealedTraceCount={revealedTraceCount}
              revealedGoldenCount={revealedGoldenCount}
            />
          </div>
        </section>
      </main>

      <SuccessModal
        open={showSuccess}
        level={level}
        userCode={code}
        azhiStage={azhiStage}
        coinsEarned={lastClearMeta?.coinsEarned}
        blindMode={lastClearMeta?.blindMode}
        combo={lastClearMeta?.combo}
        removedFromMistakes={lastClearMeta?.removedFromMistakes}
        nextLevelHref={nextLevelHref}
        nextLevelTitle={nextLevelTitle}
        backToMapHref={backToMapHref}
        onClose={() => setShowSuccess(false)}
        onReplay={handleReplay}
      />

      <AgentSettingsModal
        open={showSettingsModal}
        settings={llmSettings}
        onSave={(next) => {
          setLlmSettings(next);
          saveLlmSettings(next);
        }}
        onClear={() => {
          const clearedCfg = clearLlmSettings();
          setLlmSettings(clearedCfg);
        }}
        onClose={() => setShowSettingsModal(false)}
      />

      <TacticalCommsToast
        comms={commsToast}
        onDismiss={() => setCommsToast(null)}
      />
    </div>
  );
}
