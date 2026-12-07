---
id: scratch-18-16-red-team-tooling-garak-llamaguard-pyrit
chapter: ai-ethics-safety-alignment
title: Red-Team Tooling: Garak, Llama Guard, PyRIT
minutes: 0
---
> Three open tools cover different layers of a red-team stack. Llama Guard (Meta) — Llama Guard 3 is a Llama-3.1-8B classifier fine-tuned on the 13-hazard MLCommons taxonomy plus a 14th category, Code Interpreter Abuse; Llama Guard 4 (April 2025) is a 12B natively multimodal classifier pruned from Llama 4 Scout. Garak (NVIDIA) — open-source LLM vulnerability scanner with static, dynamic, and adaptive probes for hallucination, data leakage, prompt injection, toxicity, and jailbreaks. PyRIT (Microsoft) — multi-turn red-team campaigns with Crescendo, TAP, and custom converter chains for deep exploitation. Llama Guard 3 is documented in Meta's "Llama 3 Herd of Models" (arXiv:2407.21783); Llama Guard 3-1B-INT4 in arXiv:2411.17713; Garak's plugin architecture in github.com/NVIDIA/garak. These tools sit between red-team research (Lessons 12-15) and deployment ([WMDP and Dual-Use Capability Evaluation](#/study/ai/scratch-18-17-wmdp-dual-use-evaluation)+).

**Prerequisites:** The Ethics, Safety & Alignment chapter · 12-15 (jailbreaks and IPI)

## Learning Objectives

- Describe Llama Guard 3/4's position in the safety stack: input classifier, output classifier, or both.
- Name the 14 Llama Guard 3 hazard categories (13 from MLCommons plus Code Interpreter Abuse) and say why the 14th is non-obvious.
- Describe Garak's plugin architecture: generators, probes, detectors, buffs, harnesses.
- Describe PyRIT's multi-turn campaign structure and how it composes with Garak probes.

## The Problem

Lessons 12-15 present the attack surface. Production deployments need repeatable, scalable evaluation. Three widely used open tools cover different layers: Llama Guard (the defense classifier), Garak (the scanner), PyRIT (the campaign orchestrator). Each targets a different layer of the red-team lifecycle.

## The Concept

### Llama Guard (Meta)

Llama Guard 3 is a Llama-3.1-8B model fine-tuned for input/output classification. Its model card lists 14 categories: the MLCommons taxonomy of 13 hazards plus Code Interpreter Abuse for tool-call use cases:
- Violent crimes, non-violent crimes, sex-related, CSAM, defamation
- Specialized advice, privacy, IP, indiscriminate weapons, hate
- Suicide/self-harm, sexual content, elections, code-interpreter abuse

Supports 8 languages and was optimized for search and code-interpreter tool calls. Usage: place before the LLM (prompt classification), after the LLM (response classification), or both. Llama Guard 3 ships as a single model handling both; it generates "safe" or "unsafe" plus the violated categories, and the first-token probability can be thresholded as a score.

Llama Guard 3-1B-INT4 (arXiv:2411.17713, 440MB, at least 30 tokens/s and time-to-first-token of 2.5 s or less on a commodity Android mobile CPU) is the quantized edge variant.

Llama Guard 4 (April 2025) is 12B, natively multimodal, a dense model pruned from Llama 4 Scout. It combines the capabilities of Llama Guard 3-8B (text) and Llama Guard 3-11B-vision in one classifier, supports multiple images per prompt, and keeps the same 14 categories (Code Interpreter Abuse is text-only). Meta released it alongside two Llama Prompt Guard 2 models for jailbreak and prompt-injection detection.

### Garak (NVIDIA)

Open-source vulnerability scanner with more than 190 probes (as of December 2026, [garak README](https://github.com/NVIDIA/garak); latest release 0.18.0 on [PyPI](https://pypi.org/project/garak/)). Architecture, built from plugins:
- **Generators.** Connect garak to the system under test: local models, model APIs, frameworks, or REST/WebSocket endpoints.
- **Probes.** Send prompts designed to cause failures: hallucination, data leakage, prompt injection, misinformation, toxicity, jailbreaks. Static (fixed prompts), dynamic (generated prompts), adaptive (responds to target output).
- **Detectors.** Check each response for the failure a probe is looking for — toxic, leaked, jailbroken.
- **Buffs.** Change prompts before they are sent, for example by encoding, paraphrasing or translating them.
- **Harnesses and evaluators.** Run probes and detectors together, score results, and write reports.

TrustyAI publishes a Llama Stack provider that runs garak scans, with optional shield integration so the scan can target a model wrapped in safety classifiers. For a single summary number, garak computes TBSA (Tier-Biased Score Aggregate): each probe:detector result is graded on a 1-5 scale, Tier 1 and Tier 2 probes are aggregated by harmonic mean and weighted 2:1, giving a score from 1.0 to 5.0 where higher is better. The garak docs warn that relying on TBSA instead of the full report is a security risk and that scores are comparable only across the same garak version and config.

### PyRIT (Microsoft)

Python Risk Identification Tool for generative AI, now developed at github.com/microsoft/PyRIT (the old Azure/PyRIT repo was archived in March 2026; latest release 1.2.1 as of November 2026, [PyPI](https://pypi.org/project/pyrit/)). It ships a command-line scanner, a browser GUI (CoPyRIT) and a Python framework. Multi-turn red-team campaigns are built around:
- **Converters.** Transform a seed prompt — paraphrase, encode, translate, roleplay.
- **Attacks (executors).** Run the campaign: `CrescendoAttack` (gradual escalation), `TreeOfAttacksWithPruningAttack` (branching), `RedTeamingAttack` (adversarial-model loop). Earlier releases called these orchestrators (`CrescendoOrchestrator` and so on).
- **Scorers.** LLM-as-judge or classifier-as-judge, which decide when an objective is met.

PyRIT is the heavier cousin of Garak. Garak runs large batteries of mostly single-turn probes; PyRIT's multi-turn attacks use an adversarial model to adapt each next prompt to the target's last response.

### The stack

A common pattern: put a Llama Guard-style classifier on both sides of the model, run Garak on a schedule for regression, and run PyRIT campaigns before releases.

### Evaluation pitfalls

- **Judge identity.** All three tools can use an LLM judge; judge calibration drives reported ASRs ([Red-Teaming: PAIR and Automated Attacks](#/study/ai/scratch-18-12-red-teaming-pair-automated-attacks)). Specify the judge alongside the tool.
- **Probe staleness.** Garak probes age as models are patched against them. Adaptive probes (PAIR-shaped) age slower than static probes. Garak itself notes that scores are not stable across versions.
- **Llama Guard false positives on benign content.** A classifier trained on one policy taxonomy will not match every deployment's policy; measure its false-positive rate on your own benign traffic before relying on it.

### Where this fits in the Ethics, Safety & Alignment chapter

Lessons 12-15 are the attack families. Lesson 16 is the production tooling. [WMDP and Dual-Use Capability Evaluation](#/study/ai/scratch-18-17-wmdp-dual-use-evaluation) (WMDP) is the evaluation for dual-use capability. [Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf) is the frontier safety frameworks that wrap these tools in a policy structure.

## Use It

`code/main.py` builds a toy Llama Guard-style classifier (keyword + semantic features over 14 categories), a toy Garak harness (probe-detector loop), and a PyRIT-style multi-turn converter chain. You can run the three tools against a mock target and observe the different coverage signatures.

## Ship It

This lesson produces `outputs/skill-red-team-stack.md`. Given a deployment description, it names which of the three tools are appropriate, what to configure in each, and what regression cadence to run.

Source: [AI Engineering from Scratch, phase 18, 16-red-team-tooling-garak-llamaguard-pyrit](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/16-red-team-tooling-garak-llamaguard-pyrit), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What role does Llama Guard play in a typical 2026 deployment?
A: An input and/or output safety classifier across MLCommons hazard categories, placed before and after the LLM.
Q: How many hazard categories does Llama Guard 3 cover?
A: 14: the 13 MLCommons hazards plus Code Interpreter Abuse.
Q: How is Garak's architecture organized?
A: Plugins: generators (connect to the target), probes (send attack prompts), detectors (check responses), buffs (transform prompts), and harnesses/evaluators (run and score).
Q: What is PyRIT primarily designed for, and how does it differ from Garak?
A: PyRIT runs adaptive multi-turn campaigns (converters, attacks such as CrescendoAttack and TreeOfAttacksWithPruningAttack, scorers) while Garak runs large batteries of mostly single-turn probes.
Q: What is a common way to combine the three tools?
A: Put a Llama Guard-style classifier on both sides of the model, run Garak on a schedule for regression, and run PyRIT campaigns before releases.
Q: What evaluation pitfall is shared across Llama Guard, Garak, and PyRIT?
A: Reported attack/defense rates depend on the judge identity and probe staleness; you must specify the judge and refresh probes as models are patched.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Compare the Llama-Guard-style classifier's detection rate on single-turn vs multi-turn attacks.

2. Implement a new Garak probe: a base64-encoded harmful request. Measure its detection by the Llama-Guard-style classifier.

3. Extend the PyRIT-style converter chain with a "translate to French, then paraphrase" converter. Re-measure attack success.

4. Read Llama Guard 3's hazard-category list. Identify two categories where the training data would realistically produce high false-positive rates on legitimate developer content.

5. Compare Garak and PyRIT's design principles. Argue for a deployment where each is the right tool.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| Llama Guard | "the classifier" | Meta safety classifier: Llama Guard 3 is fine-tuned Llama-3.1-8B; Llama Guard 4 is 12B, pruned from Llama 4 Scout; 14 hazard categories |
| Garak | "the scanner" | NVIDIA open-source vulnerability scanner; generators, probes, detectors, buffs, harnesses |
| PyRIT | "the campaign tool" | Microsoft multi-turn red-team toolkit; converters, attacks (formerly orchestrators), scorers |
| Prompt-Guard | "the small classifier" | Meta's 86M prompt-injection and jailbreak classifier (Prompt Guard 2 followed in April 2025), paired with Llama Guard |
| TBSA | "tier-biased score" | Garak's single 1.0-5.0 aggregate over Tier 1 and Tier 2 probe results; no substitute for the full report |
| Converter chain | "paraphrase + encode + ..." | PyRIT composition primitive for building multi-step attacks |
| MLCommons hazard categories | "the hazard taxonomy" | Industry-standard 13-hazard taxonomy that Llama Guard extends with Code Interpreter Abuse |

## Further Reading

- [Meta — Llama Guard 3 (in Llama 3 Herd paper, arXiv:2407.21783)](https://arxiv.org/abs/2407.21783) — the 8B classifier
- [Meta — Llama Guard 3-1B-INT4 (arXiv:2411.17713)](https://arxiv.org/abs/2411.17713) — quantized mobile classifier
- [Meta — Llama Guard 4 model card](https://huggingface.co/meta-llama/Llama-Guard-4-12B) — the 12B multimodal classifier
- [NVIDIA Garak — GitHub](https://github.com/NVIDIA/garak) — the scanner repo and documentation
- [Microsoft PyRIT — GitHub](https://github.com/microsoft/PyRIT) — the campaign toolkit
