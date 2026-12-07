---
id: scratch-14-15-crewai-role-based-crews
chapter: ai-agent-engineering
title: Role-Based Agent Teams: Roles, Tasks, Processes
minutes: 0
---
> Four primitives: Agent, Task, Crew, Process. Two top-level shapes: Crews (autonomous, role-based collaboration) and Flows (event-driven, deterministic). CrewAI is the 2026 reference implementation, and its docs are blunt: "for any production-ready application, start with a Flow."

**Prerequisites:** [The five workflow patterns](#/study/ai/ai-workflow-patterns), [The Actor Model for Agents: Async Messages and Typed Runtimes](#/study/ai/scratch-14-14-autogen-actor-model)

## Learning Objectives

- Name CrewAI's four primitives (Agent, Task, Crew, Process) and what each owns.
- Distinguish Sequential and Hierarchical processes (and the unimplemented Consensual placeholder); pick one per workload.
- Distinguish Crews (autonomous role-based) from Flows (event-driven deterministic), and explain the docs' production recommendation.
- Wire tools with the `@tool` decorator and `BaseTool` subclass; reason about structured outputs vs free text.
- Name the four memory types older CrewAI releases shipped, the unified `Memory` that replaces them, and when memory pays off.
- Implement a three-agent crew (researcher, writer, editor) in plain Python that produces a brief.
- Spot the four CrewAI failure modes: prompt-bloat, manager-LLM tax, brittle handoffs, Crew-as-prod.

## The Problem

Teams adopting multi-agent frameworks hit the same wall. "Autonomous collaboration" sounds great in a demo. Then a customer files a bug and you need deterministic replay. Or finance asks how much an LLM-routed crew costs per run. Or on-call needs to know which agent stalled at 3 AM.

Free-form LLM-routed crews answer none of those cleanly. Pure DAGs answer them all but lose the exploratory shape a brainstorming agent needs.

CrewAI's split is honest about the trade. Crews for collaborative, role-based, exploratory work. Flows for event-driven, code-owned, auditable production. Same framework, two shapes, pick per surface.

## The Concept

### Four primitives

CrewAI's surface is small. Memorize this and the rest is config.

- **Agent.** `role + goal + backstory + tools + (optional) llm`. The backstory is load-bearing. It shapes tone, judgment, when the agent stops. Tools are functions the agent can call (more below).
- **Task.** `description + expected_output + agent + (optional) context + (optional) output_pydantic`. A reusable unit of work. `expected_output` is the contract. `context` lists upstream tasks whose outputs are passed in. `output_pydantic` forces a structured shape.
- **Crew.** Container. Owns the list of `agents`, the list of `tasks`, the `process`, and optional `memory` + `verbose` + `manager_llm` settings.
- **Process.** Execution strategy. Sequential or Hierarchical (a Consensual process exists only as a TODO in the source). Picks the shape of the run.

Agents do not see each other directly. Tasks reference agents. The Crew sequences tasks. The Process decides who picks the next task. That is the whole mental model.

> **Checked against** the CrewAI docs as of December 2026 (CrewAI 1.15.50 on PyPI). Newer versions may rename or merge process types; check the [CrewAI Processes docs](https://docs.crewai.com/en/concepts/processes) before relying on a specific shape.

### Sequential vs Hierarchical (vs Consensual)

- **Sequential.** Tasks run in declaration order. Output of task N is available as `context` to task N+1. Lowest cost. Most predictable. Use when the order is fixed.
- **Hierarchical.** A manager Agent (separate LLM call) routes between specialists. You must set either `manager_llm` (CrewAI then creates the manager) or a custom `manager_agent`. The manager allocates tasks to agents, reviews outputs, and judges completion. Use when you have four or more specialists and order genuinely depends on prior output.
- **Consensual.** Not implemented. The `Process` enum defines only `sequential` and `hierarchical`, with a `consensual` value left as a TODO comment in the source, and the current docs do not mention it. Do not rely on it.

Hierarchical adds a per-round LLM call (the manager) on top of every specialist call, so token cost grows with every round. Pay for it only when you need the routing.

### Crews vs Flows

This is the framing the docs lead with in 2026.

- **Crew.** LLM-driven autonomy. The framework picks the shape at runtime. Good for: research, brainstorming, first drafts, anywhere the path is part of the answer. Hard to replay. Hard to test. Cheap to prototype.
- **Flow.** Event-driven graph you own. `@start()` marks the entry. `@listen(step)` marks a step that fires when another step finishes; you pass that method or its name, and a `@router` can emit labels that listeners match. Each step is plain Python (can call a Crew internally). Good for: production. Observable. Testable. Deterministic.

The docs' production recommendation (as of December 2026, [CrewAI introduction](https://docs.crewai.com/en/introduction)): start with a Flow. Fold Crews in as `Crew.kickoff()` calls from inside Flow steps when autonomy earns its cost. The Flow gives you the audit trail, the Crew gives you the exploration. Compose, do not pick.

### Tool integration

Three ways to give an Agent a tool. Pick the simplest one that fits.

1. **`@tool` decorator.** Pure functions become tools. Signature is the schema; docstring is the description the LLM sees. Best for one-off helpers.
```python
from crewai.tools import tool

@tool("Search the web")
def search(query: str) -> str:
    """Return top results for the query."""
    return run_search(query)
```
2. **`BaseTool` subclass.** Class-based tool with explicit args schema, async support, retries. Use when the tool has state (a client, a cache) or needs structured args.
```python
from typing import Type

from crewai.tools import BaseTool
from pydantic import BaseModel

class SearchArgs(BaseModel):
    query: str
    limit: int = 10

class SearchTool(BaseTool):
    name: str = "web_search"
    description: str = "Search the web and return top results."
    args_schema: Type[BaseModel] = SearchArgs

    def _run(self, query: str, limit: int = 10) -> str:
        return self.client.search(query, limit=limit)
```
3. **Built-in toolkits.** CrewAI ships first-party adapters in the `crewai_tools` package: `SerperDevTool`, `FileReadTool`, `DirectoryReadTool`, `CodeInterpreterTool`, `RagTool`, `WebsiteSearchTool`. Wired with one import.

Structured outputs use Pydantic. Pass `output_pydantic=MyModel` on the Task. CrewAI validates the LLM response against the model and either coerces or retries. Pair this with a tight `expected_output` string. Free-text outputs are fine for drafts; structured outputs are what downstream Flows can consume.

### Memory hooks

Older CrewAI releases (for example 0.86, December 2024) shipped four memory types that composed: a Crew could enable all four at once.

> **Current API (as of December 2026):** CrewAI now provides a single unified `Memory` class that replaces the separate short-term, long-term, entity, and external memory types. It uses an LLM to infer scope, categories, and importance when saving, and ranks recall by a composite of semantic similarity, recency, and importance ([CrewAI memory docs](https://docs.crewai.com/en/concepts/memory)). The four-type model below still explains what memory is for.

- **Short-term.** Recent interactions within a run, stored with RAG in Chroma.
- **Long-term.** Insights from past executions, persisted across runs in SQLite.
- **Entity.** Per-entity facts. "Customer X is on the enterprise plan." Stored with RAG, organized by entity. Survives across runs.
- **Contextual.** Combines short-term, long-term, and entity memory to assemble the context the Agent needs.

Enable on the Crew with `memory=True` (current releases create a default `Memory()`) or pass a configured `Memory` instance. Backed by an embeddings provider you configure (defaults to OpenAI, swappable to local). Memory is one of the places CrewAI earns its keep against thinner frameworks; pure LangGraph requires you to wire each of these yourself.

### When role-based teams fit

- Three to six agents with named roles and a collaborative workflow. Drafting, reviewing, planning, brainstorming.
- Routing where the LLM's judgment about the next step is part of the value (Hierarchical).
- Anywhere the team is happier reading `role + goal + backstory` than reading a graph definition.

### When they do not

- Deterministic DAGs with strict ordering. Use LangGraph ([Stateful Graph Orchestration: Durable Execution and Checkpoints](#/study/ai/scratch-14-13-langgraph-stateful-graphs)). The graph shape is the right abstraction; CrewAI's role framing is friction.
- Sub-second latency budgets. Hierarchical adds round trips. Even Sequential serializes prompts that include backstories and prior outputs.
- Single-agent loops. Skip the framework; an agent loop ([The agent loop and its interface](#/study/ai/ai-agent-loop)) plus a tool registry is shorter.

[Supervisor / Orchestrator-Worker Pattern](#/study/ai/scratch-16-05-supervisor-orchestrator-pattern) (Orchestration Patterns) compares the topologies side by side. The short version: CrewAI sits in the "collaborative role-based" corner.

### Dependency shape

Independent of LangChain. Python 3.10 to 3.13. Uses `uv`. Star count: about 61.6k (as of December 2026, [crewAIInc/crewAI](https://github.com/crewAIInc/crewAI)). AWS Bedrock is a documented native LLM integration (via the boto3 Converse API). Treat any framework-vendor speed comparison against LangGraph as directional only unless the dataset, hardware, and metric are published.

### Where this pattern goes wrong

- **Prompt-bloat from backstories.** A 2000-word backstory per agent and a five-agent crew burns the context budget before the first tool call. Keep backstories under 200 words. Reuse phrases across agents; do not repeat house style five times.
- **Manager-LLM token tax.** Hierarchical process adds a manager LLM call before every specialist call. On a five-task crew that is ten LLM calls instead of five, and the manager call carries the full task list plus prior outputs. Switch to Sequential unless routing depends on output.
- **Brittle handoffs.** Task N's `expected_output` is "an outline". Task N+1 reads it as `context` and tries to parse three sections. The LLM produced four. The downstream Agent ad-libs. Fix with `output_pydantic` on Task N so Task N+1 reads a typed object, not free text.
- **Crew-as-prod.** Free-form Crew shipped to production without a Flow wrapper. Output variability is high; replay is impossible; on-call cannot diff a bad run against a good one. Wrap with a Flow.

## Build It

`code/main.py` implements plain-Python versions of both shapes plus a three-agent crew. The only dependency outside the standard library is numpy, for the mocked similarity.

Shape:

- `Agent`, `Task` dataclasses matching CrewAI's surface.
- `SequentialCrew.kickoff(inputs)` runs tasks in declaration order, threading outputs as `context`.
- `HierarchicalCrew.kickoff(topic)` adds a manager Agent picking the next specialist each round, stops at "done".
- `Flow` with `@start` and `@listen(topic)` decorators, a tiny event loop, and a trace.
- `tool(name)` decorator mirroring CrewAI's `@tool` shape.
- `Memory` with `short_term`, `long_term`, `entity` stores; mocked similarity uses numpy.
- Mock LLM responses are hardcoded strings keyed off role plus input prefix. No network. Deterministic.

Concrete demo: researcher, writer, editor crew producing a brief on "agent engineering 2026". Researcher pulls (mocked) sources. Writer drafts. Editor tightens. Same crew runs through a Flow to show the deterministic shape.

Run it:
```bash
python3 code/main.py
```
Trace covers: sequential crew threading outputs through `context`, hierarchical crew with manager picks (researcher, writer, editor, then "done"), flow running the same three steps with explicit topics (`researched`, `drafted`, `edited`), tool calls routed through `@tool`, and long-term memory surviving across two kickoffs.

The Crew trace is fluid; the manager could in principle re-order. The Flow trace is fixed. That choice is the lesson.

## Use It

- **CrewAI Flow** for production. Even when the Flow is one step that calls `Crew.kickoff()`. The Flow gives the audit boundary.
- **CrewAI Crew (Sequential)** for clear-ordering collaborative work, especially first drafts and review loops.
- **CrewAI Crew (Hierarchical)** when routing depends on output and you have four or more specialists.
- **LangGraph** ([Stateful Graph Orchestration: Durable Execution and Checkpoints](#/study/ai/scratch-14-13-langgraph-stateful-graphs)) for explicit state machines, durable resume, strict ordering.
- **AutoGen v0.4** ([The Actor Model for Agents: Async Messages and Typed Runtimes](#/study/ai/scratch-14-14-autogen-actor-model)) for actor-model concurrency and fault isolation (archived; Microsoft Agent Framework is the successor).
- **OpenAI Agents SDK** ([OpenAI Agents SDK: Handoffs, Guardrails, Tracing](#/study/ai/scratch-14-16-openai-agents-sdk)) for OpenAI-first products with handoffs and guardrails.
- **Claude Agent SDK** ([The Harness as a Library: Subagents and Session Store](#/study/ai/scratch-14-17-claude-agent-sdk)) for Claude-first products with subagents and session store.

## Ship It

`outputs/skill-crew-or-flow.md` picks Crew vs Flow for a task and scaffolds the minimal implementation. Hard rejects on Crew-without-backstory, Flow-without-explicit-topics, Hierarchical with under three specialists.

## Pitfalls

- **Backstory as flavor.** It shapes outputs. Test three variants per agent; variance is real. Pick one, freeze it.
- **Skipping `expected_output`.** Without a contract per task, downstream tasks pick up whatever the LLM produced. Crew runs; audit fails.
- **Memory always-on.** Long-term writes every run. Vector DB grows. Retrieval gets noisy. Scope writes to tasks where the fact is persistent.
- **Manager prompt drift.** Hierarchical's manager prompt is implicit. If routing gets weird, dump it in verbose mode and read.
- **Tool side effects in Crews.** A Crew can call a tool more times than expected. POST, DELETE, payment belong in a Flow step, never a Crew tool.

Source: [AI Engineering from Scratch, phase 14, 15-crewai-role-based-crews](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/15-crewai-role-based-crews), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What are CrewAI's four primitives?
A: Agent, Task, Crew, Process. Agent, Task, Crew, and Process are the four primitives.
Q: What is the recommended production starting point per the CrewAI docs?
A: Flow. The docs say start production apps with Flows; fold Crews in as sub-steps when autonomy earns its cost.
Q: What is the difference between a Crew and a Flow?
A: Crew is autonomous and LLM-driven; Flow is event-driven, code-owned, deterministic and testable. Crew is autonomy-first; Flow is determinism-first.
Q: Which of these is NOT one of the four memory types older CrewAI releases shipped (before the unified Memory)?
A: Quantized. Short-term, long-term, entity, and contextual are the four. Quantized memory is not a CrewAI concept.
Q: What is backstory bloat and how does the lesson recommend handling it?
A: 2000-word agent backstories push out context budget; keep them tight. Backstories shape tone and judgment but eat context if oversized.
Q: When is Hierarchical process worth picking over Sequential?
A: When you have 4+ specialists that need a manager Agent to route between them. Hierarchical adds a manager Agent; only worthwhile when several specialists need dynamic routing.
Q: Why does the lesson caution against using a free-form Crew in production?
A: Output variability is high and debugging is painful without a Flow wrapper. Crew autonomy makes prod replay and audit painful; wrap with a Flow when shipping.
```

===DEEPER===
## Exercises

1. Convert the Sequential crew to a Flow. Count the touchpoints where variability drops. Note where readability dropped.
2. Add entity memory to the crew: facts about a customer persist across kickoffs. Verify retrieval pulls the right entity.
3. Implement a Hierarchical process where the manager refuses to route to the editor until the writer's output has at least three paragraphs. Trace the retry.
4. Wire a `BaseTool` subclass for a (mocked) web search. Compare the trace shape vs the `@tool` decorator version.
5. Add `output_pydantic=Brief` to the editor task, where `Brief` has `title`, `summary`, `sections`. Make the writer task output malformed JSON once; verify CrewAI's retry behavior in the trace.
6. Read CrewAI's docs intro. Port the toy to the real `crewai` API. Which guarantees did the stdlib version skip?
7. Wire AgentOps or Langfuse ([Observability and tracing for LLM apps](#/study/ai/ai-observability)) to a real run. Which traces did you miss in the stdlib version?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Agent | "Persona" | Role + goal + backstory + tools |
| Task | "Unit of work" | Description + expected output + assignee + optional structured output |
| Crew | "Agent team" | Container for Agents + Tasks + Process |
| Process | "Execution strategy" | Sequential / Hierarchical (Consensual is only a TODO in the source) |
| Flow | "Deterministic workflow" | Event-driven, code-owned, testable |
| Backstory | "Persona prompt" | Tone and judgment shaper for the Agent |
| `@tool` | "Function tool" | Decorator that turns a function into a tool the Agent can call |
| `BaseTool` | "Class tool" | Class-based tool with args schema, retries, async support |
| Entity memory | "Per-entity facts" | Memory scoped to a customer / account / issue |
| Long-term memory | "Cross-run memory" | Memory that survives between kickoffs (SQLite-backed in older releases; part of the unified `Memory` now) |
| Contextual memory | "Just-in-time retrieval" | Memory pulled at the moment the Agent needs it |
| Manager LLM | "Router agent" | Extra LLM in Hierarchical process that picks the next task |
| `expected_output` | "Task contract" | String that tells the Agent (and audit) what shape to return |

## Further Reading

- [CrewAI docs introduction](https://docs.crewai.com/en/introduction): concepts and the recommended production path
- [CrewAI Flows guide](https://docs.crewai.com/en/concepts/flows): event-driven shape, `@start`, `@listen`
- [CrewAI tools reference](https://docs.crewai.com/en/concepts/tools): `@tool`, `BaseTool`, built-in toolkits
- [CrewAI memory](https://docs.crewai.com/en/concepts/memory): the unified `Memory` class that replaced the separate short-term, long-term, entity, and external memory types
- [Anthropic, Building Effective Agents](https://www.anthropic.com/research/building-effective-agents): when multi-agent helps and when it does not
- [LangGraph overview](https://docs.langchain.com/oss/python/langgraph/overview): the state-machine alternative
