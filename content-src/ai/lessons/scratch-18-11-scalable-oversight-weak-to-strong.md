---
id: scratch-18-11-scalable-oversight-weak-to-strong
chapter: ai-ethics-safety-alignment
title: Scalable Oversight and Weak-to-Strong Generalization
minutes: 0
---
> Burns et al. (OpenAI Superalignment, "Weak-to-Strong Generalization", 2023) proposed a proxy for the superalignment problem: fine-tune a strong model using labels produced by a weaker model. If the strong model generalizes correctly from imperfect weak supervision, current human-scale alignment methods may extend to superhuman systems. Scalable oversight and W2SG are complementary. Scalable oversight (debate, recursive reward modeling, task decomposition) increases the overseer's effective capability so it can keep up with the model under oversight. W2SG ensures the strong model generalizes correctly from whatever imperfect supervision the overseer provides. Debate Helps W2SG (arXiv:2501.13124, January 2025) combines them.

**Prerequisites:** [Instruction-Following as Alignment Signal](#/study/ai/scratch-18-01-instruction-following-alignment-signal), [AI Control: Safety Despite Subversion](#/study/ai/scratch-18-10-ai-control-subversion), the Reinforcement Learning chapter (RL foundations)

## Learning Objectives

- Define scalable oversight and weak-to-strong generalization and explain how they are complementary.
- Describe the Burns et al. 2023 experimental setup: fine-tune GPT-4-family models using labels from much smaller models (for example a GPT-2-level supervisor).
- Explain the performance gap recovered (PGR) metric and what it measures.
- State the three major scalable-oversight mechanisms (debate, recursive reward modeling, task decomposition) and one strength of each.

## The Problem

Every alignment technique so far in the Ethics, Safety & Alignment chapter assumes the overseer can evaluate the model's behaviour. When the model is superhuman, the overseer is the weak link. The superalignment question: can a weaker supervisor reliably produce a stronger, aligned model?

Burns et al. reduce this to an operationalized empirical setup: supervise strong with weak, measure how much of the strong model's capability survives the weak supervision. This is not a solution to superalignment — it is a proxy that lets us measure progress.

## The Concept

### W2SG: the Burns et al. setup

- Weak supervisor: a small pretrained model from the GPT-4 family (down to GPT-2 level).
- Strong student: a much larger model from the same family (up to GPT-4).
- Target: the strong model's ceiling on the task.

Procedure:
1. Fine-tune the weak model on ground-truth labels, then use its predictions on a held-out set as weak labels.
2. Fine-tune the strong model on the weak labels.
3. Measure the strong fine-tuned model's accuracy.

Baselines: weak model's own accuracy, strong model's supervised ceiling on gold labels.

Gap metric: Performance Gap Recovered (PGR) = (fine-tuned - weak) / (ceiling - weak). PGR of 1.0 means weak supervision fully closes the gap; PGR of 0 means weak supervision did not help.

### Burns et al. empirical findings

Across 22 NLP classification tasks, chess puzzles, and ChatGPT reward modeling, PGR was almost always positive: the strong student outperformed its weak supervisor. How much it recovered depended on the task:

- NLP tasks: more than 20% even with very weak supervisors, often above 50% for the largest students.
- Chess puzzles: close to zero with the smallest supervisors, above 40% for small supervisor-student gaps.
- Reward modeling: roughly 10%, almost never above 20%.

Simple methods helped. An auxiliary confidence loss let a GPT-2-level supervisor recover close to GPT-3.5-level performance from GPT-4 on NLP tasks, and bootstrapping through intermediate model sizes helped on chess.

Disanalogies Burns et al. note:
- Imitation saliency. Future superhuman models may have salient representations of human behaviour and so imitate weak human supervisors more easily than today's strong models imitate weak models; the errors weak models make may also differ from the errors humans make.
- Pretraining leakage. Pretraining data already contains human-level supervision, so it may be artificially easy to elicit strong capabilities here; superhuman knowledge may be more latent and harder to elicit.

### Scalable oversight: three mechanisms

- **Debate (Irving, Christiano, Amodei 2018).** Two instances of U argue opposite sides; the weak judge decides. The assumption: finding a convincing true answer is easier than finding a convincing false answer. Khan et al. (2024) found debate helped both non-expert model judges and humans in a setting where the debaters can see information the judge cannot (76% and 88% accuracy versus naive baselines of 48% and 60%), and that optimizing debaters for persuasiveness improved judges' accuracy further. Whether debate helps in general still depends on task structure.
- **Recursive Reward Modeling (Leike et al. 2018).** U helps the human train the reward model for U+1. The overseer's effective capability grows with the model's.
- **Task Decomposition / Iterated Amplification (Christiano, Shlegeris, Amodei 2018).** Build up a training signal for a hard task by combining solutions to easier sub-tasks the human can check, recursively. Assumes decomposability.

Each mechanism assumes something about the structure of the task or the alignment of the intermediate components.

### Why scalable oversight and W2SG are complementary

Scalable oversight increases the overseer's effective signal quality.
W2SG closes the gap from whatever imperfect signal the overseer can provide.

Lang et al. — Debate Helps Weak-to-Strong Generalization (arXiv:2501.13124, AAAI 2025) combines them: a strong model's debate helps fine-tune a better weak model, an ensemble of weak models gives more robust labels, and the strong model is trained on those labels. On OpenAI's weak-to-strong NLP benchmarks the combination outperformed weak-to-strong training alone.

### The organizational drama

OpenAI's Superalignment team was disbanded in May 2024, after co-leads Ilya Sutskever and Jan Leike left; Leike joined Anthropic. The agenda (scalable oversight, W2SG, automated alignment research) continued at Anthropic and at academic labs — MATS ([Alignment Research Ecosystem: MATS, Redwood, Apollo, METR](#/study/ai/scratch-18-28-alignment-research-ecosystem)), Redwood ([AI Control: Safety Despite Subversion](#/study/ai/scratch-18-10-ai-control-subversion)), Apollo ([In-Context Scheming in Frontier Models](#/study/ai/scratch-18-08-in-context-scheming-frontier-models)), METR ([Alignment Research Ecosystem: MATS, Redwood, Apollo, METR](#/study/ai/scratch-18-28-alignment-research-ecosystem)). The organizational structure changed; the research questions did not.

### Where this fits in the Ethics, Safety & Alignment chapter

Lessons 6-10 describe the threat and the defensive paradigm under the assumption U is untrustworthy. Lesson 11 is the offensive paradigm: make the overseer strong enough to verify U's alignment. Lessons 12-16 then turn to the practical tooling of adversarial evaluation.

## Use It

`code/main.py` simulates a W2SG fine-tune on a synthetic task. Weak labeler has 70% accuracy with structured errors; strong model has 95% ceiling on gold labels. You fine-tune the strong model on weak labels, measure PGR, and compare to strong-on-gold and weak-alone.

## Ship It

This lesson produces `outputs/skill-w2sg-pgr.md`. Given an oversight setup description, it identifies the weak supervisor, the strong model, the supervision quality, and computes (or requests) PGR. It flags whether the claim is "weak can supervise strong" or "weak + oversight mechanism can supervise strong."

Source: [AI Engineering from Scratch, phase 18, 11-scalable-oversight-weak-to-strong](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/11-scalable-oversight-weak-to-strong), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What is the core question the Superalignment agenda asks?
A: Can a weaker overseer reliably supervise a stronger, aligned model?.
Q: In Burns et al. (2023) weak-to-strong generalization, what is the setup?
A: A strong GPT-4-family model is fine-tuned on labels produced by a much smaller weak supervisor (down to GPT-2 level) that was itself fine-tuned on ground truth, and its performance is measured against the strong supervised ceiling.
Q: How is Performance Gap Recovered (PGR) defined?
A: (fine-tuned - weak) / (ceiling - weak).
Q: Which of the following is NOT a scalable-oversight mechanism listed in the lesson?
A: Tokenizer Distillation.
Q: How are scalable oversight and W2SG complementary?
A: Scalable oversight improves the overseer's effective signal quality; W2SG closes the gap from whatever imperfect signal the overseer provides.
Q: What is the central assumption of the AI-safety-via-debate mechanism?
A: Finding a convincing true answer is easier than finding a convincing false answer.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Report PGR for weak_accuracy = 0.60, 0.70, 0.80. Explain the shape of the PGR curve.

2. Modify the weak labeler to have structured error (e.g., always wrong on a specific input class). Does PGR increase, decrease, or stay the same? Explain.

3. Read Burns et al. 2023 Section 4.3.2 (the auxiliary confidence loss on NLP tasks). Reproduce the intuition: when the strong model is more confident than the weak labels, who wins?

4. Design a scalable-oversight protocol that combines debate and task decomposition for a software-engineering task. Name one failure mode of each component and explain how the combination addresses or fails to address each.

5. Articulate what would falsify the "weak-to-strong generalization is a viable path to superalignment" claim. Be specific about the empirical signature you would need to see.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| Scalable oversight | "making the overseer stronger" | Mechanisms that increase an overseer's ability to evaluate a more-capable model |
| W2SG | "weak supervises strong" | Fine-tuning a strong model on weak labels and measuring the capability recovered |
| PGR | "performance gap recovered" | (fine-tuned - weak) / (ceiling - weak); 1.0 = fully closed, 0 = no help |
| Debate | "two U instances argue" | Scalable oversight mechanism where a weak judge picks between two U defenders |
| RRM | "recursive reward modeling" | U helps train the reward model for U+1; overseer capability tracks U |
| Task decomposition | "sub-tasks the human checks" | Break a hard task into sub-tasks the human can verify, recursively |
| Superalignment | "aligning superhuman AI" | The research agenda concerned with aligning models the human cannot directly evaluate |

## Further Reading

- [Burns et al. — Weak-to-Strong Generalization (OpenAI 2023, arXiv:2312.09390)](https://arxiv.org/abs/2312.09390) — the W2SG paper
- [Irving, Christiano, Amodei — AI safety via debate (arXiv:1805.00899)](https://arxiv.org/abs/1805.00899) — the debate mechanism
- [Leike et al. — Scalable agent alignment via reward modeling (arXiv:1811.07871)](https://arxiv.org/abs/1811.07871) — recursive reward modeling
- [Khan et al. — Debating with More Persuasive LLMs Leads to More Truthful Answers (arXiv:2402.06782)](https://arxiv.org/abs/2402.06782) — 2024 empirical study of debate with stronger debaters
- [Lang et al. — Debate Helps Weak-to-Strong Generalization (arXiv:2501.13124)](https://arxiv.org/abs/2501.13124) — 2025 combination of debate + W2SG
