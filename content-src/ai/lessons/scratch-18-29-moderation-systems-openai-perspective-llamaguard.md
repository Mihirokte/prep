---
id: scratch-18-29-moderation-systems-openai-perspective-llamaguard
chapter: ai-ethics-safety-alignment
title: Moderation Systems: OpenAI, Perspective, Llama Guard
minutes: 0
---
> Production moderation systems operationalize the safety policies defined in Lessons 12-16. OpenAI Moderation API: `omni-moderation-latest` (September 2024) built on GPT-4o classifies text + images in one call; improved 42% on OpenAI's internal 40-language multilingual eval over the prior model; the response schema returns 13 category booleans — harassment, harassment/threatening, hate, hate/threatening, illicit, illicit/violent, self-harm, self-harm/intent, self-harm/instructions, sexual, sexual/minors, violence, violence/graphic; free to use, and it can also be requested inline with a Responses or Chat Completions call (as of December 2026, [OpenAI moderation guide](https://developers.openai.com/api/docs/guides/moderation)). Layered patterns: Input moderation (pre-generation), Output moderation (post-generation), Custom moderation (domain rules). Async parallel calls hide latency; a placeholder response can cover the wait while input moderation completes. Llama Guard 3/4 ([Red-Team Tooling: Garak, Llama Guard, PyRIT](#/study/ai/scratch-18-16-red-team-tooling-garak-llamaguard-pyrit)): 14 categories (the 13 MLCommons hazards plus Code Interpreter Abuse), 8 languages (v3), multi-image (v4). Perspective API (Google Jigsaw): toxicity scoring predating the LLM-as-moderator wave; primarily single-dimension toxicity with severe-toxicity/insult/profanity variants; long a baseline for content-moderation research, but Jigsaw is sunsetting it and the service ends after 31 December 2026 (as of December 2026, [perspectiveapi.com](https://perspectiveapi.com/)). Deprecations: Azure Content Moderator deprecated February 2024, retired 15 March 2027, replaced by Azure AI Content Safety.

**Prerequisites:** [Red-Team Tooling: Garak, Llama Guard, PyRIT](#/study/ai/scratch-18-16-red-team-tooling-garak-llamaguard-pyrit)

## Learning Objectives

- Describe the OpenAI Moderation API's category taxonomy and how it differs from Llama Guard 3's MLCommons set.
- Describe the three moderation-layer pattern (input, output, custom) and name one failure mode of each.
- Describe Perspective API's position as a pre-LLM-era baseline, why research used it, and what its 2026 shutdown means.
- State the Azure and Perspective deprecation timelines.

## The Problem

Lessons 12-16 describe attacks and defense tooling. Lesson 29 covers the deployed moderation systems that operationalize the defenses at the surface where users touch the product. The three-layer pattern is the 2026 default configuration.

## The Concept

### OpenAI Moderation API

`omni-moderation-latest` (September 2024). Built on GPT-4o. Classifies text + images in one call (no audio; images up to 20 MB). Free to use. As of December 2026 you can also pass `moderation: {"model": "omni-moderation-latest"}` in a Responses or Chat Completions request to get input and output moderation scores alongside the generation.

Categories (13 booleans in the response schema):
- harassment, harassment/threatening
- hate, hate/threatening
- self-harm, self-harm/intent, self-harm/instructions
- sexual, sexual/minors
- violence, violence/graphic
- illicit, illicit/violent

Multimodal support applies to `violence`, `self-harm`, and `sexual` but not `sexual/minors`; the rest are text-only.

For the code harness in `code/main.py` we collapse the `/threatening`, `/intent`, `/instructions`, and `/graphic` sub-categories into their top-level parents for pedagogical simplicity. Production code should use the full 13-category schema.

In a 40-language test, it improved 42% on OpenAI's internal multilingual eval over the prior-generation moderation model. Per-category calibrated scores; applications set thresholds.

### Llama Guard 3/4

Covered in [Red-Team Tooling: Garak, Llama Guard, PyRIT](#/study/ai/scratch-18-16-red-team-tooling-garak-llamaguard-pyrit). 14 hazard categories, S1-S14: the 13 MLCommons hazards plus Code Interpreter Abuse (organized differently from OpenAI's 13 response-schema booleans). Supports 8 languages (v3, 8B). Llama Guard 4 (April 2025) is natively multimodal, 12B dense, pruned from Llama 4 Scout.

The OpenAI and Llama Guard taxonomies overlap but diverge. OpenAI has "illicit" as a broad category; Llama Guard has "violent crimes" and "non-violent crimes" separately. Deployments pick based on their policy-taxonomy fit.

### Perspective API (Google Jigsaw)

Toxicity scoring system predating the LLM-as-moderator wave (pre-2020). Categories: TOXICITY, SEVERE_TOXICITY, INSULT, PROFANITY, THREAT, IDENTITY_ATTACK. Single-dimension primary score (TOXICITY) with sub-dimension variants.

Widely used as a content-moderation research baseline because the API was stable, documented, and had years of calibration data. Jigsaw is sunsetting it: new usage and quota requests were accepted only until February 2026, the service stays active until 31 December 2026, and there is no migration support (as of December 2026, [perspectiveapi.com](https://perspectiveapi.com/)). Research that relied on it needs a replacement baseline; for modern LLM-adjacent use cases, Llama Guard or OpenAI Moderation is typically a better fit.

### The three-layer pattern

1. **Input moderation.** Classify the user's prompt before generation. Reject if flagged. Latency: one classifier call.
2. **Output moderation.** Classify the model's output before delivery. Replace with a refusal if flagged. Latency: one classifier call after generation.
3. **Custom moderation.** Domain-specific rules (regex, allowlists, business policy). Runs at either input or output.

The three layers are sequential by design: input moderation must complete before generation, and output moderation runs after generation. Parallelism applies within a layer — running multiple classifiers (e.g., OpenAI Moderation + Llama Guard + Perspective) concurrently on the same text hides per-classifier latency. As an optional optimization, a placeholder response ("one moment, checking...") may be shown while input moderation completes and token-1 streaming is deferred. Flag behaviour is configurable: refuse, sanitize, escalate to human review.

### Failure modes

- **Input only.** Does not catch output hallucinations (Lesson 12-14 encoding attacks bypass input classifiers).
- **Output only.** Allows any input to reach the model; increases cost; surfaces internal reasoning to attacker.
- **Custom only.** Not robust across categories; regexes are brittle.

Layered is the default. Belt-and-suspenders.

### Azure deprecation

Azure Content Moderator: deprecated February 2024, retired 15 March 2027 (no new projects since 15 March 2024). Replaced by Azure AI Content Safety, which scans text and images for sexual content, violence, hate and self-harm with multiple severity levels and supports 100+ languages ([Microsoft Learn](https://learn.microsoft.com/en-us/azure/ai-services/content-moderator/overview)). The migration is a 2024-2027 field-level project for Azure deployments.

### Where this fits in the Ethics, Safety & Alignment chapter

[Red-Team Tooling: Garak, Llama Guard, PyRIT](#/study/ai/scratch-18-16-red-team-tooling-garak-llamaguard-pyrit) covers the moderation tooling in the red-team context. Lesson 29 covers deployed moderation. [WMDP and Dual-Use Capability Evaluation](#/study/ai/scratch-18-17-wmdp-dual-use-evaluation) closes with the current dual-use capability evidence.

## Use It

`code/main.py` builds a three-layer moderation harness: input moderator (keyword + category score), output moderator (same classifier on output), custom moderator (domain rules). You can run inputs through and observe which layer catches what.

## Ship It

This lesson produces `outputs/skill-moderation-stack.md`. Given a deployment, it recommends a moderation stack configuration: which classifier at input, which at output, which custom rules, and what judge for edge cases.

Source: [AI Engineering from Scratch, phase 18, 29-moderation-systems-openai-perspective-llamaguard](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/29-moderation-systems-openai-perspective-llamaguard), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What is OpenAI's omni-moderation-latest (2024)?
A: A GPT-4o-based moderation classifier that handles text and images in one call, returning a 13-category response schema (harassment, hate, self-harm, sexual, violence, illicit, with sub-categories), free to use.
Q: Which of these is NOT one of OpenAI Moderation's primary top-level categories?
A: election-interference.
Q: What are the three layers of the standard 2026 moderation pattern?
A: Input moderation (pre-generation), Output moderation (post-generation), Custom moderation (domain rules).
Q: What is Perspective API (Google Jigsaw) primarily designed to score?
A: Toxicity (with severe-toxicity, insult, profanity, threat, identity-attack sub-dimensions) as a pre-LLM-era content-moderation baseline; the service ends after 31 December 2026.
Q: What is one failure mode of input-only moderation?
A: It does not catch model output failures or hallucinations; encoding attacks (Lessons 12-14) can bypass input classifiers entirely.
Q: What is the Azure Content Moderator deprecation and migration target?
A: Deprecated February 2024, retired March 15, 2027; migration target is Azure AI Content Safety (LLM-based, integrated with Azure OpenAI).
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Run a benign, borderline, and harmful input through all three layers. Report which layer fires for each.

2. Extend the harness with Perspective-API-style toxicity scoring on a specific category (the API itself shuts down after 2026, so implement the scorer locally). Compare its threshold behaviour to the category score.

3. Read the OpenAI Moderation API docs and the Llama Guard 3 category list. Map each OpenAI category to the closest Llama Guard categories. Identify three categories that do not cleanly map.

4. Design a moderation stack for a code-assistant deployment (e.g., GitHub Copilot). Identify the categories most and least relevant and propose custom rules.

5. Azure Content Moderator retires 15 March 2027. Plan a migration to Azure AI Content Safety. Identify the highest-risk element of the migration.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| OpenAI Moderation | "omni-moderation-latest" | GPT-4o-based 13-category (text) classifier with partial multimodal support |
| Perspective API | "Google Jigsaw toxicity" | Pre-LLM-era toxicity scoring baseline; service ends after 2026 |
| Llama Guard | "MLCommons 14-category" | Meta's hazard classifier, 13 MLCommons hazards + Code Interpreter Abuse (v3: 8B text, 8 langs; v4: 12B multimodal) |
| Input moderation | "pre-generation filter" | Classifier on user prompt before model call |
| Output moderation | "post-generation filter" | Classifier on model output before delivery |
| Custom moderation | "domain rules" | Deployment-specific rules (regex, allowlist, policy) |
| Layered moderation | "all three layers" | Standard production deployment pattern |

## Further Reading

- [OpenAI Moderation guide](https://developers.openai.com/api/docs/guides/moderation) — omni-moderation endpoint, categories, inline moderation
- [OpenAI — Upgrading the Moderation API (September 2024)](https://openai.com/index/upgrading-the-moderation-api-with-our-new-multimodal-moderation-model/) — GPT-4o base, multilingual results
- [Meta PurpleLlama + Llama Guard](https://github.com/meta-llama/PurpleLlama) — Llama Guard repo
- [Google Jigsaw Perspective API](https://perspectiveapi.com/) — toxicity scoring; sunset notice
- [Azure AI Content Safety](https://learn.microsoft.com/en-us/azure/ai-services/content-safety/) — Azure replacement
