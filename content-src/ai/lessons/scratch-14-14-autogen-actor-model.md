---
id: scratch-14-14-autogen-actor-model
chapter: ai-agent-engineering
title: The Actor Model for Agents: Async Messages and Typed Runtimes
minutes: 0
---
> Agents as actors: async message exchange, event-driven handlers, fault isolation, natural concurrency. AutoGen v0.4 (Microsoft Research, Jan 2025) redesigned agent orchestration around this model; the AutoGen repo is now archived and no longer maintained, with Microsoft Agent Framework (public preview Oct 2025, 1.0 in April 2026) as its production successor.

**Prerequisites:** [The agent loop and its interface](#/study/ai/ai-agent-loop), [The five workflow patterns](#/study/ai/ai-workflow-patterns)

## Learning Objectives

- Describe the actor model: agents as actors, messages as the only IPC, failure isolation per actor.
- Name AutoGen v0.4's three API layers — Core, AgentChat, Extensions — and what each is for.
- Explain why decoupling message delivery from handling gives fault isolation and natural concurrency.
- Implement a stdlib actor runtime in Python and port a two-agent code-review flow onto it.

## The Problem

Most agent frameworks are synchronous: one agent produces, one agent consumes, in a call stack. Failures crash the stack. Concurrency is bolted on. Distribution requires rewriting.

AutoGen v0.4's answer: the actor model. Each agent is an actor with a private inbox. Messages are the only interaction. The runtime decouples delivery from handling. Failures isolate to one actor. Concurrency is native. Distribution is just different transport.

## The Concept

### Actors

An actor has:

- A private state (never directly touched from outside).
- An inbox (message queue).
- A handler: `receive(message) -> effects` where effects can be "reply," "send to other actor," "spawn new actor," "update state," "stop self."

Two actors cannot share memory. They can only send messages.

### Three API layers

AutoGen v0.4 splits its surface into three:

1. **Core.** Low-level actor framework. `AgentRuntime`, `Agent`, `Message`, `Topic`. Async message exchange, event-driven.
2. **AgentChat.** Task-driven high-level API (replacement for v0.2's ConversableAgent). `AssistantAgent`, `UserProxyAgent`, `RoundRobinGroupChat`, `SelectorGroupChat`.
3. **Extensions.** Integrations — OpenAI, Anthropic, Azure, tools, memory.

### Why decoupling matters

In the v0.2 model, calling `agent_a.chat(agent_b)` synchronously blocks agent_a until agent_b returns. In v0.4, `send(agent_b, msg)` puts the message in agent_b's inbox and returns. The runtime delivers later. Three consequences:

- **Fault isolation.** Agent B crashing does not crash Agent A — the runtime catches the failure in B's handler and decides what to do (log, retry, dead-letter).
- **Natural concurrency.** Many messages in flight at once; actors process their inbox concurrently.
- **Distribution-ready.** Inbox + transport is the same abstraction whether the actor is in-process or on another host.

### Topologies

- **RoundRobinGroupChat.** Agents take turns in a fixed rotation.
- **SelectorGroupChat.** A selector agent picks who goes next based on conversation context.
- **Magentic-One.** Reference multi-agent team for web browsing, code execution, file handling. Built on AgentChat.

### Observability

OpenTelemetry support is built in. The agent runtime is instrumented to log message metadata as spans, and AutoGen follows the OTel semantic conventions for agents and tools plus the GenAI semantic conventions, which its docs describe as still under development ([AutoGen tracing docs](https://microsoft.github.io/autogen/stable/user-guide/agentchat-user-guide/tracing.html); see [OpenTelemetry GenAI: Tracing Tool Calls End-to-End](#/study/ai/scratch-13-20-opentelemetry-genai)).

### Status: archived

As of December 2026, the [microsoft/autogen repo](https://github.com/microsoft/autogen) is archived: Microsoft no longer ships bug fixes, security fixes, or features, and advises against production use. The last release on PyPI is 0.7.5 (September 2025). Microsoft Agent Framework is the production successor: public preview on October 1, 2025, and 1.0 for .NET and Python in April 2026 ([Agent Framework 1.0 announcement](https://devblogs.microsoft.com/agent-framework/microsoft-agent-framework-version-1-0/)). AutoGen patterns port forward, and Microsoft publishes an AutoGen-to-Agent-Framework migration guide; the actor model is the durable idea.

## Build It

`code/main.py` implements a stdlib actor runtime:

- `Message` — typed payload with `sender`, `recipient`, `topic`, `body`.
- `Actor` — abstract with `receive(message, runtime)`.
- `Runtime` — event loop with a shared queue, delivery, failure isolation.
- A two-actor demo: `ReviewerAgent` reviews code, `ChecklistAgent` runs a checklist; they exchange messages until consensus.

Run it:
```
python3 code/main.py
```
The trace shows message delivery, a simulated failure in one actor that does not crash the other, and convergence on a shared verdict.

## Use It

- **AutoGen v0.4/v0.7** (archived) — still readable as a reference for actor-model multi-agent patterns; not for new production work.
- **Microsoft Agent Framework** — the production successor (1.0 since April 2026); it combines AutoGen's orchestration ideas with Semantic Kernel's foundations in a refreshed API.
- **LangGraph swarm topology** ([Stateful Graph Orchestration: Durable Execution and Checkpoints](#/study/ai/scratch-14-13-langgraph-stateful-graphs)) — similar pattern via shared-tool handoffs.
- **Custom actor runtime** — when you need specific transport (NATS, RabbitMQ, gRPC).

## Ship It

`outputs/skill-actor-runtime.md` generates a minimal actor runtime plus a team template (RoundRobin or Selector) for a given multi-agent task.

Source: [AI Engineering from Scratch, phase 14, 14-autogen-actor-model](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/14-autogen-actor-model), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What is the only legal way actors interact in AutoGen v0.4?
A: Asynchronous messages exchanged through inboxes; no shared memory. Actors have private state and an inbox; messages are the only interaction.
Q: What are the three API layers of AutoGen v0.4?
A: Core, AgentChat, Extensions. Core is the low-level actor framework, AgentChat is the task-driven high-level API, Extensions are integrations.
Q: Why does decoupling delivery from handling give fault isolation?
A: The runtime catches handler failures in B without crashing A; A's send() returned immediately and never blocked. send() puts the message in the recipient's inbox and returns; a handler crash is local to that actor.
Q: Which AgentChat topology rotates agents in a fixed order?
A: RoundRobinGroupChat. RoundRobinGroupChat is fixed rotation; SelectorGroupChat uses a selector to pick next.
Q: What is Magentic-One in this lesson?
A: A reference multi-agent team for web browsing, code execution, and file handling built on AgentChat. Magentic-One is Microsoft's reference team that demonstrates the AgentChat API.
Q: What is the status of AutoGen as of December 2026?
A: Archived and no longer maintained; Microsoft Agent Framework is the forward path. The repo is archived (last release 0.7.5); Microsoft Agent Framework reached 1.0 in April 2026.
Q: Which observability standard does AutoGen v0.4 emit by default?
A: OpenTelemetry spans, following the OTel GenAI semantic conventions. The runtime is instrumented to log message metadata as spans; AutoGen follows the agent, tool, and GenAI semantic conventions.
```

===DEEPER===
## Exercises

1. Add a dead-letter queue: when a handler raises, park the failing message for human inspection. How often does DLQ get hit in your toy?
2. Implement `SelectorGroupChat`: a selector actor picks who processes the next message based on conversation state.
3. Add distributed transport: swap the in-process queue for a JSON-over-HTTP server so actors can run in separate processes.
4. Wire an OTel span per message (or a no-op stand-in). Emit `gen_ai.agent.name`, `gen_ai.operation.name` per [OpenTelemetry GenAI: Tracing Tool Calls End-to-End](#/study/ai/scratch-13-20-opentelemetry-genai).
5. Read AutoGen v0.4's architecture post. Port your toy to the real `autogen_core` API. What did you skip that matters in production?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Actor | "Agent" | Private state + inbox + handler; no shared memory |
| Message | "Event" | Typed payload; the only way actors interact |
| Inbox | "Mailbox" | Per-actor queue of pending messages |
| Runtime | "Agent host" | Event loop that routes messages and isolates failures |
| Topic | "Channel" | Named publish-subscribe route between actors |
| Fault isolation | "Let it crash" | One actor failing does not crash others |
| RoundRobinGroupChat | "Fixed-rotation team" | Agents take turns in order |
| SelectorGroupChat | "Context-routed team" | Selector picks who goes next |
| Magentic-One | "Reference team" | Multi-agent squad for web + code + files |

## Further Reading

- [AutoGen v0.4, Microsoft Research](https://www.microsoft.com/en-us/research/articles/autogen-v0-4-reimagining-the-foundation-of-agentic-ai-for-scale-extensibility-and-robustness/) — the redesign post
- [LangGraph overview](https://docs.langchain.com/oss/python/langgraph/overview) — graph-shaped alternative
- [OpenTelemetry GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai) — the conventions AutoGen's spans follow (moved out of the main semconv site)
