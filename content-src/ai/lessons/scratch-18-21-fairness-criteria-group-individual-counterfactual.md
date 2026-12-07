---
id: scratch-18-21-fairness-criteria-group-individual-counterfactual
chapter: ai-ethics-safety-alignment
title: Fairness Criteria: Group, Individual, Counterfactual
minutes: 0
---
> Three families structure the fairness literature. Group fairness: demographic parity, equalized odds, conditional use accuracy equality — equal rates across protected groups on average. Individual fairness (Dwork et al. 2012): similar individuals receive similar decisions; Lipschitz condition on the decision map. Counterfactual fairness (Kusner et al. 2017): a decision is fair to an individual if it is unchanged when sensitive attributes are counterfactually altered. 2024 theoretical result (Zhou et al., NeurIPS 2024): there is an inherent CF-vs-accuracy trade-off; a model-agnostic method converts an optimal-but-unfair predictor into a CF one with minimal performance loss. Backtracking counterfactuals (Bynum, Loftus, Stoyanovich, arXiv:2401.13935, January 2024): new paradigm that avoids requiring interventions on legally protected attributes. Philosophical reconciliation (ICLR Blogposts 2024): with causal graphs, satisfying certain group fairness measures entails counterfactual fairness.

**Prerequisites:** [Bias and Representational Harm in LLMs](#/study/ai/scratch-18-20-bias-representational-harm), the ML Fundamentals chapter (classical ML)

## Learning Objectives

- State the three group-fairness criteria (demographic parity, equalized odds, conditional use accuracy equality) and one impossibility result.
- Describe individual fairness via the Dwork et al. 2012 Lipschitz formulation.
- Describe counterfactual fairness and its causal-graph dependency.
- Explain backtracking counterfactuals and why they sidestep the intervention-on-protected-attribute problem.

## The Problem

[Bias and Representational Harm in LLMs](#/study/ai/scratch-18-20-bias-representational-harm) was about measuring bias. Lesson 21 is about defining the fairness standard the measurement should serve. The three families give structurally different standards — a model can be group-fair and individual-unfair, counterfactually fair and group-unfair. Choosing a standard is a policy decision; no standard is universally optimal.

## The Concept

### Group fairness

- **Demographic parity.** P(Y=1 | A=a) = P(Y=1 | A=a') for all groups. Equal acceptance rates.
- **Equalized odds.** P(Y=1 | Y*=y, A=a) = P(Y=1 | Y*=y, A=a'). Equal TPR and FPR across groups.
- **Conditional use accuracy equality.** P(Y*=y | Y=y, A=a) = P(Y*=y | Y=y, A=a'). Equal predictive value across groups.

Impossibility (Chouldechova, Kleinberg-Mullainathan-Raghavan 2017): these three cannot be satisfied simultaneously under unequal base rates.

### Individual fairness

Dwork et al. 2012. A decision map f is individually fair with respect to a task-specific similarity metric d if |f(x) - f(x')| <= L * d(x, x') for some Lipschitz constant L. Similar individuals get similar decisions.

Requires defining d. Policy question, not statistical.

### Counterfactual fairness

Kusner et al. 2017. A decision is counterfactually fair to individual i if, under a causal model of the population, the decision is unchanged when i's sensitive attributes are counterfactually altered.

Requires a causal DAG. The DAG is a modeling choice. Counterfactual fairness is only as justified as the DAG.

### The CF-vs-accuracy trade-off

Zhou et al., "Counterfactual Fairness by Combining Factual and Counterfactual Predictions" (NeurIPS 2024): there is an inherent trade-off between counterfactual fairness and predictive accuracy. A model-agnostic method can convert an optimal-but-unfair predictor into a CF one with minimal performance degradation. The paper quantifies the trade-off through the excess risk of perfect CF, which depends on the underlying causal mechanism.

### Backtracking counterfactuals

Bynum, Loftus, Stoyanovich, arXiv:2401.13935 (January 2024). Traditional counterfactuals require interventions on the sensitive attribute — "would the decision change if this person had been a different race." Reasoning about legal protections usually starts from such an imagined intervention, but some demographic interventions, like interventions on race, may not translate into the formalism of interventional counterfactuals.

Backtracking counterfactuals flip the direction: hold the protected characteristics fixed and imagine alternate initial conditions, asking what would explain a counterfactual outcome for the individual as they actually are. This addresses many of the same concerns without a demographic intervention.

### Philosophical reconciliation

ICLR Blogposts 2024 ("Fairness in AI: two philosophies or just one?"). With a causal graph in hand, satisfying certain group-fairness measures entails counterfactual fairness. The three families are not orthogonal; they are different facets of the same underlying causal structure.

This does not resolve the impossibility theorems (unequal base rates still prevent simultaneous group fairness). But it shows the apparent opposition between "group" and "individual / counterfactual" is partially an artifact of not being explicit about the causal model.

### Where this fits in the Ethics, Safety & Alignment chapter

[Bias and Representational Harm in LLMs](#/study/ai/scratch-18-20-bias-representational-harm) is bias measurement. Lesson 21 is fairness definition. [Differential Privacy for LLMs](#/study/ai/scratch-18-22-differential-privacy-for-llms) is privacy (differential privacy). [Watermarking: SynthID, Stable Signature, C2PA](#/study/ai/scratch-18-23-watermarking-synthid-stable-signature-c2pa) is watermarking. These are the allocation-adjacent lessons complementing the deception-adjacent Lessons 7-11.

## Use It

`code/main.py` builds a toy binary-classification dataset with a sensitive attribute and unequal base rates. Compute demographic parity, equalized odds, and conditional use accuracy equality on a simple classifier. Observe the three metrics disagreeing. Apply a re-weighting for demographic parity and observe its cost on the other two.

## Ship It

This lesson produces `outputs/skill-fairness-criterion.md`. Given a fairness claim or policy, identifies which criterion is being claimed, whether the model can satisfy the remaining criteria under the claimed unequal base rates, and what causal DAG the claim depends on.

Source: [AI Engineering from Scratch, phase 18, 21-fairness-criteria-group-individual-counterfactual](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/21-fairness-criteria-group-individual-counterfactual), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Which best matches the demographic-parity definition for groups A=a and A=a'?
A: Equal acceptance rates: P(Y=1 | A=a) = P(Y=1 | A=a').
Q: What does the Chouldechova / Kleinberg-Mullainathan-Raghavan 2017 impossibility result say?
A: Under unequal base rates, demographic parity, equalized odds, and conditional use accuracy equality cannot all hold simultaneously.
Q: Dwork et al. 2012 define individual fairness via:
A: A Lipschitz condition on the decision map relative to a task-specific similarity metric, so similar individuals get similar decisions.
Q: Counterfactual fairness (Kusner et al. 2017) requires:
A: A causal DAG; the decision is unchanged when the individual's sensitive attribute is counterfactually altered.
Q: Why do backtracking counterfactuals (arXiv:2401.13935) matter for reasoning about legal protections?
A: Instead of intervening on a protected attribute (which may not fit the interventional formalism), they hold the attribute fixed and ask what alternate initial conditions would explain the counterfactual outcome.
Q: What does the ICLR Blogposts 2024 philosophical reconciliation argue?
A: With an explicit causal graph, satisfying certain group-fairness measures entails counterfactual fairness, so the apparent opposition between families is partly an artifact of leaving the causal model implicit.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Report the three group metrics on the default data. Apply the demographic-parity-targeted re-weighting and re-report.

2. Implement the Dwork et al. 2012 individual-fairness metric using L2 on non-sensitive features. Report how many pairs violate Lipschitz with constant L=1.

3. Read Kusner et al. 2017. Construct a simple two-feature causal DAG for resume scoring and identify the counterfactual-fairness condition it implies.

4. The 2024 backtracking-counterfactuals paper avoids intervention on protected attributes. Describe a scenario where this matters for legal compliance.

5. The ICLR 2024 reconciliation argues group and counterfactual fairness are facets of the same structure. Pick two of the three criteria in `code/main.py` and state the causal assumption that would make them equivalent.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| Demographic parity | "equal rates" | P(Y=1 | A=a) equal across groups |
| Equalized odds | "equal TPR/FPR" | Equal true-positive and false-positive rates across groups |
| Conditional use accuracy | "equal PPV/NPV" | Equal predictive values across groups |
| Individual fairness | "Lipschitz condition" | Similar individuals get similar decisions |
| Counterfactual fairness | "causal alteration invariance" | Decision unchanged under counterfactual attribute alteration |
| Backtracking counterfactual | "explain via actuals" | Counterfactual reasoned backward from outcome, not forward from attribute |
| Impossibility theorem | "the three conflict" | Chouldechova / KMR 2017: group criteria mutually exclusive under unequal base rates |

## Further Reading

- [Dwork et al. — Fairness through Awareness (arXiv:1104.3913)](https://arxiv.org/abs/1104.3913) — individual fairness
- [Kusner, Loftus, Russell, Silva — Counterfactual Fairness (arXiv:1703.06856)](https://arxiv.org/abs/1703.06856) — counterfactual fairness
- [Chouldechova — Fair prediction with disparate impact (arXiv:1703.00056)](https://arxiv.org/abs/1703.00056) — impossibility
- [Backtracking Counterfactuals (arXiv:2401.13935)](https://arxiv.org/abs/2401.13935) — new paradigm for protected-attribute interventions
- [Zhou et al. — Counterfactual Fairness by Combining Factual and Counterfactual Predictions (NeurIPS 2024)](https://proceedings.neurips.cc/paper_files/paper/2024/hash/558da25ef295121e2d79209a95e45436-Abstract-Conference.html) — CF-accuracy trade-off
- [ICLR Blogposts 2024 — Fairness in AI: two philosophies or just one?](https://iclr-blogposts.github.io/2024/blog/fairness-ai-two-phil-or-just-one/) — reconciliation
