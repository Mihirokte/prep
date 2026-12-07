---
id: scratch-14-16-openai-agents-sdk
chapter: ai-agent-engineering
title: OpenAI Agents SDK: Handoffs, Guardrails, Tracing
minutes: 0
---
> OpenAI Agents SDK is the lightweight multi-agent framework that uses the Responses API by default for OpenAI models. Five building blocks: the three core primitives the docs name (Agent, Handoff, Guardrail) plus built-in Session and Tracing. Handoffs are tools named `transfer_to_<agent>`. Guardrails trip on input or output. Tracing is on by default.

**Prerequisites:** [The agent loop and its interface](#/study/ai/ai-agent-loop), [Tool calling](#/study/ai/ai-tool-calling)

## Learning Objectives

- Name the five building blocks of the OpenAI Agents SDK (three core primitives plus Sessions and Tracing).
- Explain handoffs: why they are modeled as tools, what name shape the model sees, and how context transfers.
- Distinguish input guardrails, output guardrails, and tool guardrails; explain `run_in_parallel` vs blocking mode for input guardrails.
- Implement a stdlib runtime with handoffs + guardrails + span-style tracing.

## The Problem

Agents that cannot delegate cleanly end up stuffing everything into one prompt. Agents without guardrails ship PII, policy-violating output, or loop forever. OpenAI's SDK codifies the three primitives that make multi-agent work tractable.

## The Concept

### Five building blocks

The SDK docs call the first three "primitives" and list Sessions and Tracing as built-in features ([OpenAI Agents SDK docs](https://openai.github.io/openai-agents-python/), as of December 2026).

1. **Agent.** LLM + instructions + tools + handoffs.
2. **Handoff.** Delegation to another agent. Represented to the model as a tool named `transfer_to_<agent_name>`.
3. **Guardrail.** Validation on input (first agent only), output (last agent only), or tool invocation (per function tool).
4. **Session.** Automatic conversation history across turns.
5. **Tracing.** Built-in spans for LLM generations, tool calls, handoffs, guardrails.

### Handoffs as tools

The model sees `transfer_to_billing_agent` in its tool list. Calling it signals the runtime to:

1. Copy the conversation context (or collapse it via `nest_handoff_history` beta).
2. Initialize the target agent with its instructions.
3. Continue the run with the target agent.

This is the supervisor pattern ([Stateful Graph Orchestration: Durable Execution and Checkpoints](#/study/ai/scratch-14-13-langgraph-stateful-graphs) / [Supervisor / Orchestrator-Worker Pattern](#/study/ai/scratch-16-05-supervisor-orchestrator-pattern)) productized.

### Guardrails

Three flavors:

- **Input guardrails.** Run on the first agent's input. Reject unsafe or out-of-scope requests; in blocking mode this happens before the agent's LLM call starts.
- **Output guardrails.** Run on the last agent's output. Catch PII leaks, policy violations, malformed responses.
- **Tool guardrails.** Run per-function-tool. Validate arguments, check permissions, audit execution.

Mode (input guardrails only; output guardrails always run after the agent completes and do not take `run_in_parallel`):

- **Parallel** (default). Guardrail LLM runs alongside the main LLM. Lower tail latency. If tripped, the main LLM's work is discarded (token waste).
- **Blocking** (`run_in_parallel=False`). Guardrail LLM runs first. If tripped, no tokens wasted on the main call.

Tripwires raise `InputGuardrailTripwireTriggered` / `OutputGuardrailTripwireTriggered`.

### Tracing

On by default. Every LLM generation, tool call, handoff, and guardrail emits a span. `OPENAI_AGENTS_DISABLE_TRACING=1` opts out. `add_trace_processor(processor)` fans spans to your own backend alongside OpenAI's.

### Sessions

`Session` stores conversation history in a backend (SQLite, Redis, custom). `Runner.run(agent, input, session=session)` auto-loads and appends.

### Where this pattern goes wrong

- **Handoff drift.** Agent A hands off to Agent B which hands back to Agent A. Add a hop counter.
- **Guardrail bypass.** Tool guardrails only fire on function tools; hosted tools (`WebSearchTool`, `FileSearchTool`, `HostedMCPTool`, `CodeInterpreterTool`) and built-in execution tools (`ComputerTool`, `ShellTool`) do not go through that pipeline, and neither do handoffs, so they need separate policy.
- **Over-tracing.** Sensitive content in spans. Pair with OTel GenAI content-capture rules ([OpenTelemetry GenAI: Tracing Tool Calls End-to-End](#/study/ai/scratch-13-20-opentelemetry-genai)) — store externally, reference by ID.

## Build It

`code/main.py` implements the SDK shape in stdlib:

- `Agent`, `FunctionTool`, `Handoff` (as a function tool with transfer semantics).
- `Runner` with input/output/tool guardrails, handoff dispatch, and hop counter.
- A simple span emitter to show the trace shape.
- A triage agent that hands off to billing or support based on the user's query; guardrail trips on one input.

Run it:
```
python3 code/main.py
```
The trace shows two successful handoffs, one input guardrail trip, and a span tree mirroring what the real SDK emits.

## Use It

- **OpenAI Agents SDK** for OpenAI-first products.
- **Claude Agent SDK** ([The Harness as a Library: Subagents and Session Store](#/study/ai/scratch-14-17-claude-agent-sdk)) for Claude-first products.
- **LangGraph** ([Stateful Graph Orchestration: Durable Execution and Checkpoints](#/study/ai/scratch-14-13-langgraph-stateful-graphs)) when you want explicit state and durable resume.
- **Custom** when you need exact control (voice, multi-provider, federated deployments).

## Ship It

`outputs/skill-agents-sdk-scaffold.md` scaffolds an Agents SDK app with a triage agent, handoffs, input/output/tool guardrails, session store, and a trace processor.

Source: [AI Engineering from Scratch, phase 14, 16-openai-agents-sdk](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/16-openai-agents-sdk), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What are the five primitives of the OpenAI Agents SDK?
A: Agent, Handoff, Guardrail, Session, Tracing. The docs call the first three primitives; Sessions and Tracing are built-in features.
Q: How does the model see a handoff?
A: As a tool named transfer_to_<agent_name>. Handoffs are exposed as tools with the transfer_to_<agent> name shape.
Q: Which three guardrail types does the SDK ship?
A: Input, output, and tool guardrails. Input (first agent), output (last agent), and tool (per function tool) guardrails.
Q: What is the difference between parallel and blocking guardrails?
A: Parallel runs alongside the main LLM (lower latency, wastes tokens on trip); blocking runs first (no wasted tokens on trip). Parallel optimizes latency at the cost of wasted tokens when tripped; blocking saves tokens but adds latency.
Q: How is tracing enabled in the SDK?
A: On by default; OPENAI_AGENTS_DISABLE_TRACING=1 opts out. Spans for LLM, tool, handoff, and guardrail emit by default; an env var disables them.
Q: What is handoff drift and how does the lesson recommend mitigating it?
A: Agent A hands off to B which hands back to A in a loop; add a hop counter. A hop counter caps transfer chains before they loop indefinitely.
Q: Why are built-in tools a guardrail gap?
A: Tool guardrails only fire on function tools; hosted tools (web search, file search) and built-in execution tools (computer, shell) need separate policy. Per-tool guardrails cover function tools; hosted and built-in tools require a separate policy layer.
```

===DEEPER===
## Exercises

1. Add a handoff hop counter: refuse after N transfers. Trace the behavior.
2. Implement `nest_handoff_history` as an option — collapse prior messages into one summary before transferring.
3. Write a blocking input guardrail. Compare latency on prompts that would trip it vs ones that pass.
4. Wire `add_trace_processor` to a JSON logger. What shape does it emit per span?
5. Read the SDK docs. Port your stdlib toy to `openai-agents-python`. What did you model wrong?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Agent | "LLM + instructions" | Agent type in the SDK; owns tools and handoffs |
| Handoff | "Transfer" | Tool the model calls to delegate to another agent |
| Guardrail | "Policy check" | Validation on input / output / tool invocation |
| Tripwire | "Guardrail trip" | Exception raised when guardrail rejects |
| Session | "History store" | Conversation memory persisted between runs |
| Tracing | "Spans" | Built-in observability over LLM + tool + handoff + guardrail |
| Blocking guardrail | "Sequential check" | Guardrail runs first; no token waste on trip |
| Parallel guardrail | "Concurrent check" | Guardrail runs alongside; lower latency, wastes tokens on trip |

## Further Reading

- [OpenAI Agents SDK docs](https://openai.github.io/openai-agents-python/) — primitives, handoffs, guardrails, tracing
- [Claude Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview) — Claude-flavored counterpart
- [Anthropic, Building Effective Agents](https://www.anthropic.com/research/building-effective-agents) — when to reach for handoffs at all
- [OpenTelemetry GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/) — the standard Agents SDK spans map to
