import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const LEVELS_DIR = path.join(ROOT_DIR, "src", "data", "levels");

// Mirror of src/lib/levelSchema.ts
const SpeakerSchema = z.enum(["林小满", "陈大锤", "老K", "阿智"]);

const StoryLineSchema = z.object({
  speaker: SpeakerSchema,
  role: z.string().min(1),
  text: z.string().min(1),
});

const HintItemSchema = z.object({
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  label: z.string().min(1),
  content: z.string().min(1),
});

const TestCaseSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  assertCode: z.string().min(1),
  failHint: z.string().min(1),
});

const TraceStepSchema = z.object({
  type: z.enum(["thought", "action", "observation", "error"]),
  title: z.string().min(1),
  content: z.string().min(1),
  toolName: z.string().min(1).optional(),
  toolArgs: z.string().min(1).optional(),
});

const CodeCheckRuleSchema = z.object({
  label: z.string().min(1),
  pattern: z.string().min(1),
  isRegex: z.boolean().optional(),
  failReason: z.string().min(1),
  failTrace: TraceStepSchema,
});

const GoldenCaseSchema = z.object({
  id: z.string().min(1),
  category: z.enum(["normal", "boundary", "injection"]),
  title: z.string().min(1),
  userInput: z.string().min(1),
  expectedBehavior: z.string().min(1),
  expectedTool: z.string().min(1),
  passTrace: z.array(TraceStepSchema).min(1),
  codeChecks: z.array(CodeCheckRuleSchema).min(1),
});

const LineNoteSchema = z.object({
  line: z.number().int().positive(),
  plain: z.string().min(1),
});

const LevelSchema = z.object({
  id: z.string().min(1),
  chapterId: z.string().min(1),
  order: z.number().int().positive(),
  track: z.enum(["main", "side", "treasure"]),
  mode: z.enum(["python", "agent"]).optional(),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  knowledgeTags: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)]),
  storyIntro: z.array(StoryLineSchema).min(2).max(4),
  plainGuide: z.object({
    summary: z.string().min(1),
    analogy: z.string().min(1),
    exampleCode: z.string().min(1),
    exampleExplanation: z.string().min(1),
  }),
  exampleLineNotes: z.array(LineNoteSchema).optional(),
  starterCode: z.string().min(1),
  hints: z.tuple([HintItemSchema, HintItemSchema, HintItemSchema]),
  solutionCode: z.string().min(1),
  solutionLineNotes: z.array(LineNoteSchema).optional(),
  testCases: z.array(TestCaseSchema).min(2),
  goldenCases: z.array(GoldenCaseSchema).min(3).optional(),
  reward: z.object({
    xp: z.number().int().positive(),
    equipmentName: z.string().min(1),
    equipmentDesc: z.string().min(1),
  }),
});

function matchesCodeRule(code, rule) {
  if (rule.isRegex) {
    return new RegExp(rule.pattern, "i").test(code);
  }
  return code.toLowerCase().includes(rule.pattern.toLowerCase());
}

function checkGoldenCases(code, goldenCases) {
  const results = goldenCases.map((gc) => {
    const failed = gc.codeChecks.find((rule) => !matchesCodeRule(code, rule));
    return {
      id: gc.id,
      category: gc.category,
      passed: !failed,
      failLabel: failed ? failed.label : null,
    };
  });
  return {
    passedCount: results.filter((r) => r.passed).length,
    totalCount: results.length,
    allPassed: results.every((r) => r.passed),
    results,
  };
}

const PYTHON_RUNNER = `
import io
import json
import sys
import traceback

_payload = json.loads(sys.stdin.read())
_user_code = _payload["code"]
_test_cases = _payload["testCases"]

_stdout_buf = io.StringIO()
_stderr_buf = io.StringIO()
_old_stdout = sys.stdout
_old_stderr = sys.stderr

_user_ns = {"__name__": "__main__"}
_raw_tb = None
_ok = True
_test_results = []

try:
    sys.stdout = _stdout_buf
    sys.stderr = _stderr_buf
    exec(compile(_user_code, "main.py", "exec"), _user_ns, _user_ns)
except Exception:
    _ok = False
    _raw_tb = traceback.format_exc()
finally:
    sys.stdout = _old_stdout
    sys.stderr = _old_stderr

_captured_stdout = _stdout_buf.getvalue()
_captured_stderr = _stderr_buf.getvalue()

for _tc in _test_cases:
    try:
        _assert_ns = {
            "_user_ns": _user_ns,
            "_captured_stdout": _captured_stdout,
            "_captured_stderr": _captured_stderr,
        }
        if not _ok:
            raise AssertionError("代码执行报错，未能通过本项检测")
        exec(compile(_tc["assertCode"], _tc["id"], "exec"), _assert_ns, _assert_ns)
        _test_results.append({
            "id": _tc["id"],
            "title": _tc["title"],
            "passed": True,
            "message": "断言通过",
        })
    except Exception as _ex:
        _test_results.append({
            "id": _tc["id"],
            "title": _tc["title"],
            "passed": False,
            "message": f"{type(_ex).__name__}: {_ex}",
        })

print(json.dumps({
    "ok": _ok,
    "stdout": _captured_stdout,
    "stderr": _captured_stderr,
    "rawTraceback": _raw_tb,
    "testResults": _test_results,
}, ensure_ascii=False))
`;

function detectPythonCommand() {
  for (const cmd of ["python", "python3"]) {
    const check = spawnSync(cmd, ["--version"], { encoding: "utf-8" });
    if (check.status === 0) return cmd;
  }
  throw new Error("未找到本地 Python 解释器（python / python3）");
}

function main() {
  const pythonCmd = detectPythonCommand();
  const files = fs
    .readdirSync(LEVELS_DIR)
    .filter((name) => /^ch[1-5]-\d+\.json$/i.test(name))
    .sort();

  if (files.length === 0) {
    console.error("❌ 未找到任何 ch1~ch5 关卡文件");
    process.exit(1);
  }

  console.log(`\n🔍 开始校验全量 5 大陆关卡（共 ${files.length} 个文件，使用 ${pythonCmd}）...\n`);

  const seenIds = new Set();
  const seenOrders = new Set();
  const continentCounts = new Map();
  let mainCount = 0;
  let sideCount = 0;
  let treasureCount = 0;
  let agentCount = 0;
  let failures = 0;

  for (const file of files) {
    const fullPath = path.join(LEVELS_DIR, file);
    let raw;
    try {
      raw = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch (err) {
      console.error(`❌ [JSON 解析失败] ${file}: ${err.message}`);
      failures++;
      continue;
    }

    const parsed = LevelSchema.safeParse(raw);
    if (!parsed.success) {
      console.error(`❌ [Zod 校验失败] ${file}:`);
      for (const issue of parsed.error.issues) {
        console.error(`   - ${issue.path.join(".")}: ${issue.message}`);
      }
      failures++;
      continue;
    }

    const level = parsed.data;
    if (seenIds.has(level.id)) {
      console.error(`❌ [ID 重复] ${file}: ${level.id}`);
      failures++;
      continue;
    }
    if (seenOrders.has(level.order)) {
      console.error(`❌ [order 重复] ${file}: ${level.order}`);
      failures++;
      continue;
    }
    seenIds.add(level.id);
    seenOrders.add(level.order);
    const continentPrefix = file.slice(0, 3).toLowerCase();
    continentCounts.set(continentPrefix, (continentCounts.get(continentPrefix) || 0) + 1);
    if (level.track === "main") mainCount++;
    if (level.track === "side") sideCount++;
    if (level.track === "treasure") treasureCount++;
    if (level.mode === "agent") agentCount++;

    if (level.mode === "agent" && (!level.goldenCases || level.goldenCases.length < 3)) {
      console.error(`❌ [Agent 关卡缺少三维黄金测试集] ${file}`);
      failures++;
      continue;
    }

    // Optional X-Ray line notes bounds check
    const noteChecks = [
      { name: "exampleLineNotes", notes: level.exampleLineNotes, code: level.plainGuide.exampleCode },
      { name: "solutionLineNotes", notes: level.solutionLineNotes, code: level.solutionCode },
    ];
    let notesOk = true;
    for (const nc of noteChecks) {
      if (!nc.notes) continue;
      const lineCount = nc.code.split(/\r?\n/).length;
      const seen = new Set();
      for (const note of nc.notes) {
        if (note.line > lineCount) {
          console.error(`❌ [${nc.name} 行号越界] ${file}: 第 ${note.line} 行 > 总行数 ${lineCount}`);
          notesOk = false;
        }
        if (seen.has(note.line)) {
          console.error(`❌ [${nc.name} 行号重复] ${file}: 第 ${note.line} 行`);
          notesOk = false;
        }
        seen.add(note.line);
      }
    }
    if (!notesOk) {
      failures++;
      continue;
    }

    // Run solutionCode against testCases in isolated temp directory
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `aq-${level.id}-`));
    const start = Date.now();
    try {
      const payload = JSON.stringify({
        code: level.solutionCode,
        testCases: level.testCases,
      });
      const proc = spawnSync(pythonCmd, ["-X", "utf8", "-c", PYTHON_RUNNER], {
        cwd: tmpDir,
        input: payload,
        encoding: "utf-8",
        env: { ...process.env, PYTHONIOENCODING: "utf-8" },
      });

      const elapsed = Date.now() - start;
      if (proc.status !== 0) {
        console.error(`❌ [Python 进程异常] ${level.id}: ${proc.stderr || proc.stdout}`);
        failures++;
        continue;
      }

      const result = JSON.parse(proc.stdout.trim());
      const passedCount = result.testResults.filter((t) => t.passed).length;
      const totalCount = result.testResults.length;
      const allPassed = result.ok && passedCount === totalCount;
      const trackIcon =
        level.mode === "agent"
          ? "🛡️"
          : level.track === "main"
            ? "🔥"
            : level.track === "treasure"
              ? "💡"
              : "⭐";

      let mockOk = true;
      let mockSuffix = "";
      if (level.mode === "agent" && level.goldenCases) {
        const solMock = checkGoldenCases(level.solutionCode, level.goldenCases);
        const starterMock = checkGoldenCases(level.starterCode, level.goldenCases);
        const cats = new Set(level.goldenCases.map((g) => g.category));
        const hasAll3D =
          cats.has("normal") && cats.has("boundary") && cats.has("injection");

        mockOk = solMock.allPassed && !starterMock.allPassed && hasAll3D;
        mockSuffix = ` | Mock ${solMock.passedCount}/${solMock.totalCount} (starter ${starterMock.passedCount}/${starterMock.totalCount})`;

        if (!mockOk) {
          console.error(`❌ ${level.id.padEnd(7)} ${trackIcon}  Mock 校验失败${mockSuffix} | ${level.title}`);
          if (!hasAll3D) {
            console.error("   - 缺少完整的 normal / boundary / injection 三维分类");
          }
          if (!solMock.allPassed) {
            for (const r of solMock.results.filter((x) => !x.passed)) {
              console.error(`   - solutionCode 未通过 [${r.id}]: 缺少 ${r.failLabel}`);
            }
          }
          if (starterMock.allPassed) {
            console.error("   - starterCode 不应直接通过全部黄金测试集！");
          }
        }
      }

      if (allPassed && mockOk) {
        console.log(
          `✅ ${level.id.padEnd(7)} ${trackIcon}  Zod OK | 断言 ${passedCount}/${totalCount} 通过${mockSuffix} | ${String(elapsed).padStart(4)}ms | ${level.title}`
        );
      } else if (!allPassed) {
        console.error(
          `❌ ${level.id.padEnd(7)} ${trackIcon}  断言失败 ${passedCount}/${totalCount} | ${level.title}`
        );
        if (result.rawTraceback) {
          console.error(`   Traceback:\n${result.rawTraceback}`);
        }
        for (const tc of result.testResults) {
          if (!tc.passed) {
            console.error(`   - [${tc.id}] ${tc.title} -> ${tc.message}`);
          }
        }
        failures++;
      } else {
        failures++;
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  console.log("\n------------------------------------------------------------");
  const breakdown = ["ch1", "ch2", "ch3", "ch4", "ch5"]
    .map((k) => `${k}:${continentCounts.get(k) || 0}`)
    .join(" | ");
  console.log(
    `📊 汇总：共 ${files.length} 关（${breakdown}）| 🔥 主线 ${mainCount} / ⭐ 支线 ${sideCount} / 💡 藏宝 ${treasureCount}（其中 🛡️ Agent Boss ${agentCount} 关），失败 ${failures} 关`
  );

  if (files.length !== 62 || agentCount !== 5) {
    console.warn(
      `⚠️  结构提醒：预期 62 关（57 关 Python + 5 Boss 关），当前 ${files.length} 关（Agent Boss ${agentCount} 关）`
    );
  }

  if (failures > 0) {
    console.error("\n❌ 关卡校验未通过，请修复上述问题。\n");
    process.exit(1);
  }

  console.log("\n🎉 全部 62 关 Zod Schema + solutionCode + Mock 3D 验收通过！\n");
}

main();
