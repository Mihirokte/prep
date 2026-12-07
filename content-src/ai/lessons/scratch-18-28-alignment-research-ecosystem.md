---
id: scratch-18-28-alignment-research-ecosystem
chapter: ai-ethics-safety-alignment
title: Alignment Research Ecosystem: MATS, Redwood, Apollo, METR
minutes: 0
---
> Five organisations define the 2026 non-lab alignment research layer. MATS (ML Alignment & Theory Scholars): 707 researchers since late 2021, 260+ papers, 28,000+ citations, organizational h-index 65 (as of December 2026, [matsprogram.org](https://www.matsprogram.org/)); an independent 501(c)(3); alumni join leading AI labs and found new organizations (Apollo Research's founders met through MATS). Redwood Research: applied alignment lab led by CEO Buck Shlegeris; introduced AI Control ([AI Control: Safety Despite Subversion](#/study/ai/scratch-18-10-ai-control-subversion)); collaborates with UK AISI on control safety cases. Apollo Research: pre-deployment scheming evaluations for frontier labs; authored In-Context Scheming ([In-Context Scheming in Frontier Models](#/study/ai/scratch-18-08-in-context-scheming-frontier-models)) and Towards Safety Cases for AI Scheming. METR (Model Evaluation and Threat Research): task-based capability evaluations, autonomous-task time-horizon studies; "Common Elements of Frontier AI Safety Policies" compares lab frameworks. Eleos AI Research: model-welfare pre-deployment evaluations ([Anthropic's Model Welfare Program](#/study/ai/scratch-18-19-model-welfare-research)); conducted Claude Opus 4 welfare assessment.

**Prerequisites:** The Ethics, Safety & Alignment chapter · 01-27 (prior the Ethics, Safety & Alignment chapter lessons)

## Learning Objectives

- Identify the five organisations of the non-lab alignment research ecosystem and their core output.
- Describe MATS's scale (researchers, papers, h-index) and its role as a talent pipeline.
- Describe Redwood's AI Control agenda and its partnership with UK AISI.
- Describe METR's task-based evaluation methodology.

## The Problem

The frontier labs ([Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf)) produce safety evaluations internally and publish selected results. The ecosystem outside the labs is where the evaluations are validated, where novel failure modes are first discovered, and where talent is trained. Understanding the ecosystem helps interpret which research findings are trusted by whom.

## The Concept

### MATS (ML Alignment & Theory Scholars)

Started late 2021. Research fellowship; fellows spend 12 weeks in Berkeley or London with a senior mentor on a specific alignment, transparency or security problem, with an optional 6-12 month funded extension.

Scale (as of December 2026, [matsprogram.org](https://www.matsprogram.org/)):
- 707 researchers since inception.
- 260+ research papers.
- 28,000+ collective citations.
- Organizational h-index 65.
- Run by MATS Research, an independent 501(c)(3) charity.

Career outcomes: alumni join leading AI labs and found new organizations. Apollo Research CEO Marius Hobbhahn says Apollo "almost certainly would not have happened without MATS".

### Redwood Research

Applied alignment lab. CEO Buck Shlegeris. Introduced the AI Control agenda ([AI Control: Safety Despite Subversion](#/study/ai/scratch-18-10-ai-control-subversion)). Collaborates with UK AISI on control safety cases ("A sketch of an AI control safety case", Korbak, Clymer, Hilton, Shlegeris, Irving, 2025).

Canonical papers: Greenblatt, Shlegeris et al., "AI Control" (arXiv:2312.06942, ICML 2024); Alignment Faking (Greenblatt, Denison, Wright et al., arXiv:2412.14093, joint with Anthropic).

Style: specific threat models, worst-case adversaries, concrete protocols that can be stress-tested.

### Apollo Research

Pre-deployment scheming evaluations for frontier labs. Authored In-Context Scheming ([In-Context Scheming in Frontier Models](#/study/ai/scratch-18-08-in-context-scheming-frontier-models), arXiv:2412.04984). Partner on the September 2025 OpenAI anti-scheming collaboration ("Stress Testing Deliberative Alignment for Anti-Scheming Training", arXiv:2509.15541). Lead author of "Towards evaluations-based safety cases for AI scheming" (Balesni et al., arXiv:2411.03336, 2024).

Style: agentic-setting evaluations where deception can emerge; the In-Context Scheming paper decomposes scheming into three capabilities (goal-directedness, situational awareness, scheming reasoning).

### METR (Model Evaluation and Threat Research)

Task-based capability evaluations. Autonomous-task completion time-horizon studies. "Common Elements of Frontier AI Safety Policies" (first August 2024; latest update December 2025) compares lab frameworks.

Co-author (Joshua Clymer, then at METR) on the AI scheming safety-case sketch with Apollo.

Style: long-horizon task evaluations, empirical capability measurement, framework synthesis.

### Eleos AI Research

Model-welfare pre-deployment evaluations. Conducted the Claude Opus 4 welfare assessment documented in section 5.3 of the system card. Provides the external methodology check for [Anthropic's Model Welfare Program](#/study/ai/scratch-18-19-model-welfare-research)'s welfare-relevant claims.

### The flow

MATS trains researchers. Graduates go to Anthropic, DeepMind, OpenAI (lab safety teams) or to Redwood, Apollo, METR, Eleos (external evaluation). External evaluators partner with labs and with UK AISI / CAISI. Publications feed the ecosystem back to MATS for the next cohort.

### Why this layer matters

Single-source evaluations are unreliable: labs evaluating their own models have a structural conflict of interest. External evaluators can raise and validate failure modes the lab may underreport. The 2024 Sleeper Agents paper ([Sleeper Agents: Persistent Deception](#/study/ai/scratch-18-07-sleeper-agents-persistent-deception)) was Anthropic + Redwood; Alignment Faking was Anthropic + Redwood; In-Context Scheming was Apollo; Anti-Scheming was Apollo + OpenAI. The multi-org structure is the quality control.

### Where this fits in the Ethics, Safety & Alignment chapter

Lessons 7-11 reference Redwood and Apollo work; Lesson 18 references METR's framework comparison; Lesson 19 references Eleos. Lesson 28 is the explicit organisational map for the ecosystem the rest of the Phase relies on.

## Use It

No code. Read METR's "Common Elements of Frontier AI Safety Policies" as an example of how external synthesis adds value to lab-internal policy work.

## Ship It

This lesson produces `outputs/skill-ecosystem-map.md`. Given an alignment claim or evaluation, it identifies the organisation, the publication venue, and the methodological style, and cross-checks against known-counterpart organisations.

Source: [AI Engineering from Scratch, phase 18, 28-alignment-research-ecosystem](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/28-alignment-research-ecosystem), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What does MATS do, and what is its rough scale?
A: ML Alignment & Theory Scholars: a research fellowship with 707 researchers since late 2021 and 260+ papers (as of December 2026), whose alumni join AI labs and found safety organizations.
Q: Which agenda did Redwood Research introduce?
A: AI Control (Lesson 10): safety despite subversion via U / T / H protocols.
Q: Which organisation authored the In-Context Scheming paper and the 'Towards Safety Cases for AI Scheming' framework?
A: Apollo Research.
Q: What is METR's distinctive methodological style in the alignment ecosystem?
A: Task-based capability evaluations, autonomous-task time-horizon studies, and framework synthesis (e.g., 'Common Elements of Frontier AI Safety Policies').
Q: Why does multi-organisation co-authorship matter for safety claims?
A: Labs evaluating their own models have a structural conflict of interest; external evaluators (Redwood, Apollo, METR, Eleos, UK AISI) can raise and validate failure modes the lab might underreport.
Q: What is Eleos AI Research's primary contribution to the ecosystem?
A: Pre-deployment model-welfare evaluations (Lesson 19), including the external welfare assessment in Claude Opus 4's system card.
```

===DEEPER===
## Exercises

1. Pick one paper from Lessons 7-15 and identify the organisations involved. Cross-check the authors against MATS alumni and current ecosystem affiliations.

2. Read METR's "Common Elements of Frontier AI Safety Policies." Identify the three cross-lab convergences they emphasize and the two largest divergences.

3. MATS alumni mostly go on to safety and security work. Argue whether this selection pressure is adaptive (trains the field) or biased (filters out heterodox positions).

4. Redwood and Apollo both do control/scheming work but with different styles. Pick a failure mode and describe how each would investigate it.

5. Eleos AI is the only pure model-welfare organisation. Design a hypothetical second organisation focused on a different welfare-adjacent question (cognitive liberty, robotic embodiment, etc.) and articulate its methodology.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| MATS | "the mentorship program" | ML Alignment & Theory Scholars; 707 researchers since late 2021 (as of Dec 2026) |
| Redwood Research | "the control lab" | Applied alignment; AI Control authors; UK AISI partner |
| Apollo Research | "the scheming evals" | Pre-deployment scheming evaluations for frontier labs |
| METR | "the task-horizon evals" | Task-based capability evaluations; framework synthesis |
| Eleos AI | "the welfare lab" | Model-welfare pre-deployment evaluations |
| Talent pipeline | "MATS -> labs" | MATS graduates flow to Anthropic, DM, OpenAI, Redwood, Apollo, METR |
| External evaluation | "non-lab check" | Evaluation not done by the model's producer; adds credibility |

## Further Reading

- [MATS (ML Alignment & Theory Scholars)](https://www.matsprogram.org/) — the mentorship program
- [Redwood Research](https://www.redwoodresearch.org/) — AI Control papers
- [Apollo Research](https://www.apolloresearch.ai/) — scheming evaluations
- [METR — Common Elements of Frontier AI Safety Policies (December 2025 update)](https://metr.org/blog/2025-12-09-common-elements-of-frontier-ai-safety-policies/) — framework comparison
- [Eleos AI Research](https://eleosai.org/research) — model welfare methodology
