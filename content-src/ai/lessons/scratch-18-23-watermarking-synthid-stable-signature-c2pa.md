---
id: scratch-18-23-watermarking-synthid-stable-signature-c2pa
chapter: ai-ethics-safety-alignment
title: Watermarking: SynthID, Stable Signature, C2PA
minutes: 0
---
> Three technologies structure 2026 AI-generated-content provenance. SynthID (Google DeepMind) — image watermarking launched August 2023, text+video May 2024 (Gemini + Veo), text open-sourced October 2024 via Responsible GenAI Toolkit (SynthID-Text, Dathathri et al., Nature 2024), SynthID Detector portal across modalities May 2025 (opened to everyone in 2026), image verification in the Gemini app November 2025 alongside Nano Banana Pro (Gemini 3 Pro Image). Text watermarking adjusts next-token sampling probabilities imperceptibly; image/video watermarks survive compression, cropping, filters, frame-rate changes. Stable Signature (Fernandez et al., ICCV 2023, arXiv:2303.15435) — fine-tunes the latent diffusion decoder so every output contains a fixed message; cropped (10% of content) generated images detected >90% at FPR<1e-6. Follow-up "Stable Signature is Unstable" (arXiv:2405.07145, May 2024) — fine-tuning removes the watermark while preserving quality. C2PA — cryptographically signed, tamper-evident metadata standard (C2PA 2.2 Explainer 2025; technical specification 2.5 current as of December 2026). Watermarking and C2PA are complementary: metadata can be stripped but carries richer provenance; watermarks persist through transcoding but carry less information.

**Prerequisites:** [Pre-Training a Mini GPT (124M Parameters)](#/study/ai/scratch-10-04-pre-training-mini-gpt), [Information Theory](#/study/ai/scratch-01-09-information-theory)

## Learning Objectives

- Describe token-level watermarking (Kirchenbauer-style, the principle behind SynthID-Text) and the mechanism by which it is detectable.
- Describe Stable Signature and the 2024 removal attack that broke it.
- State C2PA's role and why it is complementary to watermarking.
- Describe the key limitations: model-specific signal, robustness under paraphrase, and meaning-preserving attacks on SynthID-Text (arXiv:2508.20228).

## The Problem

2023-2024 saw deepfakes and AI-generated content enter political and consumer contexts at scale. Watermarking is the proposed technical provenance signal: mark generations at creation time, detect them later. 2025 evidence: no watermark is unconditionally robust, but layered with C2PA metadata the combination provides a usable provenance story.

## The Concept

### Text watermarking (Kirchenbauer-style)

The Kirchenbauer et al. 2023 green-list mechanism, the simplest token-level scheme:

1. At each decoding step, hash the previous K tokens to produce a pseudorandom partition of the vocabulary into "green" and "red" sets.
2. Bias sampling toward the green set by adding δ to green logits.
3. The generation contains more green tokens than chance would produce.

Detection: rehash each prefix, count green tokens in the generation, compute a z-score. The z-score is >0 for watermarked text, ~0 for human text.

Properties:
- Imperceptible to readers (δ is small enough that quality loss is minor).
- Detectable with access to the vocabulary partition function.
- Not robust to paraphrase — rewriting the text destroys the signal.

SynthID-Text (Dathathri et al., Nature, October 2024) is Google's production scheme. It works on the same principle (a keyed pseudorandom function of the preceding tokens biases sampling, and a detector scores the text) but uses tournament sampling instead of a green/red split. It was open-sourced in October 2024 via Google's Responsible GenAI Toolkit.

### Stable Signature (image)

Fernandez et al. ICCV 2023. Fine-tune the latent diffusion decoder so every generated image contains a fixed binary message embedded in the latent representation. Detection is decoded from the latent with a neural decoder. Cropped (to 10% of content) images detected >90% at FPR<1e-6.

May 2024 "Stable Signature is Unstable" (arXiv:2405.07145): fine-tuning the decoder removes the watermark while preserving image quality. Adversarial post-generation fine-tuning is cheap; the watermark's adversarial robustness is limited.

### SynthID Detector and Gemini verification (2025-2026)

May 2025: Google announced the SynthID Detector portal, which scans uploaded images, audio, video or text made with Google AI and highlights the parts most likely watermarked; it started with early testers. November 2025: alongside Nano Banana Pro (Gemini 3 Pro Image), the Gemini app can check uploaded images for SynthID, and Nano Banana Pro images carry C2PA metadata. In 2026 Google opened the Detector to everyone, covering images, video and audio from Google and partners including OpenAI, NVIDIA, Kakao and Apple (as of December 2026, [Google blog](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/synth-id-ai-content/)).

### C2PA

Coalition for Content Provenance and Authenticity. Cryptographically signed tamper-evident metadata standard. C2PA 2.2 Explainer (2025); the technical specification is at version 2.5 (October 2026) as of December 2026 ([C2PA specifications](https://spec.c2pa.org/specifications/specifications/2.5/specs/C2PA_Specification.html)). A C2PA manifest records provenance claims (who created, when, what transformations) signed by the creator's key.

Complementary to watermarking:
- Metadata can be stripped; watermarks cannot (easily).
- Metadata is rich (full provenance chain); watermarks carry bits.
- C2PA depends on platform adoption; watermarks embed automatically.

Google uses both: SynthID verification in Search, the Gemini app and Chrome, and C2PA metadata on Nano Banana Pro images in the Gemini app, Vertex AI and Google Ads.

### Limitations

- **Model-specific.** SynthID watermarks generations from SynthID-enabled models. A generation from a model without SynthID is not watermarked, so "no SynthID signal" is not proof of authenticity.
- **Paraphrase.** Text watermarks do not survive meaning-preserving paraphrase.
- **Transformation attacks.** arXiv:2508.20228 (TrustCom 2025) shows meaning-preserving attacks (paraphrasing, copy-paste edits, back-translation) significantly degrade SynthID-Text detectability.
- **Fine-tune removal.** Per "Stable Signature is Unstable," post-generation fine-tuning removes embedded watermarks.

### EU AI Act Article 50

Code of Practice on Transparency of AI-generated Content (first draft December 2025, second draft March 2026, final published 10 June 2026). Article 50 transparency obligations apply from 2 August 2026; generative systems already on the market before that date had until 2 December 2026 to meet the Article 50(2) machine-readable marking duty. About 190 organisations had signed the Code by the end of July 2026 (as of December 2026, [European Commission](https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content), [AI Act Service Desk timeline](https://ai-act-service-desk.ec.europa.eu/en/ai-act/timeline/timeline-implementation-eu-ai-act)). The regulatory layer that requires the technical layer. Deepfakes must be labeled.

### Where this fits in the Ethics, Safety & Alignment chapter

Lessons 22-23 are about what the model emits (private data, provenance signal). [Data Provenance and Training-Data Governance](#/study/ai/scratch-18-27-data-provenance-training-governance) covers training-data governance. [Regulatory Frameworks: EU, US, UK, Korea](#/study/ai/scratch-18-24-regulatory-frameworks-eu-us-uk-korea) is the regulatory framework that requires these technical measures.

## Use It

`code/main.py` builds a toy text watermark. Tokens are integers 0..N-1; watermarked sampling biases toward the hash-defined green set. A detector computes the green-token z-score. You can observe detection at 1000-token generations, watch paraphrase destroy the signal, and measure the false-positive rate on human text.

## Ship It

This lesson produces `outputs/skill-provenance-audit.md`. Given a content deployment with a provenance claim, it audits: the watermark mechanism (if any), the C2PA signing chain (if any), the adversarial robustness of each, and the per-modality coverage.

Source: [AI Engineering from Scratch, phase 18, 23-watermarking-synthid-stable-signature-c2pa](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/23-watermarking-synthid-stable-signature-c2pa), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: How does Kirchenbauer-style token watermarking embed a signal?
A: At each decoding step, hash the previous K tokens to partition the vocabulary into green/red sets and bias sampling toward green; detection counts green tokens via a z-score.
Q: What is the primary limitation of text watermarks against paraphrase?
A: Rewording or paraphrasing the text destroys the green-token statistical signal.
Q: What does Stable Signature (Fernandez et al., ICCV 2023) do?
A: Fine-tunes the latent diffusion decoder so every generated image carries a fixed embedded message detectable from the latent.
Q: What does the May 2024 'Stable Signature is Unstable' result demonstrate?
A: Post-generation fine-tuning of the decoder can remove the watermark while preserving image quality, undermining adversarial robustness.
Q: How are C2PA metadata and watermarking complementary?
A: Metadata can be stripped but carries rich provenance chain; watermarks persist through transcoding but carry few bits; layered, they provide a usable provenance story.
Q: Why is 'no SynthID signal' NOT proof of authenticity (human origin)?
A: Because SynthID only watermarks generations from SynthID-enabled models; content from any model without SynthID is unwatermarked by default.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Report z-scores for watermarked 1000-token generation vs human-authored text. Identify the false-positive rate at the 95% confidence threshold.

2. Implement a paraphrase attack that replaces 30% of tokens with synonyms. Re-measure the z-score.

3. Read Kirchenbauer et al. 2023 Section 6 on robustness. Why do text watermarks fail under paraphrase but image watermarks survive cropping?

4. Design a deployment that uses SynthID-Text + C2PA metadata. Describe the provenance chain a consumer sees. Identify one failure mode of each component.

5. The 2024 "Stable Signature is Unstable" result shows fine-tuning removes the image watermark. Design a deployment control that limits this attack — for example, require signed releases of fine-tuned checkpoints.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| SynthID | "Google's watermark" | Cross-modal provenance signal; text, image, audio, video |
| Token watermark | "Kirchenbauer-style" | Biased-sampling text watermark detectable via green-token z-score |
| Stable Signature | "image watermark" | Fine-tuned-decoder watermark; ICCV 2023 |
| C2PA | "the metadata standard" | Cryptographically signed tamper-evident provenance metadata |
| Paraphrase robustness | "does rewording break it" | Text watermark property; currently limited |
| Fine-tune removal | "adversarial unwatermark" | Attack that removes image watermark via decoder fine-tuning |
| Cross-modal detector | "SynthID Detector" | Verification portal across modalities; announced May 2025, open to everyone in 2026 |

## Further Reading

- [Kirchenbauer et al. — A Watermark for Large Language Models (ICML 2023, arXiv:2301.10226)](https://arxiv.org/abs/2301.10226) — the token-watermark mechanism
- [Fernandez et al. — Stable Signature (ICCV 2023, arXiv:2303.15435)](https://arxiv.org/abs/2303.15435) — image watermark paper
- ["Stable Signature is Unstable" (arXiv:2405.07145)](https://arxiv.org/abs/2405.07145) — the removal attack
- [Dathathri et al. — Scalable watermarking for identifying large language model outputs (Nature, 2024)](https://www.nature.com/articles/s41586-024-08025-4) — SynthID-Text
- [Google DeepMind — SynthID](https://deepmind.google/models/synthid/) — the cross-modal watermark
- [C2PA 2.2 Explainer (2025)](https://spec.c2pa.org/specifications/specifications/2.2/explainer/Explainer.html) — metadata standard
- [EU Code of Practice on Transparency of AI-generated Content (June 2026)](https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content) — Article 50 code
