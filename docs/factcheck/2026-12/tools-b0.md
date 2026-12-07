# tools-b0

| lesson | checked | changed | removed |
|---|---|---|---|
| scratch-13-03-parallel-and-streaming-tool-calls | 22 | 17 | 3 |
| scratch-13-05-tool-schema-design | 24 | 14 | 10 |
| scratch-13-06-mcp-fundamentals | 18 | 1 | 0 |
| scratch-13-07-building-an-mcp-server | 16 | 0 | 0 |
| scratch-13-08-building-an-mcp-client | 14 | 1 | 0 |
| scratch-13-09-mcp-transports | 20 | 0 | 0 |
| scratch-13-10-mcp-resources-and-prompts | 16 | 1 | 0 |
| scratch-13-11-mcp-sampling | 14 | 1 | 0 |
| scratch-13-12-mcp-roots-and-elicitation | 14 | 1 | 0 |
| scratch-13-13-mcp-async-tasks | 20 | 2 | 0 |
| scratch-13-14-mcp-apps | 16 | 2 | 0 |
| scratch-13-15-mcp-security-tool-poisoning | 14 | 0 | 0 |
TOTALS checked=208 changed=40 removed=13

## Corrections
- scratch-13-03-parallel-and-streaming-tool-calls: "Gemini 3 added unique ids in part to solve a real-world issue..." -> "Gemini 3 models always return a unique id with every function call; echo it in each result so the API maps it back". Source: https://aistudio.google.com/docs/function-calling?generate-content=true
- scratch-13-03-parallel-and-streaming-tool-calls: "Anthropic parallel via disable_parallel_tool_use: false (default on Claude 3.5 and up)" -> "on by default; set disable_parallel_tool_use: true inside tool_choice (not top-level) for at most one call per response". Source: https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use
- scratch-13-03-parallel-and-streaming-tool-calls: Gemini "Always parallel-capable; mode AUTO" -> "on generateContent, mode AUTO is the default when only function declarations are enabled". Source: https://aistudio.google.com/docs/function-calling?generate-content=true
- scratch-13-03-parallel-and-streaming-tool-calls: added "Google's docs now present the Interactions API as default and label generateContent legacy (as of December 2026)". Source: https://aistudio.google.com/llms.txt
- scratch-13-03-parallel-and-streaming-tool-calls: OpenAI id correlation "tool_call_id on tool-role message" -> also "call_id on function_call_output (Responses API)". Source: https://developers.openai.com/api/docs/guides/function-calling
- scratch-13-03-parallel-and-streaming-tool-calls: "Gemini id on functionResponse (Gemini 3 and up; Gemini 2 matched by name...)" -> "id copied from the matching functionCall (Gemini 3 models always return one)". Source: https://aistudio.google.com/docs/function-calling?generate-content=true
- scratch-13-03-parallel-and-streaming-tool-calls: OpenAI streaming described only as Chat Completions chunks -> Chat Completions shape kept, plus Responses API events (response.output_item.added, response.function_call_arguments.delta with output_index/item_id, response.function_call_arguments.done). Sources: https://developers.openai.com/api/docs/guides/function-calling , https://developers.openai.com/api/reference/resources/chat/subresources/completions/streaming-events.md
- scratch-13-03-parallel-and-streaming-tool-calls: "streamFunctionCallArguments emits chunks with a functionCallId...; before Gemini 3 one complete call at a time" -> "Vertex AI flag in toolConfig.functionCallingConfig on streamGenerateContent (Gemini 3+); chunks carry partialArgs (jsonPath) and willContinue; without the flag each call arrives complete (as of December 2026)". Source: https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/tools/function-calling
- scratch-13-03-parallel-and-streaming-tool-calls: end-of-call gate "Gemini's stream-end event" -> "willContinue false/absent"; added OpenAI Responses "function_call_arguments.done". Sources: as above
- scratch-13-03-parallel-and-streaming-tool-calls: "Order in the reply does not matter on OpenAI or Anthropic" -> added "Anthropic requires every tool_result in one user message, before any text". Source: https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use
- scratch-13-03-parallel-and-streaming-tool-calls: "start executing early is an optimization OpenAI documents" -> "OpenAI's Responses API emits function_call_arguments.done per call, which makes this possible; not every SDK helper surfaces it" (body and recall). Source: https://developers.openai.com/api/docs/guides/function-calling
- scratch-13-03-parallel-and-streaming-tool-calls: recall "Gemini 2 matched by name, which broke..." -> "Gemini 3 models always return a unique id; each result must echo it". Source: https://aistudio.google.com/docs/function-calling?generate-content=true
- scratch-13-03-parallel-and-streaming-tool-calls: recall end-of-call signals gained response.function_call_arguments.done. Source: https://developers.openai.com/api/docs/guides/function-calling
- scratch-13-03-parallel-and-streaming-tool-calls: exercise 5 hint "the one tool type... consequential mutations on the same resource" -> "tools with side effects, shared state or ordering requirements; computer use and browser use batches run in order". Source: https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use
- scratch-13-03-parallel-and-streaming-tool-calls: key term disable_parallel_tool_use -> "opt-out flag inside tool_choice". Source: same
- scratch-13-03-parallel-and-streaming-tool-calls: key term streamFunctionCallArguments "unique id per call" -> "Vertex AI flag that streams partialArgs with willContinue". Source: https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/tools/function-calling
- scratch-13-05-tool-schema-design: fabricated-statistics paragraph -> "Composio reports inconsistent names lower invocation accuracy and atomic tools are more reliable; Anthropic says small description refinements can yield dramatic improvements and credits them for Claude Sonnet 3.5's SWE-bench Verified result (September 2025)". Sources: https://composio.dev/blog/how-to-build-tools-for-ai-agents-a-field-guide , https://www.anthropic.com/research/writing-tools-for-agents
- scratch-13-05-tool-schema-design: snake_case rationale "every tokenizer handles it; camelCase fragments" -> "Composio standardises on it because inconsistent casing confuses models; OpenAI names allow a-z, A-Z, 0-9, _ and -, max 64 chars". Sources: Composio guide above, https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create.md
- scratch-13-05-tool-schema-design: "pattern that consistently improves selection accuracy" -> "pattern this lesson's linter enforces". Source: no evidence found for the efficacy claim (Composio, Anthropic, OpenAI guides)
- scratch-13-05-tool-schema-design: "Stay under 1024 characters" -> attributed to Composio's guideline; OpenAI's reference sets no description limit, but definitions are billed as input tokens. Sources: Composio guide, https://developers.openai.com/api/docs/guides/function-calling
- scratch-13-05-tool-schema-design: error-message claim -> Anthropic advice to make error responses specific and actionable rather than opaque codes or tracebacks (body and recall). Source: https://www.anthropic.com/research/writing-tools-for-agents
- scratch-13-05-tool-schema-design: "StableToolBench measures selection accuracy on a fixed registry" -> "built on ToolBench with virtual API server and stable solvable pass/win-rate evaluation". Source: https://arxiv.org/abs/2403.07714
- scratch-13-05-tool-schema-design: "MCPToolBench++ extends StableToolBench to MCP servers" -> "large-scale MCP tool-use benchmark on 4,000+ MCP servers, 40+ categories, single- and multi-step calls". Source: https://arxiv.org/abs/2508.07575
- scratch-13-05-tool-schema-design: "SafeToolBench measures safety under poisoned descriptions" -> "prospective tool-utilization safety benchmark covering malicious user instructions and diverse toolsets". Source: https://arxiv.org/abs/2509.07315
- scratch-13-05-tool-schema-design: key term StableToolBench "benchmark for tool-selection accuracy" -> ToolBench-based virtual API server description. Source: https://arxiv.org/abs/2403.07714
- scratch-13-05-tool-schema-design: Further Reading Composio "measured accuracy lifts" -> "naming, descriptions, and the under-1024-character guideline". Source: Composio guide
- scratch-13-05-tool-schema-design: Further Reading added Anthropic "Writing effective tools for AI agents" in place of the Databricks link. Source: https://www.anthropic.com/research/writing-tools-for-agents
- scratch-13-05-tool-schema-design: Further Reading Agent SDK URL moved and description "description patterns" -> "tools as primary building blocks". Source: https://claude.com/resources/articles/building-agents-with-the-claude-agent-sdk
- scratch-13-05-tool-schema-design: Further Reading OpenAI "description length, atomic-tool guidance" -> "naming and description guidance, strict-mode requirements, fewer than 20 functions per turn"; URL updated to developers.openai.com. Source: https://developers.openai.com/api/docs/guides/function-calling
- scratch-13-06-mcp-fundamentals: added "2026-07-28 is the current protocol revision (as of December 2026)". Source: https://modelcontextprotocol.io/specification/versioning
- scratch-13-08-building-an-mcp-client: added note that the lesson's allowlist policy is stricter than the stdio spec, which treats any non-modern error or timeout as legacy and falls back to initialize. Source: https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio
- scratch-13-10-mcp-resources-and-prompts: key term "server/discover ... optional cache hints" -> "required cache hints". Source: https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching
- scratch-13-11-mcp-sampling: "Official SDKs can translate modern input_required handlers for older peers" -> concrete, sourced Python SDK Resolve example (MRTR on 2026-07-28, live elicitation/create on 2025-11-25). Source: https://py.sdk.modelcontextprotocol.io/run/legacy-clients/
- scratch-13-12-mcp-roots-and-elicitation: "2026-07-28 deprecates roots/list and notifications/roots/list_changed" -> "deprecates Roots (including roots/list) and removes notifications/roots/list_changed". Source: https://modelcontextprotocol.io/specification/2026-07-28/changelog
- scratch-13-13-mcp-async-tasks: "The extension specification remains a draft surface" -> "has a published 2026-07-28 revision alongside an ongoing draft (as of December 2026)". Source: https://tasks.extensions.modelcontextprotocol.io/specification/2026-07-28/tasks
- scratch-13-13-mcp-async-tasks: Further Reading link from draft spec -> 2026-07-28 spec. Source: same
- scratch-13-14-mcp-apps: "Do not copy a fixed sandbox attribute...; host chooses flags" -> spec floor: different origin from host, at least allow-scripts and allow-same-origin, CSP enforcing ui.csp; further flags are the host's choice. Source: https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx
- scratch-13-14-mcp-apps: client capability `"io.modelcontextprotocol/ui": {}` -> `{"mimeTypes": ["text/html;profile=mcp-app"]}` with a note that mimeTypes is the required client setting. Sources: same Apps spec (Extension Settings: mimeTypes REQUIRED), https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning

## Removed
- scratch-13-03-parallel-and-streaming-tool-calls: "Production benchmarks on OpenAI, Anthropic, and Gemini show 60 to 70 percent wall-clock reduction". Why: not in OpenAI, Anthropic or Gemini function-calling docs; web search found no published benchmark.
- scratch-13-03-parallel-and-streaming-tool-calls: "Gemini 2 matched by name, which broke for same-name parallel calls". Why: Gemini generateContent and Interactions function-calling docs only state that Gemini 3 always returns ids; no statement about Gemini 2 name matching.
- scratch-13-03-parallel-and-streaming-tool-calls: "OpenAI's streaming guide recommends [an incremental JSON parser] for a live 'thinking' indicator". Why: OpenAI streaming-responses guide and function-calling guide contain no such recommendation; replaced with what the guide does say (display arguments in real time).
- scratch-13-05-tool-schema-design: intro "10 to 20 percentage-point swings ... on StableToolBench and MCPToolBench++". Why: neither paper (arXiv 2403.07714, 2508.07575) reports naming/description ablations of that size.
- scratch-13-05-tool-schema-design: "Composio's 2025 field guide measured 10 to 20 percentage-point accuracy swings". Why: the guide (fetched) contains no percentage or measurement.
- scratch-13-05-tool-schema-design: "Anthropic's Agent SDK documentation claims similar". Why: the Agent SDK article (claude.com) contains no accuracy figures.
- scratch-13-05-tool-schema-design: "Databricks: 50 tools, 62 percent -> 89 percent after rewrite". Why: the Databricks URL now redirects to "What is Agent Bricks?", which has no such figures; search found no source.
- scratch-13-05-tool-schema-design: "camelCase fragments across token boundaries on some tokenizers / every provider's tokenizer handles snake_case cleanly". Why: no provider documentation found; replaced with Composio and OpenAI naming rules.
- scratch-13-05-tool-schema-design: "OpenAI truncates longer descriptions on strict mode". Why: OpenAI function-calling guide and API reference document no description limit or truncation (only a 64-char name limit).
- scratch-13-05-tool-schema-design: "Benchmarks show 15 to 30 percent worse selection on monolithic tools" (body and recall). Why: unattributed; no benchmark found.
- scratch-13-05-tool-schema-design: "typed error messages cut retry counts in half on weak models" (body and recall). Why: unattributed; no benchmark found.
- scratch-13-05-tool-schema-design: "All three are open; a full evaluation loop runs in under an hour on a modest GPU setup". Why: not stated in the three papers; runtime depends on setup.
- scratch-13-05-tool-schema-design: Further Reading "Databricks — Agent system design patterns ... registry-level design with measurable benchmarks". Why: URL now redirects to an unrelated Agent Bricks overview.

## Left unverified or notes
- MCP lessons 06-15 were checked against the 2026-07-28 spec pages (basic, versioning, discover, stdio, streamable-http, mrtr, subscriptions, caching, resources, tools, elicitation, roots, sampling, deprecated, schema.ts), the Tasks extension spec (2026-07-28 and draft) and the MCP Apps spec (stable 2026-01-26 and draft). Error codes -32020/-32021/-32022, -32602 for unknown resources, 405 for GET/DELETE, 404 + -32601 for unknown methods, 202 for notifications, Mcp-Name sources, Base64 sentinel, subscriptionId rules, cacheable result list, MRTR supported methods, empty elicitation = form, deprecations and Tasks method set all match the sources.
- scratch-13-08: the "fail closed unless allowlisted" probe policy is the lesson's own design, now labelled as stricter than the spec rather than removed.
- scratch-13-14: `ui/initialize` with `appInfo` matches the Apps draft spec; the stable 2026-01-26 text shows a `clientInfo` example. Left as is.
- scratch-13-03: "Roughly 4x the ideal wall-clock time" and the 400/600/800 ms harness numbers are illustrative toy figures and were left.
- scratch-13-03 and 13-05: OneUptime blog link kept as non-primary further reading; not verified beyond HTTP 200.
- scratch-13-03: the lesson keeps generateContent field names for Gemini; the Interactions API is noted as Google's current default.
- Self-check (`build-content.ts --check`) reports no errors for any of the 12 lessons.
