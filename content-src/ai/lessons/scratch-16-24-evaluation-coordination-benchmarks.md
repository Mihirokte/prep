---
id: scratch-16-24-evaluation-coordination-benchmarks
chapter: ai-multi-agent-and-swarms
title: Evaluation and Coordination Benchmarks
minutes: 0
---
> Five 2025-2026 benchmarks cover the multi-agent evaluation space. **MultiAgentBench / MARBLE** (ACL 2025, arXiv:2503.01935) evaluates star/chain/tree/graph topologies with milestone KPIs; **graph is best for research**, cognitive planning adds ~3% milestone achievement. **COMMA** (arXiv:2410.07553, TMLR 2025) evaluates multimodal asymmetric-information coordination; it finds surprising weaknesses in GPT-4o and o4-mini, and many chain-of-thought reasoning models struggle to beat a random baseline in agent-agent collaboration. **MedAgentBoard** (arXiv:2505.12371, NeurIPS 2025 Datasets and Benchmarks) covers four medical task categories and finds multi-agent does not consistently beat strong single LLMs or specialized conventional methods. **AgentArch** (arXiv:2509.10769) benchmarks 18 enterprise agent configurations across orchestration, prompting style, memory and thinking tools. **SWE-bench Pro** ([arXiv:2509.16941](https://arxiv.org/abs/2509.16941)) has 1865 problems across 41 repos spanning business apps, B2B services, and developer tools; under a unified scaffold, coding models scored below 25% at launch (GPT-5: 23.3%), while OpenAI stopped reporting SWE-bench Verified because of flawed tests and training contamination ([OpenAI](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)). Claude Opus 4.7 (April 2026) is reported at **64.3%** on Pro in Anthropic's launch benchmarks (as of April 2026, [Anthropic](https://www.anthropic.com/news/claude-opus-4-7)); Verdent (agent scaffold) hits **76.1% pass@1** on Verified ([Verdent technical report](https://www.verdent.ai/blog/swe-bench-verified-technical-report)). **WMAC 2026**, the AAAI 2026 Bridge Program on LLM-based multi-agent collaboration (January 2026, https://multiagents.org/2026/), was a 2026 community focal point. This lesson builds on MARBLE's metrics, runs a topology-vs-metric sweep, and pins the "just passing SWE-bench Verified is not evidence of generalization" rule.

**Prerequisites:** [Voting, Self-Consistency, and Debate Topology](#/study/ai/scratch-16-15-voting-debate-topology), [Failure Modes: MAST, Groupthink, Monoculture, Cascading Errors](#/study/ai/scratch-16-23-failure-modes-mast-groupthink)

## Problem

When a paper claims "our multi-agent system is better," the question is: better than what, on what, measured how? The 2023-2024 era of multi-agent evaluation was chaos — everyone picked their own metrics, their own baselines, and their own task sets. The 2025-2026 benchmarks imposed structure.

Without shared benchmarks, you cannot compare two multi-agent systems meaningfully. Worse, without hold-out benchmarks, frontier models can contaminate. In February 2026 OpenAI stopped reporting SWE-bench Verified after finding that every frontier model it tested could reproduce gold patches or problem details for some tasks, and that at least 59.4% of an audited hard subset had flawed tests; it recommends SWE-bench Pro instead.

This lesson enumerates the five canonical 2026 benchmarks, names what each measures, and teaches you to read benchmark claims skeptically.

## Concept

### MultiAgentBench (MARBLE) — ACL 2025

arXiv:2503.01935. Covers six scenarios (research, Minecraft, database error analysis, coding, Werewolf, bargaining) and compares four coordination topologies (star, chain, tree, graph) in the research scenario. Milestone-based KPIs track partial progress rather than only final success.

Measured results:

- **Graph** topology best for research scenarios (best task score, planning efficiency and token usage); supports any-to-any critique.
- **Star** reached task scores similar to graph.
- **Tree** did worst, with the highest token use and lowest task and coordination scores.
- **Coordination tax**: in a 1/3/5/7-agent ablation, overall milestone KPI fell as agents were added.
- **Cognitive planning** adds ~3% milestone achievement.

Use when: you want to compare coordination topologies apples-to-apples. The MARBLE repo (https://github.com/ulab-uiuc/MARBLE) provides the evaluator.

### COMMA — multimodal asymmetric information

Covers multimodal puzzles where agents have unequal access to information and must coordinate through language (arXiv:2410.07553, TMLR 2025). The reported result is uncomfortable: it finds surprising weaknesses in strong models including GPT-4o and o4-mini, and many chain-of-thought reasoning models (R1-Onevision, LLaVA-CoT) struggle to beat a **random baseline** in agent-agent collaboration. The signal is that multimodal communicative coordination is under-trained and under-evaluated.

Use when: your system has multimodal or asymmetric-information coordination. The null result from COMMA is a warning to measure before claiming.

### MedAgentBoard — domain stress test

arXiv:2505.12371 (NeurIPS 2025 Datasets and Benchmarks). Four medical task categories: medical (visual) question answering, lay summary generation, structured EHR predictive modeling, and clinical workflow automation. Compares multi-agent vs single-LLM vs conventional methods.

Finding: multi-agent does NOT consistently dominate. It helps in specific scenarios, such as task completeness in clinical workflow automation, but does not consistently beat advanced single LLMs (for example on textual medical QA), and specialized conventional methods generally stay ahead on medical VQA and EHR-based prediction. The paper's conclusion is that the complexity and overhead of multi-agent collaboration must be weighed against the measured gain per task.

Use when: your domain has clear-cut single-LLM baselines. If MedAgentBoard's lesson generalizes, many proposed multi-agent systems are over-engineered.

### AgentArch — enterprise architectures

arXiv:2509.10769. An enterprise benchmark of 18 agentic configurations across state-of-the-art LLMs, varying four dimensions: orchestration strategy, agent prompt implementation (ReAct vs function calling), memory architecture, and thinking-tool integration. It finds strong model-specific architecture preferences (no one-size-fits-all), and the best models reached only 35.3% success on the more complex task and 70.8% on the simpler one.

Use when: you are designing an enterprise agent stack and need to justify each layer. AgentArch helps avoid buying features you cannot measure the value of.

### SWE-bench Pro — the reality check

arXiv:2509.16941 (Scale AI). 1865 problems across 41 repositories spanning business apps, B2B services, and developer tools, split into a public set (11 repos), a held-out set (12 repos) and a commercial set from 18 proprietary startup repos. Designed to be **contamination-resistant**, with long-horizon tasks that often need multi-file patches. At launch, coding models under a unified scaffold scored below 25% (GPT-5: 23.3%), while state-of-the-art SWE-bench Verified scores were above 70%. Part of the gap is difficulty; part is contamination.

Scores:
- Claude Opus 4.7 on Pro: **64.3%** in Anthropic's launch benchmark table, up from Opus 4.6 (as of April 2026, [Anthropic](https://www.anthropic.com/news/claude-opus-4-7)).
- Verdent (agent scaffold) on Verified: **76.1% pass@1** (as of December 2026, [technical report](https://www.verdent.ai/blog/swe-bench-verified-technical-report)).
- Paper baselines on the Pro public set with a 50-turn, $2 cap: GPT-5 (high) 25.9%, Claude Opus 4.1 22.7%, GPT-4o 4.9% ([SWE-bench Pro paper](https://arxiv.org/abs/2509.16941)).

The takeaway: "we beat SWE-bench Verified" is no longer evidence of capability; OpenAI stopped reporting it in February 2026 and recommends Pro ([OpenAI](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)). Pro is the current gating test. Compare scores only when the scaffold, turn limit and budget match: vendor launch numbers and the paper's capped baselines are not measured the same way.

### AAAI 2026 WMAC

WMAC 2026, the AAAI 2026 Bridge Program on Advancing LLM-Based Multi-Agent Collaboration (https://multiagents.org/2026/), was held in Singapore on January 20, 2026. It is one 2026 community focal point for multi-agent AI research; its accepted papers are a useful filter, but still check each claim against the checklist below.

### Read benchmark claims skeptically — the 2026 checklist

When someone claims a multi-agent result:

1. **Which benchmark, which split?** SWE-bench Verified vs Pro matters a lot. A number reported on the wrong split is worthless.
2. **Contamination check.** Was the benchmark released after the model's training cutoff? If not, treat with caution.
3. **Baseline comparison.** Vs single-LLM baseline, vs random, vs prior multi-agent work. Not "vs untuned version of the same system."
4. **Statistical significance.** N trials, p-value, confidence interval. Frontier models are high-variance; single runs mislead.
5. **Task diversity.** One task or many? Generalization matters for production.
6. **Cost disclosure.** Tokens per task, wall-clock. A 90% solution at 20x cost is a business decision, not a capability claim.

### What none of the benchmarks measure well

- **Long-horizon coordination.** Days of wall-clock interaction. All current benchmarks run short.
- **Adversarial resilience.** What happens when one agent is malicious or compromised?
- **Drift under deployment.** Benchmarks are static; production distributions shift.
- **Cost-normalized performance.** Most benchmarks report raw accuracy, not accuracy-per-dollar.

Building your own internal benchmark for the axis you actually care about is often the right move.

## Build It

`code/main.py` is a non-interactive walk-through:

- Simulates 3 multi-agent systems on a toy task.
- Computes MARBLE-style milestone metrics for each.
- Runs a contamination check by withholding tasks from a "training" set.
- Compares to a random baseline explicitly.
- Prints a benchmark-claims scorecard.

Run:
```bash
python3 code/main.py
```
Expected output: system scorecard with raw accuracy, milestone achievement, cost-per-task, vs-random baseline delta, and a contamination-check note.

## Use It

`outputs/skill-benchmark-reader.md` reads any multi-agent benchmark claim and applies the scrutiny checklist. Output: a grade and caveats.

## Ship It

Production evaluation discipline:

- **Build an internal benchmark** that reflects your actual production distribution. Public benchmarks inform but do not substitute.
- **Include a random baseline** in every comparison. If you cannot beat random by a large margin on a coordination task, the task may be ill-posed.
- **Report cost alongside accuracy.** Token cost and wall-clock. Ops teams need both.
- **Rebuild the benchmark quarterly.** Production distribution shifts; stale benchmarks mislead.
- **Avoid published-benchmark overfitting.** If your team is optimizing specifically for SWE-bench Pro numbers, you will regress on production.

Source: [AI Engineering from Scratch, phase 16, 24-evaluation-coordination-benchmarks](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/16-multi-agent-and-swarms/24-evaluation-coordination-benchmarks), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: Why is "we beat SWE-bench Verified" no longer evidence of capability?
A: OpenAI found that every frontier model it tested had seen some Verified problems and solutions in training, and that most of an audited hard subset had flawed tests, so it stopped reporting Verified in February 2026. SWE-bench Pro was built to resist contamination with copyleft and proprietary repos; top models scored about 23% on its public set at launch versus 70%+ on Verified.
Q: What does MedAgentBoard suggest about many proposed multi-agent systems?
A: Multi-agent did not consistently beat advanced single LLMs or specialized conventional methods. It helped in specific cases, such as task completeness in clinical workflow automation, but conventional methods stayed ahead on medical VQA and EHR prediction, so the overhead of multi-agent collaboration has to be justified per task.
Q: Why include a random baseline in every coordination comparison?
A: COMMA found many chain-of-thought reasoning models struggle to beat a random agent on multimodal asymmetric-information coordination, and even GPT-4o and o4-mini showed surprising weaknesses. If you cannot beat random by a large margin, the task may be ill-posed or the coordination is not real.
Q: A paper claims a multi-agent win from a single run against an untuned version of its own system. What is wrong with that claim?
A: It fails two checklist items: frontier models are high-variance, so you need N trials with a p-value or confidence interval, and the baseline should be a single-LLM baseline, random, or prior multi-agent work. You should also check the split, contamination, task diversity and cost.
Q: What do current benchmarks not measure well, and what should you do about it?
A: Long-horizon coordination over days, adversarial resilience, drift under deployment, and cost-normalized performance. Build an internal benchmark that reflects your production distribution and rebuild it quarterly.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Identify which of the three simulated systems has the best cost-per-milestone. Does it match the highest raw-accuracy system?
2. Read MultiAgentBench (arXiv:2503.01935). For your own task domain, decide which of the four topologies MARBLE would recommend. Justify from the paper's results.
3. Read the SWE-bench Pro paper. What specifically makes it contamination-resistant? Could the same technique be applied to other benchmarks you care about?
4. Read COMMA's finding on multimodal coordination. Design a simple multimodal coordination task you could add to your internal benchmark. What would count as a useful signal?
5. Apply the benchmark-claims checklist to one recent multi-agent paper's headline result. What grade would you give the claim?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| MARBLE | "MultiAgentBench" | ACL 2025; star/chain/tree/graph topologies with milestone KPIs. |
| COMMA | "Multimodal benchmark" | Multimodal asymmetric-info coordination puzzles; many reasoning models struggle vs random. |
| MedAgentBoard | "Domain stress test" | Four medical categories; multi-agent does not consistently beat single LLMs or conventional methods. |
| AgentArch | "Enterprise benchmark" | 18 configurations: orchestration, ReAct vs function calling, memory, thinking tools. |
| SWE-bench Pro | "Contamination-resistant" | 1865 problems, 41 repos; ~23% at launch vs 70%+ on Verified. |
| Milestone achievement | "Partial credit" | Benchmarks that reward progress, not only final success. |
| Contamination | "Benchmark leaked into training" | Post-release, benchmarks drift into training corpora; scores inflate. |
| WMAC | "AAAI 2026 Bridge Program" | Bridge Program on LLM-based multi-agent collaboration, January 2026. |

## Further Reading

- [MultiAgentBench / MARBLE](https://arxiv.org/abs/2503.01935) — topology benchmark with milestone KPIs
- [MARBLE repository](https://github.com/ulab-uiuc/MARBLE) — reference implementation
- [MedAgentBoard](https://arxiv.org/abs/2505.12371) — domain stress test; multi-agent often does not dominate
- [AgentArch](https://arxiv.org/abs/2509.10769) — enterprise agent architectures
- [SWE-bench leaderboards](https://www.swebench.com/) — Verified and other SWE-bench splits
- [SWE-Bench Pro leaderboard (Scale)](https://labs.scale.com/leaderboard/swe_bench_pro_public) — Pro public-set scores
- [COMMA](https://arxiv.org/abs/2410.07553) — communicative multimodal multi-agent benchmark
- [OpenAI — Why we no longer evaluate SWE-bench Verified](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/) — contamination and flawed-test analysis
- [AAAI 2026 WMAC](https://multiagents.org/2026/) — the 2026 community focal point
