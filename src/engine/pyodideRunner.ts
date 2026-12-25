import type { TestCase } from "@/lib/levelSchema";

export interface PyodideLoadStatus {
  state: "idle" | "loading" | "ready" | "error";
  message: string;
  progress: number;
}

export interface TestCaseResult {
  id: string;
  title: string;
  passed: boolean;
  message: string;
}

export interface PythonRunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  errorTitle: string | null;
  friendlyHint: string | null;
  rawTraceback: string | null;
  durationMs: number;
  timedOut: boolean;
}

export interface GradeResult extends PythonRunResult {
  testResults: TestCaseResult[];
  allPassed: boolean;
}

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: {
    get: (name: string) => unknown;
    set: (name: string, value: unknown) => void;
    delete: (name: string) => void;
  };
}

declare global {
  interface Window {
    loadPyodide?: (config: { indexURL: string }) => Promise<PyodideInstance>;
  }
  // Global singleton cache across HMR and re-renders
  // eslint-disable-next-line no-var
  var __agentQuestPyodide: PyodideInstance | undefined;
  // eslint-disable-next-line no-var
  var __agentQuestPyodidePromise: Promise<PyodideInstance> | undefined;
}

const PYODIDE_VERSION = "0.27.5";
const PYODIDE_CDN_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const EXECUTION_TIMEOUT_MS = 5000;

function injectScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (window.loadPyodide) {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Pyodide 脚本加载失败")),
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("无法连接 Pyodide CDN，请检查网络后重试"));
    document.head.appendChild(script);
  });
}

export async function loadPyodideSingleton(
  onProgress?: (status: PyodideLoadStatus) => void
): Promise<PyodideInstance> {
  if (typeof window === "undefined") {
    throw new Error("Pyodide 只能在浏览器端运行");
  }

  if (globalThis.__agentQuestPyodide) {
    onProgress?.({
      state: "ready",
      message: "Python 大脑已就绪",
      progress: 100,
    });
    return globalThis.__agentQuestPyodide;
  }

  if (globalThis.__agentQuestPyodidePromise) {
    onProgress?.({
      state: "loading",
      message: "正在唤醒阿智的 Python 大脑...",
      progress: 55,
    });
    const instance = await globalThis.__agentQuestPyodidePromise;
    onProgress?.({
      state: "ready",
      message: "Python 大脑已就绪",
      progress: 100,
    });
    return instance;
  }

  globalThis.__agentQuestPyodidePromise = (async () => {
    try {
      onProgress?.({
        state: "loading",
        message: "正在唤醒阿智的 Python 大脑（首次约 3~5 秒）...",
        progress: 25,
      });

      await injectScript(`${PYODIDE_CDN_BASE}pyodide.js`);

      onProgress?.({
        state: "loading",
        message: "正在装载 Python 3.12 WebAssembly 内核...",
        progress: 65,
      });

      if (!window.loadPyodide) {
        throw new Error("Pyodide 加载器未正确初始化");
      }

      const pyodide = await window.loadPyodide({
        indexURL: PYODIDE_CDN_BASE,
      });

      globalThis.__agentQuestPyodide = pyodide;
      onProgress?.({
        state: "ready",
        message: "Python 大脑已就绪",
        progress: 100,
      });
      return pyodide;
    } catch (err) {
      globalThis.__agentQuestPyodidePromise = undefined;
      onProgress?.({
        state: "error",
        message:
          err instanceof Error ? err.message : "Pyodide 初始化失败，请刷新重试",
        progress: 0,
      });
      throw err;
    }
  })();

  return globalThis.__agentQuestPyodidePromise;
}

export function formatFriendlyError(rawError: string): {
  title: string;
  hint: string;
} {
  if (/invalid character ['"]?[（()）【】“”‘’，；：]/i.test(rawError)) {
    return {
      title: "语法报错：混入了中文标点",
      hint: "老 K 提醒：Python 的括号 ()、引号 \"\"、逗号 , 和冒号 : 必须用英文半角输入法敲哦！",
    };
  }
  if (/SyntaxError/i.test(rawError)) {
    const lineMatch = rawError.match(/line (\d+)/i);
    const lineTip = lineMatch ? `检查第 ${lineMatch[1]} 行附近` : "检查代码末尾";
    return {
      title: "语法报错（SyntaxError）",
      hint: `老 K 提醒：${lineTip}是不是少了冒号 :、引号没配对，或者不小心用了中文标点？`,
    };
  }
  if (/IndentationError|TabError/i.test(rawError)) {
    return {
      title: "缩进报错（IndentationError）",
      hint: "老 K 提醒：if / for 冒号后面的下一行要空出 4 个空格（按一次 Tab），同一层级的缩进必须对齐！",
    };
  }
  if (/NameError/i.test(rawError)) {
    const varMatch = rawError.match(/name '([^']+)' is not defined/i);
    const varName = varMatch ? `「${varMatch[1]}」` : "这个变量";
    return {
      title: "未定义名称（NameError）",
      hint: `老 K 提醒：阿智不认识 ${varName}，检查一下是不是拼写错啦，或者纯文字忘了加双引号 \"\"？`,
    };
  }
  if (/TypeError/i.test(rawError)) {
    return {
      title: "类型不匹配（TypeError）",
      hint: "老 K 提醒：是不是把文字（字符串）和数字混在一起直接相加或比较啦？",
    };
  }
  if (/KeyError/i.test(rawError)) {
    return {
      title: "找不到键名（KeyError）",
      hint: "老 K 提醒：字典里没有这个标签，试试用 .get(\"键名\", 默认值) 安全读取！",
    };
  }
  return {
    title: "运行出错了",
    hint: "老 K 提醒：别慌，点开下方「展开详细报错」看看最后一行红字，或者打开 L1 提示对比一下思路。",
  };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(`__TIMEOUT__:${timeoutMs}`));
    }, timeoutMs);

    promise
      .then((value) => {
        window.clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        window.clearTimeout(timer);
        reject(err);
      });
  });
}

async function executeInternal(
  code: string,
  testCases?: TestCase[],
  onProgress?: (status: PyodideLoadStatus) => void
): Promise<GradeResult> {
  const start = performance.now();
  const pyodide = await loadPyodideSingleton(onProgress);

  // Build isolated runner script using JSON-encoded payloads (safe for quotes/newlines)
  const payload = JSON.stringify({
    code,
    testCases: testCases ?? [],
  });

  const runnerScript = `
import ast
import inspect
import io
import json
import sys
import traceback

_payload = json.loads(${JSON.stringify(payload)})
_user_code = _payload["code"]
_test_cases = _payload["testCases"]

class _AsyncioRunToAwait(ast.NodeTransformer):
    def __init__(self):
        self.replaced = False
    def visit_Call(self, node):
        self.generic_visit(node)
        if (
            isinstance(node.func, ast.Attribute)
            and node.func.attr == "run"
            and isinstance(node.func.value, ast.Name)
            and node.func.value.id == "asyncio"
            and len(node.args) == 1
        ):
            self.replaced = True
            return ast.copy_location(ast.Await(value=node.args[0]), node)
        return node

async def _aq_exec_source(_src, _filename, _ns):
    _tree = ast.parse(_src, _filename, "exec")
    _transformer = _AsyncioRunToAwait()
    _new_tree = _transformer.visit(_tree)
    if _transformer.replaced:
        ast.fix_missing_locations(_new_tree)
        _code_obj = compile(_new_tree, _filename, "exec", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT)
        _ret = eval(_code_obj, _ns, _ns)
        if inspect.iscoroutine(_ret):
            await _ret
    else:
        exec(compile(_tree, _filename, "exec"), _ns, _ns)

_stdout_buf = io.StringIO()
_stderr_buf = io.StringIO()
_old_stdout = sys.stdout
_old_stderr = sys.stderr

# Fresh isolated namespace per execution (never pollutes across runs/levels)
_user_ns = {"__name__": "__main__"}
_raw_tb = None
_ok = True
_test_results = []

try:
    sys.stdout = _stdout_buf
    sys.stderr = _stderr_buf
    await _aq_exec_source(_user_code, "main.py", _user_ns)
except Exception:
    _ok = False
    _raw_tb = traceback.format_exc()
finally:
    sys.stdout = _old_stdout
    sys.stderr = _old_stderr

_captured_stdout = _stdout_buf.getvalue()
_captured_stderr = _stderr_buf.getvalue()

if _test_cases:
    for _tc in _test_cases:
        try:
            _assert_ns = {
                "_user_ns": _user_ns,
                "_captured_stdout": _captured_stdout,
                "_captured_stderr": _captured_stderr,
            }
            if not _ok:
                raise AssertionError("代码执行报错，未能通过本项检测")
            await _aq_exec_source(_tc["assertCode"], _tc["id"], _assert_ns)
            _test_results.append({
                "id": _tc["id"],
                "title": _tc["title"],
                "passed": True,
                "message": "断言通过",
            })
        except AssertionError as _ae:
            _detail = str(_ae).strip() or _tc["failHint"]
            _test_results.append({
                "id": _tc["id"],
                "title": _tc["title"],
                "passed": False,
                "message": _detail,
            })
        except Exception as _ex:
            _test_results.append({
                "id": _tc["id"],
                "title": _tc["title"],
                "passed": False,
                "message": f"{_tc['failHint']} ({type(_ex).__name__})",
            })

json.dumps({
    "ok": _ok,
    "stdout": _captured_stdout,
    "stderr": _captured_stderr,
    "rawTraceback": _raw_tb,
    "testResults": _test_results,
}, ensure_ascii=False)
`;

  try {
    const rawJson = await withTimeout(
      pyodide.runPythonAsync(runnerScript),
      EXECUTION_TIMEOUT_MS
    );
    const parsed = JSON.parse(String(rawJson)) as {
      ok: boolean;
      stdout: string;
      stderr: string;
      rawTraceback: string | null;
      testResults: TestCaseResult[];
    };

    const friendly = parsed.rawTraceback
      ? formatFriendlyError(parsed.rawTraceback)
      : null;

    const allPassed =
      parsed.ok &&
      parsed.testResults.length > 0 &&
      parsed.testResults.every((t) => t.passed);

    return {
      ok: parsed.ok,
      stdout: parsed.stdout,
      stderr: parsed.stderr,
      errorTitle: friendly?.title ?? null,
      friendlyHint: friendly?.hint ?? null,
      rawTraceback: parsed.rawTraceback,
      durationMs: Math.round(performance.now() - start),
      timedOut: false,
      testResults: parsed.testResults,
      allPassed,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isTimeout = msg.startsWith("__TIMEOUT__:");
    return {
      ok: false,
      stdout: "",
      stderr: "",
      errorTitle: isTimeout ? "执行超时（超过 5 秒）" : "运行器异常",
      friendlyHint: isTimeout
        ? "老 K 提醒：代码可能出现了死循环（比如 while True 忘了写 break），检查一下循环终止条件！"
        : "老 K 提醒：浏览器 Python 沙箱遇到意外错误，请尝试刷新页面后再试一次。",
      rawTraceback: isTimeout ? "ExecutionTimeoutError: exceeded 5000ms" : msg,
      durationMs: Math.round(performance.now() - start),
      timedOut: isTimeout,
      testResults: (testCases ?? []).map((tc) => ({
        id: tc.id,
        title: tc.title,
        passed: false,
        message: isTimeout ? "代码执行超时，未能完成判题" : "运行异常，未能完成判题",
      })),
      allPassed: false,
    };
  }
}

export async function runPythonCode(
  code: string,
  onProgress?: (status: PyodideLoadStatus) => void
): Promise<PythonRunResult> {
  const result = await executeInternal(code, undefined, onProgress);
  return {
    ok: result.ok,
    stdout: result.stdout,
    stderr: result.stderr,
    errorTitle: result.errorTitle,
    friendlyHint: result.friendlyHint,
    rawTraceback: result.rawTraceback,
    durationMs: result.durationMs,
    timedOut: result.timedOut,
  };
}

export async function gradeSubmission(
  code: string,
  testCases: TestCase[],
  onProgress?: (status: PyodideLoadStatus) => void
): Promise<GradeResult> {
  return executeInternal(code, testCases, onProgress);
}
