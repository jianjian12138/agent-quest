# Tier L2: Large-Scale Enterprise Agent Architecture & Templates

Load this reference when building or refactoring **Tier L2 Enterprise Agent Systems** (projects with `> 5` tools, multi-team collaboration, cross-day persistent sessions, Human-in-the-Loop approvals, or high-concurrency production deployment).

## Pillar 1: Domain-Driven Modular `src/` Package Layout

Never put 20+ tools or 10 agent roles into a single `tools.py` or `prompts.py`. Partition by architectural layer and business domain so multiple engineers can work in parallel without Git merge conflicts:

```text
enterprise_agent_system/
├── pyproject.toml                  # uv dependencies, ruff & pytest config
├── src/
│   └── agent_core/
│       ├── __init__.py
│       ├── config.py               # Typed settings (env vars, model endpoints, limits)
│       ├── schemas/                # Shared @dataclass / Pydantic contracts & Enums
│       │   ├── state.py            # AgentState, CheckpointRecord, ApprovalStatus
│       │   └── events.py           # StreamEvent payloads for UI/SSE
│       ├── observability/          # Pillar 4: Distributed trace_id & token ledger
│       │   └── telemetry.py
│       ├── memory/                 # Pillar 3: Persistent checkpointer & compactor
│       │   ├── checkpointer.py     # SQLite / Redis state persistence by thread_id
│       │   └── compactor.py        # Sliding-window context summarization
│       ├── tools/                  # Pillar 2: Domain-partitioned tool registries
│       │   ├── registry.py         # @register_tool decorator & domain router
│       │   ├── order_tools.py      # Order domain tools
│       │   ├── payment_tools.py    # Payment domain tools
│       │   └── devops_tools.py     # Log & deployment domain tools
│       ├── agents/                 # Specialized domain sub-agents
│       │   ├── triage_router.py    # Intent classifier & domain dispatcher
│       │   └── domain_worker.py    # Scoped ReAct worker (loads only domain tools)
│       ├── orchestrator/           # Pillar 3: Deterministic State Graph engine
│       │   └── graph.py            # Node transitions & Human-in-the-Loop gates
│       └── api/                    # FastAPI async endpoints & webhook handlers
│           └── server.py
└── tests/
    ├── unit/                       # Zero-token deterministic tool & state tests
    └── evals/                      # 3D Golden Dataset trajectory & judge benchmarks
```

## Pillar 2: Dynamic Tool Registry & Domain Router (Solving 50+ Tool Bloat)

When a system has 30-100 tools, passing all schemas to the LLM burns 5,000+ tokens per turn and causes tool-selection hallucinations. Use a **Domain-Tagged Tool Registry** so each turn only loads the 3-5 tools matching the active domain:

```python
# src/agent_core/tools/registry.py
from dataclasses import dataclass
from typing import Callable

@dataclass
class ToolEntry:
    name: str
    domain: str
    func: Callable
    schema: dict
    requires_approval: bool = False  # High-risk write/delete tools set True

class ToolRegistry:
    def __init__(self):
        self._tools: dict[str, ToolEntry] = {}

    def register(self, domain: str, schema: dict, requires_approval: bool = False):
        """Decorator to register a tool under a specific business domain."""
        def _decorator(func: Callable):
            name = schema["function"]["name"]
            self._tools[name] = ToolEntry(
                name=name,
                domain=domain,
                func=func,
                schema=schema,
                requires_approval=requires_approval,
            )
            return func
        return _decorator

    def get_Schemas_by_domains(self, domains: list[str]) -> list[dict]:
        """Return ONLY the tool schemas belonging to the active domain(s)."""
        return [
            entry.schema
            for entry in self._tools.values()
            if entry.domain in domains or entry.domain == "common"
        ]

    def get_entry(self, name: str) -> ToolEntry:
        if name not in self._tools:
            raise KeyError(f"Unregistered tool: {name}")
        return self._tools[name]

# Usage example:
registry = ToolRegistry()

@registry.register(
    domain="payment",
    requires_approval=True,
    schema={
        "type": "function",
        "function": {
            "name": "refund_order",
            "description": "Issue a refund for a paid order (requires human approval if > 500 CNY).",
            "parameters": {
                "type": "object",
                "properties": {"order_id": {"type": "string"}, "amount": {"type": "number"}},
                "required": ["order_id", "amount"],
            },
        },
    },
)
def refund_order(order_id: str, amount: float) -> str:
    return f"Refunded {amount:.2f} for {order_id}"
```

## Pillar 3: Persistent State Checkpointer, Human-in-the-Loop & Context Compactor

Large enterprise tasks often span hours or days (for example, pausing an agent when it wants to call a high-risk tool like `refund_order`, waiting for a manager's Feishu approval, and resuming from the exact step). Combine **SQLite State Checkpointing** with **Sliding-Window Context Compaction**:

```python
# src/agent_core/memory/checkpointer.py
import json
import sqlite3
from dataclasses import dataclass, field, asdict

@dataclass
class AgentState:
    thread_id: str
    status: str = "RUNNING"  # RUNNING | WAITING_APPROVAL | COMPLETED | FAILED
    active_domain: str = "common"
    summary: str = ""        # Compacted summary of older conversation turns
    messages: list[dict] = field(default_factory=list)
    pending_tool_call: dict | None = None

class SQLiteCheckpointer:
    """Persist and resume AgentState across process restarts or approval waits."""
    def __init__(self, db_path: str = ":memory:"):
        self.conn = sqlite3.connect(db_path)
        with self.conn:
            self.conn.execute(
                "CREATE TABLE IF NOT EXISTS checkpoints (thread_id TEXT PRIMARY KEY, state_json TEXT)"
            )

    def save(self, state: AgentState) -> None:
        payload = json.dumps(asdict(state), ensure_ascii=False)
        with self.conn:
            self.conn.execute(
                "INSERT OR REPLACE INTO checkpoints VALUES (?, ?)",
                (state.thread_id, payload),
            )

    def load(self, thread_id: str) -> AgentState | None:
        cur = self.conn.execute("SELECT state_json FROM checkpoints WHERE thread_id = ?", (thread_id,))
        row = cur.fetchone()
        if not row:
            return None
        return AgentState(**json.loads(row[0]))

def compact_context_window(state: AgentState, summarizer_fn, max_messages: int = 10, keep_recent: int = 4) -> None:
    """Prevent token explosion in long sessions by folding older turns into state.summary."""
    if len(state.messages) <= max_messages:
        return
    old_slice = state.messages[:-keep_recent]
    recent_slice = state.messages[-keep_recent:]
    new_summary = summarizer_fn(state.summary, old_slice)
    state.summary = new_summary
    state.messages = [
        {"role": "system", "content": f"[Prior Conversation Summary]: {state.summary}"},
        *recent_slice,
    ]
```

### Human-in-the-Loop Approval Gate Pattern

Before executing any tool where `entry.requires_approval is True`, pause execution, save the checkpoint with `status = "WAITING_APPROVAL"`, and return an approval card to the caller:

```python
def execute_step_with_approval_gate(state: AgentState, tool_call: dict, registry: ToolRegistry, checkpointer: SQLiteCheckpointer) -> str:
    entry = registry.get_entry(tool_call["name"])
    args = json.loads(tool_call["arguments"])

    # Gate: Pause execution and persist state if tool requires human sign-off
    if entry.requires_approval and state.status != "APPROVED_BY_HUMAN":
        state.status = "WAITING_APPROVAL"
        state.pending_tool_call = tool_call
        checkpointer.save(state)
        return f"[PAUSED] High-risk tool '{entry.name}' with args {args} requires human approval (thread_id={state.thread_id})."

    # Once approved (or if no approval needed), execute tool and reset status
    state.status = "RUNNING"
    state.pending_tool_call = None
    result = entry.func(**args)
    checkpointer.save(state)
    return str(result)
```

## Pillar 4: Distributed Trace Context (`contextvars`) & Token Cost Ledger

In multi-user, multi-agent services, use Python's standard `contextvars` so every log line and sub-agent call automatically attaches the request's `trace_id` and records token usage without polluting function signatures:

```python
# src/agent_core/observability/telemetry.py
import contextvars
import time
from dataclasses import dataclass, field

current_trace_id: contextvars.ContextVar[str] = contextvars.ContextVar("current_trace_id", default="tr_none")

@dataclass
class TokenLedger:
    trace_id: str
    prompt_tokens: int = 0
    completion_tokens: int = 0
    tool_calls_count: int = 0
    step_latencies_ms: list[float] = field(default_factory=list)

    def record_llm_usage(self, prompt_tok: int, compl_tok: int, elapsed_ms: float) -> None:
        self.prompt_tokens += prompt_tok
        self.completion_tokens += compl_tok
        self.step_latencies_ms.append(round(elapsed_ms, 1))

    @property
    def total_tokens(self) -> int:
        return self.prompt_tokens + self.completion_tokens
```
