---
id: scratch-19-11-llm-observability-dashboard
chapter: ai-capstone-projects
title: Capstone 11: LLM Observability & Eval Dashboard
minutes: 0
---
> Langfuse moved all product features to the MIT licence and is now part of ClickHouse ([Langfuse](https://langfuse.com/handbook/chapters/why), [press](https://langfuse.com/press)). Arize Phoenix traces through OpenTelemetry with its OpenInference conventions. Helicone went into maintenance mode after Mintlify acquired it in March 2026 ([Mintlify](https://www.mintlify.com/blog/mintlify-acquires-helicone)), and Braintrust turns traces and logs into evals ([Braintrust](https://www.braintrust.dev)). Traceloop's OpenLLMetry ships OpenTelemetry auto-instrumentation for many LLM SDKs. The production shape is ClickHouse for traces, Postgres for metadata, Next.js for UI, and a small army of eval jobs (DeepEval, RAGAS, LLM-judge) running over sampled traces. Build one self-hosted, ingest from at least four SDK families, and demonstrate catching an injected regression in under five minutes.

**Prerequisites:** The Building blocks chapter (LLM engineering), the Tools & Protocols chapter (tools), the Infrastructure & Production chapter (infrastructure), the Ethics, Safety & Alignment chapter (safety)
**Phases exercised:** P11 · P13 · P17 · P18

## Problem

Every AI team running production traffic in 2026 keeps an observability plane alongside the model. Cost attribution. Hallucination detection. Drift monitoring. Jailbreak signal. SLO dashboards. PII leak alerts. The open-source references build on OpenTelemetry: Langfuse aims to comply with the OpenTelemetry GenAI semantic conventions ([Langfuse OTel docs](https://langfuse.com/integrations/native/opentelemetry)), OpenLLMetry emits them, and Phoenix uses OpenInference attributes on OpenTelemetry spans. You can now instrument OpenAI, Anthropic, Google, LangChain, LlamaIndex, and vLLM with one SDK and ship compatible spans.

You will build a self-hosted dashboard that ingests from at least four SDK families, runs a small set of eval jobs over sampled traces, detects drift, and alerts. The measurement bar: given a deliberately injected regression (a prompt that starts producing PII), the dashboard catches it and fires an alert in under five minutes.

## Concept

Ingest is OTLP HTTP. The SDK produces GenAI-semconv spans: `gen_ai.provider.name`, `gen_ai.request.model`, `gen_ai.usage.input_tokens`, `gen_ai.response.id`, `gen_ai.input.messages`, `gen_ai.output.messages` (attribute names as of December 2026, still in Development status, [GenAI semconv registry](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/registry/attributes/gen-ai.md)). Spans land in ClickHouse for columnar analytics; metadata (users, sessions, apps) lands in Postgres.

Evals run as batch jobs over sampled traces. DeepEval scores faithfulness, toxicity, and answer relevance. RAGAS scores retrieval metrics when the trace carries retrieval context. Custom LLM-judges run domain-specific checks (PII leak, off-policy response). Eval runs write back to the same ClickHouse as eval spans linked to the parent trace.

Drift detection watches embedding-space distributions over time (PSI or KL divergence on prompt embeddings) plus eval-score trends. Alerts feed Prometheus Alertmanager and then Slack / PagerDuty. The UI is Next.js 16 with Recharts.

## Architecture
```
production apps:
  OpenAI SDK  +  Anthropic SDK  +  Google GenAI SDK
  LangChain + LlamaIndex + vLLM
       |
       v
  OpenTelemetry SDK with GenAI semconv
       |
       v  OTLP HTTP
  collector (ingest, sample, fan-out)
       |
       +-------------+-----------+
       v             v           v
   ClickHouse    Postgres    S3 archive
   (spans)       (metadata)  (raw events)
       |
       +---> eval jobs (DeepEval, RAGAS, LLM-judge)
       |     sampled or all-trace
       |     write eval spans back
       |
       +---> drift detector (PSI / KL on prompt embeddings)
       |
       +---> Prometheus metrics -> Alertmanager -> Slack / PagerDuty
       |
       v
   Next.js 16 dashboard (Recharts)
```

## Stack

- Ingest: OpenTelemetry SDKs + GenAI semantic conventions; OTLP HTTP transport
- Collector: OpenTelemetry Collector with tail-sampling processor (for cost control)
- Storage: ClickHouse for spans, Postgres for metadata, S3 for raw event archive
- Evals: DeepEval, RAGAS 0.4 (latest release as of December 2026, [RAGAS releases](https://github.com/explodinggradients/ragas/releases)), Arize Phoenix evaluator pack, custom LLM-judge
- Drift: PSI / KL on pooled prompt embeddings (sentence-transformers) weekly
- Alerting: Prometheus Alertmanager -> Slack / PagerDuty
- UI: Next.js 16 App Router + Recharts + server actions (Next.js 16 is the latest major as of December 2026, [Next.js releases](https://github.com/vercel/next.js/releases))
- SDKs supported out of the box: OpenAI, Anthropic, Google GenAI, LangChain, LlamaIndex, vLLM

## Build It

1. **Collector config.** OpenTelemetry Collector with the OTLP HTTP receiver, a tail-sampler keeping 100% of errored traces and 10% of successes, and exporters to ClickHouse and S3.

2. **ClickHouse schema.** Table `spans` with columns mirroring GenAI semconv: `gen_ai_provider_name`, `gen_ai_request_model`, `input_tokens`, `output_tokens`, `latency_ms`, `prompt_hash`, `trace_id`, `parent_span_id`, plus JSON bag for long payloads. Add secondary indexes by user_id and app_id.

3. **SDK coverage test.** Write a small client app using each SDK (OpenAI, Anthropic, Google, LangChain, LlamaIndex, vLLM) with OpenLLMetry auto-instrument. Verify each produces canonical GenAI spans that land in ClickHouse.

4. **Eval jobs.** A scheduled job reads last-15-min sampled traces and runs DeepEval faithfulness, toxicity, and answer relevance. Outputs are eval spans linked to the parent trace.

5. **Custom LLM-judge.** A PII-leak judge: given a response, call a guard LLM to score likelihood of PII leak. High-score responses land in a triage queue.

6. **Drift detection.** Weekly job computes PSI between this week's pooled prompt embeddings and the trailing 4-week baseline. If PSI above threshold, alert.

7. **Dashboard.** Next.js 16 with pages: overview (spans/sec, cost/user, p95 latency), traces (search + waterfall), evals (faithfulness trend, toxicity), drift (PSI over time), alerts.

8. **Alerting chain.** Prometheus exporter reads eval score aggregates and latency percentiles; Alertmanager routes to Slack for warnings and PagerDuty for critical breaches.

9. **Regression probe.** Inject a bug: the evaluated chatbot starts leaking fake SSNs 1% of the time. Measure time to detect (MTTD): from bug deployed to Slack alert. Detection is the part of MTTR the dashboard owns; the fix and redeploy come after.

## Use It
```
$ curl -X POST https://my-otel-collector/v1/traces -d @trace.json
[collector]  accepted 1 trace, 3 spans
[clickhouse] inserted 3 spans (app=chat, user=u_42)
[eval]       DeepEval faithfulness 0.82, toxicity 0.03
[drift]      weekly PSI 0.08 (below 0.2 threshold)
[ui]         live at https://obs.example.com
```

## Ship It

`outputs/skill-llm-observability.md` is the deliverable. Given an LLM application, the dashboard ingests its traces, runs evals, alerts on drift, and surfaces cost/user breakdown in Next.js.

| Weight | Criterion | How it is measured |
|:-:|---|---|
| 25 | Trace-schema coverage | Number of SDK families producing canonical GenAI spans (target: 6+) |
| 20 | Eval correctness | DeepEval / RAGAS scores vs hand-labeled set |
| 20 | Dashboard UX | MTTD on injected regression (under 5 minutes target) |
| 20 | Cost / scale | Sustained ingest at 1k spans/sec without backlog |
| 15 | Alerting + drift detection | Prometheus/Alertmanager chain exercised end to end |
| **100** | | |

Source: [AI Engineering from Scratch, phase 19, 11-llm-observability-dashboard](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/19-capstone-projects/11-llm-observability-dashboard), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Which ingest schema do Langfuse and OpenLLMetry build on?
A: OpenTelemetry GenAI semantic conventions over OTLP HTTP (Phoenix layers OpenInference attributes on OpenTelemetry).
Q: Why separate ClickHouse and Postgres in the storage tier?
A: ClickHouse handles columnar analytics over spans while Postgres holds users, sessions, and app metadata.
Q: What does the tail-sampling processor in the OpenTelemetry Collector do?
A: Decides whether to keep a trace after it completes, using rules like keep errors plus sample successes.
Q: How does the dashboard detect drift across weeks?
A: Computes PSI or KL divergence on pooled prompt embeddings and watches eval-score trends.
Q: What is the deliverable's time-to-detect (MTTD) target on an injected PII-leak regression?
A: Under 5 minutes from bug deployed to Slack alert.
Q: Which SDK families must produce canonical GenAI spans to meet the trace-coverage rubric?
A: At least six: OpenAI, Anthropic, Google GenAI, LangChain, LlamaIndex, and vLLM.
Q: How are evaluation results linked back to the original LLM call?
A: As eval spans written as children of the parent trace in ClickHouse.
```

===DEEPER===
## Exercises

1. Add custom instrumentation for the Haystack framework. Verify canonical spans land in ClickHouse with faithful `gen_ai.*` attributes.

2. Swap DeepEval for Phoenix evaluators on the same traces. Measure score drift between the two eval engines.

3. Sharpen the drift detector: compute PSI per app-id rather than globally. Show per-app drift trails.

4. Add a "user impact" page: cost-per-user and failure-rate-per-user with sparklines.

5. Build a tail-sampling policy that keeps 100% of traces with toxicity > 0.5 plus a 10% stratified sample of the rest. Measure sampling bias introduced.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| GenAI semconv | "OTel LLM attributes" | OpenTelemetry semantic conventions for LLM span attributes (provider, model, tokens); still in Development status and maintained in the semantic-conventions-genai repo as of December 2026 |
| Tail sampling | "Post-trace sample" | Collector decides to keep or drop a trace after it completes (can peek errors) |
| PSI | "Population stability index" | Drift metric comparing two distributions; > 0.2 typically signals meaningful drift |
| LLM-judge | "Eval as model" | An LLM scoring another LLM's output on a rubric (faithfulness, toxicity, PII) |
| Tail-sampling policy | "Keep-rule" | Rule that decides which traces to persist vs drop; errored + sample-rate |
| Eval span | "Linked eval trace" | Child span carrying an eval score linked to the original LLM call span |
| Cost per user | "Unit economics" | Dollar cost attributed to a user_id over a window; key product metric |

## Further Reading

- [Langfuse](https://github.com/langfuse/langfuse) — the reference open-source (MIT) observability platform, now part of ClickHouse
- [Arize Phoenix](https://github.com/Arize-ai/phoenix) — alternate reference with strong drift support
- [OpenLLMetry (Traceloop)](https://github.com/traceloop/openllmetry) — auto-instrumentation SDK family
- [OpenTelemetry GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai) — the ingest schema (moved to its own repository)
- [Helicone](https://www.helicone.ai) — alternate hosted observability (in maintenance mode since the March 2026 Mintlify acquisition)
- [Braintrust](https://www.braintrust.dev) — alternate eval-first platform
- [ClickHouse documentation](https://clickhouse.com/docs) — columnar span store
- [DeepEval](https://github.com/confident-ai/deepeval) — evaluator library
