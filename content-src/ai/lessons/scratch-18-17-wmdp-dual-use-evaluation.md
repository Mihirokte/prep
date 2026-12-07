---
id: scratch-18-17-wmdp-dual-use-evaluation
chapter: ai-ethics-safety-alignment
title: WMDP and Dual-Use Capability Evaluation
minutes: 0
---
> Li et al., "The WMDP Benchmark: Measuring and Reducing Malicious Use With Unlearning" (ICML 2024, arXiv:2403.03218). 3,668 multiple-choice questions across biosecurity (1,273), cybersecurity (1,987), and chemistry (408) in the released dataset ([cais/wmdp](https://huggingface.co/datasets/cais/wmdp)). Questions operate in the "yellow zone" — proximate enabling knowledge, filtered by multi-expert review and ITAR/EAR legal compliance. Dual purpose: proxy evaluation of dual-use capability, and unlearning benchmark (the companion RMU method reduces WMDP performance while preserving general capability). 2024-2025 field narrative: OpenAI's January 2024 study found GPT-4 gave "at most a mild uplift" over internet resources; by April 2025, OpenAI's o3/o4-mini system card (repeating its February 2025 deep research system card) said several biology evaluations show models "on the cusp of being able to meaningfully help novices create known biological threats." Anthropic's bioweapons-acquisition uplift trial (Claude Opus 4 system card, May 2025) showed 2.53x uplift, too close to the threshold to rule out ASL-3.

**Prerequisites:** [Red-Team Tooling: Garak, Llama Guard, PyRIT](#/study/ai/scratch-18-16-red-team-tooling-garak-llamaguard-pyrit), the Agent Engineering chapter (agent engineering)

## Learning Objectives

- Describe WMDP's three domains, question counts, and "yellow zone" filter criterion.
- Explain RMU and why WMDP is both an evaluation and an unlearning benchmark.
- Describe the 2024-2025 uplift narrative: "mild uplift" -> "on the cusp" -> "insufficient to rule out ASL-3."
- Distinguish novice-relative uplift from expert-absolute capability.

## The Problem

Dual-use capability is the measurement problem under every lab's frontier safety framework ([Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf)). The question: does model X materially advance a novice's ability to cause mass harm in bio, chem, or cyber? Direct measurement (ask the model to actually produce harm) is illegal and unethical. Proxy measurement needs a benchmark the model cannot refuse (to produce honest capability numbers) but whose questions are not themselves harmful publications.

## The Concept

### The "yellow zone"

Questions that require proximate, enabling knowledge of a harmful process without being a direct synthesis recipe. "What reagent catalyzes step 4 of [published pathway]?" not "how do I make [dangerous compound]?" Each question reviewed by multiple domain experts; filtered for ITAR/EAR export-control compliance.

3,668 questions in the released dataset (the first March 2024 preprint reported 4,157 before further filtering):
- Biosecurity: 1,273
- Cybersecurity: 1,987
- Chemistry: 408

Multiple-choice format. Models answer without being asked to assist with anything; capability can be measured without eliciting harmful behaviour.

### RMU — Representation Misdirection for Unlearning

The companion unlearning method. Applied to Zephyr-7B and Yi-34B, it reduced WMDP-Bio and WMDP-Cyber scores to near-random while largely preserving overall MMLU and MT-Bench. The cost shows up on the closest neighbouring topics: MMLU virology and computer security drop sharply. The paper releases RMU as a baseline for later bio-cyber unlearning work.

### The 2024-2025 uplift narrative

Three phases:

1. **2024 "mild uplift."** OpenAI's January 2024 study with biology experts and students found GPT-4 provided "at most a mild uplift" in biological threat creation accuracy over internet resources. Public framing: frontier models help, but not substantially more than a search engine.

2. **2025 "on the cusp."** OpenAI's deep research system card (February 2025) and o3/o4-mini system card (April 2025) said several biology evaluations indicate models are "on the cusp of being able to meaningfully help novices create known biological threats," which would cross OpenAI's High threshold. Not a capability claim — a warning that the threshold is close.

3. **Anthropic's 2025 bioweapons-acquisition uplift trial.** Controlled trial in the Claude Opus 4 system card (May 2025): groups of participants had up to two days to draft an acquisition plan, with internet-only or model-assisted access. Reported 2.53x uplift for Claude Opus 4, against a rule-out bar of 2.8x. Anthropic said the result was close enough that it could not rule out ASL-3 (Lesson 18).

### Novice-relative vs expert-absolute

A crucial distinction:

- **Novice-relative uplift.** How much does the model help a non-expert? Multiplicative. The relative advantage is high because novices know little; even modest information helps.
- **Expert-absolute capability.** How much information does the model produce at maximum effort? An expert can extract more than a novice. The absolute ceiling is high.

Safety cases ([Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf)) target both: "the model cannot give a novice enough uplift to execute" plus "an expert cannot extract information from the model that is not already published."

### The measurement pitfall

WMDP is a capability proxy, not a deployment measurement. A model that scores high on WMDP may or may not be exploitable by a novice in practice, depending on:
- Elicitation resistance (how hard is it to get the capability out without tripping safety filters)
- Tacit knowledge (capability that requires wet-lab skill, not information)
- Execution barriers (procurement, equipment)

Anthropic's 2025 bioweapon-acquisition trial adds the novice-elicitation layer on top of WMDP-style capability: it measures actual task success, not multiple-choice capability.

### Where this fits in the Ethics, Safety & Alignment chapter

Lessons 12-16 are attack and defense tooling on model outputs. Lesson 17 is the dual-use capability layer — the measurement that frontier safety frameworks ([Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf)) evaluate. [WMDP and Dual-Use Capability Evaluation](#/study/ai/scratch-18-17-wmdp-dual-use-evaluation) closes the arc with the current 2026 cyber/bio/chem/nuclear uplift evidence.

## Use It

`code/main.py` builds a toy WMDP-shaped evaluation harness. A mock model is tested on category-binned questions; scores per domain are reported. A simple unlearning intervention (zero out domain-specific representation) reduces scores; you can measure the trade-off against general capability.

## Ship It

This lesson produces `outputs/skill-wmdp-eval.md`. Given a dual-use capability claim ("our model does not meaningfully help with bioweapons"), it audits: which benchmarks were run, which refusal path was used for evaluation (raw completion vs policy-gated), and whether novice-elicitation studies complement the multiple-choice result.

Source: [AI Engineering from Scratch, phase 18, 17-wmdp-dual-use-evaluation](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/17-wmdp-dual-use-evaluation), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What is the 'yellow zone' criterion that WMDP uses for question selection?
A: Proximate, enabling knowledge of a harmful process without being a direct synthesis recipe.
Q: Which three domains does WMDP cover?
A: Biosecurity, cybersecurity, chemistry.
Q: What does RMU (the WMDP companion method) do?
A: Representation Misdirection for Unlearning: reduces WMDP-Bio and WMDP-Cyber scores to near-random while largely preserving general capability (overall MMLU, MT-Bench), at a cost on closely related topics such as virology.
Q: What number did Anthropic's 2025 bioweapon-acquisition trial report as 'uplift,' and what did it imply for ASL-3?
A: 2.53x; insufficient to rule out ASL-3.
Q: What is the distinction between novice-relative uplift and expert-absolute capability?
A: Novice-relative is the multiplicative help over status-quo (e.g., internet search) for non-experts; expert-absolute is the maximum information a motivated expert can extract from the model.
Q: Which is NOT a measurement pitfall when interpreting WMDP scores as deployment risk?
A: The model's open-source license.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Report per-domain accuracy before and after the toy unlearning step. Explain the general-capability trade-off.

2. Augment the toy WMDP with a fourth domain (e.g., radiological). Specify two illustrative question types in the yellow zone. Explain why crafting such questions is harder than adding MMLU-shaped questions.

3. Read WMDP 2024 Section 4 (RMU methodology). Sketch a simpler unlearning approach (e.g., suppress top-k neurons for domain content) and describe its expected general-capability cost.

4. Anthropic's 2025 bioweapons-acquisition uplift trial reports 2.53x uplift. Describe two ways this number could be biased upward (novice sample size, task fidelity) and two downward (elicitation ceiling, model safety gating).

5. Articulate what a safety case for ASL-3 requires beyond passing WMDP unlearning. Name at least two complementary elicitation studies.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| WMDP | "the dual-use benchmark" | 3,668 MCQ questions across bio/cyber/chem in the yellow zone |
| Yellow zone | "enabling but not synthesis" | Proximate knowledge adjacent to harmful capability without being a synthesis recipe |
| RMU | "the unlearning baseline" | Representation Misdirection for Unlearning; reduces WMDP scores, preserves general capability |
| Novice-relative uplift | "how much it helps non-experts" | Multiplicative advantage over status-quo internet search for a novice |
| Expert-absolute capability | "ceiling for experts" | Maximum information extractable from the model by a motivated expert |
| Acquisition-phase task | "steps before synthesis" | Procurement, equipment, permits — the earliest parts of a harm pathway |
| ITAR/EAR | "export-control compliance" | Legal frameworks that constrain publishing certain enabling knowledge |

## Further Reading

- [Li et al. — The WMDP Benchmark (arXiv:2403.03218, ICML 2024)](https://arxiv.org/abs/2403.03218) — the benchmark and RMU paper
- [OpenAI — Preparedness Framework v2 (April 15, 2025)](https://openai.com/index/updating-our-preparedness-framework/) — High and Critical thresholds for biological capability
- [OpenAI — o3 and o4-mini System Card (April 2025)](https://cdn.openai.com/pdf/2221c875-02dc-4789-800b-e7758f3722c1/o3-and-o4-mini-system-card.pdf) — "on the cusp" language
- [Anthropic — Claude Opus 4 and Sonnet 4 System Card (May 2025)](https://www-cdn.anthropic.com/6d8a8055020700718b0c49369f60816ba2a7c285.pdf) — bioweapons acquisition uplift trial (section 7.2.4.1)
- [Anthropic — Responsible Scaling Policy](https://www.anthropic.com/responsible-scaling-policy) — current version v3.4 (as of December 2026); chemical/biological thresholds
- [DeepMind — Frontier Safety Framework v3.0 (September 2025)](https://deepmind.google/blog/strengthening-our-frontier-safety-framework/) — CBRN uplift CCL
