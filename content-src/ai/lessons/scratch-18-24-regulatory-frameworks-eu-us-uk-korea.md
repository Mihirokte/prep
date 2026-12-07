---
id: scratch-18-24-regulatory-frameworks-eu-us-uk-korea
chapter: ai-ethics-safety-alignment
title: Regulatory Frameworks: EU, US, UK, Korea
minutes: 0
---
> Four primary regulatory regimes define the 2026 AI governance landscape. EU AI Act (in force 1 August 2024) — prohibited practices and AI literacy from 2 February 2025; GPAI obligations from 2 August 2025; general applicability and Article 50 transparency 2 August 2026; legacy GPAI 2 August 2027. The Digital Omnibus on AI (Regulation (EU) 2026/1744, in force 27 July 2026) moved Annex III high-risk rules to 2 December 2027 and product-embedded (Annex I) high-risk rules to 2 August 2028. Fines up to 35M EUR or 7% of worldwide turnover for prohibited practices, and 15M EUR or 3% for most other obligations, including GPAI providers. GPAI Code of Practice (10 July 2025): three chapters — Transparency, Copyright, Safety and Security — 12 commitments; AI Office enforcement powers start August 2026. UK AISI -> AI Security Institute (February 2025): rename signals narrower scope. US AISI -> CAISI (June 2025): Center for AI Standards and Innovation under NIST; "pro-innovation" posture. Korean AI Basic Act (passed December 2024, effective 22 January 2026): Article 12 provides for an AI Safety Research Institute under MSIT; other articles require transparency notices for generative and high-impact AI, safety measures above a compute threshold, high-impact AI duties, and domestic representatives for foreign AI companies.

**Prerequisites:** [Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf), [Data Provenance and Training-Data Governance](#/study/ai/scratch-18-27-data-provenance-training-governance)

## Learning Objectives

- Describe the EU AI Act risk tiers (prohibited, high-risk, general-purpose, limited-risk) and the August 2025 / August 2026 / December 2027 / August 2028 timeline after the 2026 Digital Omnibus.
- Describe the three chapters of the GPAI Code of Practice and which providers each binds.
- Describe the 2025 rebrands: UK AISI -> AI Security Institute; US AISI -> CAISI; what each rebrand implies about policy direction.
- State the core provision of Korea's AI Framework Act.

## The Problem

Lab frameworks ([Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf)) are voluntary. Regulatory frameworks are compulsory. The 2024-2026 period saw the first wave of comprehensive AI regulation enter force. Deployers must map technical controls to regulatory obligations; the mapping differs by jurisdiction.

## The Concept

### EU AI Act

**In force 1 August 2024.** Risk-tier structure:

- **Prohibited practices** (Article 5). Social scoring, real-time remote biometric identification in public (with law-enforcement exceptions), exploitative manipulation of vulnerable groups. Applied 2 February 2025. The 2026 Omnibus added a ninth prohibition on AI that generates non-consensual intimate content or child sexual abuse material, applicable from 2 December 2026.
- **High-risk systems** (Annex III). Employment, education, credit, law enforcement, justice, migration. Require conformity assessment, risk management, logging, transparency. Annex III rules apply from 2 December 2027 after the Omnibus.
- **General-Purpose AI (GPAI) models**. Applied 2 August 2025. All GPAI providers have obligations; systemic-risk GPAI (>1e25 FLOP training compute) have additional obligations.
- **Limited-risk systems**. Transparency obligations under Article 50 (AI-generated content labelling). Applied 2 August 2026.

Timeline (as of December 2026, [AI Act Service Desk](https://ai-act-service-desk.ec.europa.eu/en/ai-act/timeline/timeline-implementation-eu-ai-act)):
- 2 Feb 2025: prohibited practices + AI literacy.
- 2 Aug 2025: GPAI + governance.
- 2 Aug 2026: general applicability + Article 50 transparency + enforcement starts.
- 2 Dec 2026: new CSAM/intimate-content prohibition; deadline for Article 50(2) marking by generative systems already on the market before 2 Aug 2026.
- 2 Aug 2027: GPAI models placed on the market before 2 Aug 2025 must comply.
- 2 Dec 2027: Annex III high-risk rules.
- 2 Aug 2028: high-risk AI embedded in Annex I regulated products.

Fines (Article 99): up to 35M EUR or 7% of worldwide annual turnover for prohibited practices; up to 15M EUR or 3% for most other operator obligations, including Article 50. The Commission can fine GPAI providers up to 15M EUR or 3% (Article 101).

The Commission proposed the Digital Omnibus on AI on 19 November 2025; it entered into force on 27 July 2026 as Regulation (EU) 2026/1744 and set the fixed December 2027 and August 2028 high-risk dates.

### GPAI Code of Practice

Published 10 July 2025. Three chapters:

- **Transparency.** All GPAI providers.
- **Copyright.** All GPAI providers.
- **Safety and Security.** Only the small number of providers of systemic-risk GPAI models (Article 55).

12 commitments total: one each in Transparency and Copyright, ten in Safety and Security. A Signatory Taskforce chaired by the AI Office coordinates implementation. The AI Office's enforcement powers over GPAI providers start 2 August 2026. Signatories include Amazon, Anthropic, Google, IBM, Microsoft, Mistral and OpenAI; xAI signed only the Safety and Security chapter.

### Transparency Code for Article 50

First draft 17 December 2025. Second draft March 2026. Final version published 10 June 2026; about 190 organisations had signed by the end of July 2026 (as of December 2026, [European Commission](https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content)). Covers AI-generated content marking and labelling including deepfakes — the regulatory layer that requires [Watermarking: SynthID, Stable Signature, C2PA](#/study/ai/scratch-18-23-watermarking-synthid-stable-signature-c2pa)'s watermarking technology.

### UK AI Security Institute (February 2025)

Renamed from AI Safety Institute on 14 February 2025. The rebrand narrows scope: the government said it "will not focus on bias or freedom of speech" and will focus on serious risks with security implications (chemical and biological weapons, cyber-attacks, fraud, child sexual abuse). Open-sourced the Inspect evaluation tool (May 2024). Collaborates with Redwood ([AI Control: Safety Despite Subversion](#/study/ai/scratch-18-10-ai-control-subversion)) on control safety cases, for example "A sketch of an AI control safety case" (Korbak, Clymer, Hilton, Shlegeris, Irving, January 2025).

### US CAISI (June 2025)

Commerce Secretary Lutnick transforms NIST's AI Safety Institute into the "pro-innovation, pro-science" Center for AI Standards and Innovation (June 2025). Emphasis shifts to voluntary standards, innovation support, and evaluating national-security risks of commercial models. Domestic counterweight to EU AI Act's regulatory posture. Related executive orders: EO 14179 (23 January 2025) revoked the 2023 AI executive order and directed removal of barriers to AI leadership; EO 14365 (11 December 2025, "Ensuring a National Policy Framework for Artificial Intelligence") seeks a "minimally burdensome" national standard and challenges conflicting state AI laws ([White House](https://www.whitehouse.gov/presidential-actions/2025/12/eliminating-state-law-obstruction-of-national-artificial-intelligence-policy/)).

### Korean AI Basic Act

Full title: Framework Act on the Development of AI and Establishment of Trust. Passed 26 December 2024. Promulgated 21 January 2025. Effective 22 January 2026. Consolidates 19 separate AI bills.

Article 12 lets the Minister of Science and ICT (MSIT) operate an AI Safety Research Institute. Other provisions mandate:
- Advance notice to users of high-impact or generative AI, and labelling of AI-generated content that is hard to tell from real (Article 31).
- Risk identification and a risk management system for AI trained above a compute threshold set by decree (Article 32).
- High-impact AI duties and impact assessments (Articles 33-35).
- Domestic representatives for qualifying foreign AI companies (Article 36).
- Administrative fines up to KRW 30 million (Article 43); MSIT set a grace period of at least one year before fines.

Korea describes it as the first comprehensive AI law to take full effect; it was the second economy-wide AI statute adopted, after the EU's ([korea.net](https://www.korea.net/NewsFocus/policies/view?articleId=286183)).

### Cross-jurisdiction dynamics

- EU: strict, risk-tiered, heavy penalties. Benchmark for privacy-adjacent regulation.
- US: innovation-favouring, decentralized, states (e.g., California AB 2013 — [Data Provenance and Training-Data Governance](#/study/ai/scratch-18-27-data-provenance-training-governance)) fill federal gaps, while the December 2025 executive order pushes for federal preemption of conflicting state laws.
- UK: narrow security focus, strong evaluation infrastructure.
- Korea: MSIT-led, foreign-provider-focused.

Competing regulatory philosophies. Deployers in multiple jurisdictions have to comply with the strictest, which in 2026 is typically the EU AI Act.

### Where this fits in the Ethics, Safety & Alignment chapter

[Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf) is lab-voluntary governance; Lesson 24 is regulatory; [EchoLeak and the Emergence of CVEs for AI](#/study/ai/scratch-18-25-echoleak-cves-for-ai) is an emerging class of CVEs for AI systems; Lessons 26-27 cover documentation (cards) and training-data governance.

## Use It

No code. Read the EU AI Act primary sources: the regulation text, the GPAI Code of Practice, the UK AISI Inspect framework. Map your deployment to the applicable obligations for each jurisdiction.

## Ship It

This lesson produces `outputs/skill-regulatory-map.md`. Given a deployment description, it maps the applicable jurisdictions, the tier classifications in each, the per-jurisdiction obligations, and the deadline structure.

Source: [AI Engineering from Scratch, phase 18, 24-regulatory-frameworks-eu-us-uk-korea](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/24-regulatory-frameworks-eu-us-uk-korea), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: When did the EU AI Act enter into force, and what category applied first?
A: August 2024; prohibited practices and AI literacy applied 2 February 2025.
Q: What is the maximum monetary penalty under the EU AI Act?
A: Up to 35M EUR or 7% of worldwide annual turnover for prohibited practices; up to 15M EUR or 3% for most other obligations, including GPAI providers.
Q: Which three chapters make up the GPAI Code of Practice (10 July 2025)?
A: Transparency, Copyright, Safety and Security.
Q: What does the February 2025 UK AISI rebrand to 'AI Security Institute' signal?
A: A narrower scope focused on frontier-capability security, dropping algorithmic bias and free-speech framings.
Q: What does the US CAISI rebrand (June 2025) signal in policy direction?
A: A shift toward a 'pro-innovation, pro-science' posture, with emphasis on voluntary standards, innovation support and national-security evaluations rather than broad safety framing.
Q: What is the headline obligation in Korea's AI Basic Act (effective January 2026)?
A: Article 12 provides for an AI Safety Research Institute under MSIT; the Act also requires transparency notices for generative and high-impact AI, safety measures, high-impact AI duties, and domestic representatives for foreign providers.
```

===DEEPER===
## Exercises

1. Read the EU AI Act (regulation 2024/1689) and the GPAI Code of Practice (10 July 2025). Identify three obligations that apply to every GPAI provider and three that apply only to systemic-risk GPAI.

2. A deployment is made by a US company, runs on EU infrastructure, and serves Korean users. Which three jurisdictions' rules apply, and which rule binds on each substantive question?

3. The UK AI Security Institute's rename narrows scope. Argue for and against the narrower framing. Identify the policy assumption each position depends on.

4. CAISI's "pro-innovation" framing is a departure from the 2022-2024 AI safety institute model. Identify two measurable policy shifts that would follow from this framing.

5. Korea's AI Basic Act requires domestic representatives for foreign providers. Describe the operational implications for a Bay Area company serving Korean users.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| EU AI Act | "the regulation" | Risk-tier-based horizontal AI regulation; in force Aug 2024 |
| GPAI | "general-purpose AI" | Large foundation models; systemic-risk subset has additional obligations |
| Article 50 | "transparency obligations" | AI-generated content labelling; applies Aug 2026 (Dec 2026 for marking by legacy systems) |
| UK AISI | "AI Security Institute" | Renamed Feb 2025; narrower frontier-security focus |
| CAISI | "US center for AI standards" | Renamed Jun 2025 from AI Safety Institute; pro-innovation posture |
| Korean AI Basic Act | "MSIT horizontal regulation" | Comprehensive AI law; effective 22 Jan 2026 |
| Systemic-risk GPAI | "the 1e25 FLOP threshold" | Additional obligations tier; a small number of providers bound |

## Further Reading

- [EU AI Act text (Regulation 2024/1689)](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai) — the regulation and timeline
- [AI Act Service Desk — implementation timeline after the Digital Omnibus](https://ai-act-service-desk.ec.europa.eu/en/ai-act/timeline/timeline-implementation-eu-ai-act) — current dates
- [GPAI Code of Practice (10 July 2025)](https://digital-strategy.ec.europa.eu/en/library/final-version-general-purpose-ai-code-practice) — three-chapter code
- [UK AI Security Institute (renamed Feb 2025)](https://www.gov.uk/government/organisations/ai-security-institute) — official page
- [CSET — English translation of South Korea's AI Framework Act (2025)](https://cset.georgetown.edu/publication/south-korea-ai-law-2025/) — Korean law text
