---
id: scratch-18-27-data-provenance-training-governance
chapter: ai-ethics-safety-alignment
title: Data Provenance and Training-Data Governance
minutes: 0
---
> From August 2025 the EU AI Act requires GPAI providers to have a copyright policy that identifies and respects rights reservations (opt-outs) under the EU Copyright Directive's TDM exception; the GPAI Code of Practice names robots.txt and other machine-readable protocols. California AB 2013 (signed 2024) — Generative AI training-data transparency requires developers to publish a summary of datasets with 12 mandated fields. 2025 DPA alignment on legitimate interest: Irish DPC (21 May 2025) lets Meta's LLM training on public EU/EEA adult content proceed after Meta adopted DPC-recommended safeguards following the December 2024 EDPB opinion; Cologne Higher Regional Court (23 May 2025) dismisses injunction; Hamburg DPA drops urgency; UK ICO (23 September 2025) issues a positive regulatory response to LinkedIn's AI-training safeguards (transparency, simplified opt-out, extended objection windows) and continues monitoring — not a formal clearance. Brazilian ANPD (2 July 2024) suspended Meta's processing over insufficient information transparency; the preventive measure was lifted on 30 August 2024 after Meta submitted a compliance plan. Key irreversibility problem: cookie-consent frameworks are designed for real-time, reversible tracking; once data is in model weights, surgical erasure is impossible — no practical GDPR right-to-erasure for trained neural networks. Compliance window is at collection time. Data Provenance Initiative (dataprovenance.org, Longpre, Mahari, Lee et al., "Consent in Crisis", July 2024): audit of 14,000 web domains shows rapid decline of the AI data commons as publishers add robots.txt and terms-of-service restrictions.

**Prerequisites:** [Regulatory Frameworks: EU, US, UK, Korea](#/study/ai/scratch-18-24-regulatory-frameworks-eu-us-uk-korea), [Model, System, and Dataset Cards](#/study/ai/scratch-18-26-model-system-dataset-cards)

## Learning Objectives

- Describe California AB 2013's 12 mandated fields for Generative AI training-data transparency.
- State the 2025 DPA position on legitimate-interest LLM training (Irish DPC, UK ICO, Hamburg, Cologne).
- Describe the irreversibility problem: why GDPR right-to-erasure has no practical equivalent for trained neural networks.
- State the Data Provenance Initiative's "Consent in Crisis" finding.

## The Problem

Training-data governance is the upstream of every model card ([Model, System, and Dataset Cards](#/study/ai/scratch-18-26-model-system-dataset-cards)) and regulatory obligation ([Regulatory Frameworks: EU, US, UK, Korea](#/study/ai/scratch-18-24-regulatory-frameworks-eu-us-uk-korea)). In 2024-2025, the regulatory landscape consolidated on three principles: opt-out infrastructure, per-dataset disclosure, and legitimate-interest accommodations for publicly available data. Providers that do not comply at collection time cannot remediate downstream.

## The Concept

### California AB 2013

Signed 2024. Documentation must be posted on or before January 1, 2026 for systems released on or after January 1, 2022. Section 3111(a) requires developers to publish a high-level summary of datasets used in training with 12 statutory items:
1. Sources or owners of the datasets.
2. Description of how the datasets further the intended purpose of the AI system.
3. Number of data points in the datasets (general ranges acceptable; estimates for dynamic datasets).
4. Description of the types of data points (label types for labeled datasets; general characteristics for unlabeled).
5. Whether the datasets include any data protected by copyright, trademark, or patent, or are entirely in the public domain.
6. Whether the datasets were purchased or licensed.
7. Whether the datasets include personal information (per Cal. Civ. Code §1798.140(v)).
8. Whether the datasets include aggregate consumer information (per Cal. Civ. Code §1798.140(b)).
9. Cleaning, processing, or other modification by the developer, with intended purpose.
10. Time period during which the data was collected, with notice if collection is ongoing.
11. Dates the datasets were first used during development.
12. Whether the system uses or continuously uses synthetic data generation.

Item 12 (synthetic data) is new relative to Gebru et al. 2018 datasheets. Item 7 (personal information) triggers Privacy Rights Act (CPRA) obligations. The statute exempts security/integrity, aircraft-operation, and federal-only national-security systems (Section 3111(b)).

### EU AI Act ([Regulatory Frameworks: EU, US, UK, Korea](#/study/ai/scratch-18-24-regulatory-frameworks-eu-us-uk-korea)) and TDM opt-out

EU Copyright Directive text-and-data-mining exception allows training on lawfully accessible content unless the rightholder reserves rights (opts out). Article 53 of the EU AI Act requires GPAI providers to put in place a copyright policy that respects these reservations. The GPAI Code of Practice Copyright chapter commits signatories to follow robots.txt (IETF RFC 9309) when crawling and to comply with other appropriate machine-readable protocols, such as asset-based or location-based metadata.

### 2025 DPA convergence on legitimate interest

Irish DPC (21 May 2025): after the December 2024 EDPB opinion, Meta's plan to train on public content of EU/EEA adult users went ahead from 27 May 2025 once Meta adopted DPC recommendations (updated notices, an easier objection form, longer notice, de-identification and output filters). The DPC kept monitoring and required a follow-up report by October 2025. Cologne Higher Regional Court (23 May 2025) dismisses injunction against Meta: opt-out is sufficient. Hamburg DPA drops urgency procedure for EU-wide consistency. UK ICO (23 September 2025) issued a positive regulatory response — not a formal clearance — to LinkedIn's resumption of AI training with similar safeguards and ongoing monitoring.

Convergent principle: legitimate interest can justify training on publicly available first-party content with opt-out. Consent is not required.

### Brazilian ANPD (July 2024)

Suspended Meta's processing of Brazilian user data for AI training over insufficient information transparency. Different result than the EU DPAs — ANPD prioritized transparency over legitimate-interest admissibility.

### The irreversibility problem

Cookie-consent was designed for real-time, reversible tracking. Training data is different: once data enters model weights, surgical erasure is not possible. Retraining from scratch is the only complete remediation, and it is prohibitively expensive.

Partial remediations:
- **Unlearning.** Approximate removal; measured by MIA ([Differential Privacy for LLMs](#/study/ai/scratch-18-22-differential-privacy-for-llms)).
- **Influence function-based localization.** Identify weights most influenced by the data; selectively update.
- **Fine-tune-suppression.** Train the model to refuse outputs derived from the data.

None fully solve the problem. The compliance window is at collection time.

### Data Provenance Initiative

dataprovenance.org. Longpre, Mahari, Lee et al. "Consent in Crisis" (July 2024): longitudinal audit of 14,000 web domains behind C4, RefinedWeb and Dolma. Finding: publishers are adding robots.txt restrictions at an accelerating rate. The openly-trainable-upon commons is contracting rapidly. In one year (2023 -> 2024), restrictions made about 5% of all C4 tokens, and 28%+ of the most actively maintained, critical C4 sources, fully restricted; counting terms-of-service restrictions, 45% of C4 is restricted. Implication: future training-data availability depends on new acquisition paradigms (licensing, synthetic generation, incentivized participation).

### Where this fits in the Ethics, Safety & Alignment chapter

[Model, System, and Dataset Cards](#/study/ai/scratch-18-26-model-system-dataset-cards) is model-level documentation. Lesson 27 is dataset-level governance. Together they define the transparency layer. [Alignment Research Ecosystem: MATS, Redwood, Apollo, METR](#/study/ai/scratch-18-28-alignment-research-ecosystem) maps the research ecosystem that works on these questions.

## Use It

`code/main.py` generates a California AB 2013-compliant 12-field dataset summary scaffold for a toy dataset. You can fill the fields and observe which ones trigger privacy or copyright follow-on obligations.

## Ship It

This lesson produces `outputs/skill-provenance-check.md`. Given a dataset used in training, it checks for AB 2013 12-field coverage, opt-out infrastructure compliance, DPA alignment, and irreversibility-risk assessment.

Source: [AI Engineering from Scratch, phase 18, 27-data-provenance-training-governance](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/27-data-provenance-training-governance), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Why is the compliance window for training-data governance at collection time, not after training?
A: Once data enters model weights, surgical erasure is not possible; retraining from scratch is the only complete remediation and is prohibitively expensive.
Q: Roughly how many statutory items does California AB 2013 require developers to publish in a dataset summary?
A: 12.
Q: Which AB 2013 item is new relative to the Gebru et al. 2018 datasheet structure?
A: Whether the system uses or continuously uses synthetic data generation.
Q: What is the convergent 2025 DPA principle for LLM training on publicly available first-party content?
A: Legitimate interest can justify training on publicly available first-party content with opt-out and appropriate safeguards; consent is not required.
Q: Which of these is NOT a partial remediation for the irreversibility problem listed in the lesson?
A: GDPR-mandated automatic weight deletion.
Q: What does the Data Provenance Initiative's 'Consent in Crisis' (July 2024) find?
A: Publishers are adding robots.txt restrictions at an accelerating rate; the openly-trainable-upon commons is contracting rapidly, with 28%+ of the most critical C4 sources fully restricted after one year (2023 to 2024).
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Produce a 12-field summary for a toy dataset and identify which fields are under-specified.

2. The EU Copyright Directive TDM opt-out is machine-readable. Propose a standard format for the opt-out signal and compare it to robots.txt and asset-level metadata that carries a TDM reservation.

3. Read the Data Provenance Initiative's "Consent in Crisis" (July 2024). Describe the three fastest-restricting content categories and argue one economic consequence.

4. The 2025 DPA alignment accepts legitimate interest for public-content training. Construct a scenario in which legitimate interest would not suffice and identify the legal basis a provider would need instead.

5. Sketch a training-data-provenance manifest that composes with the AB 2013 fields and a C2PA-signed provenance chain for each dataset. Identify one technical and one legal barrier.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| AB 2013 | "the California law" | Generative AI training-data transparency; 12 mandated fields |
| TDM exception | "text-and-data-mining" | EU Copyright Directive training-data exception with opt-out |
| Legitimate interest | "the EU basis" | GDPR Article 6 basis that may justify training on public content |
| Opt-out signal | "machine-readable no-train" | robots.txt, asset- or location-based TDM reservation metadata |
| Irreversibility | "cannot un-train" | Data in model weights is not surgically removable |
| Unlearning | "approximate removal" | Post-training interventions to reduce model dependence on specific data |
| Consent in Crisis | "the DPI audit" | July 2024 finding of accelerating robots.txt restrictions |

## Further Reading

- [California AB 2013](https://leginfo.legislature.ca.gov/faces/billNavClient.xhtml?bill_id=202320240AB2013) — Generative AI training-data transparency law
- [EU AI Act + GPAI Code of Practice (Lesson 24)](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai) — Copyright chapter
- [Longpre, Mahari, Lee et al. — Consent in Crisis (arXiv:2407.14933, July 2024)](https://arxiv.org/abs/2407.14933) — DPI audit
- [Irish DPC — Statement on Meta AI (21 May 2025)](https://dataprotection.ie/en/news-media/latest-news/dpc-statement-meta-ai) — safeguards required before training
- [ICO — Statement on LinkedIn AI data policy (updated 23 September 2025)](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2024/09/our-statement-on-changes-to-linkedin-ai-data-policy/) — positive response, continued monitoring
- [IAPP — EU Digital Omnibus GDPR amendments (2025)](https://iapp.org/news/a/eu-digital-omnibus-amendments-to-gdpr-to-facilitate-ai-training-miss-the-mark) — regulatory context
