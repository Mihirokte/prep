---
id: scratch-16-07-society-of-mind-debate
chapter: ai-multi-agent-and-swarms
title: Society of Mind and Multi-Agent Debate
minutes: 0
---
> Minsky's 1986 premise — intelligence is a society of specialists — gets rediscovered every decade. In 2023 Du et al. turned it into a concrete algorithm: multiple LLM instances propose answers, read each other's answers, critique, and update. Over N rounds they converge on a consensus that beats zero-shot CoT and reflection on six reasoning and factuality tasks. Two findings matter: both **multiple agents** and **multiple rounds** contribute independently. The society beats a single-agent monologue; the multi-round exchange beats one-shot voting.

**Prerequisites:** [The Multi-Agent Primitive Model](#/study/ai/scratch-16-04-primitive-model)

## Problem

Self-consistency — sample one model many times and take the majority answer — is the cheapest reasoning improvement you can bolt on. It works, but it saturates fast. You can double your samples and not see another meaningful jump.

Debate breaks the saturation. Instead of N independent samples from one model, N agents read each other's reasoning and revise. The correlation between samples drops (they are no longer i.i.d.), and the convergence point is often correct where i.i.d. voting was confidently wrong.

## Concept

### The Du et al. 2023 algorithm

From arXiv:2305.14325 (ICML 2024):

1. Each of N agents produces an initial answer to the question.
2. For round r = 2..R: each agent is shown the other agents' round r-1 answers and asked "considering these, give your updated answer."
3. After R rounds, the agents converge on a final answer (the comparison baseline is majority voting over independent samples).

The paper tests six tasks: arithmetic, GSM8K, chess move prediction, biographies of computer scientists, MMLU, and chess move validity. Debate beats single-agent generation, self-reflection and majority voting on each of them.

### Two independent knobs

Results and ablations from the same paper (main runs use 3 agents and 2 rounds):

- **Agent count alone** (majority vote over N independent answers) beats a single agent on the reasoning tasks, but by much less than debate.
- **Round count alone** (a single agent reflecting on its own answer) gives a modest boost on reasoning and hurts on the factuality tasks — reflection's known weakness.
- **Both together** produces the big jumps. In the ablations, arithmetic accuracy rises as either agents or rounds increase, and rounds beyond four perform about the same as four.

### Why it works

Two mechanisms:

1. **Exposure to disagreement.** When an agent sees another agent's reasoning chain with a different conclusion, it has to either justify or update. Either way, the context for round r+1 is richer than round r.
2. **Correlated error reduction.** In self-consistency, all samples come from the same model, so the errors correlate — you average into a confidently wrong answer. Different models or different seeds decorrelate. Different *debated views* decorrelate further.

### Heterogeneous debate

Du et al. already showed that the procedure works across model families: in one GSM8K example, ChatGPT and Bard each answer wrong alone but reach the right answer by debating. Later work pushes heterogeneity further: A-HMAD (Adaptive Heterogeneous Multi-Agent Debate, 2025) gives agents distinct specializations, and Heter-MAD (arXiv:2502.08788) reports that mixing outputs from different foundation models improves debate frameworks. Mixing families such as Llama, Claude and GPT reduces monoculture collapse (Lesson 26) because the correlated errors of one model family are not shared by the others.

Downside: debate is not a guaranteed win. "Should we be going MAD?" (Smit et al., arXiv:2311.17371) found that multi-agent debate systems in their current form do not reliably beat self-consistency or ensembling over multiple reasoning paths, and that they are sensitive to hyperparameters such as how strongly agents are pushed to agree.

### NLSOM — the 129-agent extension

Zhuge et al. ("Mindstorms in Natural Language-Based Societies of Mind," arXiv:2305.17066) built natural-language societies of up to 129 members that solve problems by "interviewing" each other, and applied them to visual question answering, image captioning, text-to-image synthesis, 3D generation, egocentric retrieval and embodied AI tasks.

### Failure modes

- **Sycophancy cascade.** All agents defer to whichever agent sounds most confident. The debate collapses to the loudest voice. Prompting for adversarial roles ("one agent must argue the counter-position") helps.
- **Topic drift.** Debates over many rounds drift from the original question. Mitigation: re-inject the question every round.
- **Compute blowup.** N agents × R rounds = N·R LLM calls, each with a context that grows. A 5-agent, 5-round debate is 25 calls at growing context. Cost per question can exceed 10× a single CoT call.

## Build It

`code/main.py` runs a 3-agent × 3-round debate on a math question where each agent starts with a different (possibly wrong) answer. Agents are scripted — each "updates" by averaging the neighbors' answers weighted by a scripted confidence. Convergence is visible in the round-by-round log.

The demo shows two key effects:

- A single round of exchange moves agents closer to the correct answer.
- Extra rounds past round 2 show diminishing returns in this toy (Du et al. saw their arithmetic curve flatten after four rounds).

Run:
```
python3 code/main.py
```

## Use It

`outputs/skill-debate-configurator.md` configures a debate for a new task: number of agents, number of rounds, heterogeneity (same model vs mixed), role assignment (symmetric vs one-adversarial). It also estimates the token cost before you run.

## Ship It

If you ship debate:

- **Cap rounds at 3-4.** Du et al. ran their main experiments with 2 rounds and found rounds beyond four performed about the same as four. More is cost, not quality.
- **Cap agents at 5.** Beyond 5, context bloat and cost dominate.
- **Heterogeneous by default.** At least two different base models in the pool.
- **Adversarial slot.** One agent prompted to disagree regardless. Breaks sycophancy.
- **Log every round.** Debate systems that hide intermediate rounds cannot be debugged or audited.

Source: [AI Engineering from Scratch, phase 16, 07-society-of-mind-debate](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/16-multi-agent-and-swarms/07-society-of-mind-debate), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: Why does debate keep improving where self-consistency saturates?
A: Self-consistency samples one model, so its errors correlate and averaging can land on a confidently wrong answer. Agents reading and revising against each other's differing reasoning decorrelate the errors further.
Q: What did the Du et al. results show about agent count versus round count?
A: Majority voting over several agents beats a single agent but by much less than debate, and a single agent reflecting on itself gives only a modest boost and hurts on factuality tasks, which is reflection's known weakness. The big gains come from both together.
Q: What are the benefit and the risk of heterogeneous debate with different base models?
A: Different model families do not share the same correlated errors, which reduces monoculture collapse. But debate is not a guaranteed win: benchmarks such as "Should we be going MAD?" found debate does not reliably beat self-consistency and is sensitive to hyperparameters.
Q: How do you counter a sycophancy cascade and topic drift in a debate?
A: For sycophancy, where everyone defers to the most confident agent, add an adversarial slot prompted to argue the counter-position. For topic drift over many rounds, re-inject the original question every round.
Q: Why cap a debate at 3-4 rounds and 5 agents?
A: Du et al. found rounds beyond four performed about the same as four, and beyond 5 agents context bloat and cost dominate. N agents x R rounds is N*R calls at growing context, so a question can cost over 10x a single CoT call.
```

===DEEPER===
## Exercises

1. Run `code/main.py`, then set the round count to 5 and watch diminishing returns. At which round does additional convergence stop?
2. Add a fourth agent with an adversarial role: always disagree with the current majority. Does this break or improve convergence?
3. Plot (print) the agreement score per round (fraction of agents on the majority answer). When does it hit 1.0 and is that equivalent to "correct"?
4. Read Du et al. Section 3.3 (analysis of agent count and rounds). Replicate the "agents-only" vs "rounds-only" vs "both" result using this code.
5. Read "Should we be going MAD?" (arXiv:2311.17371) and list two debate variants beyond round-robin — e.g., judge-led, chain-of-debate, adversarial.

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Society of Mind | "Minsky's idea" | Intelligence as interacting specialists; 1986 framing now operationalized via LLM debate. |
| Multi-agent debate | "Agents argue" | N agents propose, critique each other, revise over R rounds, majority-vote. |
| Consensus | "They agree" | Not epistemic truth — just fraction-on-majority-answer. Can be confidently wrong. |
| Rounds | "Exchange steps" | One round = each agent reads the others and updates once. |
| Heterogeneous debate | "Mix model families" | Using different base models to decorrelate errors. |
| Sycophancy cascade | "Everyone agrees with the loud one" | Debate failure where agents defer to the most confident agent regardless of correctness. |
| NLSOM | "129-agent society" | Natural-language society of mind; Zhuge et al.'s scaled version, with up to 129 members. |
| Correlated error | "Same model, same bug" | Why self-consistency saturates; debate across different views decorrelates. |

## Further Reading

- [Du et al. — Improving Factuality and Reasoning in Language Models through Multiagent Debate](https://arxiv.org/abs/2305.14325) — the reference paper, ICML 2024
- [Zhuge et al. — Mindstorms in Natural Language-Based Societies of Mind](https://arxiv.org/abs/2305.17066) — 129-agent NLSOM
- [Should we be going MAD? A Look at Multi-Agent Debate Strategies for LLMs](https://arxiv.org/abs/2311.17371) — benchmarks debate variants
- [Debate project page](https://composable-models.github.io/llm_debate/) — Du et al.'s code, demos, and ablation details
