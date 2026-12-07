---
id: scratch-13-20-opentelemetry-genai
chapter: ai-tools-and-protocols
title: OpenTelemetry GenAI: Tracing Tool Calls End-to-End
minutes: 0
---
> An agent calls five tools, three MCP servers, and two sub-agents. You need one trace across all of it. The OpenTelemetry GenAI semantic conventions give those spans shared attribute names. They are still at Development status, and since November 2026 they live in their own repository with a first standalone release, v0.1.0 (as of December 2026, [semantic-conventions-genai](https://github.com/open-telemetry/semantic-conventions-genai)). Datadog ingests GenAI spans from semconv v1.37 and up ([Datadog](https://www.datadoghq.com/blog/llm-otel-semantic-convention/)), and Langfuse and Arize Phoenix also accept `gen_ai.*` spans. This lesson names the core attributes, walks the span hierarchy (agent → LLM → tool), and ships a stdlib span emitter you can plug into any OTel exporter.

**Prerequisites:** [Building an MCP Server: Stateless Python and TypeScript](#/study/ai/scratch-13-07-building-an-mcp-server), [Building an MCP Client: Discovery, Routing, and Dual-Era Fallback](#/study/ai/scratch-13-08-building-an-mcp-client)

## Learning Objectives

- Name the required OTel GenAI attributes for an LLM span and a tool-execution span.
- Build a trace hierarchy that covers agent loop, LLM call, tool call, and MCP client dispatch.
- Decide what content to capture (opt-in) vs redact (defaults).
- Emit spans to a local collector (Jaeger, Langfuse) without rewriting tool code.

## The Problem

A typical report: a user says "my agent sometimes takes 30 seconds to respond; other times 3 seconds." No traces. Logs show the LLM call, but not the tool dispatch, not the MCP server round-trip, not the sub-agent. You guess. Eventually you find: one MCP server occasionally hangs on a cold-start.

Without end-to-end tracing, you cannot find this. OTel GenAI fixes it.

The conventions are developed by the OpenTelemetry GenAI semantic-conventions group and remain at Development status, so names can still change between releases. They define shared attribute names so backends such as Datadog, Langfuse, and Phoenix can read the same spans. Instrument once; ship to any backend that understands them.

## The Concept

### Span hierarchy
```
agent.invoke_agent  (top, INTERNAL span)
 ├── llm.chat       (CLIENT span)
 ├── tool.execute   (INTERNAL)
 │    └── mcp.call  (CLIENT span)
 ├── llm.chat       (CLIENT span)
 └── subagent.invoke (INTERNAL)
```
The whole thing nests under one trace id. Span ids link the parent-child relationships.

The labels above are this lesson's shorthand. The conventions recommend span names built from attributes: `{gen_ai.operation.name} {gen_ai.request.model}` for an inference span (for example `chat gpt-4o`), `execute_tool {gen_ai.tool.name}` for a tool span, and `invoke_agent {gen_ai.agent.name}` for an agent span.

### Core attributes

Per the current GenAI conventions, an inference span requires only `gen_ai.operation.name` and `gen_ai.provider.name`. The rest below are conditionally required or recommended:

- `gen_ai.operation.name` — `"chat"`, `"generate_content"`, `"text_completion"`, `"embeddings"`, `"execute_tool"`, `"invoke_agent"`.
- `gen_ai.provider.name` — `"openai"`, `"anthropic"`, `"gcp.gemini"`, `"azure.ai.openai"`, `"aws.bedrock"`.
- `gen_ai.request.model` — requested model string (e.g. `"gpt-4o-2024-08-06"`).
- `gen_ai.response.model` — the model actually served.
- `gen_ai.usage.input_tokens` / `gen_ai.usage.output_tokens`.
- `gen_ai.response.id` — provider response id for correlation.

For tool spans:

- `gen_ai.tool.name` — tool identifier.
- `gen_ai.tool.call.id` — the specific call id.
- `gen_ai.tool.description` — tool description (optional).

For agent spans:

- `gen_ai.agent.name` / `gen_ai.agent.id` / `gen_ai.agent.description`.

### Span kinds

- `SpanKind.CLIENT` for calls crossing a process boundary (LLM provider, MCP server, a remote agent).
- `SpanKind.INTERNAL` for the agent's own loop steps, in-process agents, and tool execution.

### Opt-in content capture

By default, spans carry metrics and timing — not prompts or completions. Large payloads and PII are off by default. In the OpenTelemetry Python GenAI instrumentations, set `OTEL_SEMCONV_STABILITY_OPT_IN=gen_ai_latest_experimental` to emit the latest conventions and `OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT` (for example `span_only`) to include content ([opentelemetry-instrumentation-openai-v2](https://github.com/open-telemetry/opentelemetry-python-contrib/tree/main/instrumentation-genai/opentelemetry-instrumentation-openai-v2)). Review carefully before enabling in prod.

### Content attributes and events

Current conventions carry content in opt-in attributes rather than per-message events:

- `gen_ai.input.messages` — input messages sent to the model.
- `gen_ai.output.messages` — messages returned by the model.
- `gen_ai.system_instructions` — system instructions, when the API passes them separately.
- `gen_ai.tool.call.arguments` / `gen_ai.tool.call.result` — on tool spans.

The same content can instead be recorded on a `gen_ai.client.inference.operation.details` event, which lets you store input and output details independently from traces. Early conventions (v1.26 and v1.27) used span events named `gen_ai.content.prompt` and `gen_ai.content.completion`; treat those names as legacy.

### Exporters

OTel spans export to:

- **Jaeger / Tempo.** OSS, on-prem.
- **Langfuse.** LLM-observability-specific; visualizes token usage.
- **Arize Phoenix.** Evals + tracing combined.
- **Datadog.** Commercial; natively parses `gen_ai.*` attributes.
- **Honeycomb.** Column-oriented; query-friendly.

All speak OTLP, the wire format. Your code does not care.

### Propagation across MCP

When an MCP client calls a server, inject W3C trace context into the request. MCP 2026-07-28 reserves the `traceparent`, `tracestate`, and `baggage` keys in `params._meta` for OpenTelemetry trace context ([MCP basic protocol](https://modelcontextprotocol.io/specification/2026-07-28/basic/index), [OTel MCP conventions](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/mcp.md)). This works on every transport, including stdio, which has no HTTP headers.

Put the traceparent in the `_meta` of every request. The server extracts it, uses it as the remote parent of its span, and logs the trace id.

### Metrics

Alongside spans, the GenAI semconv defines metrics:

- `gen_ai.client.operation.duration` — histogram.
- `gen_ai.client.inference.operation.input_tokens` / `gen_ai.client.inference.operation.output_tokens` — histograms that replaced the older `gen_ai.client.token.usage` in v0.1.0.
- `gen_ai.execute_tool.duration` — histogram.

Use these for dashboards that do not need per-call detail.

### AgentOps layer

AgentOps is an agent-observability platform built on OpenTelemetry. It wraps popular frameworks (for example LangGraph, CrewAI, AutoGen, and the OpenAI Agents SDK) to record traces automatically ([AgentOps docs](https://docs.agentops.ai/v2/introduction)). Useful if your stack uses a supported framework; use manual instrumentation otherwise.

## Use It

`code/main.py` emits OTel-shaped spans to stdout (in OTLP-JSON-like format) for an agent that calls an LLM, dispatches two tools, and makes one MCP round-trip. No real exporter — the lesson focuses on the span shape and attribute set. Paste the output into an OTLP-compatible viewer or just read it.

What to look at:

- Trace id is shared across all spans.
- Parent-child links are encoded via `parentSpanId`.
- Required `gen_ai.*` attributes are populated.
- Content capture is off by default; one scenario turns it on via env var.

## Ship It

This lesson produces `outputs/skill-otel-genai-instrumentation.md`. Given an agent codebase, the skill produces an instrumentation plan: where to add spans, which attributes to populate, and which exporters to target.

Source: [AI Engineering from Scratch, phase 13, 20-opentelemetry-genai](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/13-tools-and-protocols/20-opentelemetry-genai), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: An agent is sometimes 30 seconds slow and sometimes 3. Why do logs alone fail to find the cause?
A: Logs show the LLM call but not the tool dispatch, the MCP server round-trip or the sub-agent, so you guess. One trace with nested spans across all of them would show, for example, an MCP server hanging on cold start.
Q: Which spans are CLIENT and which are INTERNAL in an agent trace?
A: CLIENT is for calls that cross a process boundary, such as the LLM provider or an MCP server. INTERNAL is for the agent's own loop steps and tool execution.
Q: Why are prompts and completions left out of spans by default?
A: Large payloads and PII are off by default, so spans carry only metrics and timing. You opt in with OTEL_SEMCONV_STABILITY_OPT_IN and content-capture env vars, after careful review for production.
Q: How do you keep one trace across an MCP call, including over stdio?
A: Inject W3C trace context into the request's params._meta. MCP 2026-07-28 reserves the traceparent, tracestate and baggage keys there, so the same mechanism works on Streamable HTTP and on stdio, which has no HTTP headers.
Q: What do the shared gen_ai.* attribute names buy you?
A: Backends that understand the conventions, such as Datadog, Langfuse and Phoenix, read the same spans, and exporters speak OTLP. You instrument once and ship to any of those backends without rewriting tool code.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Count the spans and identify which is CLIENT vs INTERNAL.

2. Turn on content capture (the lab reads `OTEL_CAPTURE_CONTENT=1`, a lab-only switch) and confirm the lab's content events (named `gen_ai.content.prompt` and `gen_ai.content.completion` in the lab code, the legacy names) appear. Rename them to the current opt-in attributes `gen_ai.input.messages` and `gen_ai.output.messages`. Note the implications for PII.

3. Add the tool-execution metric `gen_ai.execute_tool.duration` and emit it as a histogram sample per call.

4. Propagate a traceparent from a parent agent span into an MCP request's `params._meta.traceparent` field. Verify the MCP server would see the same trace id.

5. Read the OTel GenAI semconv spec. Identify one attribute listed in the semconv that this lesson's code does NOT emit. Add it.

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| OTel | "OpenTelemetry" | Open standard for traces, metrics, logs |
| GenAI semconv | "GenAI semantic conventions" | Shared attribute names for LLM / tool / agent spans, still at Development status |
| `gen_ai.*` | "The attribute namespace" | All GenAI attributes share this prefix |
| Span | "Timed operation" | A unit of work with a start, end, and attributes |
| Trace | "Cross-span ancestry" | Tree of spans sharing a trace id |
| SpanKind | "CLIENT / SERVER / INTERNAL" | Hints about span direction |
| OTLP | "OpenTelemetry Protocol" | Wire format for exporters |
| Opt-in content | "Prompt / completion capture" | Off by default; env var to enable |
| traceparent | "W3C header" | Propagates trace context across services |
| Exporter | "Backend-specific shipper" | Component that sends spans to Jaeger / Datadog / etc. |

## Further Reading

- [OpenTelemetry — GenAI semconv](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/README.md) — canonical conventions for GenAI spans, metrics, and events (moved out of the main semantic-conventions repository in 2026)
- [OpenTelemetry — GenAI inference spans](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/client-inference.md) — LLM span attribute list
- [OpenTelemetry — GenAI tool execution](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/execute-tool.md) — `execute_tool` span and `gen_ai.execute_tool.duration` metric
- [OpenTelemetry — GenAI agent spans](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md) — agent-level `invoke_agent` span
- [Datadog — LLM OTel semantic convention](https://www.datadoghq.com/blog/llm-otel-semantic-convention/) — production integration walkthrough
