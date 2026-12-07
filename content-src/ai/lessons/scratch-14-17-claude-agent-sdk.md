---
id: scratch-14-17-claude-agent-sdk
chapter: ai-agent-engineering
title: The Harness as a Library: Subagents and Session Store
minutes: 0
---
> A harness you can import: built-in tools, subagents for context isolation, hooks, W3C trace propagation, session persistence. The Claude Agent SDK is the reference example — the library form of the Claude Code harness — and Claude Managed Agents is the hosted alternative for long-running async work.

**Prerequisites:** [The agent loop and its interface](#/study/ai/ai-agent-loop), [Skill Libraries and Lifelong Learning (Voyager)](#/study/ai/scratch-14-10-skill-libraries-voyager)

## Learning Objectives

- Explain the difference between the Anthropic Client SDK (raw API) and the Claude Agent SDK (harness shape).
- Describe subagents — parallelization and context isolation — and when to reach for them.
- Name the Python SDK's session store surface (`append`, `load`, `list_sessions`, `delete`, `list_subkeys`) and the role of `--session-mirror`.
- Implement a stdlib harness with built-in tools, subagent spawning with isolated context, lifecycle hooks, and a session store.

## The Problem

A raw LLM API gets you one round-trip. A production agent needs tool execution, MCP servers, lifecycle hooks, subagent spawning, session persistence, trace propagation. Claude Agent SDK ships this shape as a library — the same harness Claude Code uses, exposed for custom agents.

## The Concept

### Client SDK vs Agent SDK

- **Client SDK (`anthropic`).** Raw Messages API. You own the loop, the tools, the state.
- **Agent SDK (`claude-agent-sdk`).** Built-in tool execution, MCP connections, hooks, subagent spawning, session store. The Claude Code loop as a library.

### Built-in tools

The SDK ships 10+ tools out of the box: file read/write/edit, shell, grep, glob, web fetch, web search, more. Custom tools are defined with `@tool` (Python) or `tool()` (TypeScript) and registered through an in-process MCP server built with `create_sdk_mcp_server` / `createSdkMcpServer` ([custom tools docs](https://code.claude.com/docs/en/agent-sdk/custom-tools)).

### Subagents

Anthropic's SDK docs list four benefits: context isolation, parallelization, specialized instructions, and tool restrictions ([subagents docs](https://code.claude.com/docs/en/agent-sdk/subagents), as of December 2026). This lesson focuses on the first two:

1. **Parallelization.** Run independent work concurrently. "Find the test file for each of these 20 modules" is 20 parallel subagent tasks.
2. **Context isolation.** Subagents use their own context window; only results return to the orchestrator. The orchestrator's budget is preserved.

The Python SDK added `list_subagents()` and `get_subagent_messages()` for reading subagent transcripts in v0.1.60 ([changelog](https://github.com/anthropics/claude-agent-sdk-python/blob/main/CHANGELOG.md)).

### Session store

Protocol parity with TypeScript. Every method is keyed by a `SessionKey` (`project_key`, `session_id`, optional `subpath` for subagent transcripts) ([session storage docs](https://code.claude.com/docs/en/agent-sdk/session-storage)):

- `append(key, entries)` — required; write a batch of transcript entries.
- `load(key)` — required; restore the transcript for resume.
- `list_sessions(project_key)` — optional; enumerate.
- `delete(key)` — optional; deleting the main key must cascade to subagent subkeys.
- `list_subkeys(key)` — optional; list subagent transcript keys so resume can restore them.

Later releases added an optional `list_session_summaries(project_key)` for one-call list views.

`--session-mirror` is the CLI transcript-mirroring mechanism the SDK uses when you attach a `session_store`: the subprocess writes each batch to local JSONL first, and the SDK forwards the same batch to your store's `append()` so another host can resume ([changelog, v0.1.64](https://github.com/anthropics/claude-agent-sdk-python/blob/main/CHANGELOG.md)).

### Hooks

Lifecycle hooks you can register:

- `PreToolUse`, `PostToolUse` — gate or audit tool calls.
- `SessionStart`, `SessionEnd` — set up and tear down (SDK callback hooks in TypeScript only; in Python they are available only as shell command hooks in settings files).
- `UserPromptSubmit` — act on user input before the model sees it.
- `PreCompact` — run before context compaction.
- `Stop` — cleanup on agent exit.
- `Notification` — side-channel alerts.

Hooks are how pro-workflow (the Agent Engineering chapter curriculum reference) and similar systems add cross-cutting behavior.

### W3C trace context

OTel spans active on the caller propagate into the CLI subprocess via W3C trace context (`TRACEPARENT` / `TRACESTATE`; Python install `claude-agent-sdk[otel]`). The whole multi-process trace shows up as one trace in your backend.

### Claude Managed Agents

The hosted alternative (in beta, beta header `managed-agents-2026-04-01`, as of December 2026, [Managed Agents overview](https://platform.claude.com/docs/en/managed-agents/overview)). Long-running async work, built-in prompt caching, built-in compaction. Trade control for managed infrastructure.

### Where this pattern goes wrong

- **Subagent over-spawn.** Spawning 100 subagents for 100 tiny tasks. Overhead dominates. Batch instead.
- **Hook creep.** Every team adds hooks; startup time balloons. Review hooks quarterly.
- **Session bloat.** Sessions accumulate; size grows. Use `list_sessions` + expiry policy.

## Build It

`code/main.py` implements the SDK shape in stdlib:

- `Tool`, `ToolRegistry` with built-in `read_file`, `write_file`, `list_dir`.
- `Subagent` — private context, isolated run, results returned.
- `SessionStore` — append, load, list, delete, list_subkeys.
- `Hooks` — `pre_tool_use`, `post_tool_use`, `session_start`, `session_end`.
- A demo: main agent spawns 3 subagents in parallel (each isolated), aggregates results, persists session.

Run it:
```
python3 code/main.py
```
The trace shows subagent context isolation (orchestrator context size stays bounded), hook execution, and session persistence.

## Use It

- **Claude Agent SDK** for Claude-first products that want the Claude Code harness shape.
- **Claude Managed Agents** for hosted long-running async work.
- **OpenAI Agents SDK** ([OpenAI Agents SDK: Handoffs, Guardrails, Tracing](#/study/ai/scratch-14-16-openai-agents-sdk)) for OpenAI-first counterparts.
- **LangGraph + custom tools** if you want the graph-shaped state machine instead.

## Ship It

`outputs/skill-claude-agent-scaffold.md` scaffolds a Claude Agent SDK app with subagents, hooks, session store, MCP server attachment, and W3C trace propagation.

Source: [AI Engineering from Scratch, phase 14, 17-claude-agent-sdk](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/17-claude-agent-sdk), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What is the difference between the Anthropic Client SDK and the Claude Agent SDK?
A: Client SDK is raw Messages API; Agent SDK is the Claude Code harness shape with built-in tools, MCP, hooks, subagents, and session store. Client SDK gives you the loop; Agent SDK ships the loop pre-built.
Q: Which two subagent benefits does this lesson focus on?
A: Parallelization and context isolation. Subagents run independent work concurrently and preserve the orchestrator's context budget by isolating context (the docs also list specialized instructions and tool restrictions).
Q: Which method is NOT part of the session store surface?
A: compile_prompt. Session store ships append and load (required) plus optional list_sessions, list_session_summaries, delete, list_subkeys; compile_prompt is not a session API.
Q: Which is NOT a Claude Agent SDK lifecycle hook?
A: PreEmbedding. Hooks include PreToolUse, PostToolUse, SessionStart/End, UserPromptSubmit, PreCompact, Stop, Notification. PreEmbedding is not a hook.
Q: How does trace context propagate across the agent and CLI subprocess?
A: Through W3C trace context headers passed into the CLI subprocess. OTel spans on the caller propagate into the CLI subprocess via W3C trace context, so the whole multi-process run is one trace.
Q: What is subagent over-spawn and when does it happen?
A: Spawning 100 subagents for 100 tiny tasks where overhead dominates; batch instead. Subagents have overhead; batch small tasks instead of spawning one each.
Q: What does Claude Managed Agents trade off against the self-hosted SDK?
A: Control for managed infrastructure (long-running async, built-in prompt caching, built-in compaction). Managed Agents is the hosted alternative for long-running async work; less control, less ops surface.
```

===DEEPER===
## Exercises

1. Add a subagent spawner that batches 20 tasks into groups of 5 parallel subagents. Measure orchestrator context size vs one-per-task.
2. Implement a `PreToolUse` hook that rate-limits `write_file` calls (5 per minute per session). Trace the behavior.
3. Wire `list_subkeys` to render a subagent tree. What does deep nesting look like?
4. Port the toy to the real `claude-agent-sdk` Python package. What changes about tool registration?
5. Read the Claude Managed Agents docs. When would you switch from self-hosted to managed?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Agent SDK | "Claude Code as a library" | Harness shape: tools, MCP, hooks, subagents, session store |
| Subagent | "Child agent" | Separate context, own budget; results bubble up |
| Session store | "Conversation DB" | Persist, load, list, delete turns with subagent cascade |
| Hook | "Lifecycle callback" | Pre/post tool, session, prompt submit, compact, stop |
| W3C trace context | "Cross-process trace" | Parent span propagates into CLI subprocess |
| Managed Agents | "Hosted harness" | Anthropic-hosted long-running async work |
| `--session-mirror` | "Transcript mirror" | CLI mechanism that forwards transcript batches to the attached `SessionStore` |
| MCP server | "Tool surface" | External tool/resource source attached to the agent |

## Further Reading

- [Claude Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview) — the library form of Claude Code
- [Anthropic, Building agents with the Claude Agent SDK](https://claude.com/blog/building-agents-with-the-claude-agent-sdk) — production patterns
- [Claude Managed Agents overview](https://platform.claude.com/docs/en/managed-agents/overview) — hosted alternative
- [OpenAI Agents SDK](https://openai.github.io/openai-agents-python/) — counterpart
