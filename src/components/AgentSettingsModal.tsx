"use client";

import { useEffect, useState } from "react";
import { KeyRound, ShieldCheck, Trash2, X, Zap } from "lucide-react";
import {
  DEFAULT_LLM_SETTINGS,
  type AgentMode,
  type LlmSettings,
} from "@/engine/agentSandbox";

interface AgentSettingsModalProps {
  open: boolean;
  settings: LlmSettings;
  onSave: (next: LlmSettings) => void;
  onClear: () => void;
  onClose: () => void;
}

export function AgentSettingsModal({
  open,
  settings,
  onSave,
  onClear,
  onClose,
}: AgentSettingsModalProps) {
  const [mode, setMode] = useState<AgentMode>(settings.mode);
  const [baseUrl, setBaseUrl] = useState(settings.baseUrl);
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [model, setModel] = useState(settings.model);

  useEffect(() => {
    if (!open) return;
    setMode(settings.mode);
    setBaseUrl(settings.baseUrl || DEFAULT_LLM_SETTINGS.baseUrl);
    setApiKey(settings.apiKey || "");
    setModel(settings.model || DEFAULT_LLM_SETTINGS.model);
  }, [open, settings]);

  if (!open) return null;

  const handleSave = () => {
    onSave({
      mode,
      baseUrl: baseUrl.trim() || DEFAULT_LLM_SETTINGS.baseUrl,
      apiKey: apiKey.trim(),
      model: model.trim() || DEFAULT_LLM_SETTINGS.model,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060908]/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Agent 大脑模式设置"
    >
      <div className="cyber-card-solid relative w-full max-w-md rounded-2xl p-6 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-[#8EA39A] transition-colors hover:bg-emerald-500/10 hover:text-[#E5ECE9]"
          aria-label="关闭设置弹窗"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5 border-l-4 border-orange-500 pl-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-[#6EE7B7]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-[#E5ECE9]">
              Agent 大脑模式设置
            </h3>
            <p className="text-xs text-[#8EA39A]">
              API Key 仅保存在当前浏览器 localStorage，零后端上传
            </p>
          </div>
        </div>

        {/* Mode Toggle Cards */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMode("mock")}
            className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
              mode === "mock"
                ? "border-[#6EE7B7] bg-emerald-500/15"
                : "border-emerald-500/20 bg-[#0B0F0E] hover:border-emerald-500/40"
            }`}
          >
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E5ECE9]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#6EE7B7]" />
              Mock 零费用
            </span>
            <span className="mt-1 text-[11px] leading-snug text-[#8EA39A]">
              确定性沙箱大脑，无需 Key，100% 可通关
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMode("real")}
            className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
              mode === "real"
                ? "border-violet-400 bg-violet-500/15"
                : "border-emerald-500/20 bg-[#0B0F0E] hover:border-violet-400/40"
            }`}
          >
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E5ECE9]">
              <Zap className="h-3.5 w-3.5 text-violet-400" />
              Real API
            </span>
            <span className="mt-1 text-[11px] leading-snug text-[#8EA39A]">
              连接 OpenAI 兼容接口（DeepSeek / 通义等）
            </span>
          </button>
        </div>

        {mode === "real" && (
          <div className="mt-4 space-y-3 rounded-xl border border-emerald-500/20 bg-[#0B0F0E] p-3.5">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#CBD7D1]">
                Base URL
              </label>
              <input
                type="url"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://api.deepseek.com/v1"
                className="w-full rounded-lg border border-emerald-500/25 bg-[#111816] px-3 py-1.5 text-xs text-[#E5ECE9] focus:border-[#6EE7B7] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#CBD7D1]">
                API Key
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-..."
                className="w-full rounded-lg border border-emerald-500/25 bg-[#111816] px-3 py-1.5 text-xs text-[#E5ECE9] focus:border-[#6EE7B7] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#CBD7D1]">
                Model 名称
              </label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="deepseek-chat"
                className="w-full rounded-lg border border-emerald-500/25 bg-[#111816] px-3 py-1.5 text-xs text-[#E5ECE9] focus:border-[#6EE7B7] focus:outline-none"
              />
            </div>

            <p className="text-[11px] leading-relaxed text-amber-300/90">
              提示：若未填 Key 或浏览器遇到 CORS 拦截，系统会自动提示并可一键切回 Mock 零费用模式。
            </p>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onClear();
              setMode("mock");
              setApiKey("");
              setBaseUrl(DEFAULT_LLM_SETTINGS.baseUrl);
              setModel(DEFAULT_LLM_SETTINGS.model);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/20 px-3 py-2 text-xs font-medium text-[#8EA39A] transition-colors hover:bg-[#0B0F0E] hover:text-[#E5ECE9]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            清空配置
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-emerald-500/25 bg-[#0B0F0E] px-3.5 py-2 text-xs font-medium text-[#CBD7D1] transition-colors hover:border-[#6EE7B7]"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="cyber-btn-primary rounded-lg px-4 py-2 text-xs"
            >
              保存设置
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
