# multi-b1

| lesson | checked | changed | removed |
|---|---|---|---|
| scratch-16-14-consensus-and-bft | 13 | 5 | 3 |
| scratch-16-15-voting-debate-topology | 15 | 10 | 1 |
| scratch-16-16-negotiation-bargaining | 14 | 4 | 6 |
| scratch-16-17-generative-agents-simulation | 18 | 7 | 1 |
| scratch-16-18-theory-of-mind-coordination | 10 | 5 | 0 |
| scratch-16-19-swarm-optimization-pso-aco | 10 | 5 | 0 |
| scratch-16-21-agent-economies | 13 | 10 | 1 |
| scratch-16-23-failure-modes-mast-groupthink | 11 | 6 | 1 |
| scratch-16-24-evaluation-coordination-benchmarks | 19 | 12 | 1 |
| scratch-16-25-case-studies-2026-sota | 31 | 20 | 7 |
TOTALS checked=154 changed=84 removed=21

## Corrections
- scratch-16-14-consensus-and-bft: "WBFT ... Hierarchical Structure Clustering" -> "Hierarchical Secure Clustering (HSC); Core Cluster Nodes run consensus, Edge nodes get broadcast; Core picked for high trust + low latency (not diversity)". Source: https://arxiv.org/html/2505.05103v1
- scratch-16-14-consensus-and-bft: "CP-WBFT probe = self-reported probability or separate calibration model" -> "prompt-level self-report or probe on hidden states; +85.71% is the hidden-state probe variant; consensus held with 6 of 7 nodes malicious". Source: https://arxiv.org/html/2511.10400v2
- scratch-16-14-consensus-and-bft: "DecentLLMs final answer = geometric median of positions; robust when f < n/2" -> "evaluators score/rank proposals; geometric median aggregates evaluator scores; robust if majority of evaluators honest". Source: https://arxiv.org/html/2507.14928v1
- scratch-16-14-consensus-and-bft: "Can AI Agents Agree? shows a single deceptive agent compromises Mixture-of-Agents" -> MoA result attributed to Wolf et al. 2025 (LC win rate 49.2% -> 37.9%). Source: https://arxiv.org/abs/2503.05856
- scratch-16-14-consensus-and-bft: "Can AI Agents Agree? across frontier models" -> real findings: Qwen3-8B/14B, 41.6% valid consensus benign, 46.6% -> 33.3% as N grows, liveness loss dominates, Byzantine warning lowers 14B from 75.4% to 59.1%; exercise and further-reading text updated. Source: https://arxiv.org/html/2603.01213v2
- scratch-16-15-voting-debate-topology: "substantial gains with N=40" -> "+17.9% absolute on GSM8K with 40 sampled paths". Source: https://arxiv.org/abs/2203.11171
- scratch-16-15-voting-debate-topology: "A-HMAD = Adversarial Heterogeneous MAD, canonical 2026 name" -> "Adaptive Heterogeneous Multi-Agent Debate (2025, J. King Saud Univ. CIS); one named example". Source: https://link.springer.com/10.1007/s44443-025-00353-3
- scratch-16-15-voting-debate-topology: "MARBLE: star wins fast factual, chain wins pipelines, tax past ~4 agents on graph; suite = research/coding/planning" -> "six scenarios; topology test in research only: graph best, star similar, tree worst; agent ablation 1/3/5/7: KPI falls with more agents". Source: https://arxiv.org/html/2503.01935v2
- scratch-16-15-voting-debate-topology: "arXiv:2311.17371 is a 2023 survey; MAD loses at equal budget" -> "benchmark study; untuned MAD not reliably better than self-consistency; tuned Multi-Persona and agreement-level tuning can win". Source: https://arxiv.org/abs/2311.17371
- scratch-16-15-voting-debate-topology: "AgentVerse documents two behaviors; conformity = matching a wrong critic" -> "three behaviors (volunteer, conformity, destructive); conformity = drifting agent realigns after critique; GPT-3.5 group math drop from wrong feedback". Source: https://arxiv.org/html/2308.10848v3
- scratch-16-15-voting-debate-topology: "practical literature: swapping a model beats N+1" -> anchored to 5 MAD methods x 9 benchmarks x 4 models; heterogeneity consistently helps. Source: https://arxiv.org/abs/2502.08788
- scratch-16-15-voting-debate-topology: "Sibyl jury roles: cross-examiner, context, scorer" -> "Actor and Critic roles, debate-based jury (arXiv:2407.10718)". Source: https://arxiv.org/html/2407.10718
- scratch-16-15-voting-debate-topology: recall, key terms and further reading updated to match the above. Sources as above.
- scratch-16-16-negotiation-bargaining: "Competition winners concealed CoT" -> "warmth tied to better outcomes; one successful agent hid CoT in tagged sections; prompt injection also used". Source: https://arxiv.org/html/2503.06416v3
- scratch-16-16-negotiation-bargaining: "Contract Net (FIPA, 1996)" -> "FIPA standard SC00029H (2002); drafts 2000". Source: http://fipa.org/specs/fipa00029/PC00029D.pdf and http://www.fipa.org/specs/fipa00029/SC00029H.pdf
- scratch-16-16-negotiation-bargaining: "~27% on tightly-parameterized bargains; GPT-4 not better than GPT-3.5" -> "26.67% buyer deal rate on AmazonHistoryPrice; model size did not improve buyer performance (ACL 2024 Findings)". Source: https://arxiv.org/abs/2402.15813
- scratch-16-16-negotiation-bargaining: "~20% via personas" -> "~20% against standard GPT-4 by pretending to be desperate; GPT-4 best overall; anchoring rho=0.716"; Bhattacharya section replaced by NegotiationArena model-style findings (Claude-2.1 >60 payoff as Player 1). Source: https://arxiv.org/html/2402.05863v1
- scratch-16-17-generative-agents-simulation: "ablations drop each of observation, reflection, plan" -> "cumulative ablations; d = 8.16 full vs fully ablated". Source: https://arxiv.org/html/2304.03442
- scratch-16-17-generative-agents-simulation: "party at 5pm; several agents converge; from 24 agents" -> "5 to 7 pm; knowledge spread 1 -> 13 of 25; 5 of 12 invited showed up". Source: https://arxiv.org/html/2304.03442
- scratch-16-17-generative-agents-simulation: "agents eat in rooms not intended for eating" -> "agents moved lunch to a bar meant for evenings"; stores close ~5pm; dorm bathroom one-person. Source: same
- scratch-16-17-generative-agents-simulation: "memory overflow: retrieval cost grows" -> "growing memory makes relevant retrieval and location choice harder". Source: same
- scratch-16-17-generative-agents-simulation: "reflection hallucination invents relationships" -> "embellishment (Isabella/Sam announcement example); paper's reflection prompt cites memory records"; added instruction-tuning politeness mode; recall updated. Source: same
- scratch-16-17-generative-agents-simulation: "Section 6 (emergent behavior)" -> "Section 7 (end-to-end evaluation)". Source: same
- scratch-16-18-theory-of-mind-coordination: "only ToM prompt yields identity-linked differentiation; low-capacity models spurious; metrics near chance without ToM" -> "plain: temporal synergy w/o alignment; persona: differentiation; persona+ToM: + goal-directed complementarity; success rate not significantly different; Llama-3.1-8B failed; group binary search game, N=10, GPT-4.1, 200 runs; ICLR 2026". Source: https://arxiv.org/abs/2510.05174 and https://arxiv.org/html/2510.05174v4
- scratch-16-18-theory-of-mind-coordination: added venue "EMNLP 2023" for Li et al. Source: https://arxiv.org/abs/2310.10701
- scratch-16-19-swarm-optimization-pso-aco: "Model Swarms: 200 instances per iteration" -> "as few as 200 instances; 13.3% single-task across 9 datasets (21.0% reasoning); ICML 2025; experts = 10 LoRA adapters on Gemma-7B". Source: https://arxiv.org/html/2410.11163v2
- scratch-16-19-swarm-optimization-pso-aco: "AMRO-S 4.7x speedup on the routing benchmark; task-type x agent matrix" -> "4.7x wall-clock when scaling 20 -> 1000 concurrent processes; +1.90 avg over best baseline; layered graph, SFT small LM intent, LLM-judge quality gate". Source: https://arxiv.org/html/2603.12933v1
- scratch-16-19-swarm-optimization-pso-aco: LMPSO description given its actual test domains (TSP, TSP heuristics, symbolic regression). Source: https://arxiv.org/abs/2504.09247
- scratch-16-21-agent-economies: "METR's 1-hour to 8-hour work-curve" -> "50% task-length horizon doubling ~7 months". Source: https://metr.org/blog/2025-03-19-measuring-ai-ability-to-complete-long-tasks/
- scratch-16-21-agent-economies: 5-layer stack attributed to "The Agent Economy" (a proposal, not a survey). Source: https://arxiv.org/abs/2602.14219
- scratch-16-21-agent-economies: "Bittensor rewards mining compute to fine-tune subnet models" -> miners/validators/subnet creators/stakers; docs URL moved to bittensor.com/docs. Source: https://www.bittensor.com/docs
- scratch-16-21-agent-economies: "users pay FET for ASI-1 Mini inference" -> "launched Feb 2025, powered by FET via ASI wallet". Source: https://www.fetch.ai/blog/fetch-ai-inc-introduces-asi-1-mini-the-world-s-first-web3-llm-designed-for-agentic-ai
- scratch-16-21-agent-economies: "Gonka miners run inference with known correct outputs" -> "Proof-of-Compute Sprints on randomized-layer Transformer over nonces; weight = verified nonces". Source: https://gonka.ai/docs/FAQ/
- scratch-16-21-agent-economies: "production-grade as of April 2026" -> "run live networks (as of December 2026, per their docs)". Sources: as above
- scratch-16-21-agent-economies: Google mechanism: "auctioneer picks highest proposal and pays second-highest" -> "token-level distribution aggregation with bids; monotone aggregation required; any monotone rule admits second-price-style payments; WWW 2024 best paper". Source: https://research.google/blog/mechanism-design-for-large-language-models/
- scratch-16-21-agent-economies: "AAMAS 2025 LaMAS combines DID, Shapley and auction" -> "Blue Sky Ideas paper (Yang et al.): privacy + monetization; smart contracts, scoring, Shapley attribution". Source: https://www.ifaamas.org/Proceedings/aamas2025/pdfs/p2896.pdf
- scratch-16-21-agent-economies: "ANP uses DID as discovery layer" -> "DID-based identity/auth layer, did:wba". Source: https://github.com/agent-network-protocol/AgentNetworkProtocol/blob/main/03-did-wba-method-design-specification.md
- scratch-16-21-agent-economies: "ERC-4337 lets agents pay gas without holding ETH" -> "paymaster sponsorship or ERC-20 fee payment; Final ERC". Source: https://eips.ethereum.org/EIPS/eip-4337
- scratch-16-23-failure-modes-mast-groupthink: MAST venue -> NeurIPS 2025 Datasets and Benchmarks; categories renamed to System Design Issues / Inter-Agent Misalignment / Task Verification; 41.77/36.94/21.30 dated to the April 2025 (v2) version. Sources: https://arxiv.org/html/2503.13657v2, https://arxiv.org/abs/2503.13657, https://proceedings.neurips.cc/paper_files/paper/2025/hash/b1041e52d3be19f0a9bc491657488e4a-Abstract-Datasets_and_Benchmarks_Track.html
- scratch-16-23-failure-modes-mast-groupthink: "Groupthink paper, five families" -> "Risk Analysis Techniques for Governed LLM-based MAS; six failure modes incl. inter-agent communication failures". Source: https://arxiv.org/abs/2508.05687
- scratch-16-23-failure-modes-mast-groupthink: "STRATUS: detection/diagnosis/validation trio, 1.5x" -> "cloud SRE system; detection, diagnosis, mitigation, undo agents in a state machine; >=1.5x mitigation success on AIOpsLab/ITBench"; recall, key terms, exercises, further reading (link was bare neurips.cc) updated. Source: https://arxiv.org/html/2506.02009v2
- scratch-16-24-evaluation-coordination-benchmarks: MARBLE chain/star/~4-agent claims fixed as in 16-15. Source: https://arxiv.org/html/2503.01935v2
- scratch-16-24-evaluation-coordination-benchmarks: "COMMA: GPT-4o can't beat random" -> "TMLR 2025; weaknesses in GPT-4o/o4-mini; many CoT reasoning models (R1-Onevision, LLaVA-CoT) struggle vs random". Source: https://arxiv.org/abs/2410.07553
- scratch-16-24-evaluation-coordination-benchmarks: "MedAgentBoard categories: diagnosis, treatment, report gen, patient communication" -> "medical (V)QA, lay summary, EHR prediction, clinical workflow automation; NeurIPS 2025 D&B; conventional methods lead VQA/EHR". Source: https://arxiv.org/abs/2505.12371
- scratch-16-24-evaluation-coordination-benchmarks: "AgentArch isolates tools/memory/orchestration" -> "18 configs; orchestration, ReAct vs function calling, memory, thinking tools; max 35.3% / 70.8%". Source: https://arxiv.org/abs/2509.10769
- scratch-16-24-evaluation-coordination-benchmarks: "Verified partially contaminated by mid-2025" -> "OpenAI stopped reporting Verified (Feb 2026): gold-patch recall, >=59.4% flawed tests in audited subset; recommends Pro". Source: https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/
- scratch-16-24-evaluation-coordination-benchmarks: "Opus 4.7 64.3% with agent-teams, no Anthropic source" -> "64.3% in Anthropic launch benchmark table (as of April 2026)". Source: https://www.anthropic.com/news/claude-opus-4-7 (table is an image; number corroborated by https://siliconangle.com/2026/04/16/anthropic-launches-claude-opus-4-7-coding-visual-reasoning-improvements/)
- scratch-16-24-evaluation-coordination-benchmarks: "raw Pro scores ~23-35%" -> paper baselines GPT-5 (high) 25.9%, Opus 4.1 22.7%, GPT-4o 4.9% (50-turn, $2 cap); public/held-out/commercial split added. Source: https://arxiv.org/html/2509.16941v2
- scratch-16-24-evaluation-coordination-benchmarks: Verdent 76.1% given "as of December 2026". Source: https://www.verdent.ai/blog/swe-bench-verified-technical-report
- scratch-16-24-evaluation-coordination-benchmarks: "WMAC = Workshop on Multi-Agent Coordination" -> "AAAI 2026 Bridge Program on Advancing LLM-Based Multi-Agent Collaboration, Singapore, Jan 20, 2026". Source: https://multiagents.org/2026/
- scratch-16-24-evaluation-coordination-benchmarks: further reading "swebench.com has Pro scores" -> added Scale Pro leaderboard, COMMA, OpenAI post. Source: https://labs.scale.com/leaderboard/swe_bench_pro_public
- scratch-16-25-case-studies-2026-sota: "15x tokens vs single-agent" -> "~15x vs chat (agents ~4x)"; "80% variance" clarified (3 factors = 95%). Source: https://www.anthropic.com/engineering/multi-agent-research-system
- scratch-16-25-case-studies-2026-sota: "Medium -> 3 agents" -> "direct comparisons -> 2-4 subagents, 10-15 calls each; complex -> >10 subagents". Source: same
- scratch-16-25-case-studies-2026-sota: "system hallucinated without verifier roles" -> "LLM-judge rubric + human testing caught hallucinations on unusual queries and SEO-farm bias". Source: same
- scratch-16-25-case-studies-2026-sota: rainbow-deploy and broad-then-narrow wording aligned to post. Source: same
- scratch-16-25-case-studies-2026-sota: "Code = SOP(Team) is the paper's framing" -> "project's stated philosophy (README)". Source: https://github.com/FoundationAgents/MetaGPT
- scratch-16-25-case-studies-2026-sota: ChatDev dehallucination example (designer asks language) -> paper's example (assistant asks for dependency name/class). Source: https://arxiv.org/html/2307.07924v5
- scratch-16-25-case-studies-2026-sota: "MacNet nodes = roles, edges = handoff contracts" -> "actors on nodes, critics on edges; irregular topologies win; collaborative scaling law". Source: https://arxiv.org/abs/2406.07155
- scratch-16-25-case-studies-2026-sota: "Clawdbot Nov 2025, local ReAct coding agent" -> "first published Nov 24, 2025 as Warelay; later Clawdbot; personal-assistant agent driven via messaging apps"; added Feb 2026 Steinberger -> OpenAI. Source: https://en.wikipedia.org/wiki/OpenClaw
- scratch-16-25-case-studies-2026-sota: "Moltbook launches Feb 2026, ~2.3M accounts within days" -> "launched Jan 28, 2026 by Matt Schlicht; ~1.5M registered agents in first week, ~17,000 human owners (Wiz)". Source: https://en.wikipedia.org/wiki/Moltbook
- scratch-16-25-case-studies-2026-sota: "China restricts OpenClaw on government computers" -> "state agencies, SOEs and banks". Source: https://en.wikipedia.org/wiki/OpenClaw
- scratch-16-25-case-studies-2026-sota: "247k stars in ~4 months" -> "just over three months" (Nov 24 -> Mar 2). Source: same
- scratch-16-25-case-studies-2026-sota: framework table "April 2026" -> "as of December 2026": AutoGen archived; MAF GA 1.0 April 3, 2026 (RC Feb); AG2 v1.0 with GroupChat in AG2 Classic; Claude Agent SDK = renamed Claude Code SDK; OpenAI Agents SDK handoffs wording. Sources: https://github.com/microsoft/autogen, https://devblogs.microsoft.com/agent-framework/microsoft-agent-framework-version-1-0/, https://github.com/ag2ai/ag2, https://code.claude.com/docs/en/agent-sdk/migration-guide, https://openai.github.io/openai-agents-python/
- scratch-16-25-case-studies-2026-sota: "STRATUS mitigation benchmarks" -> "AIOpsLab / ITBench SRE benchmarks STRATUS was tested on". Source: https://arxiv.org/abs/2506.02009
- scratch-16-25-case-studies-2026-sota: "WMAC 2026 = April 2026 workshop on coordination" -> "January 2026 AAAI Bridge Program on LLM-based multi-agent collaboration". Source: https://multiagents.org/2026/
- scratch-16-25-case-studies-2026-sota: "Verified is contaminated" -> tied to OpenAI's 2026 decision. Source: https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/
- scratch-16-25-case-studies-2026-sota: exercise "Haiku 4" -> "a Haiku-class model" (no Haiku 4 found; Haiku 4.5 exists). Source: https://www.anthropic.com/news/claude-opus-4-7 (model lineup context)

## Removed
- scratch-16-14-consensus-and-bft: "LLM agents disagree on scalar questions at rates above 30% on many benchmarks". Why: not in arXiv:2603.01213 (abstract + full HTML); replaced with the paper's actual numbers.
- scratch-16-14-consensus-and-bft: "deceptive persona pulls MoA consensus 40+ points off baseline". Why: not in 2603.01213 or 2503.05856 (which reports 49.2% -> 37.9% LC WR and -48.5% on QuALITY).
- scratch-16-14-consensus-and-bft: "disagreement correlates with model diversity; heterogeneous drift more slowly". Why: 2603.01213 tests only Qwen3 8B/14B, no heterogeneous ensembles.
- scratch-16-15-voting-debate-topology: "Three different models beat five copies of one model on most tasks". Why: no paper found stating this comparison; heterogeneity claim re-anchored to arXiv:2502.08788.
- scratch-16-16-negotiation-bargaining: "Fair/cooperative agents are exploited by adversarial ones" (NegotiationArena). Why: not found in arXiv:2402.05863 text.
- scratch-16-16-negotiation-bargaining: "Symmetric pair-ups converge to inequitable outcomes on ~40% of scenarios". Why: not found in NegotiationArena.
- scratch-16-16-negotiation-bargaining: "Bhattacharya et al. 2025: Llama-3 most effective, Claude-3 aggressive, GPT-4 fairest". Why: two searches for the paper/authors on Harvard Negotiation Project metrics found nothing; section rebuilt on NegotiationArena data.
- scratch-16-16-negotiation-bargaining: "Aumann 1976 on rationality and information: revealing valuation costs payoff". Why: Aumann 1976 is "Agreeing to Disagree" (common knowledge), misattributed; replaced with plain bargaining reasoning.
- scratch-16-16-negotiation-bargaining: "Contract Net used in production by Microsoft Agent Framework orchestration patterns and LangGraph". Why: MAF docs list sequential/concurrent/handoff/group chat/magentic patterns; no Contract Net source found.
- scratch-16-16-negotiation-bargaining: "Contract Net scales well past 100 workers". Why: no source for the number; softened to "large worker pools" (prose + recall).
- scratch-16-17-generative-agents-simulation: "replicated on open-source models; smaller LLMs lose believability gracefully". Why: no source found; replaced with note that the original ran on ChatGPT and code is public.
- scratch-16-21-agent-economies: "Bittensor, Fetch and Gonka operate in legal gray areas as of 2026". Why: no regulator or primary source; replaced with generic jurisdiction caveat.
- scratch-16-23-failure-modes-mast-groupthink: "retry storm hits 10x load in seconds" (intro). Why: unattributed figure; the illustrative diagram is kept.
- scratch-16-24-evaluation-coordination-benchmarks: "Agent-team scaffolding gives ~30-40 point delta on Pro, strongest argument for multi-agent". Why: compares different models and scaffolds; no source attributes Opus 4.7's score to agent teams.
- scratch-16-25-case-studies-2026-sota: "Agents buy, sell and service each other using token payments" (Moltbook). Why: not in Wikipedia/news; replaced with the MOLT token launch fact.
- scratch-16-25-case-studies-2026-sota: "one malicious prompt propagates to thousands of interactions in hours". Why: no source; replaced with Vectra/PointGuard prompt-injection finding and 404 Media database exposure.
- scratch-16-25-case-studies-2026-sota: "OpenClaw A2A artifacts" (handoff contracts). Why: no source that OpenClaw uses A2A artifacts; replaced with SKILL.md skills.
- scratch-16-25-case-studies-2026-sota: "Anthropic's verifier" and "OpenClaw's in-network validators". Why: Anthropic post describes no verifier agent; no source for OpenClaw validators.
- scratch-16-25-case-studies-2026-sota: "per-interaction pricing in Moltbook". Why: not found.
- scratch-16-25-case-studies-2026-sota: "Anthropic's sandboxing" as security posture. Why: not in the Research post; replaced with the post's explicit guardrails.
- scratch-16-25-case-studies-2026-sota: "independent verifier costs ~20-30% of the token budget" (Ship It + recall). Why: no source found.

## Left unverified or notes
- scratch-16-14: threshold "empirical range 0.5-0.67" is a design heuristic with no source; left as teaching guidance.
- scratch-16-18: developmental-age framing of 0/1/2-order ToM (3/5/7 years) and "GPT-4-era LLMs pass plain Sally-Anne" left as general teaching, not checked against a specific paper.
- scratch-16-24: Opus 4.7's 64.3% sits in an image table on the Anthropic page; the text itself did not render the number, so I confirmed it via SiliconANGLE and others citing that table.
- scratch-16-25: "LangGraph and CrewAI lead production" and "every major framework ships MCP; most ship A2A" are judgment calls, left as is. MetaGPT role list (adds QA Engineer) taken from the paper/README without a line-level check of QA.
- scratch-16-21: Fetch.ai agents paying each other in FET kept as narrative; not separately verified.
- Build check: no errors on these lessons. Remaining warnings are heading style and are mostly pre-existing.
