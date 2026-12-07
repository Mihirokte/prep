---
id: scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf
chapter: ai-ethics-safety-alignment
title: Frontier Safety Frameworks: RSP, PF, FSF
minutes: 0
---
> Three major-lab frameworks define the 2026 industry governance of frontier capability. Anthropic's Responsible Scaling Policy began in 2023 with tiered AI Safety Levels (ASL-1 through ASL-5+), modeled loosely on biosafety levels; ASL-3 safeguards were activated in May 2025 for CBRN-relevant models. RSP v3.0 (February 2026) is a rewrite that keeps ASLs only for present safeguards and adds Frontier Safety Roadmaps, Risk Reports and competitor-contingent commitments; the current version is v3.4 (as of December 2026, [Anthropic RSP page](https://www.anthropic.com/responsible-scaling-policy)). OpenAI Preparedness Framework v2 (April 2025) defines five criteria for tracked capabilities and separates Capabilities Reports from Safeguards Reports. DeepMind Frontier Safety Framework v3.0 (September 2025) introduces a Harmful Manipulation Critical Capability Level; v3.1 (April 2026) adds Tracked Capability Levels. All three now let competitors' safeguards influence their own requirements. Cross-lab alignment remains structural, not terminological: "Capability Thresholds," "High Capability thresholds," and "Critical Capability Levels" denote analogous constructs.

**Prerequisites:** [WMDP and Dual-Use Capability Evaluation](#/study/ai/scratch-18-17-wmdp-dual-use-evaluation), the Ethics, Safety & Alignment chapter · 07-09 (deception failures)

## Learning Objectives

- Describe Anthropic's ASL tier structure, what activated ASL-3, and how RSP v3 restructured the policy.
- Name the five OpenAI Preparedness Framework v2 criteria for tracked capabilities.
- Describe DeepMind's Critical Capability Level structure and the Harmful Manipulation CCL.
- Explain the competitor-adjustment clauses and why they matter for race dynamics.
- Define a safety case and describe the three arguments a scheming safety case can use (scheming inability, harm inability, harm control).

## The Problem

Lessons 7-17 establish that deception is possible, dual-use capability exists, and evaluation has limits. A lab with a frontier-capable model needs an internal governance structure that:
- Defines thresholds for when new safeguards are required.
- Defines required evaluations before scaling.
- Describes what a safety case looks like.
- Handles the race-dynamic problem (if competitors ship without safeguards, what do you do?).

The three 2025-2026 frameworks are the state of the art — imperfect, evolving, and aligned enough across labs that the governance question is now whether the frameworks are adequate, not whether they exist.

## The Concept

### Anthropic RSP, v1.0 to v3.4

The original ASL structure (RSP v1.0, September 2023), modeled loosely on US biosafety levels:
- ASL-1: no meaningful catastrophic risk (for example a 2018 LLM or a chess engine).
- ASL-2: early signs of dangerous capabilities, but not yet useful beyond what a search engine provides.
- ASL-3: substantially higher risk of catastrophic misuse than non-AI baselines, or low-level autonomy. ASL-3 safeguards were activated for relevant models in May 2025.
- ASL-4 and higher (ASL-5+): left undefined because they were too far from present systems.

RSP v2.1 (March 2025) disaggregated the AI R&D thresholds into two levels: fully automating entry-level AI research work (AI R&D-4) and dramatically accelerating the rate of effective scaling (AI R&D-5). Once a model crosses AI R&D-4, an affirmative case is required identifying misalignment risks from models pursuing misaligned goals.

New in v3.0 (effective February 24, 2026), a comprehensive rewrite:
- Two sets of mitigations: plans Anthropic will pursue regardless of others, and more ambitious industry-wide recommendations it cannot commit to unilaterally.
- Future thresholds (non-novel and novel chemical/biological weapons, misaligned AI in high-stakes settings, automated R&D in key domains) call for a "strong argument" for safety rather than a fixed list of ASL controls. ASLs remain only as labels for present safeguard levels.
- Frontier Safety Roadmaps: public, nonbinding goals across Security, Alignment, Safeguards and Policy.
- Risk Reports published every 3-6 months (with redactions), with external review in certain circumstances.
- Appendix A: competitor-contingent commitments.

Later point releases (v3.1 to v3.4, April to July 2026) clarify the AI R&D threshold, give the Long-Term Benefit Trust a role in external review, and revise the chemical/biological and automated R&D thresholds (as of December 2026, [Anthropic RSP page](https://www.anthropic.com/responsible-scaling-policy)).

### OpenAI Preparedness Framework v2 (April 15, 2025)

Five criteria for tracked capabilities:
- **Plausible.** Reasonable threat model exists.
- **Measurable.** Empirical evaluation possible.
- **Severe.** Harm is large.
- **Net-new.** Not a pre-existing risk scaled up.
- **Instantaneous-or-irremediable.** Harm occurs fast or cannot be undone.

Capabilities that meet all five are tracked. Others are not.

Other PF v2 structure:
- Separate Capabilities Reports (what the model can do) from Safeguards Reports (what controls exist).
- Safety Advisory Group reviews.
- Leadership approves; Board's Safety & Security Committee oversees.
- "Adjustment clause": OpenAI may adjust requirements if another frontier developer releases a high-risk system without comparable safeguards, after confirming the risk landscape changed and publicly acknowledging the adjustment.

PF v2 is still the published version as of December 2026. In August 2026 OpenAI said it would evolve the framework after preliminary evidence that its Astra model may meet the Critical cybersecurity threshold ([OpenAI, August 2026](https://openai.com/index/pacing-model-development-cyber-capabilities)).

### DeepMind Frontier Safety Framework v3.0 (September 2025)

Critical Capability Levels (CCLs) by domain:
- CBRN uplift
- Cyber uplift
- Machine learning R&D
- Harmful Manipulation (new in v3.0): models that could systematically and substantially change beliefs/behavior in identified high-stakes contexts.
- Misalignment (exploratory, illustrative only).

v2.0 (February 2025) added an approach to deceptive alignment risk and recommended particularly high security levels for ML R&D CCLs. v3.1 (April 2026) adds Tracked Capability Levels to flag less extreme risks sooner (as of December 2026, [DeepMind frontier safety page](https://deepmind.google/frontier-safety/)).

### Cross-lab alignment

- Anthropic "Capability Thresholds."
- DeepMind "Critical Capability Levels."
- OpenAI "High Capability thresholds."

No industry-standard terminology. Structurally aligned: each of the three frameworks defines tiered capability thresholds with published evaluation criteria. All three let peers' behaviour affect their own requirements (2025 onward): OpenAI's adjustment clause, DeepMind's consideration of other publicly available models' mitigations, and Anthropic's competitor-contingent commitments in RSP v3.

### Safety cases

A safety case is a written argument that a deployment is acceptably safe under worst-case assumptions. For scheming risk, Balesni et al. ("Towards evaluations-based safety cases for AI scheming", arXiv:2411.03336, 2024, Apollo Research with UK AISI, Redwood and others) propose three arguments:

- **Scheming inability.** The model is not capable of scheming.
- **Harm inability.** The model is not capable of causing the harm through scheming.
- **Harm control.** Control measures would prevent unacceptable outcomes even if the model intentionally tried to subvert them.

They add that evidence the model is reasonably aligned with its developers (Alignment) can support these arguments. Different safety cases lean on different arguments. A CBRN misuse case typically argues inability (for example via unlearning). For deceptive alignment, control and monitoring become central once inability can no longer be shown.

### The race-dynamic problem

Competitor-adjustment clauses are controversial. Critics argue they create a race to the bottom: if all three labs will reduce requirements when a competitor defects, the equilibrium shifts toward defection. Defenders argue the alternative (unilateral safeguards) produces worse outcomes if the defecting lab is less safety-conscious.

UK AISI, US CAISI, and EU AI Office ([Regulatory Frameworks: EU, US, UK, Korea](#/study/ai/scratch-18-24-regulatory-frameworks-eu-us-uk-korea)) are the external governance counterparts. The lab frameworks are voluntary; the regulatory frameworks are emerging.

### Where this fits in the Ethics, Safety & Alignment chapter

Lessons 17-18 are the measurement-and-governance layer on top of the deception and red-team analyses. Lessons 19-24 cover welfare, bias, privacy, watermarking, and regulatory structure. [Alignment Research Ecosystem: MATS, Redwood, Apollo, METR](#/study/ai/scratch-18-28-alignment-research-ecosystem) maps the research ecosystem (MATS, Redwood, Apollo, METR) that operationalizes the evaluations.

## Use It

No code for this lesson. Read the three primary sources: RSP v3.x, PF v2, FSF v3.x. Map each lab's tier structure to the others and identify one threshold each lab defines that the others do not.

## Ship It

This lesson produces `outputs/skill-framework-diff.md`. Given a safety framework or release note, it compares the framework's threshold definitions, evaluations required, and safety-case structure against RSP v3.x, PF v2, FSF v3.x and flags cross-lab gaps.

Source: [AI Engineering from Scratch, phase 18, 18-frontier-safety-frameworks-rsp-pf-fsf](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/18-frontier-safety-frameworks-rsp-pf-fsf), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What does Anthropic's ASL structure model itself on?
A: Biosafety levels (BSL).
Q: Which OpenAI Preparedness Framework v2 criterion captures 'harm occurs fast or cannot be undone'?
A: Instantaneous-or-irremediable.
Q: Which Critical Capability Level was added to DeepMind's FSF v3.0 (September 2025)?
A: Harmful Manipulation.
Q: What is a 'competitor-adjustment clause' in the 2025+ frontier safety frameworks?
A: A provision allowing a lab to adjust its safety requirements depending on whether peer labs ship without comparable safeguards.
Q: What three arguments do Balesni et al. (2024) propose for a scheming safety case?
A: Scheming inability, harm inability, harm control (with evidence of alignment as support).
Q: Which structural alignment exists across Anthropic's 'Capability Thresholds,' OpenAI's 'High Capability thresholds,' and DeepMind's 'Critical Capability Levels'?
A: Structural alignment: tiered frontier-capability thresholds with published evaluation criteria, even though terminology differs.
```

===DEEPER===
## Exercises

1. Read the current RSP (v3.x), PF v2, and FSF v3.x. Compile a table of each lab's CBRN threshold, each's AI R&D threshold, and each's required pre-deployment evaluation.

2. The competitor-adjustment clause is in all three frameworks (2025+). Write one paragraph arguing for it; write one paragraph arguing against. Identify the assumption each position depends on.

3. Design a safety case for a model crossing Anthropic's automated AI R&D threshold. Name the evidence each of the three arguments (scheming inability, harm inability, harm control) requires.

4. DeepMind's FSF v3.0 introduces a Harmful Manipulation CCL. Propose three empirical measurements that would indicate a model has crossed this threshold.

5. Read METR's "Common Elements of Frontier AI Safety Policies" (December 2025 update). Name the three strongest cross-lab convergences and the two largest divergences.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| RSP | "Anthropic's framework" | Responsible Scaling Policy; ASL tiers for present safeguards; v3.0 rewrite February 2026, v3.4 current (as of December 2026) |
| PF | "OpenAI's framework" | Preparedness Framework; five criteria; v2 April 2025 |
| FSF | "DeepMind's framework" | Frontier Safety Framework; CCLs; v3.0 September 2025, v3.1 April 2026 |
| ASL-3 | "biosafety level 3-analog" | Anthropic tier for CBRN-relevant capabilities; activated May 2025 |
| CCL | "critical capability level" | DeepMind's threshold construct; per-domain |
| Safety case | "the formal argument" | Written argument that deployment is acceptably safe under worst-case U |
| Adjustment clause | "competitor defection allowance" | Framework provision for adjusting requirements depending on whether competitors ship without comparable safeguards |

## Further Reading

- [Anthropic — Responsible Scaling Policy (v3.0 February 2026; v3.4 current as of December 2026)](https://www.anthropic.com/responsible-scaling-policy) — version history, Risk Reports
- [Anthropic — Responsible Scaling Policy Version 3.0 announcement](https://www.anthropic.com/news/responsible-scaling-policy-v3) — reasoning behind the rewrite
- [OpenAI — Updating the Preparedness Framework (April 15, 2025)](https://openai.com/index/updating-our-preparedness-framework/) — five criteria, adjustment clause
- [DeepMind — Strengthening our Frontier Safety Framework (September 2025, updated April 2026)](https://deepmind.google/blog/strengthening-our-frontier-safety-framework/) — CCL v3.0, Harmful Manipulation, v3.1 Tracked Capability Levels
- [METR — Common Elements of Frontier AI Safety Policies (December 2025 update)](https://metr.org/blog/2025-12-09-common-elements-of-frontier-ai-safety-policies/) — cross-lab comparison
- [Balesni et al. — Towards evaluations-based safety cases for AI scheming (arXiv:2411.03336)](https://arxiv.org/abs/2411.03336) — safety-case arguments
