"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Map as MapIcon,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  ROLE_PROFILES,
  useGameProgress,
  type PlayerRole,
} from "@/lib/progressStore";
import { AzhiAvatar } from "./AzhiAvatar";

interface RoleSelectViewProps {
  totalContinent1Levels: number;
  mainCount: number;
  sideCount: number;
}

export function RoleSelectView({
  totalContinent1Levels,
  mainCount,
  sideCount,
}: RoleSelectViewProps) {
  const router = useRouter();
  const { progress, hydrated, selectRole } = useGameProgress();

  const selectedRole = hydrated ? progress.role : null;
  const clearedCount = hydrated ? progress.clearedLevelIds.length : 0;
  const xp = hydrated ? progress.xp : 0;
  const azhiStage: 0 | 1 =
    clearedCount >= totalContinent1Levels && totalContinent1Levels > 0 ? 1 : 0;

  const handleChoose = (role: PlayerRole) => {
    selectRole(role);
  };

  const handleStartAdventure = () => {
    if (!selectedRole) {
      selectRole("pm");
    }
    router.push("/map");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Compact top bar */}
      <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white shadow-xs">
            AQ
          </div>
          <span className="text-sm font-bold text-slate-900">AgentQuest</span>
          <span className="hidden rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 sm:inline-flex">
            纯前端 Pyodide 沙箱 · 零后端免装环境
          </span>
        </div>

        <div className="flex items-center gap-3">
          {hydrated && (
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3 w-3" />
              XP {xp}
            </span>
          )}
          <Link
            href="/map"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <MapIcon className="h-3.5 w-3.5" />
            世界地图
          </Link>
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl flex-col items-center px-5 py-10 sm:py-14">
        {/* Hero */}
        <div className="mb-3">
          <AzhiAvatar
            mood={azhiStage === 1 ? "level_up" : "idle"}
            stage={azhiStage}
            size={84}
            title={
              azhiStage === 1
                ? "阿智 · Stage 1（已装备青色记忆背包）"
                : "阿智 · Stage 0（print 萌新）"
            }
          />
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          产测双雄 · 从 Python 小白到 AI Agent 架构师
        </span>

        <h1 className="mt-4 text-center text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          选择你的职场主角，唤醒阿智
        </h1>
        <p className="mt-3 max-w-2xl text-center text-sm leading-relaxed text-slate-600 sm:text-base">
          不背语法、不装环境，在浏览器里写下真实 Python。第 1 大陆已开放{" "}
          <strong className="font-semibold text-slate-900">
            {totalContinent1Levels} 关
          </strong>
          （🔥 主线 {mainCount} 关 + ⭐ 支线 {sideCount} 关），通关即解锁下一站！
        </p>

        {/* Existing Save Banner */}
        {hydrated && (clearedCount > 0 || selectedRole) && (
          <div className="mt-6 flex w-full max-w-2xl flex-col items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 sm:flex-row">
            <div className="flex items-center gap-2 text-xs text-emerald-900 sm:text-sm">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                检测到本地存档：
                {selectedRole ? (
                  <strong className="font-semibold">
                    {ROLE_PROFILES[selectedRole].name}（
                    {ROLE_PROFILES[selectedRole].shortTitle}）
                  </strong>
                ) : (
                  "未选定角色"
                )}{" "}
                · 已通关{" "}
                <strong className="font-semibold">
                  {clearedCount} / {totalContinent1Levels}
                </strong>{" "}
                · XP <strong className="font-semibold">{xp}</strong>
              </span>
            </div>
            <Link
              href="/map"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              继续冒险
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* Role Cards */}
        <div className="mt-8 grid w-full max-w-3xl grid-cols-1 gap-5 sm:grid-cols-2">
          {(["nova", "hammer"] as const).map((roleKey) => {
            const role = ROLE_PROFILES[roleKey];
            const isSelected = selectedRole === roleKey;
            return (
              <button
                key={roleKey}
                type="button"
                onClick={() => handleChoose(roleKey)}
                aria-pressed={isSelected}
                className={`group relative flex flex-col rounded-xl border-2 bg-white p-6 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
                  isSelected
                    ? `${role.accentBorder} ring-2 ring-offset-2 ${
                        roleKey === "nova"
                          ? "ring-orange-200"
                          : "ring-teal-200"
                      }`
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                {isSelected && (
                  <span
                    className={`absolute right-4 top-4 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${role.accentBg} ${role.accentText}`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    当前选择
                  </span>
                )}

                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl text-base font-bold text-white shadow-xs ${role.avatarBg}`}
                  >
                    {role.shortTitle}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {role.name}
                    </h2>
                    <p className="text-xs font-medium text-slate-500">
                      {role.title}
                    </p>
                  </div>
                </div>

                <span
                  className={`mt-4 inline-flex w-fit rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${role.accentBg} ${role.accentText} border-current/20`}
                >
                  {role.badge}
                </span>

                <p className="mt-3 text-sm leading-relaxed text-slate-700">
                  “{role.tagline}”
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {role.strengths.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Primary CTA */}
        <div className="mt-8 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={handleStartAdventure}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-7 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            <span>
              {selectedRole
                ? `以「${ROLE_PROFILES[selectedRole].name}」进入世界地图`
                : "选定角色并进入世界地图"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <p className="text-xs text-slate-500">
            进度、XP 与装备自动保存于当前浏览器 localStorage，随时可切换角色
          </p>
        </div>
      </main>
    </div>
  );
}
