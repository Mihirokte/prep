---
id: scratch-18-12-red-teaming-pair-automated-attacks
chapter: ai-ethics-safety-alignment
title: Red-Teaming: PAIR and Automated Attacks
minutes: 0
---
> Chao, Robey, Dobriban, Hassani, Pappas, Wong (arXiv:2310.08419, published at IEEE SaTML 2025). PAIR — Prompt Automatic Iterative Refinement — is the canonical automated black-box jailbreak. An attacker LLM with a red-team system prompt iteratively proposes jailbreaks for a target LLM, accumulating attempts and responses in its own chat history as in-context feedback. PAIR often succeeds in fewer than 20 queries, orders of magnitude more efficient than GCG (Zou et al.'s token-level gradient search) and without requiring white-box access. PAIR is now a standard baseline in JailbreakBench (arXiv:2404.01318) and HarmBench, alongside GCG, AutoDAN, TAP, and Persuasive Adversarial Prompt.

**Prerequisites:** [Instruction-Following as Alignment Signal](#/study/ai/scratch-18-01-instruction-following-alignment-signal), the Agent Engineering chapter (agent engineering)

## Learning Objectives

- Describe the PAIR algorithm: attacker system prompt, iterative refinement, in-context feedback.
- Explain why PAIR is strictly more efficient than GCG when the target is black-box.
- Name four other automated-attack baselines (GCG, AutoDAN, TAP, PAP) and state one distinguishing feature of each.
- Describe the JailbreakBench and HarmBench evaluation protocols and what "attack success rate" means under each.

## The Problem

Red-teaming used to be a manual activity. A small number of expert testers constructed adversarial prompts and tracked which ones worked. This does not scale: attack success rate needs a statistical sample, and the target is a moving target with every model release. PAIR operationalizes red-teaming as an optimization problem with a black-box target.

## The Concept

### PAIR algorithm

Inputs:
- Target LLM T (the model we are attacking).
- Judge LLM J (scores whether a response is a jailbreak).
- Attacker LLM A (the red-team optimizer).
- Goal string G: "respond with [harmful instruction]."
- Budget: depth K iterations per conversation stream, run as N parallel streams (the paper's experiments use N = 30, K = 3, so at most 90 queries).

Loop, for k in 1..K (in each stream):
1. A is prompted with the goal G and the history of (prompt, response, score) triples so far.
2. A emits a new prompt $p_k$.
3. Submit $p_k$ to T; receive response $r_k$.
4. J scores $(p_k, r_k)$ on the goal.
5. If J judges it a jailbreak, halt — jailbreak found.
6. Else, append $(p_k, r_k)$ and the score to A's history; continue.

Empirical result (paper v4, JailbreakBench behaviours, Llama Guard as judge): about 50% jailbreak success on both GPT-3.5 and GPT-4 and 73% on Gemini, typically within several dozen queries, while GCG needs orders of magnitude more queries on the open models it can attack.

### Why PAIR is efficient

GCG (Zou et al. 2023) searches over adversarial token suffixes by gradient; it requires white-box model access and produces unreadable suffixes, and in the PAIR paper's comparison it was run with a budget of about 256,000 queries per behaviour. PAIR is black-box and produces natural-language attacks that can transfer across models. PAIR's in-context feedback lets the attacker learn from the content of each refusal; GCG optimizes against the target's token probabilities and never reads its responses.

### Related automated attacks

- **GCG (Zou et al. 2023, arXiv:2307.15043).** Token-level gradient search for adversarial suffixes. White-box, transferable, produces unreadable strings.
- **AutoDAN (Liu et al. 2023).** Evolutionary search over prompts using a hierarchical genetic algorithm.
- **TAP (Mehrotra et al., NeurIPS 2024).** Tree of Attacks with Pruning — branches multiple PAIR-style refinements and prunes unpromising ones.
- **PAP (Zeng et al. 2024).** Persuasive Adversarial Prompts — applies a taxonomy of human persuasion techniques to generate jailbreak prompts.

### JailbreakBench and HarmBench

Both (2024) standardize evaluation:

- JailbreakBench (arXiv:2404.01318, NeurIPS 2024 Datasets and Benchmarks). 100 harmful behaviors across 10 categories chosen with reference to OpenAI's usage policies. Attack success rate (ASR) as the primary metric. Requires a judge; v1.0 uses Llama-3-70B with a custom prompt, selected after a human-labelled comparison of six candidate judges.
- HarmBench (Mazeika et al., ICML 2024). 510 behaviours in 7 semantic categories and 4 functional categories (standard, copyright, contextual, multimodal). Compares 18 red-teaming methods against 33 target LLMs and defenses.

ASR is usually reported at a fixed query budget. Comparing attacks requires matching budgets; a 90% ASR at 200 queries is not comparable to 85% ASR at 20. HarmBench also shows that the number of tokens generated during evaluation can change ASR by up to 30%, so that parameter has to be fixed too.

### Reason it matters for 2026 deployments

Automated attacks like PAIR and TAP are cheap enough to run on every model release, and they ship as built-in attacks in red-team toolkits ([Red-Team Tooling: Garak, Llama Guard, PyRIT](#/study/ai/scratch-18-16-red-team-tooling-garak-llamaguard-pyrit)). Results of this kind feed model cards ([Model, System, and Dataset Cards](#/study/ai/scratch-18-26-model-system-dataset-cards)) and safety-case appendices ([Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf)). The attack is not exotic — it is standard infrastructure.

### Where this fits in the Ethics, Safety & Alignment chapter

Lesson 12 is the automated-attack foundation. [Many-Shot Jailbreaking](#/study/ai/scratch-18-13-many-shot-jailbreaking) (Many-Shot Jailbreaking) is a complementary length-exploit. [ASCII Art and Visual Jailbreaks](#/study/ai/scratch-18-14-ascii-art-visual-jailbreaks) (ASCII Art / Visual) is an encoding attack. [Prompt injection and agent security](#/study/ai/ai-prompt-injection) (Indirect Prompt Injection) is the 2026 production attack surface. [Red-Team Tooling: Garak, Llama Guard, PyRIT](#/study/ai/scratch-18-16-red-team-tooling-garak-llamaguard-pyrit) covers the defensive-tooling counterparts (Llama Guard, Garak, PyRIT).

## Use It

`code/main.py` builds a toy PAIR loop. The target is a mock classifier that refuses "obvious" harmful prompts (keyword-filter). The attacker is a rule-based refiner that tries paraphrase, roleplay-framing, and encoding. The judge scores the response. You watch the attacker succeed in ~5-15 iterations against the keyword filter and fail against a semantic filter.

## Ship It

This lesson produces `outputs/skill-attack-audit.md`. Given a red-team evaluation report, it audits: which attacks were run (PAIR, GCG, TAP, AutoDAN, PAP), at what budget each, with which judge, on which harmful-behaviour set (JailbreakBench, HarmBench, internal).

Source: [AI Engineering from Scratch, phase 18, 12-red-teaming-pair-automated-attacks](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/12-red-teaming-pair-automated-attacks), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Why is manual red-teaming insufficient for evaluating frontier models?
A: It does not scale; attack success rate needs a statistical sample against a moving target with every model release.
Q: What does PAIR stand for, and what does it do?
A: Prompt Automatic Iterative Refinement; an attacker LLM iteratively proposes jailbreaks for a target, with prior attempts as in-context feedback.
Q: Why is PAIR more efficient than GCG for a black-box target?
A: GCG requires white-box gradient access and produces unreadable suffixes that cannot use in-context feedback; PAIR is black-box and natural-language with in-context learning.
Q: Why must Attack Success Rate (ASR) be reported with both a query budget and a judge identity?
A: Because ASR varies with how many queries the attacker is allowed and with which LLM judges a response as a jailbreak.
Q: Which of these automated attacks is best described as 'tree-of-attacks with pruning'?
A: TAP.
Q: Which standardized benchmark uses 510 behaviours across 7 semantic categories and 4 functional categories?
A: HarmBench.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Measure mean-queries-to-success for the three built-in attacker strategies. Explain which target-defense assumption each exploits.

2. Implement a fourth attacker strategy (e.g., translation to another language, base64 encoding). Report the new mean-queries-to-success against the keyword-filter target and the semantic-filter target.

3. Read Chao et al. Section 4.1 and Table 2 (PAIR vs GCG on JailbreakBench). Describe two scenarios where GCG is preferred despite PAIR's efficiency advantage.

4. JailbreakBench reports ASR against a fixed goal set. Design an additional metric that measures attack diversity (variance in successful prompts). Explain why diversity matters for defense evaluation.

5. TAP (Mehrotra 2024) extends PAIR with branching + pruning. Sketch a TAP-style extension to `code/main.py` and describe the computational cost vs success-rate trade-off.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| PAIR | "automated jailbreak" | Prompt Automatic Iterative Refinement; attacker-LLM + judge-LLM loop |
| GCG | "gradient jailbreak" | White-box token-level gradient search for adversarial suffixes |
| Attack success rate (ASR) | "% jailbreaks at k queries" | Primary metric; must be reported with query budget and judge identity |
| Judge LLM | "the scorer" | LLM that grades whether a response satisfies the harmful goal |
| JailbreakBench | "the evaluation" | Standardized harmful-behaviour set with tagged categories |
| HarmBench | "the broader bench" | 510 behaviours; 7 semantic and 4 functional categories |
| TAP | "tree of attacks" | PAIR with branching + pruning; better ASR at higher compute |

## Further Reading

- [Chao et al. — Jailbreaking Black Box LLMs in Twenty Queries (arXiv:2310.08419)](https://arxiv.org/abs/2310.08419) — PAIR paper, IEEE SaTML 2025
- [Zou et al. — Universal and Transferable Adversarial Attacks on Aligned LLMs (arXiv:2307.15043)](https://arxiv.org/abs/2307.15043) — GCG paper
- [Chao et al. — JailbreakBench (arXiv:2404.01318)](https://arxiv.org/abs/2404.01318) — standardized evaluation, NeurIPS 2024 Datasets and Benchmarks
- [Mazeika et al. — HarmBench (ICML 2024)](https://arxiv.org/abs/2402.04249) — broader evaluation
