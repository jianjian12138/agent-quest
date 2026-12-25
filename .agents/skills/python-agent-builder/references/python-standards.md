# Python Engineering Standards for AI Agent Development

Apply these modern Python standards (aligned with `learn-py.org` engineering chapters and Karpathy's simplicity principles) whenever writing or reviewing Python agent code.

## 1. Naming, Type Hints & Guard Clauses

- **Naming Conventions**:
  - Functions and variables: `snake_case` (verbs for functions like `fetch_error_log`, nouns for variables like `order_payload`, `is_/has_` prefixes for booleans like `is_authenticated`).
  - Classes and Data Models: `PascalCase` (`OrderTroubleshootAgent`, `EvalMetrics`).
  - Module-level constants: `UPPER_SNAKE_CASE` (`MAX_REACT_STEPS = 5`, `DEFAULT_TIMEOUT_SEC = 10`).

- **Mandatory Type Annotations**:
  - Annotate all tool functions and agent entry points so both human reviewers and schema generators understand the contract.

- **Guard Clauses (Early Returns)**:
  - Validate preconditions at the top of a function and return immediately. Never write arrow-shaped `if/else` pyramids.

```python
# Good: Guard clauses + type annotations + defensive .get()
def extract_order_context(payload: dict | None) -> dict:
    if not payload:
        return {"ok": False, "error": "Empty payload"}
    order_id = payload.get("order_id", "").strip()
    if not order_id.startswith("ORD"):
        return {"ok": False, "error": f"Invalid order_id: {order_id!r}"}
    return {"ok": True, "order_id": order_id}
```

## 2. Defensive LLM & I/O Handling

- **Sanitize LLM JSON Strings**:
  - LLMs frequently wrap JSON in ` ```json ... ``` ` fences. Always strip fences before calling `json.loads()`.

- **Dynamic Argument Unpacking (`**kwargs`) with Self-Healing**:
  - Dispatch tools via a dictionary registry (`TOOL_BOX[func_name](**func_args)`) wrapped in `try...except ( json.JSONDecodeError, TypeError, KeyError, Exception )`. Return the formatted error message back to the LLM as an observation rather than crashing the process.

- **HTTP Timeouts & Session Reuse**:
  - Every `requests` or `httpx` call must specify an explicit `timeout` (e.g., `timeout=10`).
  - Always pass a realistic `User-Agent` header and set `resp.encoding = "utf-8"` when scraping external web pages.

- **Cross-Platform File I/O (`pathlib`)**:
  - Use `from pathlib import Path` and the `/` operator. Always specify `encoding="utf-8"` on `.read_text()`, `.write_text()`, and `open()`.
  - When writing CSV files on Windows/Linux, always pass `newline=""` to `open()`.

- **Parameterized SQL Queries**:
  - When using `sqlite3` or database tools, always use `?` placeholders (`conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,))`). Never interpolate user or LLM strings into SQL via f-strings.

## 3. Data Structures, Generators & Concurrency

- **`@dataclass` and `Enum` Over Raw Tuples/Magic Numbers**:
  - Replace magic status codes (`1, 2, 3`) with `enum.Enum`.
  - Use `@dataclass` (with `field(default_factory=list)` for mutable defaults and `asdict()` for serialization) or `pydantic.BaseModel` for structured agent states.

- **`yield` Generators for Streaming & Progress**:
  - Use `yield` in multi-step workflows or token streams so callers (CLI, Streamlit, SSE endpoints) receive real-time incremental updates instead of blocking until completion.

- **Polite Async Concurrency (`asyncio.Semaphore`)**:
  - For batch evaluations or multi-page fetching, use `async def` + `asyncio.gather()` throttled by `asyncio.Semaphore(max_concurrent)` to avoid rate-limit `429` errors.

## 4. Logging, Testing & Modern Tooling (`uv`, `ruff`, `pytest`)

- **Structured Logging**:
  - Replace `print()` with `logging.getLogger(__name__)` in service modules. Use `logger.exception("...")` inside `except` blocks to capture full stack traces.

- **`pytest` Parameterized Testing**:
  - Test deterministic tools, regex extractors, and security guardrails using `@pytest.mark.parametrize`.

- **Data Analysis & Reporting Rules (`pandas`)**:
  - When summarizing skewed metrics (such as agent latency or token cost), always report the **median (`.median()`)** and **P95 quantile (`.quantile(0.95)`)** alongside the mean.
  - Structure analytical outputs into three distinct sections: **[Findings]** (objective data facts), **[Recommendations]** (actionable steps explicitly citing finding numbers, e.g., `(Basis: Finding 1, 2)`), and **[Limitations/Notes]** (stating proxy metrics and missing data boundaries).
