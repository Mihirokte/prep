---
id: scratch-18-22-differential-privacy-for-llms
chapter: ai-ethics-safety-alignment
title: Differential Privacy for LLMs
minutes: 0
---
> DP-SGD remains the standard — noise-injected gradient updates provide formal (epsilon, delta) guarantees. Overhead in compute, memory, and utility is substantial; parameter-efficient DP fine-tuning (LoRA + DP-SGD) is a common configuration, and Google Research (2024) found it gives better DP synthetic data than full fine-tuning. Two bodies of evidence in tension: membership inference on LLM pre-training data (Duan et al., COLM 2024) barely beats random guessing; training-data extraction (Carlini et al., 2021; Nasr et al., ICLR 2025) recovers substantial verbatim memorization. Resolution (Panda et al., arXiv:2503.06808, ICLR 2025): the weak MIA results come from weak canaries. Much more effective canary designs give a privacy audit of ε ≈ 1 for a model trained with theoretical ε = 4, the first nontrivial audit of LLM training where the attacker cannot train shadow models, insert gradient canaries, or see every iteration. Alternatives: PMixED (arXiv:2403.15638) — private prediction at inference time by mixing an ensemble's next-token distributions around a public model; DP synthetic data generation (Google Research 2024). Deployment caveat: confidence scores exposed by components outside the DP mechanism can still leak membership.

**Prerequisites:** [Information Theory](#/study/ai/scratch-01-09-information-theory), [Tokenizers: BPE, WordPiece, SentencePiece](#/study/ai/scratch-10-01-tokenizers)

## Learning Objectives

- Define (epsilon, delta)-differential privacy and state the DP-SGD recipe.
- Explain the 2024-2025 tension: canary MIA vs training-data extraction give different pictures.
- Describe PMixED and why inference-time private prediction is an alternative to DP training.
- Explain why confidence-score exposure outside the DP mechanism is an additional leakage path.

## The Problem

LLMs memorize. Carlini et al. 2021 showed production language models reproduce verbatim training text on demand. DP is the formal defense: train so that the output is provably insensitive to any single training example. The 2024-2025 evidence shows DP-SGD is necessary but the deployed ε values may not match the threat model.

## The Concept

### (ε, δ)-differential privacy

A randomized algorithm $M$ is $(\varepsilon, \delta)$-DP if for any two datasets differing in one example and any event $S$:
```math
P(M(D) \in S) \le e^{\varepsilon} \cdot P(M(D') \in S) + \delta.
```
Interpretation: the output distribution is close enough (parametrized by ε) that the contribution of any single individual cannot be reliably inferred, except with probability δ.

### DP-SGD

Abadi et al. 2016. The standard recipe:
1. Sample a mini-batch.
2. Compute per-example gradients.
3. Clip each per-example gradient to a threshold C.
4. Sum the clipped gradients and add Gaussian noise with std $\sigma \cdot C$.
5. Use the noisy sum to update parameters.

Privacy cost is tracked by an accountant (Moments Accountant, Rényi DP accountant). Reported ε values in the LLM literature vary widely by threat model, data sensitivity, and utility target; there is no universally "safe" default ε. Published examples span roughly ε ≈ 1–10 in some LLM training settings, but these are illustrative — not recommended defaults. Lower ε generally requires more noise and can increase utility loss.

### LoRA + DP-SGD

Full DP-SGD of a frontier model is prohibitive. LoRA (Hu et al. 2022) limits gradient updates to a small adapter, reducing per-example gradient storage. Fewer trainable parameters also means smaller gradient norms and less added noise; Google Research (2024) found LoRA fine-tuning with DP-SGD produced higher-quality DP synthetic data than full or prompt fine-tuning. DP guarantees apply to the fine-tuning data seen by the adapter; the base model is held fixed.

### The 2024-2025 tension

Two lines of evidence:

- **MIA on pre-training data (Duan et al., COLM 2024).** Evaluate existing membership-inference attacks on Pile-trained models from 160M to 12B parameters. MIAs barely outperform random guessing, which the authors attribute to huge datasets, few training iterations, and a fuzzy member/non-member boundary. Suggests MIA is hard.
- **Training-data extraction (Carlini 2021, Nasr et al. ICLR 2025).** Query the model and check whether it emits verbatim training text. Nasr et al. extract gigabytes from open models and develop a divergence attack that makes aligned ChatGPT emit training data 150x more often. Suggests memorization is substantial.

March 2025 resolution (Panda et al., arXiv:2503.06808, ICLR 2025): the two measure different things. MIA asks "is example e in D?" and is only as strong as the examples tested. Extraction asks "what can I recover of D?" The examples that matter for privacy are the most memorable ones; basic canaries under-report leakage because they are not designed to be easy to detect.

New canary designs raise MIA detection on Qwen2.5-0.5B from 4.2% to 49.6% TPR at 1% FPR, and give an empirical audit of ε ≈ 1 for a model trained with theoretical ε = 4. This is the first nontrivial privacy audit of LLM training without shadow models, gradient canaries, or per-iteration access.

### Alternatives to DP training

- **PMixED (arXiv:2403.15638).** Private prediction at inference time. An ensemble of models fine-tuned on disjoint data shards each produce a next-token distribution; each is projected onto a set around a public model's distribution, the projections are averaged, and the token is sampled from the mix. The sampling randomness supplies the DP guarantee, so no DP training is needed. The paper reports it beats DP-SGD at ε = 8 on large datasets.
- **DP synthetic data generation (Google Research 2024).** LoRA-fine-tune with DP-SGD, sample synthetic data, train a downstream classifier on the synthetic data.

Both sidestep the utility cost of full DP training at the cost of a different threat model.

### Confidence-score exposure

Membership inference started as a black-box attack on prediction confidence vectors (Shokri et al., IEEE S&P 2017): a model's scores differ on records it trained on. DP is preserved under post-processing, so scores computed only from a DP-trained model inherit its (ε, δ) bound. Scores from anything outside the DP mechanism do not: a non-private fine-tune, a reranker, or a retrieval step over the raw data.

The defense: do not expose confidences from non-private components, or truncate/quantize them before exposure. This is an additional requirement beyond (ε, δ)-DP training of one component.

### Where this fits in the Ethics, Safety & Alignment chapter

Lessons 20-21 are bias/fairness. Lesson 22 is privacy. [Watermarking: SynthID, Stable Signature, C2PA](#/study/ai/scratch-18-23-watermarking-synthid-stable-signature-c2pa) is provenance via watermarking. [Data Provenance and Training-Data Governance](#/study/ai/scratch-18-27-data-provenance-training-governance) covers the regulatory data-provenance layer.

## Use It

`code/main.py` simulates DP-SGD on a toy binary-classification dataset. You can sweep the noise multiplier σ and the clipping norm C and track the (ε, δ) budget and the accuracy cost. A "canary attack" inserts a unique training example and measures whether a log-loss test can detect it before and after DP.

## Ship It

This lesson produces `outputs/skill-dp-audit.md`. Given a DP claim on a language model deployment, it audits: the (ε, δ) values, the accountant used, the MIA evaluation protocol, and whether confidence-exposure vectors have been assessed.

Source: [AI Engineering from Scratch, phase 18, 22-differential-privacy-for-llms](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/22-differential-privacy-for-llms), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What does (epsilon, delta)-differential privacy guarantee for a randomized algorithm M?
A: For any two datasets differing in one example and any event S, P(M(D) in S) <= e^epsilon * P(M(D') in S) + delta, so any single individual's contribution cannot be reliably inferred.
Q: Which is NOT a step of DP-SGD as described by Abadi et al. 2016?
A: Re-randomize the model's tokenizer between steps.
Q: Why is LoRA + DP-SGD a common configuration?
A: Full DP-SGD on a frontier model is prohibitive; LoRA limits gradient updates to a small adapter, reducing per-example gradient storage while still providing DP guarantees on the adapter.
Q: How did the March 2025 audit (arXiv:2503.06808) resolve the MIA vs training-data-extraction tension?
A: It showed they measure different things: MIA with basic canaries under-reports leakage because those canaries are not designed to be easy to detect; stronger canaries give a nontrivial empirical audit (ε ≈ 1 against a theoretical ε = 4).
Q: What does PMixED (arXiv:2403.15638) provide as an alternative to DP training?
A: Inference-time differential privacy by mixing an ensemble's next-token distributions around a public model and sampling; avoids DP training entirely.
Q: Why can exposed confidence scores leak membership even when one model was trained with DP?
A: DP survives post-processing only for outputs derived from the DP mechanism; scores from non-private components (another fine-tune, a reranker, retrieval over raw data) can still reveal training membership, as in Shokri et al.'s confidence-vector MIA.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Sweep $\sigma \in \lbrace 0.5, 1.0, 2.0 \rbrace$ and report the (ε, δ)-accuracy trade-off. Identify the point at which utility collapses.

2. Implement a canary insertion and a log-loss test. Measure detection rate before and after DP-SGD at $\sigma = 1.0$.

3. Read Nasr et al. (ICLR 2025) on training-data extraction. Why does extraction success not collapse under moderate ε? What does this imply about MIA-as-evaluation?

4. Design a deployment using PMixED (arXiv:2403.15638) that operates entirely at inference time. What is the threat model that PMixED addresses that DP-SGD does not?

5. Sketch a confidence-score membership attack against a pipeline where only one component is DP-trained. Design a countermeasure that limits confidence-score leakage and estimate its deployment cost.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| DP | "(ε, δ)-differential privacy" | Formal privacy: output distribution close under neighbouring-dataset change |
| DP-SGD | "noise-injected SGD" | Gradient clipping + Gaussian noise addition; standard DP training |
| LoRA + DP-SGD | "efficient private fine-tune" | DP-SGD on low-rank adapters; a common configuration |
| MIA | "membership inference" | Attack that determines whether an example was in training data |
| Canary | "inserted watermark example" | Unique training example used to measure DP leakage |
| PMixED | "private inference mixture" | Inference-time DP by mixing an ensemble's next-token distributions |
| Confidence-score MIA | "confidence leakage attack" | Membership attack that reads a model's confidence scores (Shokri et al. 2017) |

## Further Reading

- [Abadi et al. — DP-SGD (arXiv:1607.00133)](https://arxiv.org/abs/1607.00133) — the standard DP training algorithm
- [Carlini et al. — Extracting Training Data (arXiv:2012.07805)](https://arxiv.org/abs/2012.07805) — the canonical extraction paper
- [Duan et al. — Do Membership Inference Attacks Work on Large Language Models? (arXiv:2402.07841, COLM 2024)](https://arxiv.org/abs/2402.07841) — limited-success MIA
- [Nasr et al. — Scalable Extraction of Training Data from (Production) Language Models (arXiv:2311.17035)](https://arxiv.org/abs/2311.17035) — extraction at scale
- [Panda et al. — Privacy Auditing of Large Language Models (arXiv:2503.06808, ICLR 2025)](https://arxiv.org/abs/2503.06808) — resolution of the tension
- [Shokri et al. — Membership Inference Attacks against ML Models (arXiv:1610.05820)](https://arxiv.org/abs/1610.05820) — confidence-vector MIA
- [PMixED (arXiv:2403.15638)](https://arxiv.org/abs/2403.15638) — inference-time private prediction
