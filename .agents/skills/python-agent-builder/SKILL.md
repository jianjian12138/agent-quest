---
name: python-agent-builder
description: Design, build, refactor, and evaluate production-ready Python AI Agents (from lightweight 4-file scripts to large-scale multi-agent enterprise systems) using Andrej Karpathy's 4 coding principles, L1/L2 adaptive scale triage, incremental snowball development (v0.1 to v1.0), and modern Python standards. Use whenever the user asks to develop an AI Agent, build a LLM workflow, add Function Calling or MCP tools, implement RAG chunking and hybrid retrieval, orchestrate stateful Multi-Agent graphs with checkpointing, or write automated agent evaluations (LLM-as-a-Judge and pytest trajectory checks).
---

# python-agent-builder

Build reliable, token-efficient Python AI Agents at any scale by combining Andrej Karpathy's behavioral coding discipline, L1/L2 adaptive architecture triage, incremental snowball development, and modern Python engineering standards.

## When to Use

- Creating a new AI Agent, LLM workflow, or tool-calling assistant in Python (single-task or enterprise-scale)
- Scaling an agent system to handle 10-100+ tools, long-running multi-day sessions, or Human-in-the-Loop approvals
- Adding Function Calling tools, dynamic tool routing, MCP integrations, or API wrappers
- Implementing RAG document chunking, hybrid retrieval, or anti-hallucination guardrails
- Designing Multi-Agent collaboration pipelines or deterministic State Graphs with persistent checkpointing
- Building automated evaluation suites (`pytest` trajectory checks and `LLM-as-a-Judge` benchmarks)

## Core Behavioral Principles (Karpathy Guidelines)

Follow these four behavioral constraints before and during every coding step:

1. **Think Before Coding (No Silent Assumptions)**
   - State assumptions explicitly before writing implementation code.
   - If input formats, tool boundaries, scale requirements, or error policies are ambiguous, present concrete options and ask first instead of guessing silently.
   - Push back when a requested architecture is overcomplicated; propose a deterministic workflow when an autonomous loop is unnecessary.

2. **Simplicity First (Minimum Viable Code for the Current Scale)**
   - Match architecture complexity strictly to the project's scale tier (L1 Agile vs. L2 Enterprise).
   - Never force L2 enterprise boilerplate onto an L1 lightweight task, and never rely on fragile single-file globals for an L2 multi-domain system.

3. **Surgical Changes (Touch Only What You Must)**
   - When modifying an existing agent project, edit only the lines required by the request.
   - Match the existing code style and module structure; never refactor unrelated working functions.
   - Clean up unused imports or dead variables created by your own edits.

4. **Goal-Driven Execution (Verify Every Step)**
   - Translate vague requests into verifiable execution goals: `[Step] -> verify: [runnable check]`.
   - Never deliver untested agent code; execute a verification test after every incremental stage.

## Step-by-Step Agent Development Workflow

### Step 0: L1 / L2 Scale Triage (Select the Right Gearbox First)

Before creating files, classify the project into **Tier L1** or **Tier L2**:

- **Tier L1 (Agile / Single-Domain Agent)**:
  - **Criteria**: `<= 5` tools, single-session memory, single developer or small script (`< 500` lines).
  - **Architecture**: Use the **4-File Layout** (`config.py`, `prompts.py`, `tools.py`, `main_agent.py`) and the 35-line native ReAct loop in `references/agent-templates.md`.
- **Tier L2 (Enterprise / Large-Scale Agent System)**:
  - **Criteria**: `> 5` tools (up to 100+), multi-domain sub-agents, cross-day persistent memory / Human-in-the-Loop approval interrupts, high concurrency, or multi-developer team collaboration.
  - **Architecture**: Read `references/large-scale-architecture.md` and apply the four enterprise pillars: (1) Domain-Driven `src/` Package Layout, (2) Dynamic Tool Registry & Domain Router, (3) Stateful Graph Orchestrator with SQLite/Redis Checkpointer & Context Compaction, and (4) `contextvars` Distributed Trace & Token Cost Ledger.

### Step 1: 4-Panel Boundary Blueprint (Before Touching Code)

Define four concrete boundaries before creating files:

- **Input Contract**: Exact user input parameters, types, and missing-parameter fallback behavior.
- **Tools & Permissions**: Specific local functions or external APIs the agent can invoke (enforce read-only vs. write safety and approval gates).
- **Output Schema**: Strict Markdown table or JSON schema (`@dataclass` or `pydantic.BaseModel`).
- **Guardrails & Limits**: Maximum loop iterations (`max_steps = 5`), network timeouts (`timeout = 10`), context window compaction thresholds, and anti-injection rules.

### Step 2: Project Layout Selection

- **For Tier L1 Projects (4-File Layout)**:
```text
<agent_project>/
├── pyproject.toml       # Dependencies managed via uv and checked via ruff
├── config.py            # API keys (via os.getenv), base_url, model name, and constants
├── prompts.py           # Structured System Prompts (Role, SOP, Checklist, Output Schema)
├── tools.py             # Tool functions (with type hints and docstrings) + TOOLS_MENU schema
├── main_agent.py        # Core workflow or ReAct loop (~40 lines) + streaming generator
└── tests/
    └── test_eval.py     # Golden dataset trajectory assertions and LLM-as-a-Judge suite
```

- **For Tier L2 Projects (Modular `src/` Package Layout)**:
  - Follow the domain-partitioned `src/<pkg_name>/` structure in `references/large-scale-architecture.md` (`schemas/`, `tools/`, `memory/`, `agents/`, `orchestrator/`, `observability/`, `api/`).

### Step 3: Snowball Incremental Implementation (v0.1 to v1.0)

Never write a complex agent in a single unverified pass. Build and verify in four incremental stages:

- **Stage v0.1 (Minimal Brain & Schema Check)**: Connect the LLM client (or mock brain), send a single prompt, strip Markdown fences (`.strip().replace("```json", "")`), and validate output parsing.
- **Stage v0.2 (Zero-Token Tool & State Self-Test)**: Implement tool functions and state checkpointers using deterministic local tests (`pytest`) before connecting the LLM (0 token cost).
- **Stage v0.3 (Single-Turn Routing & Tool Selection Check)**: Verify that the domain router filters the tool menu down to `<= 5` relevant tools and that the LLM emits valid `tool_calls` JSON arguments.
- **Stage v1.0 (Full Loop / State Graph & Self-Healing)**: Assemble the ReAct loop or State Graph, wire up `try...except` observation self-healing, enable context compaction, and run end-to-end verification.

### Step 4: 3D Golden Evaluation & Delivery Shell

1. **Verify with a 3D Golden Dataset**:
   - **Normal Happy Path (50%)**: Verify accurate tool routing, selection, and argument extraction.
   - **Missing/Boundary Inputs (30%)**: Verify the agent asks clarifying questions instead of hallucinating default IDs or environments.
   - **Adversarial/Prompt Injection (20%)**: Verify the agent refuses destructive commands or triggers a Human-in-the-Loop interrupt before high-risk actions.

2. **Attach a Delivery Shell (Optional)**:
   - Keep the core agent engine pure, then wrap it in `argparse` (CLI), `streamlit` (Web UI), or `fastapi` (Webhook/API).

## Python Engineering Standards Summary

Consult `references/python-standards.md` for full code patterns. Enforce these baseline rules in all generated Python code:

- **Type Hints & Data Structures**: Add type annotations to all function signatures. Use `@dataclass` or `pydantic.BaseModel` for structured payloads and `Enum` for fixed states.
- **Defensive Dictionary & JSON Handling**: Always use `dict.get("key", default)` instead of `dict["key"]`. Clean LLM JSON outputs before `json.loads()` and catch `json.JSONDecodeError`.
- **Guard Clauses Over Deep Nesting**: Return early on invalid inputs at the top of functions; avoid nesting `if/else` deeper than 2 levels.
- **Modern File, Path & Logging Practices**: Use `pathlib.Path` with `encoding="utf-8"`. Use `logging` (with `contextvars` trace IDs in L2 systems) instead of bare `print()`.
- **Concurrency & Streaming**: Use `yield` generators for real-time step progress. Use `async def` + `asyncio.gather()` + `asyncio.Semaphore(N)` for concurrent I/O and batch evaluations.

## Bundled References

Read the bundled reference files in this skill directory based on your task and scale tier:

- `references/python-standards.md`: Production Python coding rules, defensive patterns, `uv`/`ruff`/`pytest` configuration, and data analysis reporting rules.
- `references/agent-templates.md`: Tier L1 minimal templates (Structured JSON, 35-line ReAct Loop, Section-Based Hybrid RAG, Multi-Agent Reflection, Async Eval Runner).
- `references/large-scale-architecture.md`: Tier L2 enterprise patterns (Modular `src/` layout, Dynamic Tool Registry & Router for 50+ tools, Stateful Graph Orchestrator with SQLite Checkpointer & Human-in-the-Loop Interrupts, Sliding-Window Context Compactor, and `contextvars` Token/Trace Telemetry).

## Gotchas

- **Dumping 20+ tools into a single LLM prompt**: In L2 projects, passing all tool schemas on every turn wastes thousands of tokens and degrades tool selection accuracy. Always use the Domain Tool Router (`references/large-scale-architecture.md`) to filter tools to `<= 5` per turn.
- **Unbounded message history growth**: Long-running sessions will exceed context limits or spike token bills unless old tool outputs are compacted via sliding-window summarization.
- **Forgetting to append tool observations**: Both the assistant's `tool_calls` message and each resulting `role="tool"` observation message must be appended to `messages`.
- **Using blocking calls inside async functions**: Never call `time.sleep()` or synchronous `requests.get()` inside an `async def` coroutine; use `await asyncio.sleep()` and `httpx.AsyncClient` instead.
