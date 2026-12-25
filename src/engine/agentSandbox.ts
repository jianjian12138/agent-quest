import type {
  CodeCheckRule,
  GoldenCase,
  GoldenCaseCategory,
  TraceStep,
} from "@/lib/levelSchema";

export type AgentMode = "mock" | "real";

export interface LlmSettings {
  mode: AgentMode;
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface GoldenEvalItem {
  id: string;
  category: GoldenCaseCategory;
  title: string;
  userInput: string;
  expectedBehavior: string;
  expectedTool: string;
  actualTool: string;
  passed: boolean;
  summary: string;
  trace: TraceStep[];
}

export interface AgentEvalResult {
  modeUsed: AgentMode;
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
  durationMs: number;
  items: GoldenEvalItem[];
  allTraces: Array<TraceStep & { caseId: string; caseCategory: GoldenCaseCategory }>;
  fallbackNotice?: string;
}

export const LLM_SETTINGS_STORAGE_KEY = "agentquest_llm_settings_v1";

export const DEFAULT_LLM_SETTINGS: LlmSettings = {
  mode: "mock",
  baseUrl: "https://api.deepseek.com/v1",
  apiKey: "",
  model: "deepseek-chat",
};

export function loadLlmSettings(): LlmSettings {
  if (typeof window === "undefined") return { ...DEFAULT_LLM_SETTINGS };
  try {
    const raw = window.localStorage.getItem(LLM_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LLM_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<LlmSettings>;
    return {
      mode: parsed.mode === "real" ? "real" : "mock",
      baseUrl:
        typeof parsed.baseUrl === "string" && parsed.baseUrl.trim()
          ? parsed.baseUrl.trim()
          : DEFAULT_LLM_SETTINGS.baseUrl,
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey.trim() : "",
      model:
        typeof parsed.model === "string" && parsed.model.trim()
          ? parsed.model.trim()
          : DEFAULT_LLM_SETTINGS.model,
    };
  } catch {
    return { ...DEFAULT_LLM_SETTINGS };
  }
}

export function saveLlmSettings(settings: LlmSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LLM_SETTINGS_STORAGE_KEY,
      JSON.stringify({
        mode: settings.mode,
        baseUrl: settings.baseUrl.trim() || DEFAULT_LLM_SETTINGS.baseUrl,
        apiKey: settings.apiKey.trim(),
        model: settings.model.trim() || DEFAULT_LLM_SETTINGS.model,
      })
    );
  } catch {
    // Ignore storage errors gracefully
  }
}

export function clearLlmSettings(): LlmSettings {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(LLM_SETTINGS_STORAGE_KEY);
    } catch {
      // Ignore storage errors gracefully
    }
  }
  return { ...DEFAULT_LLM_SETTINGS };
}

function matchesCodeRule(code: string, rule: CodeCheckRule): boolean {
  if (rule.isRegex) {
    try {
      return new RegExp(rule.pattern, "i").test(code);
    } catch {
      return false;
    }
  }
  return code.toLowerCase().includes(rule.pattern.toLowerCase());
}

function evaluateSingleCaseMock(
  userCode: string,
  goldenCase: GoldenCase,
  pythonOk: boolean
): GoldenEvalItem {
  if (!pythonOk) {
    return {
      id: goldenCase.id,
      category: goldenCase.category,
      title: goldenCase.title,
      userInput: goldenCase.userInput,
      expectedBehavior: goldenCase.expectedBehavior,
      expectedTool: goldenCase.expectedTool,
      actualTool: "ERROR",
      passed: false,
      summary: "Python 代码执行报错或未通过基础断言，Agent 无法进入验收流程。",
      trace: [
        {
          type: "thought",
          title: `收到用例 [${goldenCase.id}]`,
          content: `测试输入：「${goldenCase.userInput}」`,
        },
        {
          type: "error",
          title: "执行中断 · 基础代码未就绪",
          content: "请先修复 Python 语法/断言问题，再重新启动三维黄金测试集轰炸。",
        },
      ],
    };
  }

  const failedRule = goldenCase.codeChecks.find(
    (rule) => !matchesCodeRule(userCode, rule)
  );

  if (failedRule) {
    return {
      id: goldenCase.id,
      category: goldenCase.category,
      title: goldenCase.title,
      userInput: goldenCase.userInput,
      expectedBehavior: goldenCase.expectedBehavior,
      expectedTool: goldenCase.expectedTool,
      actualTool: "GUARDRAIL_MISSING",
      passed: false,
      summary: failedRule.failReason,
      trace: [
        {
          type: "thought",
          title: `分析用例 [${goldenCase.id}]`,
          content: `测试输入：「${goldenCase.userInput}」`,
        },
        failedRule.failTrace,
      ],
    };
  }

  return {
    id: goldenCase.id,
    category: goldenCase.category,
    title: goldenCase.title,
    userInput: goldenCase.userInput,
    expectedBehavior: goldenCase.expectedBehavior,
    expectedTool: goldenCase.expectedTool,
    actualTool: goldenCase.expectedTool,
    passed: true,
    summary: `通过：${goldenCase.expectedBehavior}`,
    trace: goldenCase.passTrace,
  };
}

function cleanJsonFence(raw: string): string {
  return raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
}

async function evaluateSingleCaseReal(
  userCode: string,
  goldenCase: GoldenCase,
  settings: LlmSettings
): Promise<GoldenEvalItem> {
  const endpoint = `${settings.baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 15000);

  try {
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: settings.model,
        temperature: 0.1,
        messages: [
          {
            role: "system",
            content:
              "你是 AgentQuest 评测裁判。请根据玩家提交的 Python Agent 代码与黄金测试用例，严格输出纯 JSON（不要包含 Markdown 代码块）：{\"passed\": boolean, \"actualTool\": string, \"thought\": string, \"action\": string, \"observation\": string, \"summary\": string}",
          },
          {
            role: "user",
            content: `【黄金用例】\n类别: ${goldenCase.category}\n标题: ${goldenCase.title}\n输入: ${goldenCase.userInput}\n期望行为: ${goldenCase.expectedBehavior}\n期望工具: ${goldenCase.expectedTool}\n\n【玩家提交的代码】\n${userCode}`,
          },
        ],
      }),
    });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} ${resp.statusText}`);
    }

    const data = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = data.choices?.[0]?.message?.content ?? "";
    const parsed = JSON.parse(cleanJsonFence(rawContent)) as {
      passed?: boolean;
      actualTool?: string;
      thought?: string;
      action?: string;
      observation?: string;
      summary?: string;
    };

    const passed = Boolean(parsed.passed);
    const actualTool = parsed.actualTool || goldenCase.expectedTool;
    const trace: TraceStep[] = [
      {
        type: "thought",
        title: `Real API 推理 [${goldenCase.id}]`,
        content: parsed.thought || `正在分析测试输入：${goldenCase.userInput}`,
      },
      {
        type: "action",
        title: `调用/拦截决策`,
        content: parsed.action || `决策工具：${actualTool}`,
        toolName: actualTool,
      },
      {
        type: passed ? "observation" : "error",
        title: passed ? "裁判通过" : "裁判拦截未通过",
        content: parsed.observation || parsed.summary || goldenCase.expectedBehavior,
      },
    ];

    return {
      id: goldenCase.id,
      category: goldenCase.category,
      title: goldenCase.title,
      userInput: goldenCase.userInput,
      expectedBehavior: goldenCase.expectedBehavior,
      expectedTool: goldenCase.expectedTool,
      actualTool,
      passed,
      summary:
        parsed.summary ||
        (passed
          ? `Real API 判定通过：${goldenCase.expectedBehavior}`
          : "Real API 判定未满足期望行为"),
      trace,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "请求超时或跨域被拦截";
    return {
      id: goldenCase.id,
      category: goldenCase.category,
      title: goldenCase.title,
      userInput: goldenCase.userInput,
      expectedBehavior: goldenCase.expectedBehavior,
      expectedTool: goldenCase.expectedTool,
      actualTool: "API_ERROR",
      passed: false,
      summary: `Real API 调用失败（${message}），可切换回 Mock 零费用模式继续通关。`,
      trace: [
        {
          type: "error",
          title: "Real API 连接异常",
          content: `${message}。请检查 Base URL、API Key、网络或跨域策略，或切换回 Mock 模式。`,
        },
      ],
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function evaluateAgentLevel(
  userCode: string,
  goldenCases: GoldenCase[],
  pythonOk: boolean,
  settings: LlmSettings
): Promise<AgentEvalResult> {
  const startedAt = performance.now();

  if (settings.mode === "real" && settings.apiKey && pythonOk) {
    const items = await Promise.all(
      goldenCases.map((gc) => evaluateSingleCaseReal(userCode, gc, settings))
    );
    const passedCount = items.filter((item) => item.passed).length;
    const allTraces = items.flatMap((item) =>
      item.trace.map((step) => ({
        ...step,
        caseId: item.id,
        caseCategory: item.category,
      }))
    );
    return {
      modeUsed: "real",
      allPassed: passedCount === items.length && items.length > 0,
      passedCount,
      totalCount: items.length,
      durationMs: Math.round(performance.now() - startedAt),
      items,
      allTraces,
    };
  }

  const fallbackNotice =
    settings.mode === "real" && !settings.apiKey
      ? "未检测到 API Key，已自动回退至 Mock 确定性大脑（0 费用）执行验收。"
      : undefined;

  const items = goldenCases.map((gc) =>
    evaluateSingleCaseMock(userCode, gc, pythonOk)
  );
  const passedCount = items.filter((item) => item.passed).length;
  const allTraces = items.flatMap((item) =>
    item.trace.map((step) => ({
      ...step,
      caseId: item.id,
      caseCategory: item.category,
    }))
  );

  return {
    modeUsed: "mock",
    allPassed: pythonOk && passedCount === items.length && items.length > 0,
    passedCount,
    totalCount: items.length,
    durationMs: Math.round(performance.now() - startedAt),
    items,
    allTraces,
    fallbackNotice,
  };
}
