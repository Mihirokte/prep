---
id: scratch-18-26-model-system-dataset-cards
chapter: ai-ethics-safety-alignment
title: Model, System, and Dataset Cards
minutes: 0
---
> Three documentation formats structure AI transparency. Model Cards (Mitchell et al. 2019) — nutrition labels for models: training data, quantitative disaggregated analyses, ethical considerations, caveats; only 0.3% of documented Hugging Face model cards cover ethical considerations (Oreamuno et al. 2023). Datasheets for Datasets (Gebru et al. 2018, CACM) — motivation, composition, collection process, labeling, distribution, maintenance; electronics-datasheet analogy. Data Cards (Pushkarna et al., Google 2022) — modular layered detail (telescopic, periscopic, microscopic) as boundary objects for diverse readers. 2024-2025 developments: automated generation via LLMs (CardGen, Liu et al., NAACL 2024); adding a model card was followed by a 29.0% rise in weekly downloads on HF in a difference-in-differences analysis (Liang et al., Nature Machine Intelligence 2024); verifiable attestations (Laminator, Duddu et al. 2024); sustainability reporting additions for energy, carbon and water (Jouneaux & Cabot, July 2025); EU regulatory documentation (the GPAI Code's Model Documentation Form). System Cards (Sidhpurwala et al. 2024; Meta system-level transparency; "Blueprints of Trust" arXiv:2509.20394, which proposes a Hazard-Aware System Card) — end-to-end AI system documentation covering security capabilities, prompt-injection protection, data-exfiltration detection, alignment with human values.

**Prerequisites:** [Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf), [Regulatory Frameworks: EU, US, UK, Korea](#/study/ai/scratch-18-24-regulatory-frameworks-eu-us-uk-korea)

## Learning Objectives

- Describe the original Mitchell et al. 2019 model card and the Gebru et al. 2018 datasheet.
- Describe Data Cards' telescopic/periscopic/microscopic layering.
- Describe System Cards and their end-to-end coverage.
- State three 2024-2025 developments (automated generation, verifiable attestations, sustainability reporting).

## The Problem

Regulatory frameworks ([Regulatory Frameworks: EU, US, UK, Korea](#/study/ai/scratch-18-24-regulatory-frameworks-eu-us-uk-korea)) and lab safety policies ([Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf)) both require documentation. Documentation formats evolved from model-specific (model cards) to dataset-specific (datasheets) to system-specific (system cards). Each addresses a different scope of transparency. The 2024-2025 automation and verifiable-attestation work addresses the long-standing adoption problem.

## The Concept

### Model Cards (Mitchell et al. 2019)

Sections:
- Model details.
- Intended use.
- Factors (relevant demographic or environmental factors for evaluation).
- Metrics.
- Evaluation data.
- Training data.
- Quantitative analyses (disaggregated by factors).
- Ethical considerations.
- Caveats and recommendations.

Adoption problem: Oreamuno et al. 2023 audit of Hugging Face found only 39.62% of models had any documentation, and among documented model cards only 0.3% covered Ethical Considerations (and 0.3% Caveats and Recommendations).

### Datasheets for Datasets (Gebru et al. 2018)

Electronics-datasheet analogy. Sections:
- Motivation (why was the dataset created).
- Composition (what is in it).
- Collection process (how was it assembled).
- Labeling (if applicable).
- Uses (intended, prohibited, risks).
- Distribution.
- Maintenance.

Published in CACM 2021. The datasheet is the upstream documentation; the model card depends on the datasheet being accurate.

### Data Cards (Pushkarna et al., Google 2022)

Modular layered detail. Three zoom levels:
- **Telescopic.** High-level summary for non-experts.
- **Periscopic.** Middle-level overview for ML practitioners.
- **Microscopic.** Detailed feature-level documentation for auditors.

Boundary-object framing: different readers extract different information from the same document.

### System Cards

Scope: end-to-end AI system including model + safety stack + deployment context. Sections typically include:
- Security capabilities.
- Prompt-injection protection.
- Data-exfiltration detection.
- Alignment with stated human values.
- Incident response.

Sidhpurwala et al. 2024 ("Building Trust: Foundations of Security, Safety and Transparency in AI") and Meta system-level transparency work. "Blueprints of Trust" (Sidhpurwala et al., arXiv:2509.20394, September 2025) proposes the Hazard-Aware System Card: a dynamic record of a system's security and safety posture with AI Safety Hazard (ASH) IDs that complement CVEs, compared against ISO/IEC 42001:2023.

### 2024-2025 developments

- **CardGen (Liu et al., NAACL 2024).** Automated model- and data-card generation via LLMs with a two-step retrieval pipeline, evaluated on CardBench (4.8k model cards, 1.4k data cards); reports better completeness, objectivity and faithfulness than human-written cards.
- **Download correlation (Liang et al., Nature Machine Intelligence 2024).** Analysis of 32,111 HF model cards; in a difference-in-differences test, models that added a model card saw weekly downloads rise 29.0% relative to controls — adoption pressure is now market-driven, not only compliance-driven.
- **Laminator (Duddu et al. 2024).** Verifiable attestations via hardware TEE / cryptographic signatures — allows the model card to carry a proof-of-claim, not just a claim.
- **Sustainability (Jouneaux & Cabot, July 2025).** A domain-specific language for sustainability aspects (energy per task, carbon emissions, water consumption) exported as an extended Model Card.
- **Regulatory cards.** The EU AI Act (Lesson 24) GPAI Code of Practice Transparency chapter offers a Model Documentation Form as a compliance artifact; it plays the role a model card plays for voluntary documentation.

### Where this fits in the Ethics, Safety & Alignment chapter

Lessons 24-25 are regulatory and CVE layers. Lesson 26 is the documentation layer. [Data Provenance and Training-Data Governance](#/study/ai/scratch-18-27-data-provenance-training-governance) is training-data governance, which is the datasheet's upstream. [Alignment Research Ecosystem: MATS, Redwood, Apollo, METR](#/study/ai/scratch-18-28-alignment-research-ecosystem) is the research ecosystem that produces evaluations referenced in cards.

## Use It

`code/main.py` generates a minimal model card, datasheet, and system card for a toy deployment. Each follows the canonical section structure. You can inspect the format and compare the three scopes.

## Ship It

This lesson produces `outputs/skill-card-audit.md`. Given a model card, datasheet, or system card, it audits section coverage, numerical disaggregation, and whether verifiable attestations are present.

Source: [AI Engineering from Scratch, phase 18, 26-model-system-dataset-cards](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/26-model-system-dataset-cards), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Which best describes the original Mitchell et al. (2019) Model Card?
A: A 'nutrition label' for ML models: training data, intended use, factors, metrics, evaluation data, quantitative disaggregated analyses, ethical considerations, caveats.
Q: What did Oreamuno et al. (2023) find about ethical-considerations adoption in Hugging Face model cards?
A: Approximately 0.3% of documented model cards cover ethical considerations.
Q: What does Pushkarna et al. (Google 2022) Data Cards' telescopic / periscopic / microscopic layering provide?
A: A boundary-object framing where the same document serves different readers (non-experts, ML practitioners, auditors) via three zoom levels of detail.
Q: What scope does a System Card cover that Model Cards do not?
A: End-to-end AI system: model + safety stack + deployment context, including security capabilities, prompt-injection protection, data-exfiltration detection, alignment, and incident response.
Q: What did Liang et al. (2024) report about model-card detail and Hugging Face download rate?
A: Detailed model cards drive a +29.0% weekly download lift on HF for the treatment group vs control (diff-in-diff); adoption pressure is now market-driven, not only compliance-driven.
Q: What does Laminator (Duddu et al. 2024) contribute to documentation?
A: Verifiable attestations via hardware TEE / cryptographic signatures, so the card can carry a proof-of-claim instead of just a claim.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Inspect the generated cards. Identify sections that are weak (placeholder-only) and specify what evidence would strengthen them.

2. Extend the model card with a quantitative disaggregated analysis across two demographic groups ([Bias and Representational Harm in LLMs](#/study/ai/scratch-18-20-bias-representational-harm)).

3. Read Oreamuno et al. 2023 on the 0.3% adoption rate. Propose one structural change to the model card specification that would increase ethical-considerations adoption.

4. Laminator (Duddu et al. 2024) uses TEEs for verifiable attestations. Design a model-card field that carries a cryptographic attestation of an evaluation result and describe the verifier's role.

5. Write a System Card (System Card, not Model Card) for one of your past projects or a hypothetical deployment. Identify the highest-value section for third-party auditors.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| Model Card | "the Mitchell card" | Mitchell et al. 2019 standard documentation for ML models |
| Datasheet | "the Gebru datasheet" | Gebru et al. 2018 standard documentation for datasets |
| Data Card | "the Pushkarna card" | Google 2022 modular layered data documentation |
| System Card | "the deployment card" | End-to-end AI system documentation including safety stack |
| Boundary object | "different readers, one doc" | Data Cards framing: same document serves diverse audiences |
| Verifiable attestation | "the Laminator attestation" | Cryptographic or TEE proof attached to a documentation claim |
| Sustainability field | "carbon / water footprint" | Emerging 2025 addition for energy and environmental accounting |

## Further Reading

- [Mitchell et al. — Model Cards for Model Reporting (arXiv:1810.03993, FAT* 2019)](https://arxiv.org/abs/1810.03993) — the canonical model card
- [Gebru et al. — Datasheets for Datasets (CACM 2021, arXiv:1803.09010)](https://arxiv.org/abs/1803.09010) — datasheet paper
- [Pushkarna et al. — Data Cards (Google 2022)](https://arxiv.org/abs/2204.01075) — layered data documentation
- [Sidhpurwala et al. — Blueprints of Trust (arXiv:2509.20394)](https://arxiv.org/abs/2509.20394) — System Card formalization
