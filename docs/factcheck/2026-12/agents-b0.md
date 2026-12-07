# agents-b0

| lesson | checked | changed | removed |
|---|---|---|---|
| scratch-14-02-rewoo-plan-and-execute | 13 | 7 | 1 |
| scratch-14-03-reflexion-verbal-rl | 13 | 4 | 0 |
| scratch-14-04-tree-of-thoughts-lats | 11 | 5 | 0 |
| scratch-14-05-self-refine-and-critic | 11 | 5 | 1 |
| scratch-14-07-memory-virtual-context-memgpt | 18 | 9 | 1 |
| scratch-14-08-memory-blocks-sleep-time-compute | 13 | 5 | 0 |
| scratch-14-09-hybrid-memory-mem0 | 16 | 10 | 1 |
| scratch-14-10-skill-libraries-voyager | 10 | 2 | 0 |
| scratch-14-11-planning-htn-and-evolutionary | 13 | 4 | 1 |
| scratch-14-13-langgraph-stateful-graphs | 11 | 7 | 0 |
| scratch-14-14-autogen-actor-model | 12 | 6 | 0 |
| scratch-14-15-crewai-role-based-crews | 21 | 11 | 2 |
TOTALS checked=172 changed=75 removed=7

## Corrections
- scratch-14-02: "2026 'five workflow patterns' framing" -> "Anthropic's December 2024 post". Source: https://www.anthropic.com/research/building-effective-agents
- scratch-14-02: "LangChain's August 2023 post generalized ReWOO into Plan-and-Execute" -> "May 2023 post named the pattern, inspired by BabyAGI and Plan-and-Solve (ReWOO came out later, May 23 2023)". Source: https://www.langchain.com/blog/plan-and-execute-agents , https://arxiv.org/abs/2305.18323
- scratch-14-02: "optional replanner" in the 2023 version -> "first version planned once; the later LangGraph version adds a replanner". Source: https://www.langchain.com/blog/plan-and-execute-agents , https://www.langchain.com/blog/planning-agents
- scratch-14-02: Plan-and-Act "web and mobile agents", "labeled trajectory generator" -> "web agents; LLM annotates ground-truth trajectories with plans, plus augmentation; 57.58% WebArena-Lite, 81.36% WebVoyager" (also objective, table row, recall answer). Source: https://arxiv.org/abs/2503.09572
- scratch-14-02: "fine-tune a 7B model ... 175B teacher; now standard, many 2026 production agents..." -> "7B LLaMA from 175B GPT-3.5; model-size split by role is common, e.g. LangChain's large planner + lighter sub-task models". Source: https://arxiv.org/abs/2305.18323 , https://www.langchain.com/blog/planning-agents
- scratch-14-02: "`create_react_agent` for ReAct" -> "`create_agent` from `langchain.agents` (LangGraph v1 deprecated `create_react_agent`)". Source: https://docs.langchain.com/oss/python/migrate/langgraph-v1
- scratch-14-02: Anthropic guidance sentence now separates Anthropic's actual advice (start simple) from the lesson's ReWOO application. Source: https://www.anthropic.com/research/building-effective-agents
- scratch-14-03: "on ALFWorld it beats ReAct ... HotpotQA improves ... HumanEval/MBPP state of the art" -> "130/134 ALFWorld tasks (+22% abs), HotpotQA +20%, HumanEval 91% SOTA; MBPP Python 77.1% trails GPT-4 80.1%". Source: https://arxiv.org/abs/2303.11366 (v4 PDF, Sections 4 and Table 2)
- scratch-14-03: heuristic examples "same action twice", "50 steps" -> paper's heuristic "same action/response >3 cycles or >30 actions". Source: https://arxiv.org/abs/2303.11366
- scratch-14-03: exercise "130% success-rate improvement" -> "130-of-134-tasks result". Source: https://arxiv.org/abs/2303.11366
- scratch-14-04: "three self-eval variants all beat CoT on Game of 24" -> "value (1-10 or sure/likely/impossible) or vote; Game of 24 uses sure/maybe/impossible with BFS b=5, 4% -> 74%". Source: https://arxiv.org/abs/2305.10601 (HTML v2, Sections 3-4)
- scratch-14-04: "ToT uses 100-1000x the tokens of CoT" -> "about 5.5k completion tokens, close to 100 CoT samples, so about 100x" (body, recall, key terms). Source: https://arxiv.org/abs/2305.10601 (Appendix B.3, Table 7)
- scratch-14-04: "LangChain blog on LATS (May 2024)" -> "LangChain 'Reflection Agents' post with LangGraph LATS implementation" (date not confirmable). Source: https://www.langchain.com/blog/reflection-agents
- scratch-14-04: "LlamaIndex ships a `TreeOfThoughts` agent" -> "LlamaIndex ships a LATS agent integration (`llama-index-agent-lats`)". Source: https://pypi.org/project/llama-index-agent-lats/
- scratch-14-04: "first 4x4 matmul improvement in 56 years" -> "48 scalar multiplications for 4x4 complex matrices, first improvement on Strassen in that setting in 56 years". Source: https://arxiv.org/abs/2506.13131
- scratch-14-05: "paper ablates history: drop history and quality drops sharply" -> "paper appends history; its ablations are on feedback quality (sentiment reversal 43.2 -> 31.2 generic -> 0 none)" (body, recall, key terms). Source: https://arxiv.org/abs/2303.17651 (HTML v2, Table 2)
- scratch-14-05: CRITIC heading lacked venue -> "ICLR 2024". Source: https://arxiv.org/abs/2305.11738
- scratch-14-05: CRITIC tools "search, code interpreter, calculator, domain verifiers" -> paper's tools "Google search, Python interpreter, Perspective API"; calculators/domain verifiers framed as extensions. Source: https://arxiv.org/abs/2305.11738 (HTML v4, Sections 3-4)
- scratch-14-05: "CRITIC outperforms Self-Refine on factual tasks" -> "CRITIC improves all three task families; CRITIC w/o Tool gains little or loses, showing external feedback matters". Source: https://arxiv.org/abs/2305.11738 (Tables 1-2)
- scratch-14-05: "output is rejected and the agent can retry" -> "runner raises OutputGuardrailTripwireTriggered and halts; your code decides whether to retry". Source: https://openai.github.io/openai-agents-python/guardrails/
- scratch-14-07: MemGPT tiers "main / external" -> main context = system instructions + working context + FIFO queue; external = recall storage + archival storage. Source: https://arxiv.org/abs/2310.08560 (HTML v2, Section 2)
- scratch-14-07: evaluation "documents longer than 100k tokens", "memory across days" -> "documents that far exceed the context window", "multi-session chat (extended MSC dataset)". Source: https://arxiv.org/abs/2310.08560
- scratch-14-07: "research repo cpacker/MemGPT remains" -> "cpacker/MemGPT redirects to letta-ai/letta; active source letta-ai/letta-code; V1 API server on archive branch (as of Dec 2026)" (body, recall, exercise 5). Source: https://github.com/letta-ai/letta (HTTP 301 from https://github.com/cpacker/MemGPT)
- scratch-14-07: "Letta: three tiers instead of two" -> "named tiers core/recall/archival; paper already separated recall and archival". Source: https://arxiv.org/abs/2310.08560 , https://www.letta.com/blog/sleep-time-compute
- scratch-14-07: native reasoning bullet given its date "letta_v1_agent, October 2025". Source: https://www.letta.com/blog/letta-v1-agent
- scratch-14-07: "OpenAI Assistants / Responses — memory via threads and files" -> "Responses + Conversations APIs; Assistants API shut down Aug 26, 2026" (body and recall). Source: https://developers.openai.com/api/docs/assistants/migration
- scratch-14-07: "Claude Agent SDK — memory via skills and session store" -> "CLAUDE.md memory files, skills, resumable sessions". Source: https://code.claude.com/docs/en/agent-sdk/overview
- scratch-14-07: Zep row/link "getzep/zep temporal KG" -> "Zep / Graphiti" with link to getzep/graphiti (getzep/zep is now an examples repo). Source: https://github.com/getzep/zep , https://github.com/getzep/graphiti
- scratch-14-07: Mem0 descriptions "vector + KV + graph" -> "vector, graph/entity, SQL history stores" (table and Use It). Source: https://docs.mem0.ai/core-concepts/memory-evaluation
- scratch-14-08: "2026 Letta V1 rewrite" and "Letta V1 (letta_v1_agent, 2026)" -> "October 2025". Source: https://www.letta.com/blog/letta-v1-agent (published 2025-10-14 per search index), https://forum.letta.com/t/general-agent-tips/100
- scratch-14-08: "split cleans up MemGPT's two-tier overloading" -> "paper already had working context, recall storage, archival storage; Letta names them as tiers". Source: https://arxiv.org/abs/2310.08560
- scratch-14-08: block tool names presented without qualification -> marked as toy names, with Letta's real built-ins (`core_memory_append`, `core_memory_replace`, `memory_insert`, `memory_replace`, `memory_rethink`). Source: https://github.com/letta-ai/letta/blob/archive/letta/functions/function_sets/base.py
- scratch-14-08: sleep-time "2025 Letta addition" -> added "released in Letta 0.7.0, based on April 2025 paper". Source: https://www.letta.com/blog/sleep-time-compute , https://arxiv.org/abs/2504.13171
- scratch-14-08: Use It "Self-host or managed cloud" -> "`letta server` App Server or Letta Cloud; active source letta-ai/letta-code (as of Dec 2026)". Source: https://github.com/letta-ai/letta
- scratch-14-09: "Mem0 (arXiv:2504.19413) on add() writes vector, KV, graph" -> lesson's model, credited to Mem0's early 2024 description; paper = vector pipeline with ADD/UPDATE/DELETE/NOOP + Mem0g on Neo4j; current = vector + graph/entity + SQL history, ADD-only (as of Dec 2026). Source: https://arxiv.org/abs/2504.19413 , https://docs.mem0.ai/core-concepts/memory-evaluation , https://microsoft.github.io/autogen/0.2/docs/notebooks/agentchat_memory_using_mem0
- scratch-14-09: "Mem0's fusion scoring relevance/importance/recency" -> lesson's model; current Mem0 fuses semantic, BM25, entity, temporal by rank scoring (objectives, body, recall). Source: https://docs.mem0.ai/core-concepts/memory-evaluation
- scratch-14-09: Mem0g conflict detector wording -> "LLM-based resolver marks edge invalid rather than deleting". Source: https://arxiv.org/abs/2504.19413 (HTML, Section 2.2)
- scratch-14-09: "The Mem0 paper reports LoCoMo 91.6" -> paper reports LOCOMO J 66.9 (Mem0) / 68.4 (Mem0g); current platform 92.5 (as of Dec 2026). Source: https://arxiv.org/abs/2504.19413 (Table 2), https://docs.mem0.ai/core-concepts/memory-evaluation
- scratch-14-09: "LongMemEval 93.4" (attributed to paper) -> 94.4 current platform score, not in paper (as of Dec 2026). Source: https://docs.mem0.ai/core-concepts/memory-evaluation
- scratch-14-09: "BEAM 1M 64.1" (attributed to paper) -> 64.1 (1M) / 48.6 (10M), current platform, not in paper (as of Dec 2026). Source: https://docs.mem0.ai/core-concepts/memory-evaluation
- scratch-14-09: scope taxonomy -> added keys `user_id`, `run_id`, `agent_id`, plus `app_id` (body and recall). Source: https://docs.mem0.ai/core-concepts/memory-operations/add
- scratch-14-09: "Retrieval can query across scopes with per-scope weights" -> "Retrieval filters by scope (`filters={"user_id": ...}`)". Source: https://docs.mem0.ai/llms.txt
- scratch-14-09: "Self-host with Postgres + Qdrant + Neo4j" -> "library defaults local Qdrant + SQLite history; Docker server uses Postgres + pgvector". Source: https://docs.mem0.ai/open-source/overview
- scratch-14-09: "Zep — commercial alternative with temporal KG" -> "commercial platform built on open-source Graphiti". Source: https://github.com/getzep/graphiti
- scratch-14-10: "skillkit ... 32+ AI coding agents" -> "README lists 46 agents (as of December 2026)". Source: https://github.com/rohitg00/skillkit
- scratch-14-10: "Claude Agent SDK skill has description, code, instructions" -> "SKILL.md with description, instructions, optional scripts/resources; metadata discovered at startup, full content loaded on invoke". Source: https://code.claude.com/docs/en/agent-sdk/skills
- scratch-14-11: "ChatHTN (Gopalakrishnan et al., 2025)" -> "Munoz-Avila, Aha, Rizzo; NeuS 2025" (body and further reading). Source: https://arxiv.org/abs/2505.11814
- scratch-14-11: ChatHTN step "validate against operator schema" -> "LLM returns primitive tasks; a verifier task checks the compound task's effects". Source: https://arxiv.org/html/2505.11814v1
- scratch-14-11: "OpenEvolve and similar open-source forks are emerging" -> "OpenEvolve is an open-source implementation" (link). Source: https://github.com/algorithmicsuperintelligence/openevolve
- scratch-14-11: "Agent frameworks — none ship ... AlphaEvolve yet" -> added "AlphaEvolve GA on Google Cloud Gemini Enterprise Agent Platform since July 2026". Source: https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/alphaevolve-on-cloud/
- scratch-14-13: "four capabilities: durable execution, streaming, HITL, comprehensive memory" -> "durable execution (persistence), streaming, HITL, memory" (docs now list these among five). Source: https://docs.langchain.com/oss/python/langgraph/overview
- scratch-14-13: "Resume is a `load_state(session_id)` / `resume(session_id)` call" -> "re-invoke with the same `thread_id`; `durability` modes exit/async/sync". Source: https://docs.langchain.com/oss/python/langgraph/persistence , https://docs.langchain.com/oss/python/langgraph/checkpointers
- scratch-14-13: "LangGraph docs highlight Klarna, Uber, J.P. Morgan" -> "LangChain says LinkedIn, Uber, Klarna run LangGraph in production" (current docs don't list users). Source: https://www.langchain.com/blog/building-langgraph
- scratch-14-13: memory "within a run / across runs via checkpointer" -> "checkpointer = thread-scoped short-term; store = cross-thread long-term". Source: https://docs.langchain.com/oss/python/langgraph/persistence
- scratch-14-13: "LangChain team in 2026 recommends tool calls" -> "as of December 2026 the langgraph-supervisor README recommends...". Source: https://github.com/langchain-ai/langgraph-supervisor-py
- scratch-14-13: "Use `create_react_agent`" -> "`create_agent` from `langchain.agents`". Source: https://docs.langchain.com/oss/python/migrate/langgraph-v1
- scratch-14-13: AutoGen alternative -> noted archived, MAF successor. Source: https://github.com/microsoft/autogen
- scratch-14-14: "AutoGen in maintenance mode" -> "repo archived, no fixes, advises against production use (as of December 2026)" (intro, status, Use It, recall). Source: https://github.com/microsoft/autogen
- scratch-14-14: "AutoGen v0.7.x stable" -> "last PyPI release 0.7.5 (Sept 2025)". Source: https://pypi.org/project/autogen-agentchat/
- scratch-14-14: "MAF 1.0 GA targeted for end of Q1 2026" -> "1.0 for .NET and Python, April 2026". Source: https://devblogs.microsoft.com/agent-framework/microsoft-agent-framework-version-1-0/
- scratch-14-14: "every message emits a span; gen_ai.* per the 2026 OTel GenAI conventions" -> "runtime logs message metadata as spans; follows agent/tool conventions and GenAI conventions (still under development per docs)" (body and recall). Source: https://microsoft.github.io/autogen/stable/user-guide/agentchat-user-guide/tracing.html
- scratch-14-14: "MAF: same actor-model ideas in a refreshed API" -> "combines AutoGen orchestration with Semantic Kernel foundations". Source: https://devblogs.microsoft.com/agent-framework/microsoft-agent-framework-version-1-0/
- scratch-14-14: OTel GenAI link opentelemetry.io/docs/specs/semconv/gen-ai/ (page now says "Moved") -> github.com/open-telemetry/semantic-conventions-genai. Source: https://opentelemetry.io/docs/specs/semconv/gen-ai/
- scratch-14-15: "Validated against CrewAI 0.86 (2026-05)" -> "Checked against docs as of December 2026 (CrewAI 1.15.50)"; 0.86 was released Dec 2024. Source: https://pypi.org/project/crewai/
- scratch-14-15: "Consensus: planned; docs reserve the name" -> "Consensual exists only as a TODO comment in the `Process` enum; current docs list only sequential and hierarchical" (objectives, body, key terms). Source: https://docs.crewai.com/en/concepts/processes , https://github.com/crewAIInc/crewAI/blob/main/lib/crewai/src/crewai/process.py
- scratch-14-15: "manager from your manager_llm config or a default; can refuse or re-route" -> "must set manager_llm or manager_agent; manager allocates, reviews, judges completion". Source: https://docs.crewai.com/en/concepts/processes
- scratch-14-15: "`@listen(topic)` fires when another step emits that topic" -> "`@listen(step)` takes a method or its name; `@router` labels". Source: https://docs.crewai.com/en/concepts/flows
- scratch-14-15: "docs' 2026 production recommendation" -> dated "as of December 2026" with link. Source: https://docs.crewai.com/en/introduction
- scratch-14-15: BaseTool example used unannotated `name = ...` attributes -> `name: str`, `description: str`, `args_schema: Type[BaseModel]` as in docs. Source: https://docs.crewai.com/en/concepts/tools
- scratch-14-15: built-in tools -> noted they live in `crewai_tools`. Source: https://docs.crewai.com/en/concepts/tools
- scratch-14-15: "CrewAI ships four memory types" -> "older releases shipped four; current unified `Memory` replaces them, composite semantic/recency/importance scoring" (objective, body, recall, further reading). Source: https://docs.crewai.com/en/concepts/memory
- scratch-14-15: "Long-term stored in a vector DB (Chroma by default)" -> "Short-term used Chroma (RAG); long-term used SQLite" (body and key terms). Source: https://github.com/crewAIInc/crewAI/blob/0.86.0/docs/concepts/memory.mdx
- scratch-14-15: star count "snapshot as of 2026-05" -> "about 61.6k (as of December 2026)". Source: https://github.com/crewAIInc/crewAI (GitHub API stargazers_count 61611)
- scratch-14-15: AutoGen in Use It -> noted archived, MAF successor. Source: https://github.com/microsoft/autogen

## Removed
- scratch-14-02: "planner models keep working past 30–50 steps on WebArena-like tasks". Why: searched the Plan-and-Act abstract and HTML paper; no step-count claim, only WebArena-Lite and WebVoyager success rates.
- scratch-14-05: "Anthropic adds: evaluator and optimizer prompts should be substantially different so the model does not rubber-stamp". Why: read the full Building Effective Agents post; no such statement. Replaced with the post's actual two signs of good fit.
- scratch-14-07: "Mem0's 2025 paper measured that 128k-window baselines still miss long-horizon facts that a 4k-window agent catches". Why: Mem0 paper Table 2 shows the opposite (full-context 72.9 J beats Mem0 66.9); no 128k/4k comparison exists. Replaced with the paper's actual accuracy/latency trade.
- scratch-14-09: "Comparison baselines (full-context 128k LLM, flat vector store, flat KV) all lose by 10+ points". Why: Mem0 paper Table 2: full-context beats Mem0 by about 6 points; no flat KV baseline. Deleted.
- scratch-14-11: "cutting LLM query frequency up to 75%" (online method learning). Why: read arXiv:2511.12901 HTML; it reports fewer ChatGPT calls but no 75% figure (75% appears only on emergentmind.com summaries).
- scratch-14-15: "Token cost can triple on a five-step run" (Hierarchical). Why: no CrewAI docs or benchmark source; replaced with the qualitative point that each manager round adds cost.
- scratch-14-15: "vendor benchmarks report a substantial speedup vs LangGraph on QA workloads". Why: current CrewAI README and docs no longer contain any such benchmark; kept only the general advice to treat vendor speed claims as directional.

## Left unverified or notes
- scratch-14-03: Reflexion's "three evaluator types" (scalar / heuristic / self-evaluated) is the lesson's grouping; the paper describes exact-match rewards, heuristics, and LLM self-evaluation, which maps closely. Left as is.
- scratch-14-04 / scratch-14-02: exercise references to specific paper section numbers (e.g. "LATS Section 5.1", "ReWOO Section 4") were not checked against section numbering.
- scratch-14-04: exact publication date of LangChain's "Reflection Agents" post could not be confirmed (page undated; a Medium repost is from April 2024), so the date was dropped rather than replaced.
- scratch-14-08: "Claude Agent SDK skills ... a named, versioned, retrievable block" — SDK skills are files on disk; "versioned" not confirmed for SDK skills. Left as is (minor).
- scratch-14-09: "This is the compliance-grade behavior Letta's invalidation pattern generalizes" is framing, not a documented Letta feature. Left as is.
- scratch-14-09: the early Mem0 vector + KV + graph description is cited through Microsoft's AutoGen 0.2 Mem0 notebook because early mem0 README tags did not contain the text.
- scratch-14-10: "Claude Agent SDK skills / skillkit use Voyager as reference architecture" is the lesson's framing; not a vendor claim. Left as is.
- scratch-14-13: "Claude Agent SDK — built-in session store" kept; SDK docs confirm sessions (resume/fork) but not the term "session store".
- Toy code in Build It sections (stdlib implementations, toy tool names) was not treated as a claim about real APIs, except where flagged (lesson 08 block tools).
- Self-check: `build-content.ts --check` reports no errors for any of the 12 lessons; only pre-existing long-heading warnings on 14-03 and 14-04.
