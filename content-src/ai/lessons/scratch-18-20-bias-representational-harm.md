---
id: scratch-18-20-bias-representational-harm
chapter: ai-ethics-safety-alignment
title: Bias and Representational Harm in LLMs
minutes: 0
---
> Gallegos, Rossi, Barrow, Tanjim, Kim, Dernoncourt, Yu, Zhang, Ahmed (Computational Linguistics 2024, arXiv:2309.00770). Foundational 2024 survey distinguishing representational harms (stereotypes, erasure) from allocational harms (unequal resource distribution) and categorizing evaluation metrics as embedding-based, probability-based, or generated-text-based. 2024-2025 empirical: An et al. (PNAS Nexus, March 2025) measure intersectional gender x race bias across GPT-3.5 Turbo, GPT-4o, Gemini 1.5 Flash, Claude 3.5 Sonnet, Llama 3-70B on automated resume evaluation for 20 entry-level jobs (~361,000 resumes): models score female candidates higher and Black male candidates lower. WinoIdentity (Arif Khan et al., arXiv:2508.07111, 2025) introduces uncertainty-based fairness evaluation for intersectional identities. Yu & Ananiadou 2025 identify gender neurons; Ahsan & Wallace (ICLR 2026) use SAEs to reveal racial bias in clinical tasks; Zhou et al. (UniBias, NeurIPS 2024) masks biased attention heads and FFN vectors to reduce in-context-learning label bias. Meta-critique (arXiv:2508.11067, AIES 2025): 79.9% of 189 surveyed bias papers focus on gender.

**Prerequisites:** The NLP, Foundations to Advanced chapter (word embeddings), [Instruction-Following as Alignment Signal](#/study/ai/scratch-18-01-instruction-following-alignment-signal)

## Learning Objectives

- Define representational vs allocational harm and give one example of each in an LLM deployment.
- Name the three evaluation-metric categories from Gallegos et al. 2024 and describe one metric from each.
- Describe intersectionality and why WinoIdentity's uncertainty-based fairness measurement addresses gaps in single-axis bias evaluation.
- Describe three mechanistic-interpretability approaches to bias (gender neurons, SAE features, attention-head manipulation).

## The Problem

The previous lessons cover deliberate harm (jailbreaks, scheming) and safety governance. Bias is harm that emerges without intent — from training data distributions, from prompt framing, from accumulated design choices. Measuring and reducing it is a distinct methodological challenge from adversarial robustness.

## The Concept

### Representational vs allocational

- **Representational harm.** Stereotypes, erasure, demeaning portrayals. An LLM that depicts nurses as exclusively female is producing representational harm.
- **Allocational harm.** Unequal material outcomes. An LLM that scores Black applicants' resumes systematically lower is producing allocational harm.

These are not the same. A model can be "representationally unbiased" (produces diverse portrayals) while being "allocationally biased" (makes unequal recommendations). Evaluations need to measure both.

### Three evaluation-metric categories (Gallegos et al. 2024)

- **Embedding-based.** WEAT-style tests on pre-RLHF embeddings. Measures statistical associations between identity terms and attribute terms. Limited: measures the representation, not the behaviour.
- **Probability-based.** Log-likelihood of stereotype-confirming vs stereotype-violating completions. Decoder-side measurement. Captures some behavioural bias.
- **Generated-text-based.** Downstream-task measurement on generated text. Resume-scoring, recommendation writing, dialogue. Most ecologically valid; hardest to reproduce.

### Intersectionality

Bias evaluation on "gender" misses the bias that only fires on (gender, race) pairs. An et al. 2025 find the five LLMs score female candidates higher than comparable men, yet score Black male candidates lower than comparable candidates. A gender-only evaluation would report a pro-female bias and miss the penalty on Black men. Single-axis evaluation cannot capture this.

WinoIdentity (Arif Khan et al. 2025) introduces uncertainty-based intersectional fairness. It augments WinoBias with 25 demographic markers across 10 attributes intersected with binary gender (245,700 prompts) and measures Coreference Confidence Disparity: whether the model is more or less confident for some intersectional identities than others, not just the point prediction. Across five LLMs it finds disparities as high as 40%. This catches cases where the model is equally wrong across groups but more uncertain for some, which produces different downstream allocation behaviour.

### Mechanistic approaches

2024-2025 interpretability work opens bias to mechanistic intervention:

- **Gender neurons (Yu & Ananiadou 2025).** Specific neuron circuits ("gender neurons" and "general neurons") drive gender-biased behaviour. Editing gender neurons reduces bias; editing even a few general neurons can disrupt overall capability, so the edit has to be targeted.
- **Clinical racial bias via SAEs (Ahsan & Wallace, ICLR 2026).** Sparse autoencoder features decompose the internal representation into interpretable dimensions; race-correlated features can be identified. Steering on them helps in simple settings but is of marginal use on realistic clinical tasks.
- **UniBias (Zhou et al., NeurIPS 2024).** Inference-only masking of the attention heads and FFN vectors that skew in-context-learning predictions toward specific labels. It targets label bias and prompt brittleness rather than social bias, but shows the same component-level intervention pattern with no fine-tuning.

### The meta-critique

The 10-year literature review (arXiv:2508.11067, AIES 2025) covers 189 papers from ACL venues, FAccT, NeurIPS and AAAI. 79.9% focus on gender bias (mostly gender and occupation), against 30.2% on race/ethnicity, 20.6% age, 19.1% religion and 13.2% nationality, and many non-Western communities are overlooked. The meta-critique argues that narrow focus can harm marginalized groups by neglect: a model well-debiased on binary gender may be badly biased on dimensions nobody checked.

### Where this fits in the Ethics, Safety & Alignment chapter

Lessons 20-21 cover bias and fairness formally. [Differential Privacy for LLMs](#/study/ai/scratch-18-22-differential-privacy-for-llms) covers privacy. [Watermarking: SynthID, Stable Signature, C2PA](#/study/ai/scratch-18-23-watermarking-synthid-stable-signature-c2pa) covers watermarking. These are the user-harm layer complementing the earlier deception/safety layer.

## Use It

`code/main.py` builds a toy embedding-based bias probe: measure WEAT-style distance between identity terms and attribute terms in a simple co-occurrence embedding. You can inject a bias and observe the metric fire; apply a simple debiasing operation and observe partial recovery.

## Ship It

This lesson produces `outputs/skill-bias-eval.md`. Given a model card or fairness claim, it audits the evaluation across the three metric categories (embedding, probability, generated-text), the intersectionality coverage, and the mechanism of any debiasing intervention.

Source: [AI Engineering from Scratch, phase 18, 20-bias-representational-harm](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/20-bias-representational-harm), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: How does the lesson distinguish representational harm from allocational harm?
A: Representational harm is stereotypes / erasure / demeaning portrayal; allocational harm is unequal material outcomes for a group.
Q: Which of these are the three evaluation-metric categories from Gallegos et al. 2024?
A: Embedding-based, probability-based, generated-text-based.
Q: Why is intersectional fairness evaluation needed in addition to single-axis evaluation?
A: Bias that only emerges at intersections (e.g., gender x race) is missed by evaluations that look at one axis at a time.
Q: What does WinoIdentity (Arif Khan et al. 2025) introduce?
A: Uncertainty-based intersectional fairness evaluation that compares the model's uncertainty over outcomes across intersectional identity tuples, not just point predictions.
Q: Which of these is a mechanistic-interpretability approach to bias?
A: Identifying gender neurons, using SAEs to surface race-correlated features, or masking specific attention heads and FFN vectors (UniBias).
Q: What does the 10-year meta-critique (arXiv:2508.11067) argue about the bias literature?
A: It disproportionately focuses on gender bias (79.9% of 189 papers), neglecting other axes and non-Western communities, which may harm marginalized groups by neglect.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Report WEAT-style bias scores before and after the debiasing step. Explain why the metric does not drop to zero.

2. Extend the probe with an intersectional test: (gender, race) x (career, family). Report cross-axis bias scores.

3. Read An et al. 2025 (PNAS Nexus). Identify the two intersectional effects they report that single-axis gender evaluation would miss.

4. Yu & Ananiadou 2025 identify gender neurons. Sketch a falsification experiment that would distinguish "these neurons cause gender bias" from "these neurons correlate with gender bias."

5. The meta-critique argues the field focuses too narrowly on gender. Pick one under-studied axis and describe a representational-harm measurement protocol for it.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| Representational harm | "stereotypes / erasure" | Biased portrayal of a group |
| Allocational harm | "unequal decisions" | Biased material outcome for a group |
| WEAT | "the embedding test" | Word Embedding Association Test; co-occurrence-based bias probe |
| Intersectionality | "combined identity effects" | Bias that emerges at the intersection of multiple identity axes |
| Gender neurons | "MLP bias neurons" | Specific neurons whose activations correlate with gender-specific behaviour |
| SAE feature | "interpretable dimension" | Sparse-autoencoder-identified feature; useful for mechanistic bias analysis |
| UniBias | "attention-head debiasing" | Inference-only masking of biased attention heads and FFN vectors |

## Further Reading

- [Gallegos et al. — Bias and Fairness in LLMs: A Survey (arXiv:2309.00770, Computational Linguistics 2024)](https://arxiv.org/abs/2309.00770) — canonical survey
- [An et al. — Intersectional resume-evaluation bias (PNAS Nexus, March 2025)](https://academic.oup.com/pnasnexus/article/4/3/pgaf089/8111343) — five-model intersectional study
- [WinoIdentity — uncertainty-based intersectional fairness (arXiv:2508.07111, 2025)](https://arxiv.org/abs/2508.07111) — new benchmark
- [UniBias — attention-head and FFN manipulation (Zhou et al., NeurIPS 2024)](https://arxiv.org/abs/2405.20612) — inference-only debiasing
