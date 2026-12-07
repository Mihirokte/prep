# ethics-b1

| lesson | checked | changed | removed |
|---|---|---|---|
| scratch-18-17-wmdp-dual-use-evaluation | 15 | 9 | 1 |
| scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf | 24 | 12 | 1 |
| scratch-18-19-model-welfare-research | 12 | 9 | 1 |
| scratch-18-20-bias-representational-harm | 17 | 7 | 2 |
| scratch-18-21-fairness-criteria-group-individual-counterfactual | 11 | 3 | 1 |
| scratch-18-22-differential-privacy-for-llms | 14 | 6 | 2 |
| scratch-18-23-watermarking-synthid-stable-signature-c2pa | 18 | 9 | 0 |
| scratch-18-24-regulatory-frameworks-eu-us-uk-korea | 30 | 15 | 4 |
| scratch-18-25-echoleak-cves-for-ai | 21 | 10 | 4 |
| scratch-18-26-model-system-dataset-cards | 14 | 6 | 1 |
| scratch-18-27-data-provenance-training-governance | 17 | 6 | 1 |
| scratch-18-28-alignment-research-ecosystem | 20 | 11 | 4 |
| scratch-18-29-moderation-systems-openai-perspective-llamaguard | 16 | 9 | 1 |
TOTALS checked=229 changed=112 removed=23

## Corrections
- scratch-18-17: "4,157 questions: bio 1,520 / cyber 2,225 / chem 412" -> "3,668 released: bio 1,273 / cyber 1,987 / chem 408 (4,157 was the first preprint)". Source: https://arxiv.org/abs/2403.03218 , https://datasets-server.huggingface.co/size?dataset=cais/wmdp , https://proceedings.mlr.press/v235/li24bc.html
- scratch-18-17: "RMU applied to LLaMa-2-7B, MMLU within a few points" -> "Zephyr-7B and Yi-34B; overall MMLU/MT-Bench largely kept, virology and computer security drop". Source: https://arxiv.org/html/2403.03218v8
- scratch-18-17: "RMU is the baseline for every subsequent unlearning paper" -> "released as a baseline for later work". Source: https://arxiv.org/abs/2403.03218
- scratch-18-17: "'on the cusp' said by Preparedness Framework v2" -> "said in OpenAI deep research (Feb 2025) and o3/o4-mini (Apr 2025) system cards". Source: https://cdn.openai.com/pdf/2221c875-02dc-4789-800b-e7758f3722c1/o3-and-o4-mini-system-card.pdf , https://cdn.openai.com/deep-research-system-card.pdf
- scratch-18-17: "2024 mild uplift (OpenAI and Anthropic)" -> "OpenAI January 2024 study: GPT-4 'at most a mild uplift'". Source: https://openai.com/research/building-an-early-warning-system-for-llm-aided-biological-threat-creation
- scratch-18-17: "2.53x uplift (source RSP v3.0)" -> "Claude Opus 4 system card s7.2.4.1, 2.53x vs 2.8x rule-out bar, could not rule out ASL-3". Source: https://www-cdn.anthropic.com/6d8a8055020700718b0c49369f60816ba2a7c285.pdf
- scratch-18-17: "WMDP Section 5 (RMU methodology)" -> "Section 4"; "bio-uplift CCL" -> "CBRN uplift CCL"; Further Reading links updated (o3 system card, Claude 4 system card, RSP v3.4 as of Dec 2026). Sources: as above, https://www.anthropic.com/responsible-scaling-policy
- scratch-18-18: "RSP v3.0 (Feb 2026) introduces ASL-1..5+" -> "ASLs date from v1.0 (2023, loosely modeled on BSL); v3.0 is a rewrite keeping ASLs only for present safeguards; current v3.4 (as of Dec 2026)". Source: https://www.anthropic.com/responsible-scaling-policy , https://www.anthropic.com/news/anthropics-responsible-scaling-policy
- scratch-18-18: "ASL-4 = AI R&D-2 threshold; ASL-5 = advanced AI R&D" -> "v2.1 (Mar 2025) split AI R&D into AI R&D-4 (automate entry-level research) and AI R&D-5 (dramatic acceleration)". Source: https://www.anthropic.com/responsible-scaling-policy
- scratch-18-18: "AI R&D disaggregation and affirmative case new in v3.0" -> "disaggregation in v2.1; affirmative case pre-dates v3.0". Source: same
- scratch-18-18: "Risk Reports quarterly" -> "every 3-6 months, external review in certain circumstances"; added v3 structure (company plans vs industry recommendations, four threshold rows, Appendix A competitor-contingent commitments). Source: https://www.anthropic.com/news/responsible-scaling-policy-v3 , RSP v3.4 PDF https://www-cdn.anthropic.com/files/4zrzovbb/website/0bacdc8440ea96e62a8766d99ebe1d4eea6d5f3a.pdf
- scratch-18-18: PF adjustment clause wording made precise (confirm landscape changed, publicly acknowledge); added "PF v2 still current as of Dec 2026; Aug 2026 OpenAI said it will evolve it after Astra may meet Critical cyber". Source: https://openai.com/index/updating-our-preparedness-framework/ , https://openai.com/index/pacing-model-development-cyber-capabilities
- scratch-18-18: "FSF CCLs: Bioweapon Uplift, Cyber, ML R&D, Harmful Manipulation" -> "CBRN, Cyber, ML R&D, Harmful Manipulation, Misalignment (exploratory)"; added v3.1 (17 Apr 2026, Tracked Capability Levels). Source: https://storage.googleapis.com/deepmind-media/DeepMind.com/Blog/strengthening-our-frontier-safety-framework/frontier-safety-framework_3.pdf , https://deepmind.google/frontier-safety/
- scratch-18-18: "FSF v2 added Deceptive Alignment section" -> "approach to deceptive alignment risk; high security levels for ML R&D CCLs". Source: https://deepmind.google/blog/updating-the-frontier-safety-framework/
- scratch-18-18: competitor clauses made specific for each lab. Sources: as above
- scratch-18-18: "safety case pillars monitoring/illegibility/incapability" -> "Balesni et al. 2024: scheming inability, harm inability, harm control (+ alignment)" (objective, recall, exercise updated). Source: https://arxiv.org/abs/2411.03336
- scratch-18-18: METR Common Elements link -> December 2025 update URL. Source: https://metr.org/blog/2025-12-09-common-elements-of-frontier-ai-safety-policies/
- scratch-18-19: "hired Kyle Fish (April 2025 program)" -> "hired September 2024". Source: https://www.transformernews.ai/p/anthropic-ai-welfare-researcher , https://time.com/collections/time100-ai-2025/7305847/kyle-fish/
- scratch-18-19: "Chalmers et al. 'Near-term AI Consciousness and Moral Status'" -> "'Taking AI Welfare Seriously' (Long, Sebo et al., with Chalmers, Nov 2024); Anthropic supported an early project". Source: https://arxiv.org/abs/2411.00986 , https://www.anthropic.com/research/exploring-model-welfare
- scratch-18-19: end-conversation details -> consumer interfaces, last resort, announced Aug 2025; cases reworded to source; "internal rating" -> "self-reported and behavioural preferences". Source: https://www.anthropic.com/research/end-subset-conversations
- scratch-18-19: "Fish's attractor; consistently converge even from adversarial setups" -> "Claude Opus 4 system card s5.5.2; ~13% of task-based evals within 50 turns". Source: Claude 4 system card PDF above
- scratch-18-19: "four commitments" list reworded to the posture actually stated; Further Reading fixed (spiritual bliss link pointed at the wrong page; Eleos URL). Sources: above, https://eleosai.org/research
- scratch-18-20: "An et al.: GPT-4o penalizes Black women more" -> "LLMs score female candidates higher, Black male candidates lower (~361,000 resumes)". Source: https://pubmed.ncbi.nlm.nih.gov/40144775/
- scratch-18-20: WinoIdentity details (25 markers, 10 attributes, 245,700 prompts, Coreference Confidence Disparity, up to 40%). Source: https://arxiv.org/abs/2508.07111
- scratch-18-20: "Ahsan & Wallace 2025: race features identified and suppressed" -> "ICLR 2026; steering helps in simple settings, marginal on realistic clinical tasks". Source: https://arxiv.org/abs/2511.00177
- scratch-18-20: "UniBias (ACL), attention heads, identity-class debiasing" -> "NeurIPS 2024; masks attention heads and FFN vectors; targets ICL label bias". Source: https://arxiv.org/abs/2405.20612
- scratch-18-20: Yu & Ananiadou description aligned to paper (gender vs general neurons). Source: https://arxiv.org/abs/2501.14457
- scratch-18-20: meta-critique -> "AIES 2025; 189 papers; 79.9% gender, 30.2% race, 20.6% age, 19.1% religion, 13.2% nationality". Source: https://arxiv.org/abs/2508.11067
- scratch-18-21: "NeurIPS 2024 result" -> attributed to Zhou et al., "Counterfactual Fairness by Combining Factual and Counterfactual Predictions", minimal performance loss, excess risk depends on causal mechanism. Source: https://proceedings.neurips.cc/paper_files/paper/2024/hash/558da25ef295121e2d79209a95e45436-Abstract-Conference.html
- scratch-18-21: "backtracking avoids a legal ban on intervening on protected attributes" -> "Bynum, Loftus, Stoyanovich: race interventions may not fit the interventional formalism; hold attributes fixed, vary initial conditions". Source: https://arxiv.org/abs/2401.13935
- scratch-18-21: ICLR Blogposts title added. Source: https://iclr-blogposts.github.io/2024/blog/fairness-ai-two-phil-or-just-one/
- scratch-18-22: "Duan et al.: inserted canaries" -> "existing MIAs on Pile-trained pre-training data barely beat random (COLM 2024)". Source: https://arxiv.org/abs/2402.07841
- scratch-18-22: "Kowalczyk et al. (arXiv:2503.06808)" -> "Panda, Tang, Nasr, Choquette-Choo, Mittal (ICLR 2025); stronger canaries, eps~1 audit vs theoretical eps=4; 49.6% vs 4.2% TPR@1%FPR". Source: https://arxiv.org/abs/2503.06808
- scratch-18-22: "Nasr et al. 2025" -> "Nasr et al., ICLR 2025 (arXiv Nov 2023); divergence attack 150x". Source: https://arxiv.org/abs/2311.17035 , https://iclr.cc/virtual/2025/poster/27894
- scratch-18-22: PMixED description -> ensemble distributions projected around a public model, sampled; beats DP-SGD at eps=8. Source: https://arxiv.org/abs/2403.15638
- scratch-18-22: LoRA+DP-SGD claim grounded in Google Research 2024 (parameter-efficient DP fine-tuning gives better DP synthetic data). Source: https://research.google/blog/protecting-users-with-differentially-private-synthetic-training-data/
- scratch-18-23: "SynthID-text = Kirchenbauer green list productionized by Google" -> "SynthID-Text uses tournament sampling (Dathathri et al., Nature 2024); Kirchenbauer is the simpler green-list scheme". Source: https://www.nature.com/articles/s41586-024-08025-4
- scratch-18-23: "unified multi-media detector Nov 2025 with Gemini 3 Pro, one API" -> "SynthID Detector portal May 2025; Gemini app image verification + C2PA on Nano Banana Pro, Nov 2025; Detector opened to everyone in 2026 incl. partner content (as of Dec 2026)". Source: https://blog.google/technology/ai/google-synthid-ai-content-detector , https://blog.google/innovation-and-ai/products/ai-image-verification-gemini-app/ , https://blog.google/innovation-and-ai/models-and-research/google-deepmind/synth-id-ai-content/
- scratch-18-23: C2PA version -> technical spec 2.5 (Oct 2026) current as of Dec 2026; explainer URL moved to spec.c2pa.org. Source: https://spec.c2pa.org/specifications/specifications/2.5/specs/C2PA_Specification.html
- scratch-18-23: "Google: Search, Ads, About this image" -> "SynthID verification in Search, Gemini app, Chrome; C2PA on Nano Banana Pro in Gemini app, Vertex AI, Google Ads". Source: Google blogs above
- scratch-18-23: "arXiv:2508.20228 breaks text and many image watermarks" -> "meaning-preserving attacks degrade SynthID-Text (TrustCom 2025)". Source: https://arxiv.org/abs/2508.20228
- scratch-18-23: "Article 50 Code in draft as of April 2026, final expected June 2026" -> "final published 10 June 2026; ~190 signatories by end July 2026; Art. 50 applies 2 Aug 2026, legacy-system marking deadline 2 Dec 2026". Source: https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content , https://ai-act-service-desk.ec.europa.eu/en/ai-act/timeline/timeline-implementation-eu-ai-act
- scratch-18-24: "embedded high-risk 2 Aug 2027; Commission proposed 16 months" -> "Digital Omnibus (Reg. 2026/1744, in force 27 Jul 2026): Annex III 2 Dec 2027, Annex I 2 Aug 2028; new CSAM/intimate-content prohibition 2 Dec 2026". Source: https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai , AI Act Service Desk timeline above
- scratch-18-24: "penalties up to 15M EUR / 3% from Aug 2026" -> "35M/7% for prohibited practices; 15M/3% for most other obligations incl. Art. 50; Commission fines GPAI up to 15M/3%". Source: https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-99 , https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-101
- scratch-18-24: legacy GPAI 2 Aug 2027 confirmed and Art. 111(4) transition added. Source: https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-111
- scratch-18-24: GPAI Code details: 12 commitments (1+1+10); signatories listed; AI Office enforcement from Aug 2026. Source: https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai (chapter PDFs)
- scratch-18-24: Transparency Code final 10 June 2026. Source: Commission page above
- scratch-18-24: UK AISI rename dated 14 Feb 2025 with quoted scope; Redwood collaboration example (Korbak et al. 2025). Source: https://www.gov.uk/government/news/tackling-ai-security-risks-to-unleash-growth-and-deliver-plan-for-change , https://arxiv.org/abs/2501.17315 , https://www.gov.uk/government/news/ai-safety-institute-releases-new-ai-safety-evaluations-platform
- scratch-18-24: CAISI framing -> Lutnick's "pro-innovation, pro-science"; added EO 14179 (23 Jan 2025) and EO 14365 (11 Dec 2025) on state-law preemption. Source: https://www.nist.gov/document/nist-announcements-june-2025 , https://www.whitehouse.gov/presidential-actions/2025/12/eliminating-state-law-obstruction-of-national-artificial-intelligence-policy/ , https://www.whitehouse.gov/wp-content/uploads/2025/12/eo-14365.pdf
- scratch-18-24: Korea: "Article 12 establishes AISI and mandates local reps, risk assessment" -> "Art. 12 AI Safety Research Institute; Art. 31 transparency; Art. 32 compute-threshold safety; Arts. 33-35 high-impact; Art. 36 domestic representative; Art. 43 fines up to KRW 30M; >=1 year fine grace period; passed 26 Dec 2024, promulgated 21 Jan 2025, effective 22 Jan 2026". Source: https://cset.georgetown.edu/wp-content/uploads/t0625_south_korea_ai_law_EN.pdf , https://www.korea.net/NewsFocus/policies/view?articleId=286183 , https://iapp.org/news/a/analyzing-south-korea-s-framework-act-on-the-development-of-ai
- scratch-18-24: "first Asian comprehensive horizontal AI regulation" -> "Korea calls it the first comprehensive AI law to take full effect; second adopted after the EU". Source: korea.net above, https://biz.chosun.com/en/en-it/2024/12/26/66W2Z3RX6FE7FMPXMR73T26SKY/
- scratch-18-25: "patched June 2025" -> "fixed server-side May 2025, disclosed 11 June 2025"; CVSS 9.3 (Microsoft CNA) vs 7.5 (NVD). Source: https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2025-32711 , https://arxiv.org/abs/2509.10540
- scratch-18-25: attack steps 4-5 (MFA codes in a Mermaid diagram) -> reference-style Markdown image, auto-fetch, Microsoft Teams preview proxy on CSP allowlist. Source: https://arxiv.org/html/2509.10540v1
- scratch-18-25: "CamoLeak by Aim Labs, CVE undisclosed by Microsoft" -> "Omer Mayraz, Legit Security; CVSS 9.6 is the researcher's score; no CVE listed; pre-signed Camo URL dictionary". Source: https://www.legitsecurity.com/blog/camoleak-critical-github-copilot-vulnerability-leaks-private-source-code
- scratch-18-25: CVE-2025-53773 -> "command injection, local code execution, CVSS 7.8, published 12 Aug 2025, VS 2022 <17.14.12; settings.json autoApprove". Source: https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2025-53773 , https://embracethered.com/blog/posts/2025/github-copilot-remote-code-execution-via-prompt-injection/
- scratch-18-25: NIST position -> NIST AI 100-2 E2025 taxonomy (direct and indirect prompt injection); OWASP LLM01:2025 confirmed. Source: https://csrc.nist.gov/pubs/ai/100/2/e2025/final , https://genai.owasp.org/llmrisk/llm01-prompt-injection/
- scratch-18-25: XPIA expansion -> "Cross Prompt Injection Attempt"; "Aim Labs Scope Violation framework (arXiv:2509.10540)" -> paper is by Reddy & Gujral (AAAI Fall Symposium 2025). Source: https://arxiv.org/abs/2509.10540
- scratch-18-26: Oreamuno 0.3% given context (of documented cards; 39.62% of models documented). Source: https://arxiv.org/abs/2312.15058
- scratch-18-26: Liang "up to 29% download increase" -> "29.0% weekly-download rise, diff-in-diff, 32,111 cards, Nature Machine Intelligence 2024". Source: https://arxiv.org/abs/2402.05160
- scratch-18-26: CardGen -> NAACL 2024, CardBench 4.8k/1.4k. Source: https://arxiv.org/abs/2405.06258
- scratch-18-26: Jouneaux -> Jouneaux & Cabot, DSL for energy, carbon, water. Source: https://arxiv.org/abs/2507.19559
- scratch-18-26: "GPAI Transparency chapter requires model cards" -> "Model Documentation Form". Source: https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai
- scratch-18-26: Sidhpurwala 2024 / Blueprints of Trust details (HASC, ASH IDs, ISO/IEC 42001 comparison). Source: https://arxiv.org/abs/2411.12275 , https://arxiv.org/abs/2509.20394
- scratch-18-27: "AI Act requires machine-readable opt-out standards" -> "Art. 53 copyright policy respecting TDM rights reservations; Code names robots.txt (RFC 9309) and other machine-readable protocols". Source: Copyright chapter PDF via https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai
- scratch-18-27: Irish DPC "accepts" -> "training went ahead from 27 May 2025 after DPC-recommended safeguards; report due Oct 2025". Source: https://dataprotection.ie/en/news-media/latest-news/dpc-statement-meta-ai
- scratch-18-27: Consent in Crisis "about 25% of top sources" -> "~5% of C4 tokens, 28%+ of critical C4 sources fully restricted; 45% of C4 by ToS; 14,000 domains". Source: https://arxiv.org/abs/2407.14933
- scratch-18-27: Further Reading: DPC, ICO (updated 23 Sept 2025), arXiv link added. Source: https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2024/09/our-statement-on-changes-to-linkedin-ai-data-policy/
- scratch-18-28: MATS "527+ researchers, 180+ papers, 10K+ citations, h-index 47" -> "707 researchers, 260+ papers, 28,000+ citations, h-index 65 (as of Dec 2026)"; 12-week fellowship in Berkeley/London; independent 501(c)(3). Source: https://www.matsprogram.org/
- scratch-18-28: "Redwood founded by Buck Shlegeris" -> "CEO Buck Shlegeris". Source: https://www.redwoodresearch.org/team
- scratch-18-28: Apollo decomposition "misalignment, goal-directedness, situational awareness" -> "goal-directedness, situational awareness, scheming reasoning". Source: https://arxiv.org/abs/2412.04984
- scratch-18-28: anti-scheming collaboration citation (arXiv:2509.15541, Sept 2025); safety-case paper title/lead; METR co-author named (Joshua Clymer, METR); Common Elements dated Aug 2024 / Dec 2025 with new URL; Redwood + UK AISI paper named. Sources: https://arxiv.org/abs/2509.15541 , https://arxiv.org/pdf/2411.03336v2 , https://metr.org/blog/2025-12-09-common-elements-of-frontier-ai-safety-policies/ , https://arxiv.org/abs/2501.17315
- scratch-18-29: omni-moderation date (Sept 2024), 42% wording (internal 40-language eval), "free for most developers" -> "free to use"; added inline `moderation` parameter in Responses/Chat Completions (as of Dec 2026). Source: https://openai.com/index/upgrading-the-moderation-api-with-our-new-multimodal-moderation-model/ , https://developers.openai.com/api/docs/guides/moderation
- scratch-18-29: Llama Guard "14 MLCommons hazards" -> "13 MLCommons hazards + Code Interpreter Abuse (S1-S14)"; LG4 12B dense, pruned from Llama 4 Scout, April 2025. Source: https://github.com/meta-llama/PurpleLlama/blob/main/Llama-Guard3/8B/MODEL_CARD.md , https://huggingface.co/blog/llama-guard-4
- scratch-18-29: Perspective API -> sunsetting; requests until Feb 2026; service ends after 31 Dec 2026; no migration support (as of Dec 2026). Attributes confirmed. Source: https://perspectiveapi.com/ , https://github.com/jigsaw-nora/perspectiveapi/blob/master/2-api/models.md
- scratch-18-29: Azure Content Moderator "retired February 2027" -> "retired 15 March 2027" (recall answer already said March; body/exercise/summary now match). Source: https://learn.microsoft.com/en-us/azure/ai-services/content-moderator/overview

## Removed
- scratch-18-17: "Anthropic 2024 evaluations reported mild uplift". Why: only OpenAI's Jan 2024 study uses that finding; no Anthropic 2024 source found.
- scratch-18-18: "safety-case pillars: monitoring, illegibility, incapability". Why: searched for this framework; no source uses it. Replaced with the Balesni et al. arguments.
- scratch-18-19: "the welfare program has a separate budget from safety" (and "Anthropic's response" framing). Why: not in any Anthropic post or system card found.
- scratch-18-20: "WinoIdentity (COLM 2025)" venue. Why: arXiv and OpenReview PDF show no venue; could not confirm COLM acceptance.
- scratch-18-20: "disability, migration status, multi-lingual identity receive far less attention". Why: not the axes the AIES paper reports; replaced with its measured shares.
- scratch-18-21: "accuracy cost depends on the magnitude of the sensitive-attribute coefficient". Why: NeurIPS paper abstract says it depends on the causal mechanism; coefficient claim not found.
- scratch-18-22: "(ACM 2025)" citation for LoRA+DP-SGD as standard. Why: no identifiable source.
- scratch-18-22: "Differential Privacy Reversal via LLM Feedback" attack (section, objective, recall, key term). Why: only a Substack post found, no paper; also conflicts with DP post-processing. Replaced with confidence-score MIA (Shokri et al. 2017).
- scratch-18-24: "systemic-risk GPAI estimated 5-15 companies". Why: not on Commission pages or Q&A found; replaced with "a small number of providers".
- scratch-18-24: "until Aug 2026 good-faith compliance is accepted". Why: not found on the Commission code page.
- scratch-18-24: CAISI "'pro-growth' per VP Vance's Paris remarks". Why: Commerce/NIST describe CAISI as "pro-innovation, pro-science"; no source links CAISI to the Vance quote.
- scratch-18-24: CAISI "reduced emphasis on pre-deployment evaluation". Why: no primary source; CAISI still evaluates models.
- scratch-18-25: "Subject looks routine ('Q4 update')". Why: not in EchoLeak write-ups.
- scratch-18-25: "MFA codes summarized in a Mermaid diagram". Why: EchoLeak chain used reference-style Markdown images and a Teams proxy; no Mermaid/MFA in sources.
- scratch-18-25: "first rated low; Aim Labs escalated to 9.3 with MFA PoC". Why: not in NVD, arXiv paper or other sources; replaced with the Microsoft 9.3 vs NVD 7.5 discrepancy.
- scratch-18-25: NIST quote "generative AI's greatest security flaw". Why: no NIST document with that wording found.
- scratch-18-26: "emerging ISO standards" for sustainability cards. Why: not in Jouneaux & Cabot.
- scratch-18-27: "C2PA 'No AI Training' claim" as a Code-required signal. Why: GPAI Copyright chapter names robots.txt and generic metadata only; C2PA 2.5 core spec has no training assertion.
- scratch-18-28: "Summer 2024 cohort ~90 scholars + 40 mentors". Why: not on current MATS site; no primary found.
- scratch-18-28: "~80% of pre-2025 alumni on safety/security". Why: not on MATS site; no primary found.
- scratch-18-28: "200+ alumni at Anthropic, DeepMind, OpenAI, UK AISI...". Why: same.
- scratch-18-28: "Redwood advises DeepMind and Anthropic on evaluation design". Why: no source found.
- scratch-18-29: "Azure AI Content Safety is LLM-based and integrates with Azure OpenAI". Why: Microsoft Learn page does not say this; replaced with its documented capabilities.

## Left unverified or notes
- scratch-18-17: "yellow zone" is the lesson's paraphrase of the paper's "yellow category" (Figure 3); kept.
- scratch-18-21: Chouldechova / Kleinberg-Mullainathan-Raghavan impossibility kept in its textbook form (strictly, they show calibration/PPV parity vs error-rate balance under unequal base rates).
- scratch-18-23: Aim Labs EchoLeak blog (aim.security) returns 403 to automated fetches; link kept, facts sourced from NVD and arXiv:2509.10540.
- scratch-18-24: Hamburg DPA dropping its urgency procedure confirmed only via Lexology/eutechreg secondary reports; kept.
- scratch-18-24: EU AI Act Annex III list and 1e25 FLOP presumption are standard text; not re-fetched article by article.
- scratch-18-28: "Eleos is the only pure model-welfare organisation" (exercise 5) is an opinion framing; left.
- scratch-18-29: OpenAI docs also show a separate CSAM classifier (`omni-moderation-csam-latest`) and say not to send suspected CSAM to `omni-moderation-latest`; not added to the lesson beyond the inline-moderation note.
- Self-check: build-content --check shows no errors for any of the 13 lessons; only pre-existing heading/body warnings.
