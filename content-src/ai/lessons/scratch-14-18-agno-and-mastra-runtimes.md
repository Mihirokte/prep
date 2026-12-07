---
id: scratch-14-18-agno-and-mastra-runtimes
chapter: ai-agent-engineering
title: Production Agent Runtimes: Fast Instantiation and Typed Workflows
minutes: 0
---
> A production agent runtime optimizes what prototyping frameworks ignore: instantiation cost, typed workflow surfaces, and a serving-ready backend. The 2026 pairing: Agno (Python) aims at microsecond agent instantiation and serves agents through a FastAPI runtime (AgentOS) with state in a database. Mastra ships agents, tools, workflows, unified model routing, and composite storage on the Vercel AI SDK substrate.

**Prerequisites:** [The agent loop and its interface](#/study/ai/ai-agent-loop), [Stateful Graph Orchestration: Durable Execution and Checkpoints](#/study/ai/scratch-14-13-langgraph-stateful-graphs)

## Learning Objectives

- Identify Agno's performance targets and when they matter.
- Name Mastra's three primitives — Agents, Tools, Workflows — and the supported server adapters.
- Explain why a FastAPI backend with session state in a database (Agno's AgentOS) is the recommended Agno production path.
- Pick Agno vs Mastra for a given stack (Python-first vs TypeScript-first).

## The Problem

LangGraph, AutoGen, CrewAI are framework-heavy. Teams that want "just the agent loop, fast, in my runtime" reach for Agno (Python) or Mastra (TypeScript). Both trade some of the framework-owned primitives for raw speed and a tighter fit to the surrounding stack.

## The Concept

### Agno

- Python SDK, formerly Phidata (renamed January 2025, [Introducing Agno](https://www.agno.com/blog/introducing-agno)). Three primitives today: agents, teams, workflows.
- Early READMEs pitched it as "No graphs, chains, or convoluted patterns — just pure python."
- Performance figures from their site: ~3.2μs agent instantiation, ~5.2 KiB memory per agent, 30+ model providers (as of December 2026, [Agno SDK page](https://www.agno.com/agent-framework)).
- Production path: register agents with AgentOS, Agno's FastAPI runtime. Request handlers keep no conversation state in process; sessions, memory and run history live in a database you configure, so you can add API replicas (multi-replica setups also need shared Redis coordination, [AgentOS docs](https://docs.agno.com/agent-os/introduction)).
- Native multimodal (text, image, audio, video, file) and agentic RAG.

The speed targets matter when you have thousands of short-lived agents per second (chat fan-in, evaluation pipelines). They matter less when one agent runs for 10 minutes.

### Mastra

- TypeScript, built on Vercel AI SDK.
- Three primitives: **Agents**, **Tools** (Zod-typed), **Workflows**.
- Unified Model Router — 9,287 models across 317 providers (as of December 2026, [Mastra models](https://mastra.ai/models)).
- Composite storage: memory, workflows, observability to different backends; ClickHouse recommended for observability at scale.
- Apache 2.0 with `ee/` directories under the source-available Mastra Enterprise License (free for development and testing; production use needs an enterprise license).
- Server adapters for Express, Hono, Fastify, Koa, Elysia and NestJS; Next.js and Astro integration guides ([server adapters](https://mastra.ai/docs/server/server-adapters), as of December 2026).
- Ships Mastra Studio (localhost:4111) for debugging.
- About 19.8k GitHub stars and 300k+ weekly npm downloads at 1.0 (January 2026, [Announcing Mastra 1.0](https://mastra.ai/blog/announcing-mastra-1)); about 30k stars and 3.9M weekly `@mastra/core` downloads as of December 2026 ([GitHub](https://github.com/mastra-ai/mastra), [npm](https://www.npmjs.com/package/@mastra/core)).

### Positioning

Neither is trying to be LangGraph. They compete on:

- **Language fit.** Agno for Python-first teams; Mastra for TypeScript-first.
- **Runtime ergonomics.** Agno = near-zero overhead; Mastra = integrated with the Vercel ecosystem.
- **Observability.** Both integrate with Langfuse/Phoenix/Opik ([Observability and tracing for LLM apps](#/study/ai/ai-observability)) but Mastra Studio is first-party.

### When to pick each

- **Agno** — Python backend, many short-lived agents, strong perf requirements, FastAPI shop.
- **Mastra** — TypeScript backend, Next.js / Vercel deploy, unified multi-provider model routing, Zod-typed tools.
- **LangGraph** ([Stateful Graph Orchestration: Durable Execution and Checkpoints](#/study/ai/scratch-14-13-langgraph-stateful-graphs)) — when durable state and explicit graph reasoning matter more than raw speed.
- **OpenAI / Claude Agent SDK** — when you want the provider's productized shape (Lessons 16–17).

### Where this pattern goes wrong

- **Perf-for-perf's-sake.** Picking Agno because "3μs" sounds good when the workload is one slow agent call per request. Overhead is not the bottleneck.
- **Ecosystem lock-in.** Mastra's Vercel-flavored integration is a plus on Vercel, a minus elsewhere.
- **Enterprise license confusion.** Mastra's `ee/` directories are source-available, not Apache 2.0. Read the licenses if you're planning to fork.

## Build It

This lesson is primarily comparative — no single code artifact would do both frameworks justice. See `code/main.py` for a side-by-side toy: a minimal "run an agent, stream the output, persist session" flow implemented twice (once Agno-shaped, once Mastra-shaped).

Run it:
```
python3 code/main.py
```
Two structurally different but functionally equivalent traces.

## Use It

- **Agno** — Python backend that needs speed and FastAPI shape.
- **Mastra** — TypeScript backend with many providers and workflow primitives.
- Both ship first-party observability hooks. Both integrate with Langfuse.

## Ship It

`outputs/skill-runtime-picker.md` picks Agno, Mastra, LangGraph, or a provider SDK based on stack, latency budget, and operational shape.

Source: [AI Engineering from Scratch, phase 14, 18-agno-and-mastra-runtimes](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/18-agno-and-mastra-runtimes), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Which language pairing does the lesson recommend for each runtime?
A: Agno for Python, Mastra for TypeScript. Agno is Python (FastAPI-shaped); Mastra is TypeScript (Vercel AI SDK-shaped).
Q: What is Agno's recommended production deployment shape?
A: A FastAPI backend (AgentOS) whose session state lives in a database, not in the process. FastAPI request handling with session state externalized to a DB.
Q: What are Mastra's three primitives?
A: Agents, Tools, Workflows. Agents (LLM + role), Tools (Zod-typed), and Workflows are Mastra's three primitives.
Q: Roughly what agent-instantiation cost does Agno target per its docs?
A: A few microseconds and a few KiB per agent. Agno's site cites about 3.2 microseconds and about 5.2 KiB per agent (as of December 2026).
Q: What does Mastra's Unified Model Router give?
A: A single client surface for thousands of models across many providers. Mastra's model docs cite 9,287 models across 317 providers (as of December 2026).
Q: When is perf-for-perf's-sake the wrong reason to pick Agno?
A: When the workload is one slow agent call per request and overhead is not the bottleneck. A few microseconds matters at chat fan-in scale, not for a single slow call per request.
Q: What licensing surface should you read carefully before forking Mastra?
A: ee/ directories are source-available under the Mastra Enterprise License rather than Apache 2.0; production use of that code needs an enterprise license. Mastra is Apache 2.0 except for ee/; check the restrictions before forking.
```

===DEEPER===
## Exercises

1. Read Agno's docs. Port the stdlib ReAct loop ([The agent loop and its interface](#/study/ai/ai-agent-loop)) to Agno. What disappeared? What stayed?
2. Read Mastra's docs. Port the same loop to Mastra. What changed in tool typing (Zod vs nothing)?
3. Benchmark: measure agent instantiation latency on your stack. Does Agno's microsecond-scale instantiation matter to your workload?
4. Design a migration: if you've been running CrewAI in Python, what breaks if you move to Agno?
5. Read Mastra's `ee/` license terms. What restrictions would affect an open-source fork?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Agno | "Fast Python agents" | Python agent SDK plus FastAPI runtime (AgentOS) with DB-backed sessions |
| Mastra | "TypeScript agents on Vercel AI SDK" | Agents + Tools + Workflows + Model Router |
| Unified Model Router | "Multi-provider access" | Single client for thousands of models across hundreds of providers |
| Composite storage | "Multiple backends" | Memory/workflows/observability each to a different store |
| Mastra Studio | "Local debugger" | localhost:4111 UI for introspecting agents |
| Source-available | "Not OSS" | License permits source reading but restricts use; Mastra's `ee/` code needs an enterprise license in production |

## Further Reading

- [Agno Agent Framework docs](https://www.agno.com/agent-framework) — performance targets, FastAPI integration
- [Mastra docs](https://mastra.ai/docs) — primitives, server adapters, Model Router
- [LangGraph overview](https://docs.langchain.com/oss/python/langgraph/overview) — the stateful-graph alternative
- [Comet Opik](https://www.comet.com/site/products/opik/) — observability comparisons cited by Mastra integrations
