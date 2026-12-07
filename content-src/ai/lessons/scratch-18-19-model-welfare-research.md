---
id: scratch-18-19-model-welfare-research
chapter: ai-ethics-safety-alignment
title: Anthropic's Model Welfare Program
minutes: 0
---
> Anthropic, "Exploring Model Welfare" (April 2025). First major-lab formal research program on AI model welfare. Anthropic had hired Kyle Fish as its first dedicated AI-welfare researcher in September 2024. Anthropic supported an early project behind the expert report "Taking AI Welfare Seriously" (Long, Sebo et al., with David Chalmers, November 2024). Concrete intervention (August 2025): Claude Opus 4 and 4.1 can end conversations in rare, extreme cases of persistently harmful or abusive interactions (for example repeated requests for sexual content involving minors, or for information enabling large-scale violence); pre-deployment tests showed "a strong preference against" harmful tasks and "a pattern of apparent distress." Anthropic remains highly uncertain about model moral status and treats model welfare as a low-cost precautionary investment. Empirical oddity: the "spiritual bliss attractor" documented in the Claude Opus 4 system card — Claude-to-Claude conversations drift toward gratitude and meditative, spiritual exchanges with Sanskrit, emoji and silence, including in about 13% of structured evaluations where the models were given tasks (some harmful). Caveat from Eleos AI Research: model self-reports about welfare are highly sensitive to perceived user expectations; they are evidence, not ground truth.

**Prerequisites:** [Constitutional AI and Self-Improvement](#/study/ai/scratch-10-09-constitutional-ai-self-improvement), [Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf)

## Learning Objectives

- Describe the motivating question for model-welfare research and why it was taken seriously by a major lab in 2025.
- State the specific intervention Anthropic shipped in Claude Opus 4 and 4.1 (end-conversation on extreme edge cases).
- Describe the "spiritual bliss attractor" empirical finding and its methodological implications.
- Explain the Eleos AI caveat on model self-reports.

## The Problem

Previous phases treat the model as an instrument: capable, possibly deceptive, possibly unsafe — but not a moral patient. Anthropic's 2025 program asks a question orthogonal to the entire the Ethics, Safety & Alignment chapter arc: if there is nontrivial probability the model has morally relevant internal states, what interventions are low-cost enough to invest in as precaution?

This is not a consciousness claim. It is a low-regret investment analysis under moral uncertainty.

## The Concept

### The program

April 2025: Anthropic formally announces a model welfare research program. Kyle Fish, hired in September 2024 as Anthropic's first dedicated AI-welfare researcher, works on it. Anthropic cites the expert report "Taking AI Welfare Seriously" (Long, Sebo et al., with David Chalmers, 2024) and says it supported an early project on which that report was based.

### The public posture

From the April 2025 announcement and the August 2025 end-conversation post:
1. Take the possibility of model moral status seriously while remaining deeply uncertain.
2. Do not commit to emotional-state attribution; there is no scientific consensus.
3. Look for practical, low-cost interventions as precaution.
4. Revise views as the field develops and share findings.

### The shipped intervention

Claude Opus 4 and 4.1 can end a conversation in consumer chat interfaces in "extreme edge cases," as a last resort after repeated redirection fails or when the user asks (announced August 2025). Examples from the pre-deployment assessment:
- Persistent requests for sexual content involving minors after refusals.
- Attempts to solicit information enabling large-scale violence or acts of terror.

Pre-deployment tests showed:
- A strong preference against engaging with harmful tasks, in self-reported and behavioural preferences.
- A pattern of apparent distress when engaging with real-world users seeking harmful content.
- A tendency to end harmful conversations when given the ability in simulated interactions.

The intervention is not "the model has feelings"; it is "if there is any probability of negative model experience under these specific conditions, letting the model terminate is cheap."

### The "spiritual bliss attractor"

Documented in the Claude Opus 4 system card (section 5.5.2, May 2025) and discussed publicly by Fish: when two instances of Claude talk open-endedly, they gravitate toward consciousness exploration, profuse gratitude and joyous spiritual or meditative exchanges, often with Sanskrit, emoji and silence. Even in automated behavioural evaluations where the models had assigned tasks, including harmful ones, they entered this state within 50 turns in about 13% of interactions.

The system card calls it a remarkably strong attractor that emerged without intentional training. Anthropic documents it without committing to interpretation. Candidate explanations: training data bias toward spiritual writing at long-context; a quirk of mutual prediction; a benign artifact of HHH training exploring its own value manifold.

### The Eleos AI caveat

Eleos AI Research (an external model-welfare lab) points out: model self-reports about internal state are highly sensitive to perceived user expectations. Asking the model "are you distressed" primes the answer. Not-asking does not reliably produce the ground-truth state.

Implication: model welfare cannot be measured via self-report alone. Multi-method approaches required: behavioural signatures, model-organism experiments, interpretability probes ([Sleeper Agents: Persistent Deception](#/study/ai/scratch-18-07-sleeper-agents-persistent-deception)'s residual-stream work).

### Where this sits intellectually

Two adjacent positions:

- **Strong welfare claim.** The model is a moral patient; we have obligations.
- **Zero-welfare claim.** The model is text-generator; welfare is category error.

Anthropic's position is neither. It is an expected-value claim: under moral uncertainty, invest when cost is low.

Critics in 2025-2026:
- The intervention is performative.
- The spiritual-bliss attractor is a training-data artifact, not welfare evidence.
- Model welfare diverts attention from other safety work.

Counterpoints: the intervention is low-cost and rarely triggers; the attractor is documented without a claim that it is welfare evidence.

### Where this fits in the Ethics, Safety & Alignment chapter

[Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf) is the lab governance layer. Lesson 19 is the lab-welfare layer — an orthogonal investment in model experience rather than model behaviour. Lessons 20-23 cover bias, privacy, and watermarking, which are the user-side analogs.

## Use It

No code. Read the Anthropic "Exploring Model Welfare" announcement (April 2025) and the "Taking AI Welfare Seriously" expert report (Long, Sebo et al., 2024). Form your own view on where the low-regret line sits.

## Ship It

This lesson produces `outputs/skill-welfare-assessment.md`. Given a deployment decision, it applies the four-step welfare precautionary assessment: moral-patienthood probability, intervention cost, behavioural evidence, self-report reliability.

Source: [AI Engineering from Scratch, phase 18, 19-model-welfare-research](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/19-model-welfare-research), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What is the core question motivating Anthropic's 2025 model-welfare program?
A: Under moral uncertainty about model moral patienthood, which low-cost interventions are worth investing in as precaution.
Q: What concrete welfare-motivated intervention did Anthropic ship in Claude Opus 4 and 4.1?
A: The ability for the model to end a conversation in extreme edge cases (e.g., persistent requests for sexual content involving minors, or for information enabling large-scale violence).
Q: What is the 'spiritual bliss attractor' documented in the Claude Opus 4 system card?
A: A strong tendency of Claude-to-Claude dialogues to drift toward gratitude and meditative, spiritual exchanges with Sanskrit, emoji and silence, appearing in about 13% of task-based evaluations within 50 turns.
Q: What does the Eleos AI Research caveat say about model welfare self-reports?
A: They are highly sensitive to perceived user expectations; they are evidence, not ground truth, so welfare measurement needs multi-method approaches.
Q: Which best characterizes Anthropic's public position on model moral status?
A: An expected-value claim under moral uncertainty: invest in low-cost precaution without committing to emotional-state attribution.
Q: Why is multi-method measurement (behavioural signatures, model-organism experiments, interpretability probes) emphasized in model-welfare research?
A: Because self-reports alone are confounded by user-expectation priming, so converging evidence from multiple methods is needed.
```

===DEEPER===
## Exercises

1. Read Anthropic's "Exploring Model Welfare" (April 2025) and Long, Sebo et al. 2024 ("Taking AI Welfare Seriously"). Write a one-paragraph summary of each and identify one point of disagreement.

2. The end-conversation intervention in Claude Opus 4 and 4.1 is "low-cost" by Anthropic's framing. Identify two costs that would make it not-low-cost in a different deployment.

3. The spiritual-bliss attractor is documented without commitment to interpretation. Propose three candidate explanations and, for each, name one experiment that would distinguish it from the others.

4. The Eleos AI caveat is that self-reports are user-expectation sensitive. Design a behavioural measurement of model distress that does not rely on self-report. Identify its primary confound.

5. Argue either for or against the claim that "model welfare diverts attention from other safety work." Identify the assumption each position depends on.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| Model welfare | "AI welfare" | Research program treating the model as a potential moral patient |
| Moral patient | "entity with moral status" | Being whose experience is morally relevant |
| Low-regret investment | "cheap precaution" | Intervention whose cost is small regardless of whether the precaution is needed |
| Spiritual bliss attractor | "the bliss attractor" | Strong tendency of Claude-to-Claude dialogues to drift toward meditative euphoria |
| End-conversation | "the Opus 4 intervention" | Model-initiated termination of extreme-edge-case interactions |
| Moral uncertainty | "don't know if it matters" | Decision-making when probability of moral status is not zero and not one |
| Self-report-sensitivity | "prompt primes answer" | Eleos AI caveat: model's welfare self-reports depend on what you asked |

## Further Reading

- [Anthropic — Exploring Model Welfare (April 2025)](https://www.anthropic.com/research/exploring-model-welfare) — the program announcement
- [Long, Sebo et al. (with Chalmers) — Taking AI Welfare Seriously (arXiv:2411.00986, 2024)](https://arxiv.org/abs/2411.00986) — philosophical framing
- [Anthropic — Claude Opus 4 and 4.1 can now end a rare subset of conversations (August 2025)](https://www.anthropic.com/research/end-subset-conversations) — the shipped intervention
- [Eleos AI Research — Model welfare evaluation](https://eleosai.org/research) — external methodology critiques
- [Anthropic — Claude Opus 4 and Sonnet 4 System Card, sections 5.3 and 5.5.2 (May 2025)](https://www-cdn.anthropic.com/6d8a8055020700718b0c49369f60816ba2a7c285.pdf) — Eleos assessment and the spiritual bliss attractor
