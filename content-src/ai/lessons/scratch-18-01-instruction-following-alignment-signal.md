---
id: scratch-18-01-instruction-following-alignment-signal
chapter: ai-ethics-safety-alignment
title: Instruction-Following as Alignment Signal
minutes: 0
---
> Every later critique of RLHF argues against this pipeline. Before you study how optimization pressure distorts a proxy, you have to see the proxy. InstructGPT (Ouyang et al., 2022) defined the reference architecture: supervised fine-tuning on instruction-response pairs, a reward model trained on pairwise preference rankings, and PPO against the reward model with a KL penalty to the SFT policy. A 1.3B InstructGPT was preferred over a 175B GPT-3. That result made this three-stage recipe the reference point for later post-training work.

**Prerequisites:** [Instruction Tuning (SFT)](#/study/ai/scratch-10-06-instruction-tuning-sft), [RLHF: Reward Model + PPO](#/study/ai/scratch-10-07-rlhf), [DPO: Direct Preference Optimization](#/study/ai/scratch-10-08-dpo)

## Learning Objectives

- Name the three stages of the InstructGPT pipeline and the loss used in each.
- Explain why a 1.3B instruction-tuned model beat the raw 175B GPT-3 on human preference evaluation.
- State what the KL penalty in stage 3 is protecting against and why removing it collapses to mode-seeking behaviour.
- Describe the alignment tax and the PPO-ptx mitigation Ouyang et al. used against it.

## The Problem

Pre-trained language models complete text. They do not answer questions. Ask GPT-3 "write a Python function that reverses a list" and you often get back another prompt, because most of the training distribution is web text that continues with more web text. The model is doing its job — the job is wrong.

The proxy every serious lab used to fix this is human preference. Two completions go to a rater; the rater picks the better one; a reward model learns the rater. Then an RL loop shifts the policy toward outputs the reward model scores high. That is the full InstructGPT thesis in three sentences. The rest of the paper is engineering.

## The Concept

### Stage 1: supervised fine-tuning (SFT)

Collect prompt-response pairs where the response is what a well-intentioned human would write. Ouyang et al. used 13k prompts from labelers and the OpenAI API. Fine-tune the base model on this data with standard cross-entropy loss.

What SFT gives you: the model now answers questions instead of continuing them. What it does not give you: any signal about which answer the rater prefers when multiple are plausible.

### Stage 2: reward model (RM)

For each prompt, sample K completions from the SFT model. A labeler ranks them. Train a reward model that scores any prompt-response pair so that, for pairs where `y_w` was preferred over `y_l`:
```math
L_{\text{RM}} = -\log \sigma\big(r(x, y_w) - r(x, y_l)\big)
```
This is the Bradley-Terry pairwise preference loss. The RM is usually initialized from the SFT model with the LM head replaced by a scalar head.

Reward models are small: a single 6B RM was used for PPO on every policy size, including the 175B InstructGPT. The paper reports that 175B RM training was unstable, which made it less suitable as the PPO value function (Ouyang et al., Section 3.5 and Appendix C).

### Stage 3: PPO with a KL penalty

Define the objective:
```math
J(\pi) = \mathbb{E}_{x \sim D,\, y \sim \pi(\cdot \mid x)} \big[ r(x, y) \big] - \beta \, \mathrm{KL}\big(\pi(\cdot \mid x) \,\|\, \pi_{\text{SFT}}(\cdot \mid x)\big)
```
Maximize with PPO. The KL term keeps `pi` from drifting far from the SFT policy. Without it, the optimizer finds adversarial examples — strings that score high under the RM because the RM never saw them, not because humans actually prefer them.

The KL coefficient `beta` is the single most important RLHF hyperparameter. Too low: reward hacking. Too high: no improvement over SFT.

### The alignment tax

After RLHF, the model is preferred by humans but regresses on standard benchmarks (SQuAD, HellaSwag, DROP). Ouyang et al. call this the alignment tax and fix it with PPO-ptx: mix pre-training gradients into the RL objective so the model does not forget how to do downstream tasks it was never rewarded for.
```math
J_{\text{ptx}}(\pi) = J(\pi) + \gamma \, \mathbb{E}_{x \sim D_{\text{pretrain}}} \big[ \log \pi(x) \big]
```
### The result

On the paper's test set (prompts from held-out API customers), labelers preferred outputs of the 1.3B InstructGPT (SFT + RM + PPO-ptx) to outputs of the 175B base GPT-3. For scale, the 175B InstructGPT was preferred to 175B GPT-3 85% (+/- 3) of the time and to few-shot-prompted 175B GPT-3 71% (+/- 4) of the time. Two things to read off this result:

1. Alignment is a different axis from capability. The 175B model had more capability; the 1.3B model had more alignment; labelers preferred the aligned one.
2. The capability floor is set by the base model. You cannot RLHF a base model into knowing facts it never saw.

### Why this is the reference point for the Ethics, Safety & Alignment chapter

Every critique in later lessons — reward hacking ([Reward Hacking and Goodhart's Law](#/study/ai/scratch-18-02-reward-hacking-goodhart)), DPO ([DPO: Direct Preference Optimization](#/study/ai/scratch-10-08-dpo)), sycophancy ([Sycophancy as RLHF Amplification](#/study/ai/scratch-18-04-sycophancy-rlhf-amplification)), CAI ([Constitutional AI and Self-Improvement](#/study/ai/scratch-10-09-constitutional-ai-self-improvement)), sleeper agents ([Sleeper Agents: Persistent Deception](#/study/ai/scratch-18-07-sleeper-agents-persistent-deception)), alignment faking ([Alignment Faking](#/study/ai/scratch-18-09-alignment-faking)) — argues against some part of this pipeline. Reward hacking attacks stage 2. DPO collapses stages 2 and 3. CAI replaces the human labeler. Sycophancy shows the labeler is a biased signal. Alignment faking shows the policy can route around stage 3 entirely. You cannot follow any of these critiques without the pipeline in your head first.

## Use It

`code/main.py` simulates the three stages on toy preference data. The base "policy" is a biased coin over actions {A, B, C}. Stage 1 SFT mimics labeler actions on 200 prompts. Stage 2 fits a Bradley-Terry reward model from 500 pairwise rankings. Stage 3 runs a simplified PPO update with a KL penalty to the SFT policy. You can watch the reward climb, the KL divergence grow, and the policy drift — and you can turn off the KL term to see reward hacking appear inside 50 update steps.

What to look at:

- Reward trajectory with `beta = 0.1` vs `beta = 0.0`.
- $\mathrm{KL}(\pi \Vert \pi_{\text{SFT}})$ over training steps.
- Final action distribution compared to labeler preference.

## Ship It

This lesson produces `outputs/skill-instructgpt-explainer.md`. Given an RLHF pipeline description or a paper abstract, it identifies which of the three stages is being modified, what loss is being used at each stage, and whether a KL penalty or equivalent regularizer is present.

Source: [AI Engineering from Scratch, phase 18, 01-instruction-following-alignment-signal](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/01-instruction-following-alignment-signal), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Why does a raw pre-trained language model often respond to 'write a Python function that reverses a list' with another prompt instead of code?
A: It is trained to complete web-style text, where prompts continue with more prompts.
Q: Which loss does the InstructGPT reward model use over pairwise preference labels?
A: Bradley-Terry: -log sigmoid(r(x, y_w) - r(x, y_l)).
Q: What is the KL penalty in stage 3 of InstructGPT primarily protecting against?
A: The optimizer finding adversarial high-reward strings that exploit the reward model.
Q: What problem does PPO-ptx mix into the RL objective to mitigate?
A: The alignment tax: regression on benchmarks RLHF did not target.
Q: Labelers preferred a 1.3B InstructGPT over the 175B base GPT-3. What does this say about alignment and capability?
A: Alignment is a different axis from capability, and the base model sets the capability floor.
Q: Which of the following is the reward model in InstructGPT initialized from?
A: The SFT model with the LM head replaced by a scalar head.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Set `beta = 0.0` and report the action distribution after 200 PPO steps. Explain the mode-seeking behaviour in one paragraph.

2. Modify the reward model to have a +0.5 bias for action B (a simulated reward bug). Run PPO with `beta = 0.1`. Does the KL penalty prevent the policy from exploiting the bias? At what `beta` does exploitation become visible?

3. Read Ouyang et al. (arXiv:2203.02155) Figure 1. Reproduce the labeler-preference curve by running PPO for 1, 5, 20, 100 steps and measuring preference against the SFT model.

4. Ouyang et al. report that a 1.3B InstructGPT is preferred to 175B GPT-3 on held-out API prompts, and note that their prompts are written for instruction-following models and likely disadvantage the GPT-3 baselines. Why does that make their second evaluation, on prompts originally submitted to GPT-3, a useful check?

5. Replace the PPO loss with DPO ([DPO: Direct Preference Optimization](#/study/ai/scratch-10-08-dpo)) on the same preference data. Compare final policy drift (KL to SFT) and final reward. Which method drifts further at matched reward?

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| SFT | "instruction tuning" | Stage 1: cross-entropy fine-tune on prompt-response pairs |
| Reward model | "the RM" | Scalar regressor over (prompt, response) trained with Bradley-Terry on pairwise labels |
| Bradley-Terry | "pairwise preference loss" | $-\log \sigma(r_w - r_l)$; reduces pairwise ranking to binary classification |
| KL penalty | "the regularizer" | `beta * KL(pi \|\| pi_SFT)` — keeps the RL policy near the SFT anchor |
| PPO-ptx | "PPO with pretraining mix" | Adds a fraction of pre-training log-likelihood to the PPO objective to offset the alignment tax |
| Alignment tax | "the RLHF regression" | Post-RLHF drop on standard benchmarks that RLHF did not target |
| Labeler preference | "the ground truth" | Sample of human rankings; the RM is a statistical proxy for this, not for "human values" |

## Further Reading

- [Ouyang et al. — Training language models to follow instructions with human feedback (arXiv:2203.02155)](https://arxiv.org/abs/2203.02155) — the InstructGPT paper, foundation for every RLHF pipeline that followed
- [Stiennon et al. — Learning to summarize from human feedback (arXiv:2009.01325)](https://arxiv.org/abs/2009.01325) — the RLHF-for-summarization predecessor
- [Christiano et al. — Deep reinforcement learning from human preferences (arXiv:1706.03741)](https://arxiv.org/abs/1706.03741) — the original preference-based RL formulation
- [Bai et al. — Training a Helpful and Harmless Assistant with RLHF (arXiv:2204.05862)](https://arxiv.org/abs/2204.05862) — Anthropic's HH extension of the InstructGPT pipeline
