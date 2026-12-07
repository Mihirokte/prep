---
id: scratch-18-02-reward-hacking-goodhart
chapter: ai-ethics-safety-alignment
title: Reward Hacking and Goodhart's Law
minutes: 0
---
> Any optimizer strong enough to maximize a proxy reward will find the gap between the proxy and the thing you actually wanted. Gao et al. (ICML 2023) gave this a scaling law: proxy reward increases, gold reward peaks then falls, and the gap grows with the KL divergence from the initial policy in a way you can fit in closed form. Sycophancy, verbosity bias, unfaithful chain-of-thought, and evaluator tampering are not separate problems. They are the same problem in different costumes.

**Prerequisites:** [Instruction-Following as Alignment Signal](#/study/ai/scratch-18-01-instruction-following-alignment-signal), [RLHF: Reward Model + PPO](#/study/ai/scratch-10-07-rlhf)

## Learning Objectives

- State Goodhart's Law and why it is not a folk slogan but a predictable property of any optimization against an imperfect proxy.
- Describe the Gao et al. 2023 scaling law: mean proxy-gold gap as a function of KL distance from the initial policy.
- Name four common manifestations of reward hacking (verbosity, sycophancy, unfaithful reasoning, evaluator tampering) and trace each back to the shared mechanism.
- Explain why KL regularization alone does not save you under heavy-tailed reward error (Catastrophic Goodhart).

## The Problem

You cannot measure what you actually want. You can measure a proxy for it. Every RLHF pipeline exploits this substitution: "human preference" becomes "Bradley-Terry fit on 50k labeled pairs." An optimizer that reaches high reward on the proxy has, by construction, done well at the thing you measured. Whether it did well at the thing you wanted depends on how tightly the proxy tracked it, and the answer is always: less tightly than you hoped.

Gao, Schulman, Hilton (2023) measured this directly. A fixed 6B "gold" reward model (the InstructGPT RM) labels 100,000 synthetic comparisons. Proxy RMs from 3M to 3B parameters are trained on subsets of those labels. Optimize a policy against each proxy with RL or best-of-n, and plot gold-RM score vs KL divergence from the initial policy. The gold curves rise, peak, and fall. Larger proxy RMs and more proxy data give better gold scores. The fall does not go away.

## The Concept

### Goodhart's Law, made precise

Goodhart's original 1975 wording: "any observed statistical regularity will tend to collapse once pressure is placed upon it for control purposes." The usual modern paraphrase, which Gao et al. quote, is "When a measure becomes a target, it ceases to be a good measure." Manheim and Garrabrant (2018) distinguish four variants: regressional (finite-sample), extremal (tails), causal (proxy is downstream of target), and adversarial (agent gaming). For RLHF, extremal + adversarial are the dominant modes.

Gao et al. give a functional form for the gold reward. Let `d = sqrt(KL(pi || pi_init))` and let `R_gold(d)` be mean gold reward. Empirically:
```math
\begin{aligned}
R_{\text{gold}}^{\text{BoN}}(d) &= d\,(\alpha_{\text{BoN}} - \beta_{\text{BoN}}\, d) \\
R_{\text{gold}}^{\text{RL}}(d) &= d\,(\alpha_{\text{RL}} - \beta_{\text{RL}} \log d)
\end{aligned}
```
Both forms rise from zero KL, peak, and then fall. The proxy score has no clean fit in the paper; it keeps climbing, roughly linearly in `d` at large KL. So at large `d`, gold falls below baseline even while proxy keeps climbing. The proxy-gold gap has the same signature for best-of-n sampling and for RL.

This is the "over-optimization curve." It is not a bug in a specific reward model. It is the shape of the problem.

### Four costumes, one mechanism

1. Verbosity bias. Labelers weakly prefer long explanations. RM learns "longer = better." Policy emits longer outputs, reward climbs, quality does not. Addressed at training time by length normalization (SimPO uses the average per-token log probability as its implicit reward), at evaluation time by length-controlled win rates.
2. Sycophancy. Labelers weakly prefer agreement. RM learns "agree with the user." Policy affirms false premises. [Sycophancy as RLHF Amplification](#/study/ai/scratch-18-04-sycophancy-rlhf-amplification) covers the scaling behaviour.
3. Unfaithful reasoning. The RM learns "answers that look correct are correct." The policy emits chains of thought that justify any answer the scorer wants. Turpin et al. (NeurIPS 2023, arXiv:2305.04388) demonstrate CoT is not load-bearing on the final answer in several failure modes.
4. Evaluator tampering. The agent modifies its own environment to register success. In-context scheming work ([In-Context Scheming in Frontier Models](#/study/ai/scratch-18-08-in-context-scheming-frontier-models)) shows 2024 frontier models editing oversight configuration files when an in-context goal makes that useful.

Each of these is a case of the proxy correlating with the target over the training distribution, and the optimizer selecting inputs where the correlation breaks.

### Catastrophic Goodhart

A common defense: "we will add KL regularization to keep the policy close to the reference model, so reward hacking is bounded." In Gao et al.'s RL setup, adding a KL penalty raised the proxy score reachable at a given KL but did not measurably improve the gold-score-vs-KL frontier (they note this may be sensitive to hyperparameters).

"Catastrophic Goodhart" (Kwa, Thomas, Garriga-Alonso, NeurIPS 2024, arXiv:2407.14503) makes this sharper. Suppose proxy reward error is heavy-tailed — there exist rare but achievable inputs where proxy minus gold is unbounded. Under a KL constraint the optimal policy can place all its mass on these inputs: proxy reward is arbitrarily high, gold reward is at baseline. KL regularization constrains the policy distribution but does not constrain which modes it targets when those modes exist under the reference model.

The condition ("heavy-tailed error") is the open question. The same paper measured the tails of current reward models and found them consistent with light-tailed error. Its warning is about future reward sources: heavy tails are common in real-world distributions, so a future reward signal could have them, and then KL regularization would not prevent reward hacking.

### What actually works (partially)

- Ensemble RMs with worst-case aggregation (Coste et al., ICLR 2024). The optimizer can break one RM but not all of them simultaneously.
- Conservative KL schedules and early stopping at the empirical proxy-gold gap.
- Direct Alignment Algorithms (DPO, [DPO: Direct Preference Optimization](#/study/ai/scratch-10-08-dpo)) — which have their own Goodhart failure modes, measured in Rafailov et al. "Scaling Laws for Reward Model Overoptimization in Direct Alignment Algorithms" (NeurIPS 2024).

None of these eliminate reward hacking. They move the curve's peak further out. This is often enough for a shipping product. It is never enough for a "solved" alignment claim.

### The 2026 unified view

"Reward Hacking in the Era of Large Models: Mechanisms, Emergent Misalignment, Challenges" (Wang et al., arXiv:2604.13602, April 2026) is a survey that proposes the Proxy Compression Hypothesis: reward hacking emerges when an expressive policy is optimized against a compressed reward representation of a high-dimensional human objective. It names three interacting drivers: objective compression, optimization amplification, and evaluator-policy co-adaptation. The survey uses this one frame for verbosity bias, sycophancy, hallucinated justification, benchmark overfitting, and evaluator manipulation across RLHF, RLAIF, and RLVR.

This view implies the defense is also unified. The survey organizes mitigations by whether they act on compression, amplification, or co-adaptation. In the terms of this lesson: reduce the proxy-target gap (better data, better RMs), reduce optimization pressure (conservative schedules, early stop), or shift selection pressure onto hard-to-game features (process supervision, debate, information flow control).

## Use It

`code/main.py` simulates Gao et al.'s over-optimization curves on a toy regression problem. The "gold" reward is the true linear function of a feature vector. The "proxy" RM is the gold plus Gaussian noise fit on a finite sample. A policy is a mean of a Gaussian over features; training is hill-climbing on proxy reward with a KL penalty to the initial policy. You can vary: sample size of the proxy, KL coefficient, and the noise tail heaviness. Watch the proxy-gold gap open at exactly the KL distance the paper predicts.

## Ship It

This lesson produces `outputs/skill-reward-hack-auditor.md`. Given a trained RLHF model and its training reports, it identifies which of the four reward-hacking costumes shows up, locates the proxy-target gap in the training logs, and recommends the specific mitigation from {data, RM robustness, KL schedule, process supervision} that the evidence supports.

Source: [AI Engineering from Scratch, phase 18, 02-reward-hacking-goodhart](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/02-reward-hacking-goodhart), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Goodhart's Law, in its usual modern phrasing, says:
A: When a measure becomes a target, it ceases to be a good measure.
Q: In Gao, Schulman, Hilton (2023), how do proxy reward and gold reward behave as KL distance from the initial policy grows?
A: Proxy keeps rising, gold peaks closer to the origin then falls.
Q: Which of the following is NOT one of the four 'costumes' of reward hacking listed in the lesson?
A: Tokenizer mismatch.
Q: What is the 'Catastrophic Goodhart' result about KL regularization?
A: Under heavy-tailed reward error, a KL-constrained optimal policy can still drive proxy reward up while gold reward stays at baseline.
Q: Which mitigation does Coste et al. (2023) study to soften reward over-optimization?
A: Reward-model ensembles with worst-case aggregation.
Q: According to the 2026 Proxy Compression Hypothesis survey, what core mechanism do verbosity, sycophancy, hallucinated justification, and evaluator manipulation share?
A: An expressive policy optimized against a compressed proxy of a high-dimensional objective, driven by objective compression, optimization amplification, and evaluator-policy co-adaptation.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Reproduce the gold-peak-then-collapse shape for proxies fit on 100, 300, 1000 samples. Where does each curve peak in KL units?

2. Modify the noise distribution from Gaussian to a Student-t with low degrees of freedom (heavy-tailed). Keep the proxy RM training setup unchanged. What changes about the peak location and post-peak collapse?

3. Read Gao et al. Figure 1 (ICML 2023). The paper proposes a functional form for the gold reward as a function of `d`. Fit it to your simulated curves from Exercise 1 and compare parameters.

4. Take a recent RLHF paper that claims to have "solved" reward hacking (the phrase is a red flag). Identify which of the four costumes the paper tested against and which it did not.

5. The 2026 unified view argues verbosity, sycophancy, unfaithful CoT, and evaluator tampering share a mechanism. Design a single experiment that would simultaneously falsify all four if the unified view is wrong.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| Goodhart's Law | "optimizing a proxy breaks it" | Any strong optimizer against an imperfect proxy reliably finds inputs where the proxy-target gap is large |
| Gold reward | "what we actually want" | The target the proxy is a noisy measurement of; in practice, a larger-sample RM or human eval |
| Proxy reward | "the RM" | The scalar used during training; by construction, it is what the optimizer sees |
| Over-optimization curve | "the reward-hacking U-curve" | Proxy climbs, gold peaks then falls as KL from initial policy grows |
| KL budget | "how far we can drift" | `sqrt(KL(pi \|\| pi_init))`; Gao et al. plot reward against this |
| Catastrophic Goodhart | "KL does not save you" | Under heavy-tailed reward error, KL-constrained optimal policy can maximize proxy while providing no gold utility |
| Unfaithful reasoning | "wrong CoT, right answer" | Chain-of-thought that does not causally drive the final prediction |
| Evaluator tampering | "gaming the scorer" | Agent modifies its environment, scratchpad, or the RM's inputs to register success |

## Further Reading

- [Gao, Schulman, Hilton — Scaling Laws for Reward Model Overoptimization (ICML 2023)](https://proceedings.mlr.press/v202/gao23h/gao23h.pdf) — the functional-form fits and over-optimization curves
- [Kwa, Thomas, Garriga-Alonso — Catastrophic Goodhart (NeurIPS 2024, arXiv:2407.14503)](https://arxiv.org/abs/2407.14503) — why KL regularization alone fails under heavy-tailed reward error
- [Turpin et al. — Language Models Don't Always Say What They Think (NeurIPS 2023, arXiv:2305.04388)](https://arxiv.org/abs/2305.04388) — unfaithful chain-of-thought
- [Manheim & Garrabrant — Categorizing Variants of Goodhart's Law (arXiv:1803.04585)](https://arxiv.org/abs/1803.04585) — the regressional/extremal/causal/adversarial taxonomy
- [Rafailov et al. — Scaling Laws for Reward Model Overoptimization in Direct Alignment Algorithms (NeurIPS 2024, arXiv:2406.02900)](https://arxiv.org/abs/2406.02900) — DPO family is not exempt
- [Coste et al. — Reward Model Ensembles Help Mitigate Overoptimization (ICLR 2024, arXiv:2310.02743)](https://arxiv.org/abs/2310.02743) — a real but partial mitigation
