"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Coins,
  Download,
  Flame,
  Map as MapIcon,
  RotateCcw,
  ScanEye,
  Sparkles,
  X,
} from "lucide-react";
import type { Level } from "@/lib/levelSchema";
import { AzhiAvatar } from "./AzhiAvatar";
import { CodeXrayViewer } from "./CodeXrayViewer";

interface SuccessModalProps {
  open: boolean;
  level: Level;
  userCode: string;
  azhiStage?: 0 | 1 | 2 | 3 | 4 | 5;
  coinsEarned?: number;
  blindMode?: boolean;
  combo?: number;
  removedFromMistakes?: boolean;
  nextLevelHref?: string | null;
  nextLevelTitle?: string | null;
  backToMapHref?: string | null;
  onClose: () => void;
  onReplay: () => void;
}

const CONFETTI_PIECES = [
  { left: "10%", color: "#6EE7B7", delay: "0ms" },
  { left: "22%", color: "#10B981", delay: "120ms" },
  { left: "34%", color: "#F59E0B", delay: "60ms" },
  { left: "46%", color: "#A855F7", delay: "180ms" },
  { left: "58%", color: "#F97316", delay: "30ms" },
  { left: "70%", color: "#2DD4BF", delay: "150ms" },
  { left: "82%", color: "#F43F5E", delay: "90ms" },
  { left: "92%", color: "#6EE7B7", delay: "210ms" },
];

export function SuccessModal({
  open,
  level,
  userCode,
  azhiStage = 0,
  coinsEarned,
  blindMode = false,
  combo,
  removedFromMistakes = false,
  nextLevelHref,
  nextLevelTitle,
  backToMapHref,
  onClose,
  onReplay,
}: SuccessModalProps) {
  const [showConfetti, setShowConfetti] = useState(false);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    if (!open) {
      setShowReview(false);
      return;
    }
    setShowConfetti(true);
    const timer = window.setTimeout(() => setShowConfetti(false), 1600);
    return () => window.clearTimeout(timer);
  }, [open]);

  if (!open) return null;

  const handleExport = () => {
    const blob = new Blob([userCode], { type: "text/x-python;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${level.id}.py`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060908]/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="通关成功"
    >
      <div
        className={`cyber-card-solid relative max-h-[90vh] w-full overflow-y-auto rounded-2xl p-6 shadow-[0_24px_60px_rgba(0,0,0,0.65)] transition-all duration-200 ${
          showReview ? "max-w-2xl" : "max-w-md"
        }`}
      >
        {showConfetti && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-40 overflow-hidden">
            {CONFETTI_PIECES.map((piece, i) => (
              <span
                key={i}
                className="confetti-piece absolute top-0 h-2.5 w-2 rounded-xs"
                style={{
                  left: piece.left,
                  backgroundColor: piece.color,
                  animationDelay: piece.delay,
                }}
              />
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-[#8EA39A] transition-colors hover:bg-emerald-500/10 hover:text-[#E5ECE9]"
          aria-label="关闭弹窗"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <AzhiAvatar
            mood="level_up"
            stage={azhiStage}
            size={76}
            title="阿智进化啦！"
            className="mb-2"
          />

          <span className="mb-2 inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-[#6EE7B7]">
            <Sparkles className="h-3.5 w-3.5" />
            {level.mode === "agent"
              ? "3D 黄金测试集全部通过 · Boss 击破"
              : "全部断言通过 · 关卡完成"}
          </span>

          <h3 className="text-lg font-extrabold text-[#E5ECE9]">
            恭喜通关 {level.title}！
          </h3>
          <p className="mt-1 text-sm text-[#9BB0A7]">
            {level.mode === "agent"
              ? "你和阿智刚刚通过了正常路径、缺参边界与红军越狱攻击的三重轰炸验收！"
              : "你和阿智刚刚跑通了这段浏览器端真实 Python 程序。"}
          </p>

          {/* Reward card */}
          <div className="mt-4 w-full rounded-xl border border-emerald-500/25 border-l-4 border-l-orange-500 bg-[#0B0F0E] p-3.5 text-left">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-bold text-[#E5ECE9]">
                解锁新装备：{level.reward.equipmentName}
              </span>
              <span className="rounded-full bg-[#6EE7B7] px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#06110D]">
                +{level.reward.xp} XP
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#9BB0A7]">
              {level.reward.equipmentDesc}
            </p>
            {(coinsEarned !== undefined ||
              (combo !== undefined && combo > 0) ||
              removedFromMistakes) && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-emerald-500/15 pt-2.5">
                {coinsEarned !== undefined && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                    <Coins className="h-3 w-3 text-amber-400" />+{coinsEarned}{" "}
                    算力币
                    {blindMode && <span className="text-amber-200">（盲打）</span>}
                  </span>
                )}
                {combo !== undefined && combo > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-orange-300">
                    <Flame className="h-3 w-3" />
                    连击 Combo x{combo}
                  </span>
                )}
                {removedFromMistakes && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#6EE7B7]">
                    ✓ 已从错题复练池毕业
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Collapsible Solution X-Ray Review */}
          <div className="mt-3 w-full overflow-hidden rounded-xl border border-emerald-500/25 bg-[#0B0F0E] text-left">
            <button
              type="button"
              onClick={() => setShowReview((prev) => !prev)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-bold text-[#E5ECE9] transition-colors hover:bg-emerald-500/10"
            >
              <span className="inline-flex items-center gap-1.5">
                <ScanEye className="h-4 w-4 text-[#6EE7B7]" />
                <span>{showReview ? "收起老 K 逐行讲评" : "查看老 K 逐行讲评"}</span>
                <span className="rounded-full border border-orange-500/35 bg-orange-500/15 px-2 py-px font-mono text-[10px] font-semibold text-orange-300">
                  复盘防蒙混
                </span>
              </span>
              {showReview ? (
                <ChevronUp className="h-4 w-4 text-[#8EA39A]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#8EA39A]" />
              )}
            </button>
            {showReview && (
              <div className="max-h-72 overflow-y-auto">
                <CodeXrayViewer
                  code={level.solutionCode}
                  customNotes={level.solutionLineNotes}
                  defaultMode="expanded"
                  compact
                  title="通关参考答案 · 逐行复盘"
                />
              </div>
            )}
          </div>

          <div className="mt-4 flex w-full flex-col gap-2">
            {nextLevelHref ? (
              <Link
                href={nextLevelHref}
                className="cyber-btn-primary inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-sm"
              >
                <span>
                  进入下一关{nextLevelTitle ? `：${nextLevelTitle}` : ""}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : backToMapHref ? (
              <Link
                href={backToMapHref}
                className="cyber-btn-primary inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-sm"
              >
                <MapIcon className="h-4 w-4" />
                返回学习中心
              </Link>
            ) : null}

            <div className="flex w-full flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={handleExport}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium transition-colors ${
                  nextLevelHref || backToMapHref
                    ? "border border-emerald-500/25 bg-[#0B0F0E] text-[#CBD7D1] hover:border-[#6EE7B7] hover:text-[#6EE7B7]"
                    : "cyber-btn-primary"
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                导出本关 .py 代码
              </button>
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/25 bg-[#0B0F0E] px-4 py-2 text-xs font-medium text-[#CBD7D1] transition-colors hover:border-[#6EE7B7] hover:text-[#6EE7B7]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                再玩一次
              </button>
            </div>

            {nextLevelHref && backToMapHref && (
              <Link
                href={backToMapHref}
                className="mt-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-[#8EA39A] transition-colors hover:text-[#6EE7B7]"
              >
                <MapIcon className="h-3.5 w-3.5" />
                返回学习中心查看全部关卡
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
