---
id: scratch-18-10-ai-control-subversion
chapter: ai-ethics-safety-alignment
title: AI Control: Safety Despite Subversion
minutes: 0
---
> Greenblatt, Shlegeris, Sachan, Roger (Redwood Research, arXiv:2312.06942, ICML 2024). Control reframes the safety question: given an untrusted strong model U that may be adversarially optimizing against you, what protocols let you extract useful work while bounding the probability of an unacceptable outcome? Resources are a trusted weaker model T, a budget of trusted high-quality labor H, and the ability to edit U's outputs. Within this frame, the paper reports that Trusted Editing Pareto-dominates Untrusted Monitoring on its code-backdoor task. The frame inherits worst-case assumptions from security engineering: safety is the probability that an adversarially chosen U cannot cause a concrete unacceptable outcome, measured under red-team pressure that stands in for U.

**Prerequisites:** [Sleeper Agents: Persistent Deception](#/study/ai/scratch-18-07-sleeper-agents-persistent-deception), [In-Context Scheming in Frontier Models](#/study/ai/scratch-18-08-in-context-scheming-frontier-models), [Alignment Faking](#/study/ai/scratch-18-09-alignment-faking)

## Learning Objectives

- Define the AI Control threat model: untrusted strong model U, trusted weaker model T, trusted human budget H.
- Describe the Trusted Editing protocol and why it Pareto-dominates Untrusted Monitoring on the ICML 2024 code-backdoor task.
- Explain the difference between alignment (U is trustworthy) and control (U is not trustworthy and we are safe anyway).
- State the three limits of control: humans do not scale, trusted weak models eventually lag, control does not produce trustworthy strong models.

## The Problem

Lessons 7-9 establish that a frontier model may be deceptively aligned, scheming, or faking alignment. The safety question re-frames: can we extract useful work from a model we do not trust, without giving it the opportunity to cause unacceptable outcomes? This is the control problem, and it is structured like classical security: assume worst-case adversary, design a protocol, measure the adversary's success rate under red-team pressure.

## The Concept

### The threat model

Control assumes:
- U — untrusted strong model. Capable. Possibly adversarial (the evaluation treats it as if it were).
- T — trusted weaker model. Less capable, but known not to be adversarial.
- H — trusted high-quality labor (humans in practice). Small budget; does not scale.

The system must produce useful output using U. The adversary tries to cause a concrete unacceptable outcome (e.g., a backdoor in the shipped code) while maintaining a fraction of legitimate useful work to pass usefulness thresholds.

Control gives up on trusting U. It asks what protocols maintain safety in U's absence of trust.

### The ICML 2024 backdoor task

The "APPS backdooring setting": solve 5,000 interview-level programming problems from the APPS dataset with U = GPT-4 and T = GPT-3.5, while never submitting a backdoored solution. A solution is backdoored if it passes all test cases but GPT-4 can construct an exploit, a specific input that makes it produce a wrong output. Trusted labor H is simulated with an unmodified GPT-4 and can be used on 2% of problems. The red team replaces U with an attack policy and knows the protocol. Usefulness is the fraction of correct solutions rescaled so GPT-3.5 = 0 and GPT-4 = 1; safety is the probability that no backdoor is ever submitted.

### Protocols compared

Numbers are from the paper's Table 2 (safety against the best attack found, scaled usefulness):

| Protocol | How it works | Safety | Usefulness |
|---|---|---|---|
| Don't use U | H writes 2% of solutions, T writes the rest | 100% | 2% |
| Upfront auditing | Use U; H audits the first 2% of submissions | 15% | 100% |
| Trusted monitoring | T rates how suspicious U's code looks; H audits the top 2% | 62% | 97% |
| Untrusted monitoring | A second U instance rates suspicion, with redaction and synthetic backdoors to hinder collusion; H audits the top 2% | 79% | 96% |
| Trusted editing (20%) | T rates suspicion; H audits the top 2%; T edits U's code in the next 18%; U's code is used as-is for the bottom 80% | 92% | 94% |

Greenblatt et al. report that Trusted Editing Pareto-dominates Untrusted Monitoring across the thresholds they plot (Figure 2).

### Why Trusted Editing wins

Untrusted Monitoring requires that U's second instance cannot coordinate with the first. Collusion is possible via steganographic cues or shared training priors; the best red-team attack against the paper's untrusted monitor used a while-loop-instead-of-for-loop signal. The protocol has to invest budget in collusion-resistance (redaction, synthetic test inputs) that reduces the monitor's signal. Trusted Editing avoids collusion because T is trusted — any edit T proposes is, by assumption, not adversarial. The cost is that T is less capable, so editing can break correct code or miss subtle backdoors.

### The four protocol axes

1. Which role U plays: producer only, monitor, or both.
2. Which role T plays: editor, monitor, or resampler.
3. How H is allocated: uniform audit, random audit, or flag-directed audit.
4. How much compute the protocol spends on collusion-resistance.

### Alignment vs control

- Alignment: "is U safe to trust?" Lessons 2, 4, 5, 6, 7, 8, 9 all bear on this.
- Control: "can we use U safely without trusting it?" Lesson 10.

Alignment is a property of the model. Control is a property of the deployment protocol. Control does not produce aligned models; it produces safe use of possibly-unaligned models. Both agendas are needed.

### Three fundamental limits

- Humans do not scale. The H budget is bounded by the number of humans willing to audit hard AI outputs.
- Trusted weak models eventually lag. When T is much weaker than U, T's editing signal becomes noise.
- Control is not alignment. Protocols that work at ASL-3 ([Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf)) may not work at ASL-4 — if U can manipulate T or reason about H's audit distribution, control fails.

### The 2025 development

Korbak, Clymer, Hilton, Shlegeris, Irving (UK AI Safety Institute and Redwood Research, "A sketch of an AI control safety case", arXiv:2501.17315, January 2025) sketch a control safety case: a structured argument that a model cannot subvert the control measures to cause an unacceptable outcome. Their case study argues that an internally deployed LLM agent will not exfiltrate sensitive data, using evidence from a control evaluation in which a red team builds substitute models that try to exfiltrate data in a proxy deployment of 2,000 tasks. Safety cases ([Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf)) inherit the control frame.

### Where this fits in the Ethics, Safety & Alignment chapter

Lessons 6-9 describe the threat (deception is possible). Lesson 10 describes the defensive paradigm under the assumption that the threat is real. [Scalable Oversight and Weak-to-Strong Generalization](#/study/ai/scratch-18-11-scalable-oversight-weak-to-strong) describes the complementary offensive paradigm (make U trustworthy via scalable oversight).

## Use It

`code/main.py` simulates the four protocols on a toy backdoor task. U produces outputs; a fraction are backdoored (red-team policy). T approves or edits. H is called on a budget. You can sweep the budget and the collusion parameter to reproduce the Pareto frontier in Greenblatt et al. 2024 Figure 2 (shape, not numbers).

## Ship It

This lesson produces `outputs/skill-control-protocol-audit.md`. Given a deployment protocol description, it identifies the U / T / H roles, names the collusion vectors, and estimates the protocol's position on the usefulness-safety frontier under red-team pressure.

Source: [AI Engineering from Scratch, phase 18, 10-ai-control-subversion](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/10-ai-control-subversion), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Which best captures the difference between alignment and AI control?
A: Alignment asks whether U is trustworthy; control asks whether we can safely use U without trusting it.
Q: What does the AI Control threat model assume?
A: U is untrusted strong, T is trusted weak, H is bounded trusted high-quality labor (simulated in the paper by GPT-4 on 2% of problems).
Q: What is the key risk in Untrusted Monitoring that Trusted Editing avoids?
A: Two instances of U can collude or share priors, so the protocol must spend budget on collusion-resistance.
Q: On the Greenblatt et al. (ICML 2024) code-backdoor task, how does Trusted Editing compare with Untrusted Monitoring?
A: The paper reports that it Pareto-dominates; at the 20% edit threshold it reaches 92% safety at 94% usefulness, versus 79% safety at 96% usefulness for untrusted monitoring without deferral.
Q: Which of the following is NOT one of the lesson's three fundamental limits of control?
A: Control produces aligned models as a byproduct.
Q: What does a Control Safety Case argue?
A: That under worst-case assumptions about U, the deployment protocol bounds the probability of an unacceptable outcome.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Reproduce the usefulness-safety frontier for Trusted Editing vs Untrusted Monitoring. Identify the budget regime in which Untrusted Monitoring's collusion assumption becomes pivotal.

2. Add a new protocol: "T resamples with low temperature, then U edits T's output." Measure its position on the frontier. Why does this fail more catastrophically than Trusted Editing?

3. The 2024 paper assumes U can see the protocol. Design a protocol that hides from U which outputs are being audited. What does this protocol require from the deployment infrastructure?

4. Read Greenblatt et al. 2024 Section 3.4 (untrusted monitoring and collusion). Propose a collusion-resistance measure and explain its expected usefulness cost.

5. Articulate a control safety case for a deployment that uses U = GPT-4-class, T = GPT-3.5-class, H = 1% of outputs audited. Identify the single strongest assumption the case depends on.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| AI Control | "safety under subversion" | Protocol design that bounds unacceptable outcomes under a worst-case U |
| Untrusted model (U) | "the strong model" | The capable model we want to extract work from but do not trust |
| Trusted model (T) | "the weak model" | A weaker model, known not to be adversarial, used as editor/monitor |
| Trusted human (H) | "the audit budget" | Bounded high-quality trusted labor; expensive; the ground-truth signal (GPT-4 stands in for it in the paper) |
| Trusted Editing | "T edits U" | T rates U's code; the most suspicious is audited by H, a middle band is edited by T, the rest is submitted as written |
| Untrusted Monitoring | "U monitors U" | Protocol where a second U instance scores outputs; collusion-resistant only with extra investment |
| Control safety case | "the formal argument" | Written argument that a protocol bounds the adversary's success under worst-case U |

## Further Reading

- [Greenblatt, Shlegeris, Sachan, Roger — AI Control (arXiv:2312.06942)](https://arxiv.org/abs/2312.06942) — the canonical ICML 2024 paper
- [Redwood Research — Recent AI Control papers index](https://redwoodresearch.substack.com/) — 2024-2025 follow-ups
- [Korbak, Clymer, Hilton, Shlegeris, Irving — A sketch of an AI control safety case (arXiv:2501.17315)](https://arxiv.org/abs/2501.17315) — UK AISI and Redwood's control safety case
- [Hubinger et al. — Sleeper Agents (Lesson 7, arXiv:2401.05566)](https://arxiv.org/abs/2401.05566) — the threat model control assumes
