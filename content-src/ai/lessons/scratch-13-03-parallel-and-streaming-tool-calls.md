---
id: scratch-13-03-parallel-and-streaming-tool-calls
chapter: ai-tools-and-protocols
title: Parallel Tool Calls and Streaming with Tools
minutes: 0
---
> Three independent weather lookups serialized is three round trips. Run them in parallel and total time collapses to the slowest single call. Every frontier provider now emits multiple tool calls in a single turn. The payoff is real; the plumbing is subtle. This lesson walks both halves: the parallel fan-out and the streamed-argument reassembly, with emphasis on the id-correlation trap.

**Prerequisites:** [Tool calling](#/study/ai/ai-tool-calling)

## Learning Objectives

- Explain why `parallel_tool_calls: true` exists and when to disable it.
- Correlate streamed argument chunks to the right tool-call id during parallel fan-out.
- Reassemble partial `arguments` strings into complete JSON without parsing early.
- Run a three-city weather benchmark that demonstrates sequential vs parallel latency.

## The Problem

Without parallel calls, an agent answering "what is the weather in Bengaluru, Tokyo, and Zurich" does this:
```
user -> LLM
LLM -> call get_weather(Bengaluru)
host -> run executor, reply with result
LLM -> call get_weather(Tokyo)
host -> run executor, reply with result
LLM -> call get_weather(Zurich)
host -> run executor, reply with result
LLM -> final text answer
```
Three LLM round trips, each of which also pays the executor latency. Roughly 4x the ideal wall-clock time.

With parallel calls:
```
user -> LLM
LLM -> call get_weather(Bengaluru); call get_weather(Tokyo); call get_weather(Zurich)
host -> run all three executors concurrently, reply with three results
LLM -> final text answer
```
One LLM round trip. Executor time is the maximum of the three, not the sum.

The price is correlation complexity. When the three calls complete out of order, your results must carry the matching `tool_call_id` so the model can line them up. When results stream, you must assemble partial argument fragments into complete JSON before executing. Gemini 3 models always return a unique `id` with every function call, and Google's docs tell you to echo that exact id in each result so the API can map it back to its call ([Gemini function calling](https://aistudio.google.com/docs/function-calling?generate-content=true)).

## The Concept

### Enabling parallel

- **OpenAI.** `parallel_tool_calls: true` on by default. Set `false` to force serial (zero or one call per turn).
- **Anthropic.** Parallel tool use is on by default. Set `disable_parallel_tool_use: true` inside the `tool_choice` object (it is not a top-level parameter) for at most one call per response.
- **Gemini.** Parallel-capable; on `generateContent`, `tool_config.function_calling_config.mode = "AUTO"` (the default when only function declarations are enabled) lets the model decide. Google's docs now present the Interactions API (`tool_choice` in `generation_config`, `function_result` steps keyed by `call_id`) as the default and label `generateContent` legacy (as of December 2026, [Gemini API docs index](https://aistudio.google.com/llms.txt)); this lesson uses the `generateContent` field names.

Disable parallel when tools have ordering dependencies (`create_file` then `write_file`), when one call's output informs another's input, or when the rate limiter cannot handle fan-out.

### Id correlation

Every call the model emits has an `id`. Every result the host returns must include the same id. Without this, results are ambiguous.

- **OpenAI.** `tool_call_id` on each tool-role message (Chat Completions), or `call_id` on each `function_call_output` item (Responses API).
- **Anthropic.** `tool_use_id` on each `tool_result` block.
- **Gemini.** `id` on each `functionResponse`, copied from the matching `functionCall` (Gemini 3 models always return one).

### Running calls concurrently

The host runs each call's executor on its own thread, coroutine, or remote worker. The simplest harness uses a thread pool; production uses asyncio with `asyncio.gather` or structured concurrency. Order of completion is unpredictable — the id is the identifier.

One common bug: reply with results in call-list order instead of completion order. This usually works because the model only cares about `tool_call_id`, but if a result is dropped or duplicated, a reply list that is reordered away from the order the results arrived in makes the gap harder to find in logs. Prefer to reply in completion order with explicit ids.

### Streaming tool calls

When the model streams, `arguments` arrive in pieces. Three separate streams of chunks for three parallel calls interleave on the wire. You need one accumulator per id.

Shape by provider:

- **OpenAI.** On Chat Completions, each chunk is `choices[0].delta.tool_calls[i].function.arguments` (partial string). The chunk carries `index` (position in the call list). You accumulate per-index, read `id` when it first appears, and parse JSON when `finish_reason = "tool_calls"`. On the Responses API, which OpenAI's function-calling guide uses, `response.output_item.added` opens each call, `response.function_call_arguments.delta` events carry `delta` keyed by `output_index` and `item_id`, and `response.function_call_arguments.done` delivers each call's complete arguments.
- **Anthropic.** Stream events are `message_start`, then one `content_block_start` per block with type `tool_use` (containing id, name, empty input). `content_block_delta` events carry `input_json_delta` chunks. `content_block_stop` closes each block.
- **Gemini.** On Vertex AI, Gemini 3 and later models accept `streamFunctionCallArguments: true` in `toolConfig.functionCallingConfig` on `streamGenerateContent`. Streamed chunks then carry a `functionCall` with `partialArgs` (fragments addressed by `jsonPath`) and `willContinue`; when `willContinue` is false or absent, that call is complete. Without the flag, each call arrives with its complete arguments (as of December 2026, [Vertex AI function calling](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/tools/function-calling)).

### Partial JSON and the parse-early trap

You cannot parse `arguments` until it is complete. Partial JSON such as `{"city": "Beng` is not valid and will raise. The correct gate is the provider's end-of-call signal: OpenAI's `finish_reason = "tool_calls"` (Chat Completions) or `response.function_call_arguments.done` (Responses), Anthropic's `content_block_stop`, or Gemini's final chunk with `willContinue` false or absent. Only then attempt `json.loads`. A more robust approach uses an incremental JSON parser that yields events as structure completes, which helps when you display arguments in real time while the model fills them, a use OpenAI's function-calling guide describes for streaming. Brace-counting is unreliable as a completeness test (braces inside quoted strings or escaped content cause false positives) and should only be used as an informal debug heuristic.

### Out-of-order completion
```
call_A: fast API, returns first
call_B: slow API, returns second
call_C: median API, returns third
```
The host reply must still cite the ids:
```
[{role: "tool", tool_call_id: "call_A", content: ...},
 {role: "tool", tool_call_id: "call_B", content: ...},
 {role: "tool", tool_call_id: "call_C", content: ...}]
```
Order in the reply does not matter for correctness on OpenAI or Anthropic, though Anthropic requires every `tool_result` for the turn in one user message, placed before any text. Gemini accepts any order so long as ids match.

### Benchmark: sequential vs parallel

The harness in `code/main.py` simulates three executors with 400, 600, and 800 ms latency. Sequential runs it in 1800 ms total. Parallel runs it in max(400, 600, 800) = 800 ms. The difference is constant, not proportional, so the savings grow with tool count.

Real-world caveat: parallel calls stress downstream APIs. A 10-way fan-out to a rate-limited service will fail. [Stateless MCP Gateways and Registry Admission](#/study/ai/scratch-13-17-mcp-gateways-and-registries) covers gateway-level backpressure; retry semantics are planned for a future phase.

### Streaming fan-out wall-clock

If the model itself streams, you can start executing as soon as one call's arguments are complete, rather than waiting for all calls to finalize. OpenAI's Responses API makes this possible by emitting `response.function_call_arguments.done` for each call, but not every SDK helper surfaces per-call completion. The harness in this lesson does it: as soon as the simulated stream yields a complete argument object, the host kicks off that call.

## Use It

`code/main.py` has two halves. The first runs three simulated weather calls sequentially and in parallel using `concurrent.futures.ThreadPoolExecutor` and prints wall-clock time. The second half replays a fake streaming response — chunks of `arguments` for three parallel calls interleaved on one stream — and reassembles them per-id with `StreamAccumulator`. No LLM, no network, just the reassembly logic.

What to look at:

- The sequential timer hits 1.8 seconds. The parallel timer hits 0.8 seconds on the same fake latencies.
- The accumulator handles chunks arriving out of order by buffering per-id and parsing only when each call's JSON is complete.
- The executor kicks off as soon as an id's arguments finalize, not after all streams end.

## Ship It

This lesson produces `outputs/skill-parallel-call-safety-check.md`. Given a tool registry, the skill audits which tools are safe to parallelize, which have ordering dependencies, and which would overwhelm downstream rate limits — returning a revised registry with per-tool `parallel_safe` flags.

Source: [AI Engineering from Scratch, phase 13, 03-parallel-and-streaming-tool-calls](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/13-tools-and-protocols/03-parallel-and-streaming-tool-calls), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: Why do parallel tool calls cut wall-clock time, and how does the saving grow with more calls?
A: All calls go out in one LLM round trip and run concurrently, so executor time is the maximum of the calls instead of the sum. With 400, 600 and 800 ms executors, sequential takes 1800 ms and parallel takes 800 ms, and the savings grow with tool count.
Q: When should you turn parallel tool calls off?
A: When tools have ordering dependencies such as create_file then write_file, when one call's output feeds another's input, or when the downstream rate limiter cannot handle the fan-out.
Q: Why must every tool result echo the call's id?
A: Parallel calls finish in unpredictable order, so the id is the only way the model can match each result to its call. Gemini 3 models always return a unique id with every function call, and each result must echo it.
Q: Streamed arguments for three parallel calls interleave on one stream. How do you reassemble them safely?
A: Keep one accumulator per call id (or index on OpenAI) and parse JSON only after the provider's end-of-call signal, such as finish_reason "tool_calls", response.function_call_arguments.done or content_block_stop. Partial JSON like {"city": "Beng is invalid, and brace-counting gives false positives on braces inside strings.
Q: With streaming, why start executing a call before the other calls finish streaming?
A: Once one call's arguments are complete it can run, so its executor time overlaps with the rest of the stream instead of waiting for all calls to finalize. OpenAI's Responses API emits a per-call done event that makes this possible, though not every SDK helper surfaces it.
```

===DEEPER===
## Exercises

1. Run `code/main.py` and vary the simulated latencies. Confirm that the parallel-to-sequential ratio is approximately `max/sum` (real runs deviate slightly from the ideal because of thread scheduling, serialization, and harness overhead). At what latency distribution does parallel stop mattering?

2. Extend the accumulator to handle a "call was cancelled mid-stream" case by dropping its buffer and emitting a `cancelled` event. What provider documents this case explicitly? Check Anthropic's `content_block_stop` semantics and OpenAI's `finish_reason: "length"` behavior.

3. Replace the thread pool with `asyncio.gather`. Benchmark both. You should see small wins on async because of lower context-switch cost, but only if executors do real I/O.

4. Pick two tools that should NOT parallelize (e.g. `create_file` then `write_file`). Add an `ordering_dependency` graph to the registry and gate the parallel fan-out on that graph. This is the minimum machinery for dependency-aware scheduling, which a future agent-engineering phase formalizes.

5. Read OpenAI's parallel-function-calling section and Anthropic's `disable_parallel_tool_use` docs. Identify which kinds of tools Anthropic says might be better run sequentially, and which built-in Anthropic tools require their batched calls to run in order. (Hint: side effects, shared state, ordering requirements; computer use and browser use.)

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Parallel tool calls | "Fan-out in one turn" | Model emits multiple tool calls in a single assistant message |
| `parallel_tool_calls` | "OpenAI's flag" | Enable or disable multi-call emission |
| `disable_parallel_tool_use` | "Anthropic's inverse" | Opt-out flag inside `tool_choice`; default is parallel enabled |
| Tool call id | "Correlation handle" | Per-call identifier the result message must echo |
| Accumulator | "Stream buffer" | Per-id string buffer for partial `arguments` chunks |
| Out-of-order completion | "Fastest first" | Parallel calls finish in unpredictable order; ids are the glue |
| Dependency graph | "Ordering constraints" | Tools whose outputs feed into inputs of other tools; cannot parallelize |
| Parse-early trap | "JSON.parse exploded" | Attempting to parse an incomplete `arguments` string |
| `streamFunctionCallArguments` | "Gemini 3 feature" | Vertex AI flag that streams `partialArgs` fragments with `willContinue` per call |
| Completion-order reply | "Don't wait for all" | Reply with results as they arrive, keyed by id |

## Further Reading

- [OpenAI — Parallel function calling](https://platform.openai.com/docs/guides/function-calling#parallel-function-calling) — default behavior and the opt-out flag
- [Anthropic — Parallel tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use) — `disable_parallel_tool_use` and result batching
- [Google — Gemini function calling parallel section](https://ai.google.dev/gemini-api/docs/function-calling) — id-correlated parallel calls from Gemini 3
- [OpenAI — Streaming responses with tools](https://platform.openai.com/docs/api-reference/responses-streaming) — chunked argument reassembly for OpenAI streams
- [Anthropic — Streaming messages](https://docs.anthropic.com/en/api/messages-streaming) — `content_block_delta` with `input_json_delta`
