# Minimal Production Templates for Python AI Agents

Use these battle-tested, minimal templates when scaffolding agent projects.

## Template 1: Structured JSON Output & Fence Sanitizer

```python
import json

def parse_llm_json(raw_text: str) -> dict:
    """Strip Markdown code fences and safely parse LLM JSON output."""
    clean = raw_text.strip().replace("```json", "").replace("```", "").strip()
    try:
        return json.loads(clean)
    except json.JSONDecodeError as err:
        return {"ok": False, "error": f"Invalid JSON ({err.msg})", "raw": raw_text}
```

## Template 2: Native 35-Line ReAct Tool-Calling Loop (with Self-Healing)

```python
import json
import logging
from openai import OpenAI

logger = logging.getLogger("ReActAgent")

def run_react_agent(
    client: OpenAI,
    model: str,
    system_prompt: str,
    user_task: str,
    tool_box: dict,
    tools_menu: list[dict],
    max_steps: int = 5,
) -> str:
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_task},
    ]

    for step in range(1, max_steps + 1):
        logger.info("ReAct step %d/%d", step, max_steps)
        resp = client.chat.completions.create(
            model=model,
            messages=messages,
            tools=tools_menu,
            temperature=0.1,
        )
        msg = resp.choices[0].message
        messages.append(msg)

        if not msg.tool_calls:
            return msg.content or ""

        for call in msg.tool_calls:
            fn_name = call.function.name
            try:
                fn_args = json.loads(call.function.arguments)
                if fn_name not in tool_box:
                    raise KeyError(f"Unknown tool: {fn_name}")
                observation = str(tool_box[fn_name](**fn_args))
            except Exception as err:
                logger.warning("Tool %s failed: %s", fn_name, err)
                observation = json.dumps(
                    {"status": "ERROR", "detail": f"Tool execution failed: {err}. Please fix arguments and retry."},
                    ensure_ascii=False,
                )

            messages.append({
                "role": "tool",
                "tool_call_id": call.id,
                "content": observation,
            })

    return "Max thinking steps reached without final answer."
```

## Template 3: Section-Based Hybrid RAG (Exact ID + Keyword Overlap)

```python
import re

def chunk_by_delimiter(md_text: str, delimiter: str = "===SECTION===") -> list[dict]:
    raw_parts = [p.strip() for p in md_text.strip().split(delimiter) if p.strip()]
    chunks = []
    for idx, text in enumerate(raw_parts, start=1):
        ids = re.findall(r"ERR_\d+|ORD_\d+", text)
        chunks.append({
            "chunk_id": f"CHUNK-{idx:02d}",
            "exact_keys": set(ids),
            "content": text,
        })
    return chunks

def hybrid_search(query: str, chunks: list[dict], keywords: list[str], top_k: int = 3) -> list[dict]:
    query_ids = set(re.findall(r"ERR_\d+|ORD_\d+", query.upper()))
    active_kws = [kw for kw in keywords if kw in query]
    results = []

    for ch in chunks:
        id_hit = 1.0 if (query_ids & ch["exact_keys"]) else 0.0
        kw_hit = sum(1 for kw in active_kws if kw in ch["content"]) / max(1, len(active_kws)) if active_kws else 0.0
        score = round(id_hit * 0.6 + kw_hit * 0.4, 3)
        if score > 0:
            results.append({**ch, "score": score})

    results.sort(key=lambda x: x["score"], reverse=True)
    return results[:top_k]
```

## Template 4: Multi-Agent Writer & Reviewer Reflection Loop (with `yield` & Rollback)

```python
from dataclasses import dataclass

@dataclass
class Critique:
    passed: bool
    score: int
    feedback: str

def writer_reviewer_loop(task: str, writer_fn, reviewer_fn, max_rounds: int = 3):
    best_score = -1
    best_draft = ""
    draft = ""
    feedback = ""

    for r_idx in range(1, max_rounds + 1):
        draft = writer_fn(task, draft, feedback)
        yield {"event": "draft", "round": r_idx, "content": draft}

        critique: Critique = reviewer_fn(task, draft)
        yield {"event": "review", "round": r_idx, "score": critique.score, "feedback": critique.feedback}

        if r_idx > 1 and critique.score < best_score:
            yield {"event": "rollback", "round": r_idx, "final": best_draft}
            return

        if critique.score > best_score:
            best_score = critique.score
            best_draft = draft

        if critique.passed or critique.score >= 85:
            yield {"event": "success", "round": r_idx, "final": draft}
            return

        feedback = critique.feedback

    yield {"event": "human_fallback", "round": max_rounds, "final": best_draft, "last_feedback": feedback}
```

## Template 5: Async 3D Golden Evaluation Runner (`asyncio` + `pandas`)

```python
import asyncio
import pandas as pd

async def evaluate_dataset(cases: list[dict], run_sut_fn, judge_fn, max_concurrency: int = 5) -> pd.DataFrame:
    sem = asyncio.Semaphore(max_concurrency)

    async def _run_one(case: dict) -> dict:
        async with sem:
            actual_reply, actual_tool = await run_sut_fn(case["query"])
            traj_ok = (actual_tool == case["expected_tool"])
            judge_score = await judge_fn(case["query"], actual_reply, case["ground_truth"])
            return {
                "id": case["id"],
                "category": case["category"],
                "traj_pass": traj_ok,
                "judge_score": judge_score,
            }

    rows = await asyncio.gather(*(_run_one(c) for c in cases))
    return pd.DataFrame(rows)
```
