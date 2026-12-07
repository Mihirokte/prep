# multi-b0

| lesson | checked | changed | removed |
|---|---|---|---|
| scratch-16-02-fipa-acl-heritage | 24 | 9 | 1 |
| scratch-16-03-communication-protocols | 45 | 17 | 1 |
| scratch-16-04-primitive-model | 18 | 10 | 1 |
| scratch-16-05-supervisor-orchestrator-pattern | 16 | 9 | 1 |
| scratch-16-06-hierarchical-architecture | 10 | 7 | 1 |
| scratch-16-07-society-of-mind-debate | 14 | 11 | 1 |
| scratch-16-08-role-specialization | 14 | 9 | 3 |
| scratch-16-09-parallel-swarm-networks | 8 | 7 | 1 |
| scratch-16-10-group-chat-speaker-selection | 14 | 11 | 0 |
| scratch-16-11-handoffs-and-routines | 12 | 5 | 0 |
| scratch-16-13-shared-memory-blackboard | 14 | 9 | 2 |
TOTALS checked=189 changed=104 removed=12

## Corrections
- scratch-16-02-fipa-acl-heritage: "FIPA ratified ACL in 2000" -> "core ACL specs reached Standard status December 2002" (intro, Problem, Key Terms, Further Reading). Source: https://web.archive.org/web/2024/http://www.fipa.org/specs/fipa00061/SC00061G.html and https://web.archive.org/web/20240617075603/http://www.fipa.org/specs/fipa00037/SC00037J.html
- scratch-16-02-fipa-acl-heritage: "twenty performatives" -> "twenty-two communicative acts" (CAL sections 3.1-3.22). Source: https://web.archive.org/web/20240617075603/http://www.fipa.org/specs/fipa00037/SC00037J.html
- scratch-16-02-fipa-acl-heritage: "two content languages SL0/SL1" -> "the SL content language with SL0, SL1, SL2 subsets". Source: https://web.archive.org/web/2024/http://www.fipa.org/specs/fipa00008/SC00008I.html
- scratch-16-02-fipa-acl-heritage: "fipa00037 = ACL Message Structure" -> "fipa00037 = Communicative Act Library; fipa00061 = ACL Message Structure" (body, Exercise 3, Further Reading link). Source: https://web.archive.org/web/2024/http://www.fipa.org/repository/standardspecs.html
- scratch-16-02-fipa-acl-heritage: "FIPA shipped ~15 interaction protocols" -> "nine interaction protocols reached Standard status" (listed). Source: https://web.archive.org/web/2024/http://www.fipa.org/repository/standardspecs.html
- scratch-16-02-fipa-acl-heritage: "Liu et al. survey makes the lineage explicit (MCP = tool-use speech acts...)" -> "Ehtesham et al. survey opens with KQML/FIPA history; the mapping is presented as the lesson's reading". Source: https://arxiv.org/abs/2505.02279 and https://arxiv.org/html/2505.02279v2
- scratch-16-02-fipa-acl-heritage: "ACP for enterprise audit" -> added "(merged into A2A in August 2025)". Source: https://lfaidata.foundation/communityblog/2025/08/29/acp-joins-forces-with-a2a-under-the-linux-foundations-lf-ai-data/
- scratch-16-02-fipa-acl-heritage: "MCP specification 2026-07-28, the current..." -> marked current as of December 2026. Source: https://modelcontextprotocol.io/specification/versioning
- scratch-16-02-fipa-acl-heritage: Exercise 3 "ACL Message Structure sections 4.1-4.3" -> "Communicative Act Library section 3". Source: SC00037J archive above
- scratch-16-03-communication-protocols: "A2A spec version 1.0.1" -> kept, marked as of December 2026 (v1.0.1 tagged 2026-05-28). Source: https://github.com/a2aproject/A2A/releases
- scratch-16-03-communication-protocols: "A2A: 9 task states" (comparison table, Key Terms) -> "8 task states (plus UNSPECIFIED)". Source: https://github.com/a2aproject/A2A/blob/main/specification/a2a.proto
- scratch-16-03-communication-protocols: "ACP status: merging into A2A" -> "merged into A2A August 2025, repo archived" (header, table, Use It, Key Terms, Further Reading). Source: https://lfaidata.foundation/communityblog/2025/08/29/acp-joins-forces-with-a2a-under-the-linux-foundations-lf-ai-data/ and https://github.com/i-am-bee/acp
- scratch-16-03-communication-protocols: "trajectory metadata concept is being absorbed into A2A" -> "ACP joined A2A, repo archived, BeeAI published an ACP-to-A2A migration guide". Source: https://github.com/i-am-bee/acp
- scratch-16-03-communication-protocols: garbled "Layer3 sits on Layer2..." -> named ANP layers (identity/encryption, meta-protocol (draft), application). Source: https://github.com/agent-network-protocol/AgentNetworkProtocol (README and 01 white paper)
- scratch-16-03-communication-protocols: DID document example (secp256k1 key, no fingerprint segment) -> current recommended did:wba e1_ document (Ed25519 Multikey, X25519 keyAgreement, assertionMethod). Source: https://github.com/agent-network-protocol/AgentNetworkProtocol/blob/main/03-did-wba-method-design-specification.md
- scratch-16-03-communication-protocols: "`humanAuthorization` is unique to ANP" -> "human approval belongs in authorization policy; ANP auth spec explicitly does not define humanAuthorization" (also removed from toy DIDDocument type, createIdentity and requiresHumanAuth). Source: https://github.com/agent-network-protocol/AgentNetworkProtocol/blob/main/02-anp-did-authentication-protocol-specification.md
- scratch-16-03-communication-protocols: "keyAgreement used for HPKE E2EE (RFC 9180)" -> "X3DH-style handshake + Double Ratchet for direct, MLS (RFC 9420) for groups" (body, Key Terms, Further Reading link). Source: https://github.com/agent-network-protocol/AgentNetworkProtocol/tree/main/message
- scratch-16-03-communication-protocols: meta-protocol "protocolNegotiation" JSON with statuses negotiating/rejected/accepted/timeout -> draft ANP-06 `anp.negotiate` JSON-RPC request; statuses accepted/rejected/needs_more_information; old free-form/code-generation model deprecated (body, diagram, table, Key Terms, Exercise 4). Source: https://github.com/agent-network-protocol/AgentNetworkProtocol/blob/main/06-anp-agent-communication-meta-protocol-specification.md
- scratch-16-03-communication-protocols: toy code `Ed25519VerificationKey2020` -> `Multikey`, plus note that toy DIDs omit the e1_ fingerprint. Source: did:wba spec above
- scratch-16-03-communication-protocols: "ANP recommends fail closed" -> "fail closed is the safe default, matching ANP's principle of least trust". Source: ANP white paper section 2.6
- scratch-16-03-communication-protocols: "Google's spec at github.com/google/A2A; SDKs for Python and TypeScript" -> a2aproject/A2A; SDKs Python, Go, JS, Java, .NET, Rust (as of December 2026). Source: https://github.com/a2aproject/A2A
- scratch-16-04-primitive-model: "CrewAI in 2024" -> "AutoGen and CrewAI in 2023" (CrewAI v0.1.0 Nov 2023). Source: https://github.com/crewAIInc/crewAI/releases
- scratch-16-04-primitive-model: "MAF RC February 2026" -> added "then 1.0 in April 2026". Source: https://github.com/microsoft/agent-framework/releases
- scratch-16-04-primitive-model: table row "AutoGen v0.4 / AG2 | ConversableAgent" -> "AutoGen v0.2 / AG2 Classic". Source: https://github.com/ag2ai/ag2
- scratch-16-04-primitive-model: "`Process.Sequential / Hierarchical`" -> "`Process.sequential` / `Process.hierarchical`". Source: https://docs.crewai.com/en/concepts/processes
- scratch-16-04-primitive-model: Google ADK row "agent + A2A card / A2A task / A2A artifacts" -> "LlmAgent with sub_agents / transfer_to_agent or AgentTool / shared session state / LLM delegation or Sequential-Parallel-Loop workflow agents". Source: https://github.com/google/adk-docs/blob/main/docs/workflows/patterns.md
- scratch-16-04-primitive-model: OpenAI row -> SDK uses `handoffs=[...]`, optional Sessions. Source: https://openai.github.io/openai-agents-python/handoffs/
- scratch-16-04-primitive-model: "projected (StateGraph reducer)" -> "StateGraph with per-node input/output schemas". Source: https://docs.langchain.com/oss/python/langgraph/graph-api
- scratch-16-04-primitive-model: AutoGen/AG2 further reading -> AutoGen archived (as of December 2026); AG2 v1.0 moved ConversableAgent/GroupChat to AG2 Classic. Source: https://github.com/microsoft/autogen and https://github.com/ag2ai/ag2
- scratch-16-04-primitive-model: intro framework list "shipping in 2026 (AutoGen, ...)" -> "AutoGen and its AG2 fork, ..., Google ADK". Source: same as above
- scratch-16-05-supervisor-orchestrator-pattern: "80% of BrowseComp variance... not model choice" -> "token usage explains 80% of performance variance; tool calls and model choice are the other factors" (intro, Problem, recall, Key Terms). Source: https://www.anthropic.com/engineering/multi-agent-research-system
- scratch-16-05-supervisor-orchestrator-pattern: "multi-agent ~15x tokens of single-agent" -> "~15x a chat interaction; single agents ~4x" (body, recall). Source: same
- scratch-16-05-supervisor-orchestrator-pattern: "Broad then narrow: decompose into broad sub-questions then spawn more workers" -> "start with short broad queries, then narrow". Source: same
- scratch-16-05-supervisor-orchestrator-pattern: "Complex queries: 10+ agents" -> added "direct comparisons 2-4 subagents; complex >10 subagents". Source: same
- scratch-16-05-supervisor-orchestrator-pattern: rainbow "while old ones drain / blue-green does not work" -> "traffic shifts gradually while both versions run". Source: same
- scratch-16-05-supervisor-orchestrator-pattern: "In 2025 LangChain moved the recommendation" -> "LangChain now recommends tool calling; library kept compatible with LangChain 1.0 (as of December 2026)". Source: https://github.com/langchain-ai/langgraph-supervisor-py
- scratch-16-05-supervisor-orchestrator-pattern: "Lead o3 class, workers o4-mini" -> Opus class / Sonnet class only (o4-mini shut down Oct 23 2026, o3 shutdown Dec 11 2026). Source: https://developers.openai.com/api/docs/deprecations
- scratch-16-05-supervisor-orchestrator-pattern: Further Reading "workflows-agents = tool-calling supervisor recommended" -> LangChain multi-agent subagents page; "legacy helper still used in 2026 production" -> "still maintained, not recommended default". Source: https://docs.langchain.com/oss/python/langchain/multi-agent and langgraph-supervisor README
- scratch-16-06-hierarchical-architecture: "a `manager_llm` delegates" -> "`manager_llm` or `manager_agent` (one required)". Source: https://docs.crewai.com/en/learn/hierarchical-process
- scratch-16-06-hierarchical-architecture: "`create_supervisor(create_supervisor(...))`" -> "supervisor whose agents are compiled create_supervisor teams" plus tool-calling recommendation as of December 2026. Source: https://github.com/langchain-ai/langgraph-supervisor-py
- scratch-16-06-hierarchical-architecture: "Process.hierarchical guards with step limits" -> "iteration limits (`max_iter`, default 20)" (body, recall). Source: https://docs.crewai.com/en/concepts/agents
- scratch-16-06-hierarchical-architecture: CrewAI doc pointer "introduction, Core Concepts" -> learn/hierarchical-process. Source: same
- scratch-16-06-hierarchical-architecture: Further Reading "Anthropic deliberately chose flat over hierarchical" -> "single lead over parallel subagents and the coordination limits it reports"; "MAST documents decomposition drift" -> "inter-agent misalignment category covers task derailment". Source: Anthropic post; https://arxiv.org/abs/2503.13657
- scratch-16-07-society-of-mind-debate: "MMLU, GSM8K, biographies, MATH, factuality" -> six tasks: arithmetic, GSM8K, chess move prediction, biographies, MMLU, chess move validity. Source: https://arxiv.org/pdf/2305.14325
- scratch-16-07-society-of-mind-debate: "beats CoT and Self-Reflection" -> "beats single agent, self-reflection and majority voting". Source: same (Tables 1-2)
- scratch-16-07-society-of-mind-debate: step 3 "majority-vote the final answers" -> "agents converge on a final answer; majority vote is the baseline". Source: same
- scratch-16-07-society-of-mind-debate: "agent count alone plateaus" -> "beats single agent, by much less than debate". Source: same, Table 1
- scratch-16-07-society-of-mind-debate: "round count alone barely helps" -> "modest boost on reasoning, hurts on factuality". Source: same, Tables 1-2
- scratch-16-07-society-of-mind-debate: "3 rounds capture most of the gain / cap at 3" -> "main runs used 2 rounds; beyond four rounds ~same as four; cap 3-4" (Ship It, Build It, recall). Source: same, Section 3.3
- scratch-16-07-society-of-mind-debate: Exercise "Section 4 ablations" -> "Section 3.3". Source: same
- scratch-16-07-society-of-mind-debate: "A-HMAD uses different base models" -> "A-HMAD gives agents distinct specializations; Du et al. ChatGPT+Bard debate; Heter-MAD reports model heterogeneity helps". Source: https://link.springer.com/10.1007/s44443-025-00353-3 (abstract via search), https://composable-models.github.io/llm_debate/, https://arxiv.org/html/2502.08788v2
- scratch-16-07-society-of-mind-debate: "weak model drags consensus (see MAD paper)" -> "MAD paper: debate does not reliably beat self-consistency/ensembling; sensitive to hyperparameters" (body, recall). Source: https://arxiv.org/abs/2311.17371
- scratch-16-07-society-of-mind-debate: NLSOM "129-member societies" -> "up to 129 members" with the paper's task list. Source: https://arxiv.org/abs/2305.17066
- scratch-16-08-role-specialization: "ChatDev chains designer, programmer, reviewer, tester" -> "CEO, CTO, programmer, reviewer, tester through design, coding, testing". Source: https://arxiv.org/pdf/2307.07924v5
- scratch-16-08-role-specialization: "executor asks the designer" -> "assistant role asks the instructor role". Source: same, Section 3.2
- scratch-16-08-role-specialization: "1642 execution failures, 21.3% verification gaps" -> "1642 annotated traces, task verification 23.5% (v3 Figure 1)" (body, recall, Key Terms, Further Reading). Source: https://arxiv.org/pdf/2503.13657v3
- scratch-16-08-role-specialization: added MAST's ChatDev +15.6% verification intervention and superficial-verifier finding as the supporting evidence. Source: same
- scratch-16-08-role-specialization: "PwC 7x from structured validation loops (2025)" -> "CrewAI vendor case study: ~10% to 70%+ after generate-execute-validate agents" (intro, body, exercise 5, added source link). Source: https://crewai.com/case-studies/pwc-accelerates-enterprise-scale-genai-adoption-with-crewai
- scratch-16-08-role-specialization: MetaGPT title "Meta Programming for Multi-Agent Collaboration" -> "Meta Programming for A Multi-Agent Collaborative Framework"; ChatDev title normalized. Source: https://arxiv.org/abs/2308.00352, https://arxiv.org/abs/2307.07924
- scratch-16-08-role-specialization: Exercise "ChatDev Figure 3 chat-chain" -> "Figure 2". Source: ChatDev v5 PDF
- scratch-16-09-parallel-swarm-networks: "LangGraph explicitly supports Swarm Architecture: any node activated from a pool" -> "langgraph-swarm is handoff-based: agents transfer control, last active agent remembered; no shared queue" (intro, section, Further Reading link). Source: https://github.com/langchain-ai/langgraph-swarm-py
- scratch-16-09-parallel-swarm-networks: Matrix "2025 paper... decentralized framework for MAS" -> "Matrix: Peer-to-Peer Multi-Agent Synthetic Data Generation Framework, Wang et al., MLSys 2026; Ray-based; tens of thousands of workflows; 2-15x throughput". Source: https://arxiv.org/abs/2511.21686
- scratch-16-09-parallel-swarm-networks: Further Reading "why Anthropic chose supervisor over swarm" -> "orchestrator-worker; synchronous bottleneck vs async coordination challenges"; AutoGen link marked archived. Source: Anthropic post; https://github.com/microsoft/autogen
- scratch-16-10-group-chat-speaker-selection: "Microsoft put AutoGen in maintenance mode in February 2026" -> "MAF announced October 2025; RC February 2026; 1.0 April 2026; AutoGen maintenance mode then archived (as of December 2026)" (intro, Lineage). Source: https://github.com/microsoft/autogen (README history, discussion #7066), https://github.com/microsoft/agent-framework/releases
- scratch-16-10-group-chat-speaker-selection: "merged with Semantic Kernel into MAF" -> "MAF is the successor to both AutoGen and Semantic Kernel". Source: https://github.com/microsoft/semantic-kernel
- scratch-16-10-group-chat-speaker-selection: "In early 2025 Microsoft began the v0.4 rewrite; community forked as AG2" -> "v0.4 released January 2025; AG2 created November 2024 ('formerly AutoGen')". Source: https://github.com/microsoft/autogen commits, https://github.com/ag2ai/ag2
- scratch-16-10-group-chat-speaker-selection: "AG2 is the preferred upstream for v0.2 code" / ConversableAgent API -> "AG2 Classic (`ag2-classic`); AG2 v1.0 (July 2026) replaced GroupChat with Network (as of December 2026)" (body, exercise 5, Further Reading). Source: https://github.com/ag2ai/ag2, https://github.com/ag2ai/ag2/releases
- scratch-16-10-group-chat-speaker-selection: "LLM-selected: AutoGen's default" -> "default in AutoGen v0.2 / AG2 Classic (`speaker_selection_method="auto"`)". Source: https://github.com/ag2ai/ag2-classic/blob/main/autogen/agentchat/groupchat.py
- scratch-16-10-group-chat-speaker-selection: "GroupChat survives in MAF" -> confirmed and named MAF group-chat orchestration (round-robin/selector). Source: https://learn.microsoft.com/en-us/agent-framework/workflows/orchestrations/group-chat
- scratch-16-11-handoffs-and-routines: "Agents SDK (March 2025) adds session management" -> "guardrails and tracing at launch; Sessions added in v0.2.0, July 2025" (body, list, Key Terms). Source: https://github.com/openai/openai-agents-python/releases/tag/v0.2.0
- scratch-16-11-handoffs-and-routines: "Handoff filters" -> named `input_filter` on `handoff()`. Source: https://openai.github.io/openai-agents-python/handoffs/
- scratch-16-11-handoffs-and-routines: Swarm repo "kept as conceptual reference" -> "marked replaced by the Agents SDK, educational". Source: https://github.com/openai/swarm
- scratch-16-11-handoffs-and-routines: "Claude Code subagents via `Task`" (docs.anthropic.com link) -> "`Agent` tool (as of December 2026)", code.claude.com sub-agents link. Source: https://code.claude.com/docs/en/sub-agents
- scratch-16-13-shared-memory-blackboard: "MetaGPT uses a full message pool" -> "MetaGPT's shared message pool uses publish-subscribe by role" (intro, topology sections). Source: https://arxiv.org/abs/2308.00352 (Section 3.2, Figure 2)
- scratch-16-13-shared-memory-blackboard: "CA-MCP and Matrix use blackboard with subscription" -> "related designs: CA-MCP Shared Context Store; Matrix distributed queues". Source: https://arxiv.org/abs/2601.11595, https://arxiv.org/abs/2511.21686
- scratch-16-13-shared-memory-blackboard: "LangGraph reducers fold global state into role slices (canonical projection)" -> "multiple schemas/private channels/subgraphs give projection; reducers merge updates" (body, Key Terms, Further Reading link). Source: https://docs.langchain.com/oss/python/langgraph/graph-api
- scratch-16-13-shared-memory-blackboard: Further Reading titles/descriptions fixed (CA-MCP title, Matrix title, MAST categories, Anthropic post contents). Source: arXiv abstracts above; Anthropic post

## Removed
- scratch-16-02-fipa-acl-heritage: "two dozen research proposals". Why: no source counts them; replaced with "many research proposals".
- scratch-16-03-communication-protocols: "meta-protocol negotiation runs max 10 rounds". Why: current ANP-06 draft defines no round limit and deprecates the old negotiation model; the old limit is not in the current spec.
- scratch-16-04-primitive-model: "three questions answer 80% of which framework fits". Why: unattributed percentage; no source.
- scratch-16-05-supervisor-orchestrator-pattern: "each worker gets its own 200k-token window". Why: Anthropic post (fetched text) does not state a 200k per-subagent window; replaced with "its own context window".
- scratch-16-06-hierarchical-architecture: "failure modes the 2026 post-mortems keep finding". Why: no post-mortems cited or found.
- scratch-16-07-society-of-mind-debate: "NLSOM: specialization and self-organization emerge with scale". Why: not in the arXiv:2305.17066 abstract; could not find it as a stated result.
- scratch-16-08-role-specialization: "MAST shows every multi-agent failure can be traced to missing or broken verification". Why: MAST defines three categories and explicitly does not claim full coverage.
- scratch-16-08-role-specialization: "the remaining 79% often trace back to a check that failed silently". Why: not in MAST v3 text.
- scratch-16-08-role-specialization: "7x gain from one role". Why: the CrewAI case study credits the overall agent workflow, not a single validator role.
- scratch-16-09-parallel-swarm-networks: "Matrix fault tolerance comes from message durability". Why: not stated in the Matrix abstract; not verified.
- scratch-16-13-shared-memory-blackboard: "memory poisoning is the second-most-documented failure family in MAST". Why: MAST v3 has no memory-poisoning mode; its 14 modes and 3 categories do not include it.
- scratch-16-13-shared-memory-blackboard: "most 2026 frameworks default to a sequential writer" (body and recall question). Why: no source; LangGraph, for one, merges parallel node updates with reducers.

## Left unverified or notes
- fipa.org blocks direct fetches (Cloudflare 403); FIPA specs were read through Wayback Machine snapshots of fipa.org pages.
- Anthropic post: the fetched text has no "200,000 tokens" mention; if an older revision had it, the removal is still safe.
- A-HMAD primary page (Springer) redirects to a login; the abstract text came from the search snippet of the springer.com DOI page. Author names were not added because they came only from secondary sources.
- Du et al.: the released code's final-answer aggregation was not checked; the text now says "converge on a final answer" and keeps the Key Terms row's "majority-vote" wording.
- MAST v3 Figure 1 reports 44.2/32.3/23.5% for the three categories on 1642 traces; Figure 4 (210-trace subset) shows 41.8/36.9/21.3%. The lesson now uses v3 Figure 1.
- `Code = SOP(Team)` is from the MetaGPT README (FoundationAgents/MetaGPT), not the arXiv paper text; left as is because it is MetaGPT's stated philosophy.
- ANP's README describes the released architecture as two core layers plus application protocols, while the white paper still describes three layers; the lesson lists the three white-paper layers and marks the meta-protocol layer as draft.
- 16-03 toy TypeScript still uses Ed25519 bytes for the X25519 entry and omits the `e1_` DID suffix; both are called out in the prose rather than rewritten.
- KQML date (1993) and JADE dates (1999 to 2020s) left as is; consistent with the Ehtesham survey references and JADE's 1999 FIPA interop test and 4.6.0 (Dec 2022) release.
- Build check (`--check`) shows no errors for these lessons; only pre-existing warnings (headings with apostrophes, "no diagram/list/table").
