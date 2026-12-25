"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Crosshair,
  Flame,
  Keyboard,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Target,
  Timer,
  Trophy,
  XCircle,
  Zap,
} from "lucide-react";
import {
  BLITZ_QUESTIONS,
  shuffleBlitzDeck,
  type BlitzQuestion,
} from "@/data/blitzQuestions";
import { BOSS_PROFILES } from "@/lib/bosses";
import { OPERATOR_PROFILES } from "@/lib/operators";
import {
  getOperatorProfile,
  useGameProgress,
} from "@/lib/progressStore";
import {
  playClick,
  playLaserHit,
  playShieldHit,
  playVictory,
} from "@/lib/soundEffects";
import {
  announceBlitzCombo,
  announceBlitzFinish,
} from "@/lib/voiceAnnouncer";
import { OperatorAvatarThumb } from "./OperatorAvatarThumb";
import { TacticalTopNav } from "./TacticalTopNav";

type BlitzPhase = "ready" | "playing" | "finished";

interface FloatBadge {
  id: number;
  text: string;
  tone: "crit" | "time" | "miss";
}

interface ReportSnapshot {
  score: number;
  answeredCount: number;
  correctCount: number;
  accuracyPct: number;
  maxCombo: number;
  coinsEarned: number;
  previousBest: number;
  isNewRecord: boolean;
}

const INITIAL_SECONDS = 60;
const MAX_SECONDS = 90;
const TIME_BONUS_SEC = 2;

const PY_TOKEN_REGEX =
  /(#.*$|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:def|async|await|return|if|elif|else|for|in|while|try|except|finally|with|as|import|from|class|pass|del|continue|break|and|or|not|is|lambda|True|False|None)\b|\b\d+(?:\.\d+)?\b)/gm;

function renderHighlightedLine(line: string, lineIdx: number) {
  if (!line.length) {
    return <span>&nbsp;</span>;
  }
  const parts: { text: string; className?: string }[] = [];
  let lastIndex = 0;
  PY_TOKEN_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = PY_TOKEN_REGEX.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: line.slice(lastIndex, match.index) });
    }
    const token = match[0];
    let cls = "text-slate-200";
    if (token.startsWith("#")) {
      cls = "text-emerald-400/75 italic";
    } else if (token.startsWith('"') || token.startsWith("'")) {
      cls = "text-amber-300";
    } else if (/^\d/.test(token)) {
      cls = "text-sky-300";
    } else {
      cls = "text-violet-300 font-semibold";
    }
    parts.push({ text: token, className: cls });
    lastIndex = match.index + token.length;
  }
  if (lastIndex < line.length) {
    parts.push({ text: line.slice(lastIndex) });
  }

  return (
    <>
      {parts.map((part, idx) => (
        <span key={`${lineIdx}-${idx}`} className={part.className}>
          {part.text}
        </span>
      ))}
    </>
  );
}

const SPARK_OFFSETS = [
  { sx: "26px", sy: "-20px", delay: "0ms" },
  { sx: "-20px", sy: "-24px", delay: "30ms" },
  { sx: "32px", sy: "10px", delay: "15ms" },
  { sx: "-22px", sy: "16px", delay: "40ms" },
];

export function BlitzArenaView() {
  const { progress, hydrated, recordBlitzResult } = useGameProgress();
  const activeOperator = useMemo(
    () =>
      (hydrated ? getOperatorProfile(progress.role) : null) ??
      OPERATOR_PROFILES.nova,
    [hydrated, progress.role]
  );
  const droneBoss = BOSS_PROFILES["continent-1"];

  const [phase, setPhase] = useState<BlitzPhase>("ready");
  const [deck, setDeck] = useState<BlitzQuestion[]>(() => BLITZ_QUESTIONS);
  const [deckIndex, setDeckIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(INITIAL_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [feedbackState, setFeedbackState] = useState<"idle" | "correct" | "wrong">("idle");
  const [laserKey, setLaserKey] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [droneImgFailed, setDroneImgFailed] = useState(false);
  const [floats, setFloats] = useState<FloatBadge[]>([]);
  const [report, setReport] = useState<ReportSnapshot | null>(null);

  const floatSeqRef = useRef(0);
  const advanceTimerRef = useRef<number | null>(null);
  const settledRef = useRef(false);
  const statsRef = useRef({
    score: 0,
    answeredCount: 0,
    correctCount: 0,
    maxCombo: 0,
    previousBest: 0,
  });

  useEffect(() => {
    statsRef.current = {
      score,
      answeredCount,
      correctCount,
      maxCombo,
      previousBest: progress.blitzBestScore,
    };
  }, [score, answeredCount, correctCount, maxCombo, progress.blitzBestScore]);

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearAdvanceTimer();
  }, [clearAdvanceTimer]);

  const pushFloat = useCallback((text: string, tone: FloatBadge["tone"]) => {
    floatSeqRef.current += 1;
    const id = floatSeqRef.current;
    setFloats((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setFloats((prev) => prev.filter((item) => item.id !== id));
    }, 950);
  }, []);

  const finishRound = useCallback(() => {
    if (settledRef.current) return;
    settledRef.current = true;
    clearAdvanceTimer();

    const { score: finalScore, answeredCount: finalAnswered, correctCount: finalCorrect, maxCombo: finalMaxCombo, previousBest } =
      statsRef.current;
    const accuracyPct =
      finalAnswered > 0 ? Math.round((finalCorrect / finalAnswered) * 100) : 0;
    const coinsEarned =
      finalCorrect > 0
        ? Math.max(10, Math.round(finalScore / 12) + finalCorrect * 3)
        : 0;
    const isNewRecord = finalScore > previousBest && finalScore > 0;

    setReport({
      score: finalScore,
      answeredCount: finalAnswered,
      correctCount: finalCorrect,
      accuracyPct,
      maxCombo: finalMaxCombo,
      coinsEarned,
      previousBest: Math.max(previousBest, finalScore),
      isNewRecord,
    });
    setPhase("finished");

    recordBlitzResult({
      score: finalScore,
      correctCount: finalCorrect,
      coinsEarned,
    });
    playVictory();
    announceBlitzFinish(accuracyPct, finalScore);
  }, [clearAdvanceTimer, recordBlitzResult]);

  // Countdown timer
  useEffect(() => {
    if (phase !== "playing") return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          window.setTimeout(() => finishRound(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase, finishRound]);

  const advanceQuestion = useCallback(() => {
    clearAdvanceTimer();
    setSelectedOption(null);
    setFeedbackState("idle");
    setDeckIndex((prev) => {
      const next = prev + 1;
      if (next >= deck.length) {
        setDeck(shuffleBlitzDeck(BLITZ_QUESTIONS));
        return 0;
      }
      return next;
    });
  }, [clearAdvanceTimer, deck.length]);

  const startGame = useCallback(() => {
    playClick();
    clearAdvanceTimer();
    settledRef.current = false;
    setDeck(shuffleBlitzDeck(BLITZ_QUESTIONS));
    setDeckIndex(0);
    setTimeLeft(INITIAL_SECONDS);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setAnsweredCount(0);
    setCorrectCount(0);
    setSelectedOption(null);
    setFeedbackState("idle");
    setFloats([]);
    setReport(null);
    setPhase("playing");
  }, [clearAdvanceTimer]);

  const currentQuestion = deck[deckIndex] ?? BLITZ_QUESTIONS[0];

  const handleAnswer = useCallback(
    (optionIndex: number) => {
      if (phase !== "playing" || feedbackState !== "idle" || !currentQuestion) {
        return;
      }

      const isCorrect = optionIndex === currentQuestion.answerIndex;
      setSelectedOption(optionIndex);
      setAnsweredCount((c) => c + 1);

      if (isCorrect) {
        const nextCombo = combo + 1;
        const points = 100 + Math.min(nextCombo - 1, 10) * 20;
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        setCorrectCount((c) => c + 1);
        setScore((s) => s + points);
        setTimeLeft((t) => Math.min(MAX_SECONDS, t + TIME_BONUS_SEC));
        setFeedbackState("correct");
        setLaserKey((k) => k + 1);

        playLaserHit(nextCombo);
        pushFloat(`+${points} CRIT!`, "crit");
        pushFloat(`+${TIME_BONUS_SEC}s`, "time");

        if (nextCombo === 3 || nextCombo === 5 || nextCombo === 10) {
          announceBlitzCombo(nextCombo);
        }

        advanceTimerRef.current = window.setTimeout(() => {
          advanceQuestion();
        }, 560);
      } else {
        setCombo(0);
        setFeedbackState("wrong");
        setShakeKey((k) => k + 1);
        playShieldHit();
        pushFloat("SHIELD HIT!", "miss");

        advanceTimerRef.current = window.setTimeout(() => {
          advanceQuestion();
        }, 2600);
      }
    },
    [advanceQuestion, combo, currentQuestion, feedbackState, phase, pushFloat]
  );

  // Keyboard shortcuts: 1/2/3/4 answer immediately; Enter/Space skips wrong explanation
  useEffect(() => {
    if (phase !== "playing") return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const target = ev.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (feedbackState === "idle") {
        if (ev.key === "1" || ev.key === "2" || ev.key === "3" || ev.key === "4") {
          ev.preventDefault();
          handleAnswer(Number(ev.key) - 1);
        }
      } else if (feedbackState === "wrong" && (ev.key === "Enter" || ev.key === " ")) {
        ev.preventDefault();
        advanceQuestion();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [advanceQuestion, feedbackState, handleAnswer, phase]);

  const timeBarPct = Math.min(100, Math.round((timeLeft / INITIAL_SECONDS) * 100));
  const isLowTime = timeLeft <= 10;
  const codeLines = currentQuestion.code.split("\n");
  const bestScoreDisplay = hydrated ? progress.blitzBestScore : 0;
  const totalClearedDisplay = hydrated ? progress.blitzTotalCleared : 0;

  return (
    <div className="cyber-grid-bg min-h-screen w-full overflow-x-hidden text-[#E5ECE9]">
      <TacticalTopNav combo={phase === "playing" ? combo : undefined} />

      <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        {/* Header Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="border-l-4 border-orange-500 pl-3.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#6EE7B7]">
              Blitz Sniper Arena // v3.0-A
            </p>
            <h1 className="mt-0.5 flex items-center gap-2 text-xl font-extrabold text-[#E5ECE9] sm:text-2xl">
              <Crosshair className="h-5 w-5 text-amber-400" />
              60 秒闪电 Bug 狙击
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono text-xs font-bold text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              最高 {bestScoreDisplay}
            </span>
            <Link
              href="/map"
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/25 bg-[#111816] px-3 py-1.5 text-xs font-medium text-[#CBD7D1] transition-colors hover:border-[#6EE7B7] hover:text-[#6EE7B7]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回基地
            </Link>
          </div>
        </div>

        {/* Phase: READY */}
        {phase === "ready" && (
          <section className="cyber-card overflow-hidden rounded-2xl border border-emerald-500/30">
            <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-12 md:p-8">
              <div className="flex flex-col justify-between gap-5 md:col-span-7">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-bold text-[#6EE7B7]">
                    <Zap className="h-3.5 w-3.5" />
                    题库 {BLITZ_QUESTIONS.length} 题 · Python & AI Agent 实战高频坑
                  </div>
                  <h2 className="text-2xl font-extrabold leading-tight text-[#E5ECE9] sm:text-3xl">
                    3 秒一枪，把常见 Bug 狙击在摇篮里
                  </h2>
                  <p className="text-sm leading-relaxed text-[#9BB0A7]">
                    每题只看 4~8 行真实踩坑代码，点选或按键盘{" "}
                    <kbd className="rounded border border-emerald-500/35 bg-[#070B0A] px-1.5 py-0.5 font-mono text-xs text-[#6EE7B7]">
                      1
                    </kbd>{" "}
                    <kbd className="rounded border border-emerald-500/35 bg-[#070B0A] px-1.5 py-0.5 font-mono text-xs text-[#6EE7B7]">
                      2
                    </kbd>{" "}
                    <kbd className="rounded border border-emerald-500/35 bg-[#070B0A] px-1.5 py-0.5 font-mono text-xs text-[#6EE7B7]">
                      3
                    </kbd>{" "}
                    <kbd className="rounded border border-emerald-500/35 bg-[#070B0A] px-1.5 py-0.5 font-mono text-xs text-[#6EE7B7]">
                      4
                    </kbd>{" "}
                    秒答！答对激光破甲并奖励{" "}
                    <span className="font-mono font-bold text-[#6EE7B7]">+2s</span>，答错立刻弹出老 K 大白话解析。
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-emerald-500/20 bg-[#0A0F0D] p-3">
                    <p className="font-mono text-[10px] text-[#8EA39A]">历史最高分</p>
                    <p className="mt-1 font-mono text-xl font-black text-amber-300">
                      {bestScoreDisplay}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/20 bg-[#0A0F0D] p-3">
                    <p className="font-mono text-[10px] text-[#8EA39A]">累计狙击</p>
                    <p className="mt-1 font-mono text-xl font-black text-[#6EE7B7]">
                      {totalClearedDisplay} 题
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/20 bg-[#0A0F0D] p-3">
                    <p className="font-mono text-[10px] text-[#8EA39A]">当前算力币</p>
                    <p className="mt-1 font-mono text-xl font-black text-[#E5ECE9]">
                      {hydrated ? progress.computeCoins : 0}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={startGame}
                    className="cyber-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm sm:text-base"
                  >
                    <Play className="h-4 w-4" />
                    开始 60 秒闪电狙击
                  </button>
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#8EA39A]">
                    <Keyboard className="h-4 w-4 text-[#6EE7B7]" />
                    支持 1 / 2 / 3 / 4 快捷键秒答
                  </span>
                </div>
              </div>

              {/* Preview Duel Card */}
              <div className="cyber-hangar-bg flex flex-col justify-between rounded-xl border border-emerald-500/25 p-5 md:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold tracking-wider text-[#6EE7B7]">
                    TARGET PREVIEW
                  </span>
                  <span className="rounded border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                    {droneBoss.code}
                  </span>
                </div>

                <div className="my-5 flex items-center justify-between gap-3">
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      className={`h-20 w-20 overflow-hidden rounded-xl border-2 bg-[#0B1210] ${activeOperator.accentBorder}`}
                    >
                      <OperatorAvatarThumb
                        operator={activeOperator}
                        variant="thumb"
                        className="h-full w-full"
                      />
                    </div>
                    <span className="text-xs font-bold text-[#E5ECE9]">
                      {activeOperator.name}
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-1">
                    <span className="font-mono text-sm font-black text-amber-300">
                      VS
                    </span>
                    <div className="h-px w-12 border-t border-dashed border-emerald-400/40" />
                  </div>

                  <div className="flex flex-col items-center gap-1.5">
                    <div className="h-20 w-20 overflow-hidden rounded-xl border-2 border-rose-500/50 bg-[#0D1112]">
                      {!droneImgFailed ? (
                        <img
                          src={droneBoss.imagePath}
                          alt={droneBoss.name}
                          onError={() => setDroneImgFailed(true)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-mono text-xs text-rose-300">
                          DRONE
                        </div>
                      )}
                    </div>
                    <span className="text-xs font-bold text-rose-200">
                      {droneBoss.name}
                    </span>
                  </div>
                </div>

                <div className="rounded-lg border border-emerald-500/15 bg-[#070B0A]/80 px-3 py-2 text-[11px] leading-relaxed text-[#9BB0A7]">
                  结算按得分与命中数发放算力币（同步至总余额），达成{" "}
                  <span className="font-bold text-orange-300">3 / 5 / 10 连击</span>{" "}
                  触发老 K 热血语音喊话！
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Phase: PLAYING */}
        {phase === "playing" && (
          <div className="space-y-4">
            {/* Top Combat HUD + Mini Confrontation Strip */}
            <section
              key={`blitz-hud-${shakeKey > 0 ? `shake-${shakeKey}` : "steady"}`}
              className={`cyber-card overflow-hidden rounded-2xl border border-emerald-500/30 ${
                shakeKey > 0 && feedbackState === "wrong" ? "stage-player-hit" : ""
              }`}
            >
              {/* Countdown bar */}
              <div className="flex items-center gap-3 border-b border-emerald-500/20 bg-[#090D0C] px-4 py-2.5">
                <div
                  className={`flex shrink-0 items-center gap-1.5 font-mono text-base font-black ${
                    isLowTime ? "animate-pulse text-rose-400" : "text-[#6EE7B7]"
                  }`}
                >
                  <Timer className="h-4 w-4" />
                  <span>{timeLeft}s</span>
                </div>

                <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-emerald-500/20 bg-[#151D1B]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isLowTime
                        ? "bg-gradient-to-r from-rose-600 to-orange-400"
                        : "bg-gradient-to-r from-[#6EE7B7] to-teal-400"
                    }`}
                    style={{ width: `${timeBarPct}%` }}
                  />
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-xs font-extrabold ${
                      combo >= 3
                        ? "border-orange-400/70 bg-orange-500/20 text-orange-200 shadow-[0_0_12px_rgba(249,115,22,0.3)]"
                        : "border-emerald-500/20 bg-[#111816] text-[#9BB0A7]"
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" />
                    x{combo}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 font-mono text-xs font-black text-amber-300">
                    <Target className="h-3.5 w-3.5" />
                    {score}
                  </span>
                  <button
                    type="button"
                    onClick={finishRound}
                    className="rounded-md border border-emerald-500/20 bg-[#111816] px-2 py-0.5 text-[11px] font-medium text-[#8EA39A] hover:border-rose-400/50 hover:text-rose-300"
                    title="提前结束并结算本局战报"
                  >
                    结算
                  </button>
                </div>
              </div>

              {/* Mini Duel Strip */}
              <div className="cyber-hangar-bg relative flex h-[78px] items-center justify-between gap-3 overflow-hidden px-4 sm:px-6">
                <div className="relative z-10 flex items-center gap-2.5">
                  <div
                    key={`op-${laserKey}`}
                    className={`h-12 w-12 overflow-hidden rounded-lg border-2 bg-[#0B1210] ${
                      activeOperator.accentBorder
                    } ${laserKey > 0 && feedbackState === "correct" ? "stage-lunge-right" : ""}`}
                  >
                    <OperatorAvatarThumb
                      operator={activeOperator}
                      variant="thumb"
                      className="h-full w-full"
                    />
                  </div>
                  <div className="hidden sm:block">
                    <p className="text-xs font-extrabold text-[#E5ECE9]">
                      {activeOperator.name}
                    </p>
                    <p className="flex items-center gap-1 font-mono text-[10px] text-[#6EE7B7]">
                      <Shield className="h-3 w-3" />
                      已命中 {correctCount}/{answeredCount}
                    </p>
                  </div>
                </div>

                {/* Center laser track + floating combat text */}
                <div className="pointer-events-none relative flex h-full flex-1 items-center justify-center">
                  <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-emerald-500/25" />

                  {laserKey > 0 && feedbackState === "correct" && (
                    <>
                      <div
                        key={`blitz-laser-p-${laserKey}`}
                        className="stage-laser-player absolute inset-x-0 top-1/2 h-[5px] -translate-y-1/2 rounded-full"
                        style={{
                          background: "linear-gradient(90deg, #6EE7B7, #22D3EE, #ECFDF5)",
                          boxShadow: "0 0 14px #22D3EE, 0 0 24px #6EE7B7",
                        }}
                      />
                      <div
                        key={`blitz-sparks-${laserKey}`}
                        className="absolute right-[4%] top-1/2 h-0 w-0"
                      >
                        {SPARK_OFFSETS.map((vec, i) => (
                          <span
                            key={i}
                            className="stage-spark absolute h-1.5 w-1.5 rounded-full bg-[#6EE7B7]"
                            style={
                              {
                                "--sx": vec.sx,
                                "--sy": vec.sy,
                                animationDelay: vec.delay,
                              } as CSSProperties
                            }
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {shakeKey > 0 && feedbackState === "wrong" && (
                    <div
                      key={`blitz-laser-e-${shakeKey}`}
                      className="stage-laser-enemy absolute inset-x-0 top-1/2 h-[5px] -translate-y-1/2 rounded-full bg-gradient-to-l from-rose-500 via-red-400 to-amber-200 shadow-[0_0_16px_rgba(244,63,94,0.9)]"
                    />
                  )}

                  <div className="absolute inset-0 flex items-center justify-center">
                    {floats.map((f, idx) => (
                      <span
                        key={f.id}
                        className={`stage-crit-float absolute font-mono font-black ${
                          f.tone === "crit"
                            ? "text-base text-amber-300 drop-shadow-[0_0_10px_rgba(245,158,11,0.9)]"
                            : f.tone === "time"
                              ? "text-sm text-[#6EE7B7] drop-shadow-[0_0_10px_rgba(110,231,183,0.9)]"
                              : "text-sm text-rose-400 drop-shadow-[0_0_10px_rgba(244,63,94,0.9)]"
                        }`}
                        style={{
                          left: f.tone === "time" ? "66%" : "48%",
                          top: `${34 + (idx % 2) * 14}%`,
                        }}
                      >
                        {f.text}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="relative z-10 flex items-center gap-2.5">
                  <div className="hidden text-right sm:block">
                    <p className="text-xs font-extrabold text-rose-200">
                      {droneBoss.name}
                    </p>
                    <p className="font-mono text-[10px] text-rose-300/80">
                      {droneBoss.code}
                    </p>
                  </div>
                  <div
                    key={`drone-${laserKey}`}
                    className={`h-12 w-12 overflow-hidden rounded-lg border-2 border-rose-500/50 bg-[#0D1112] ${
                      laserKey > 0 && feedbackState === "correct" ? "stage-boss-hit" : ""
                    }`}
                  >
                    {!droneImgFailed ? (
                      <img
                        src={droneBoss.imagePath}
                        alt={droneBoss.name}
                        onError={() => setDroneImgFailed(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-rose-300">
                        BUG
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Question Card */}
            <section className="cyber-card space-y-4 rounded-2xl border border-emerald-500/25 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                      currentQuestion.category === "agent"
                        ? "border-violet-400/40 bg-violet-500/15 text-violet-300"
                        : "border-emerald-400/40 bg-emerald-500/15 text-[#6EE7B7]"
                    }`}
                  >
                    {currentQuestion.category === "agent" ? "AI Agent" : "Python"}
                  </span>
                  <span className="rounded-full border border-emerald-500/20 bg-[#0B0F0E] px-2.5 py-0.5 text-[11px] text-[#9BB0A7]">
                    {currentQuestion.tag}
                  </span>
                </div>
                <span className="font-mono text-xs text-[#8EA39A]">
                  第 {answeredCount + (feedbackState === "idle" ? 1 : 0)} 狙 · 键位 1~4 秒答
                </span>
              </div>

              <h2 className="text-lg font-extrabold text-[#E5ECE9] sm:text-xl">
                {currentQuestion.title}
              </h2>

              {/* Syntax-highlighted short code block */}
              <div className="overflow-x-auto rounded-xl border border-emerald-500/20 bg-[#0F172A] p-4 font-mono text-sm leading-relaxed">
                {codeLines.map((line, idx) => (
                  <div key={idx} className="flex gap-4">
                    <span className="w-5 shrink-0 select-none text-right text-slate-500">
                      {idx + 1}
                    </span>
                    <pre className="m-0 whitespace-pre">
                      {renderHighlightedLine(line, idx)}
                    </pre>
                  </div>
                ))}
              </div>

              {/* 4 Large Tactical Option Buttons */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {currentQuestion.options.map((option, idx) => {
                  const isSelected = selectedOption === idx;
                  const isRight = idx === currentQuestion.answerIndex;
                  const revealed = feedbackState !== "idle";

                  let cardStyle =
                    "border-emerald-500/25 bg-[#0C1311] text-[#E5ECE9] hover:border-[#6EE7B7] hover:bg-emerald-500/10";
                  if (revealed) {
                    if (isRight) {
                      cardStyle =
                        "border-[#6EE7B7] bg-emerald-500/20 text-[#ECFDF5] shadow-[0_0_18px_rgba(110,231,183,0.22)]";
                    } else if (isSelected && !isRight) {
                      cardStyle =
                        "border-rose-500 bg-rose-500/20 text-rose-100";
                    } else {
                      cardStyle =
                        "border-emerald-500/10 bg-[#0A0F0D] text-[#6F857C] opacity-65";
                    }
                  }

                  return (
                    <button
                      key={`${currentQuestion.id}-${idx}`}
                      type="button"
                      disabled={revealed}
                      onClick={() => handleAnswer(idx)}
                      className={`group flex min-h-[68px] items-start gap-3 rounded-xl border-2 px-4 py-3 text-left transition-all ${cardStyle} ${
                        revealed ? "cursor-default" : "cursor-pointer active:scale-[0.99]"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-black ${
                          revealed && isRight
                            ? "border-[#6EE7B7] bg-[#6EE7B7] text-[#06110D]"
                            : revealed && isSelected && !isRight
                              ? "border-rose-400 bg-rose-500 text-white"
                              : "border-emerald-500/35 bg-[#111816] text-[#6EE7B7] group-hover:border-[#6EE7B7]"
                        }`}
                      >
                        {revealed && isRight ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : revealed && isSelected && !isRight ? (
                          <XCircle className="h-4 w-4" />
                        ) : (
                          idx + 1
                        )}
                      </span>
                      <span className="text-sm font-semibold leading-snug">
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Instant Old K explanation on wrong answer */}
              {feedbackState === "wrong" && (
                <div className="toast-radio-enter flex flex-col justify-between gap-3 rounded-xl border-l-4 border-rose-500 bg-rose-500/10 p-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <p className="font-mono text-xs font-bold text-rose-300">
                      老 K 一句话解析（已扣连击）
                    </p>
                    <p className="text-sm leading-relaxed text-[#E5ECE9]">
                      {currentQuestion.explanation}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={advanceQuestion}
                    className="shrink-0 rounded-lg border border-emerald-400/50 bg-[#111816] px-3.5 py-2 text-xs font-bold text-[#6EE7B7] transition-colors hover:bg-emerald-500/15"
                  >
                    下一题 (Enter)
                  </button>
                </div>
              )}

              {feedbackState === "correct" && (
                <div className="flex items-center gap-2 rounded-xl border border-[#6EE7B7]/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-bold text-[#6EE7B7]">
                  <Sparkles className="h-4 w-4" />
                  <span>正中靶心！+{TIME_BONUS_SEC}s 奖励已到账，切入下一目标...</span>
                </div>
              )}
            </section>
          </div>
        )}

        {/* Phase: FINISHED Report Modal Card */}
        {phase === "finished" && report && (
          <section className="cyber-card mx-auto w-full max-w-[680px] overflow-hidden rounded-2xl border-2 border-[#6EE7B7]/50 shadow-[0_20px_60px_rgba(0,0,0,0.65)]">
            <div className="border-b border-emerald-500/25 bg-gradient-to-r from-emerald-500/20 via-[#111816] to-amber-500/15 px-6 py-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#6EE7B7]">
                    After Action Report
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold text-[#E5ECE9]">
                    闪电行动战报
                  </h2>
                </div>
                {report.isNewRecord && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400 bg-amber-500/20 px-3 py-1 font-mono text-xs font-black text-amber-200">
                    <Trophy className="h-3.5 w-3.5" />
                    NEW RECORD!
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-emerald-500/20 bg-[#0A0F0D] p-3.5 text-center">
                  <p className="font-mono text-[10px] text-[#8EA39A]">本局得分</p>
                  <p className="mt-1 font-mono text-2xl font-black text-[#6EE7B7]">
                    {report.score}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-500/20 bg-[#0A0F0D] p-3.5 text-center">
                  <p className="font-mono text-[10px] text-[#8EA39A]">狙击数</p>
                  <p className="mt-1 font-mono text-2xl font-black text-[#E5ECE9]">
                    {report.correctCount}/{report.answeredCount}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-500/20 bg-[#0A0F0D] p-3.5 text-center">
                  <p className="font-mono text-[10px] text-[#8EA39A]">正确率</p>
                  <p className="mt-1 font-mono text-2xl font-black text-teal-300">
                    {report.accuracyPct}%
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-500/20 bg-[#0A0F0D] p-3.5 text-center">
                  <p className="font-mono text-[10px] text-[#8EA39A]">最高连击</p>
                  <p className="mt-1 font-mono text-2xl font-black text-orange-300">
                    x{report.maxCombo}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <Coins className="h-5 w-5 text-amber-400" />
                  <div>
                    <p className="text-xs font-bold text-amber-200">
                      本局结算算力币奖励
                    </p>
                    <p className="text-[11px] text-[#9BB0A7]">
                      历史最高分：{report.previousBest}（已同步至本地存档）
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xl font-black text-amber-300">
                  +{report.coinsEarned}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <Link
                  href="/map"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-[#0B0F0E] px-4 py-2.5 text-sm font-bold text-[#CBD7D1] transition-colors hover:border-[#6EE7B7] hover:text-[#6EE7B7]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  返回学习中心
                </Link>
                <button
                  type="button"
                  onClick={startGame}
                  className="cyber-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
                >
                  <RotateCcw className="h-4 w-4" />
                  再来一局
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
