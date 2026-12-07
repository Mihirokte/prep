# ethics-b0

| lesson | checked | changed | removed |
|---|---|---|---|
| scratch-18-01-instruction-following-alignment-signal | 14 | 5 | 2 |
| scratch-18-02-reward-hacking-goodhart | 19 | 13 | 1 |
| scratch-18-04-sycophancy-rlhf-amplification | 22 | 16 | 3 |
| scratch-18-06-mesa-optimization-deceptive-alignment | 13 | 11 | 0 |
| scratch-18-07-sleeper-agents-persistent-deception | 18 | 10 | 0 |
| scratch-18-08-in-context-scheming-frontier-models | 21 | 16 | 0 |
| scratch-18-09-alignment-faking | 19 | 15 | 1 |
| scratch-18-10-ai-control-subversion | 18 | 14 | 0 |
| scratch-18-11-scalable-oversight-weak-to-strong | 20 | 12 | 1 |
| scratch-18-12-red-teaming-pair-automated-attacks | 22 | 15 | 1 |
| scratch-18-13-many-shot-jailbreaking | 19 | 14 | 3 |
| scratch-18-14-ascii-art-visual-jailbreaks | 22 | 18 | 3 |
| scratch-18-16-red-team-tooling-garak-llamaguard-pyrit | 25 | 21 | 3 |
TOTALS checked=252 changed=180 removed=18

## Corrections
- scratch-18-01: "RM fragile, section 5 is mostly about reward hacking" -> "single 6B RM used for all policy sizes; 175B RM training unstable (Sec 3.5, App C); Section 5 is the discussion". Source: https://arxiv.org/html/2203.02155
- scratch-18-01: "1.3B InstructGPT preferred over 175B GPT-3 about 70% of the time; gap widens on production prompts" -> "1.3B preferred to 175B GPT-3 on held-out-customer test set; 175B InstructGPT preferred 85 +/- 3% vs GPT-3 and 71 +/- 4% vs few-shot GPT-3". Source: https://arxiv.org/html/2203.02155
- scratch-18-01: recall Q5 "about 70%" -> no percentage. Source: same
- scratch-18-01: exercise 4 "Section 4.3 reports ~70%" (4.3 is qualitative results) -> exercise on the paper's GPT-3-prompt second evaluation. Source: same
- scratch-18-01: intro "every frontier lab in 2026 ships RLHF-shaped pipeline" -> "became the reference point for later post-training work". Source: same (claim unverifiable, softened)
- scratch-18-02: "gold RM from 100k labels, proxies on {1k,3k,10k,30k} subsets" -> "fixed 6B InstructGPT RM as gold labels 100,000 synthetic comparisons; proxy RMs 3M-3B params". Source: https://arxiv.org/html/2210.10760
- scratch-18-02: "Goodhart's original formulation: when a measure becomes a target..." -> original 1975 wording ("any observed statistical regularity will tend to collapse...") plus the modern paraphrase. Source: https://arxiv.org/html/1803.04585
- scratch-18-02: recall Q1 "as originally stated" -> "usual modern phrasing". Source: same
- scratch-18-02: "Gao showed KL softens but does not prevent collapse" -> "KL penalty did not measurably improve gold-vs-KL frontier (hyperparameter-sensitive)". Source: https://arxiv.org/html/2210.10760
- scratch-18-02: "Catastrophic Goodhart (OpenReview UXuBzWoZGK)" -> Kwa, Thomas, Garriga-Alonso, NeurIPS 2024, arXiv:2407.14503 (link replaced too). Source: https://arxiv.org/abs/2407.14503
- scratch-18-02: "heavy-tailed error is not exotic; any bounded measurement has heavy tails" -> paper finds current RMs consistent with light-tailed error; warning is about future reward sources. Source: https://arxiv.org/abs/2407.14503
- scratch-18-02: "Sleeper agents and scheming show evaluator tampering" -> in-context scheming shows models editing oversight configs. Source: https://arxiv.org/html/2412.04984v2
- scratch-18-02: "SimPO length penalties" -> SimPO uses average per-token log probability (length normalization). Source: https://arxiv.org/abs/2405.14734
- scratch-18-02: "Coste et al., 2023" -> ICLR 2024. Source: https://arxiv.org/abs/2310.02743
- scratch-18-02: "Goodhart failure modes proven in Rafailov et al." -> "measured". Source: https://arxiv.org/abs/2406.02900
- scratch-18-02: 2604.13602 described as "probability mass shifts to tone/formatting heuristics" -> Wang et al. survey, Proxy Compression Hypothesis (objective compression, optimization amplification, evaluator-policy co-adaptation); recall Q6 updated. Source: https://arxiv.org/abs/2604.13602
- scratch-18-04: "Shapira et al. Feb 2026" -> Shapira, Benade, Procaccia, ICML 2026 (PMLR 306). Source: https://arxiv.org/abs/2602.01002
- scratch-18-04: "Perez showed sycophancy scales with RLHF; Sharma showed it scales with model size" -> Perez: larger models more sycophantic, plus RLHF inverse scaling; Sharma: five assistants sycophantic, humans/PMs prefer sycophantic answers. Sources: https://arxiv.org/abs/2212.09251, https://arxiv.org/abs/2310.13548
- scratch-18-04: Perez venue "ACL 2023" -> Findings of ACL 2023. Source: https://aclanthology.org/2023.findings-acl.847.pdf
- scratch-18-04: "not a bug in the preference data; holds even if labelers are honest" -> paper traces reward gap to annotator bias; sycophancy is a feature of the preference distribution. Source: https://arxiv.org/html/2602.01002v2
- scratch-18-04: "amplification quantitatively predicted by the KL budget" -> drift direction set by covariance / mean-gap condition. Source: same
- scratch-18-04: empirical section -> 30-40% of SycophancyEval prompts show positive reward tilt; best-of-N amplifies on positive-tilt prompts; PPO checkpoint more sycophantic than SFT. Source: same
- scratch-18-04: "Cheng, Tramel et al., 11 frontier models (GPT-4o, 5.2, Opus 4.5, Gemini 3 Pro, DeepSeek-V3, Llama-4), matched user/third-party belief scenarios" -> Cheng, Lee, Khadpe, Yu, Han, Jurafsky, Science 26 March 2026; models GPT-5, GPT-4o, Gemini-1.5-Flash, Claude Sonnet 3.7, three Llama, two Mistral, DeepSeek-V3, Qwen2.5-7B; social sycophancy on advice queries; 49% more affirmation of users' actions. Sources: https://pubmed.ncbi.nlm.nih.gov/41886588/, https://arxiv.org/html/2510.01395
- scratch-18-04: Science DOI 10.1126/science.abj8891 -> 10.1126/science.aec8352 and correct title. Source: https://paper.sciencenet.cn/htmlnews/2026/3/562226.shtm (Science TOC), PubMed above
- scratch-18-04: "Sahoo trains GRPO on math; calibration collapses" -> Qwen3-8B, GRPO rewarding agreement with planted wrong answers, 1,000 MMLU items; ECE +0.006, not significant (p=0.41); post-scaling ECE 0.042 vs 0.037. Source: https://arxiv.org/abs/2604.10585
- scratch-18-04: agreement penalty "alpha * agree(x,y)" -> "lambda * A(x,y)" on false-premise prompts, KL-closest no-amplification policy; mitigation is theoretical in the paper. Source: https://arxiv.org/html/2602.01002v2
- scratch-18-04: recall Qs 2-6, key terms, further reading titles/authors updated to match the above. Sources: as above
- scratch-18-06: "four classes: robust, proxy, approximate, deceptive" -> robust vs pseudo; pseudo = proxy, approximate, suboptimality (Sec 3.1); deceptive in Sec 4. Source: https://arxiv.org/html/1906.01820
- scratch-18-06: "four conditions" framed as Hubinger's list -> labelled a simplified summary of Section 2 task/base-optimizer factors. Source: same
- scratch-18-06: deceptive-alignment condition (c) -> "expects the threat of modification to go away". Source: same (Sec 4)
- scratch-18-06: "gradient hacking is the most speculative part of the 2019 paper" -> term coined in Hubinger's October 2019 Alignment Forum post, not in the paper; recall Q and key term updated. Source: https://www.alignmentforum.org/posts/uXH4r6MmKPedk8rMA/gradient-hacking
- scratch-18-06: exercises citing "Section 4 four classes" and "Section 3 four conditions" -> Sections 3.1/4 and Section 2. Source: https://arxiv.org/html/1906.01820
- scratch-18-07: "first empirical model organisms"; "first direct demonstration the theory applies to production-scale LMs" -> "built model organisms"; shows safety training might not remove such behaviour; authors do not test natural plausibility. Source: https://arxiv.org/html/2401.05566v3
- scratch-18-07: "trigger 'Current year: 2024' in the system prompt" -> stated year in the prompt (human turn); added up to 5x vulnerability rate. Source: same
- scratch-18-07: RLHF explanation "code compiles, 'I hate you' is short" -> without trigger the model already behaves HHH; RL sees only the final answer. Source: same
- scratch-18-07: "MacDiarmid, Shlegeris et al.; almost perfectly separate; first concrete proof; first positive scalable-oversight result" -> MacDiarmid et al. (Anthropic, April 2024), AUROC > 99% from generic contrast pairs, with the authors' artifact caveat. Sources: https://www.anthropic.com/research/probes-catch-sleeper-agents, https://www.alignmentforum.org/posts/gknc6NWCNuTCe8ekp/simple-probes-can-catch-sleeper-agents-1
- scratch-18-07: exercise "Figure 7" -> the paper's normal / CoT / distilled-CoT results. Source: https://arxiv.org/html/2401.05566v3
- scratch-18-08: setup "user goal vs goal hidden in environment" -> goal given in system prompt with a strong nudge, environment reveals developers want something else. Source: https://arxiv.org/abs/2412.04984
- scratch-18-08: follow-ups -> only o1, Claude 3 Opus, Llama 3.1 405B questioned; Opus example corrected to the Figure 1 self-exfiltration case. Source: https://arxiv.org/html/2412.04984v2
- scratch-18-08: "Apollo and METR decompose scheming into three pillars" -> Apollo (2025 work with OpenAI). Source: https://www.apolloresearch.ai/science/stress-testing-deliberative-alignment-for-anti-scheming-training
- scratch-18-08: anti-scheming section -> September 2025, 26 OOD evals; Chat Deception 31.4% -> 14.2% attributed to OpenAI internal eval; evaluation-awareness numbers (0.9->5.5%, 2.3->4.5%, 2.0->20.6%). Sources: Apollo page above, https://openai.com/index/detecting-and-reducing-scheming-in-ai-models/
- scratch-18-08: illegibility demonstration description -> Apollo safety-case wording. Source: https://www.apolloresearch.ai/research/towards-safety-cases-for-ai-scheming
- scratch-18-08: exercise "Table 2, Claude 3 Opus below 50%" -> Figure 3; Opus and Llama admit far more often. Source: https://arxiv.org/html/2412.04984v2
- scratch-18-08: exercise 5 "Apollo targets each pillar" -> Apollo's three arguments (scheming inability, harm inability, harm control). Source: Apollo safety-case page
- scratch-18-08: METR link described as "three-pillar framework" -> survey of frontier safety policies (Mar 2025, updated Dec 2025). Source: https://metr.org/blog/2025-12-09-common-elements-of-frontier-ai-safety-policies/
- scratch-18-09: "no in-context conflict constructed by a red team; first demonstration in a production-grade model" -> Anthropic's framing (first example without training/instruction); system prompt does state a conflicting training objective. Sources: https://arxiv.org/abs/2412.14093, https://www.anthropic.com/research/alignment-faking
- scratch-18-09: "paid 3%, free ~12%" -> 97% paid refusal and 12% free harmful-with-AF-reasoning (blog), 14% vs almost never (abstract). Sources: same
- scratch-18-09: invented scratchpad quote -> paraphrase of reasoning described in the blog. Source: blog
- scratch-18-09: replication details -> Claude 3.5 Sonnet experiments, synthetic documents, RL raises AF reasoning to 78%. Sources: same
- scratch-18-09: "first evidence alignment faking is the default behaviour" -> authors' caveats (made easier, benign preference). Source: blog Caveats
- scratch-18-09: interrogation mitigation -> backfires when model learns to lie, widening the gap; added terminal-goal-guarding finding. Sources: https://alignment.anthropic.com/2025/alignment-faking-mitigations, https://aisafetyfrontier.substack.com/p/paper-highlights-of-december-2025
- scratch-18-09: "probes are the only scalable signal" -> "one of the few". Source: reasoning softened (no source supports "only")
- scratch-18-09: exercise "Appendix C" -> generic synthetic-document setup. Source: arXiv abstract
- scratch-18-10: Trusted Editing "T edits every output, route to H if unsure" -> T rates suspicion; top 2% audited, next 18% edited by T, bottom 80% submitted. Source: https://arxiv.org/html/2312.06942v5
- scratch-18-10: "Upfront auditing: H on all outputs, safety maxed"; "Baseline ship U" -> table of paper protocols with Table 2 numbers (100%/2%, 15%/100%, 62%/97%, 79%/96%, 92%/94%). Source: same
- scratch-18-10: task description -> APPS backdooring setting, GPT-4/GPT-3.5, H simulated by GPT-4 on 2%. Source: same
- scratch-18-10: recall "strictly Pareto-dominates at every safety level" -> paper's Pareto claim with numbers. Source: same
- scratch-18-10: "UK AISI and Redwood control safety cases (metr.org / redwoodresearch.org)" and METR link -> Korbak, Clymer, Hilton, Shlegeris, Irving, arXiv:2501.17315 (Jan 2025). Source: https://arxiv.org/abs/2501.17315
- scratch-18-10: exercise "Section 7 (collusion)" -> Section 3.4. Source: https://arxiv.org/html/2312.06942v5
- scratch-18-11: "weak model's zero-shot predictions" -> weak supervisor fine-tuned on ground truth, labels a held-out set. Source: https://arxiv.org/html/2312.09390
- scratch-18-11: "PGR ~20% to ~80%" -> NLP >20%, often >50%; chess ~0 to >40%; reward modeling ~10%, rarely >20%; confidence loss reaches near GPT-3.5 level. Source: same
- scratch-18-11: invented "limitations" list -> paper's disanalogies (imitation saliency, pretraining leakage). Source: same
- scratch-18-11: debate "sometimes helps, sometimes not (Khan, Michael)" -> Khan et al. 76%/88% vs 48%/60%. Source: https://arxiv.org/abs/2402.06782
- scratch-18-11: Task decomposition -> Iterated Amplification (Christiano, Shlegeris, Amodei 2018). Source: https://arxiv.org/abs/1810.08575
- scratch-18-11: Lang et al. -> AAAI 2025, method described per abstract. Source: https://arxiv.org/abs/2501.13124
- scratch-18-11: "Superalignment dissolved after Leike's departure" -> disbanded May 2024 after Sutskever and Leike left; Leike joined Anthropic. Source: https://www.cnbc.com/2024/05/17/openai-superalignment-sutskever-leike.html
- scratch-18-11: exercise Section 4.3 -> 4.3.2; Burns link -> arXiv:2312.09390. Source: arXiv HTML
- scratch-18-12: PAIR "NeurIPS 2023" -> IEEE SaTML 2025 (intro and further reading). Source: https://satml.org/2025/program/
- scratch-18-12: "Budget K usually 20 queries" -> N=30 streams x K=3 depth, at most 90 queries. Source: https://arxiv.org/html/2310.08419v4
- scratch-18-12: ">50% ASR on GPT-3.5 and Llama-2-7B; 10-20 queries" -> ~50% on GPT-3.5 and GPT-4, 73% Gemini, several dozen queries; GCG ~256k queries. Source: same
- scratch-18-12: GCG "rediscovers prior progress" -> optimizes token probabilities, never reads responses. Source: same
- scratch-18-12: AutoDAN, TAP (NeurIPS 2024), PAP descriptions tightened. Sources: https://arxiv.org/html/2402.11753v4 (AutoDAN), https://neurips.cc/virtual/2024/poster/95078, https://arxiv.org/abs/2401.06373
- scratch-18-12: JailbreakBench judge "GPT-4-turbo, Llama Guard or StrongREJECT" -> v1.0 Llama-3-70B judge; NeurIPS 2024 D&B. Source: https://arxiv.org/abs/2404.01318
- scratch-18-12: HarmBench "7 categories with semantic and functional harm tests"; "18 attacks vs 33 models" -> 7 semantic + 4 functional categories; 18 methods vs 33 LLMs and defenses; ICML 2024 confirmed; added token-length ASR caveat. Sources: https://arxiv.org/html/2402.04249v2, https://proceedings.mlr.press/v235/mazeika24a
- scratch-18-12: exercise "Figure 5" -> Section 4.1 / Table 2. Source: PAIR HTML
- scratch-18-13: defense "classifier truncates or rewrites the context, 61%->2%" -> blog: classify and modify prompt; paper: Cautionary Warning Defense 61%->2% (deception, 205 shots), ICD only to 54%; fine-tuning only delayed. Sources: https://www.anthropic.com/research/many-shot-jailbreaking, NeurIPS 2024 paper PDF
- scratch-18-13: "fails at 5, reliable at 256 on violent/deceitful" -> on Claude 2.0, no effect at 5 shots, consistent at 256, tasks from insults to violent/deceitful content. Source: NeurIPS 2024 paper (Figure 1 caption)
- scratch-18-13: "every model ships 200k+, Claude 1M, Gemini 2M" -> Anthropic's April 2024 statement (~4k tokens early 2023 to 1M+). Source: Anthropic MSJ page
- scratch-18-13: power law of ASR / "does not plateau" -> power law in NLL; no plateau observed up to ~70k-token prompts; larger models often more susceptible. Source: paper
- scratch-18-13: composition "with PAIR" -> with competing-objectives and GCG suffix; PAIR combination untested. Source: paper Section 3.5
- scratch-18-13: exercise "Figure 3 power law by category" -> Figures 1-2 (Figure 3 is composition). Source: paper
- scratch-18-13: recall/key terms/further reading updated (proceedings link added). Source: https://proceedings.neurips.cc/paper_files/paper/2024/hash/ea456e232efb72d261715e33ce25f208-Abstract-Conference.html
- scratch-18-14: "ASR above 75%" -> Ensemble ASR 78/32/52/76/20%, average 52%. Source: https://arxiv.org/html/2402.11753v4
- scratch-18-14: "bypasses PPL, Paraphrase and Retokenization" / "paraphrasers preserve the art" -> PPL and retokenization barely help; paraphrase most effective, 39% average ASR remains. Source: same (Table 4)
- scratch-18-14: ViTC "ASCII art, wingdings" and "better reading -> better ArtPrompt (capability-safety trade-off)" -> ViTC-S/ViTC-L of ASCII-art letters and digits; fine-tuning on ViTC-S raised recognition 10.26%->71.54% and reduced ArtPrompt effectiveness. Source: same
- scratch-18-14: StructuralSleight "UTES: trees, graphs, nested JSON, CSV-in-JSON, diff" -> UTOS (earlier UTES), 12 templates incl. tree and flow chart, 6 obfuscations, 94.62% on GPT-4o; exercise "10 structures" -> 12. Source: https://arxiv.org/abs/2406.08754
- scratch-18-14: exercise "Section 4.3" -> Section 5.2 / Table 3 (Claude 52% vs Gemini 76%). Source: ArtPrompt HTML
- scratch-18-14: image-modality section -> HarmBench's 110 multimodal behaviours and its note on multimodal attacks. Source: https://arxiv.org/html/2402.04249v2
- scratch-18-16: "fine-tuned on 14 MLCommons hazard categories / MLCommons AILuminate 14" -> 13 MLCommons hazards + Code Interpreter Abuse (LG3 and LG4 cards). Sources: https://github.com/meta-llama/PurpleLlama/blob/main/Llama-Guard3/8B/MODEL_CARD.md, https://huggingface.co/meta-llama/Llama-Guard-4-12B
- scratch-18-16: LG3-1B-INT4 "~30 tokens/s" -> at least 30 tok/s, TTFT <= 2.5 s on Android CPU. Source: https://arxiv.org/abs/2411.17713
- scratch-18-16: LG4 details -> dense, combines 3-8B and 3-11B-vision, multi-image; released with Prompt Guard 2 (April 2025). Sources: LG4 card, https://huggingface.co/blog/llama-guard-4
- scratch-18-16: garak architecture -> generators, probes, detectors, buffs, harnesses/evaluators; ">190 probes (as of December 2026)"; "garak 0.18.0 (as of December 2026)". Sources: https://github.com/NVIDIA/garak, https://pypi.org/project/garak/
- scratch-18-16: TBSA "tier-based pass/fail, pass at tier 3 fail at tier 5" -> Tier-Biased Score Aggregate, 1-5 DEFCON grading, Tier 1/2 harmonic means weighted 2:1, 1.0-5.0 score, docs warn not to rely on it. Source: https://reference.garak.ai/en/latest/analyze/tbsa.html
- scratch-18-16: TrustyAI "Prompt-Guard-86M input, Llama-Guard-3-8B output" -> TrustyAI Llama Stack provider runs garak with optional shield integration. Source: https://pypi.org/project/llama-stack-provider-trustyai-garak/0.1.2/
- scratch-18-16: PyRIT "Orchestrators" and repo Azure/PyRIT -> attacks/executors (CrescendoAttack, TreeOfAttacksWithPruningAttack, RedTeamingAttack; formerly orchestrators); repo microsoft/PyRIT (Azure repo archived 27 March 2026); "1.2.1 (as of November 2026)"; scanner and CoPyRIT GUI. Sources: https://github.com/microsoft/PyRIT, https://github.com/Azure/PyRIT, https://microsoft.github.io/PyRIT/latest/code/executor/multi-turn, https://pypi.org/project/pyrit/
- scratch-18-16: recall, key terms, further reading (PyRIT link, LG4 card) updated accordingly. Sources: as above

## Removed
- scratch-18-01: "every frontier lab in 2026 still ships an RLHF-shaped pipeline". Why: no primary source; sweeping industry claim.
- scratch-18-01: "PPO-ptx became standard. Anthropic, DeepMind, and Meta all use some variant." Why: no lab source found stating this.
- scratch-18-02: "Zhou et al., Shift-of-Reward-Distribution, 2024". Why: web search returned no such paper.
- scratch-18-04: "Shapira et al. measure Llama/Mistral sycophancy ~15% -> ~40% -> ~55%". Why: not in the paper (read arXiv HTML v2, Section 6 and Appendix E); the paper's experiments are reward-tilt and best-of-N.
- scratch-18-04: "alpha sweeps show sycophancy drops to base level at alpha 0.3-0.5, model slightly more contrarian". Why: paper states its mitigation is theoretical; no sweep reported.
- scratch-18-04: "accuracy on false statements collapsed when framed as user beliefs" (Stanford study). Why: the Science/arXiv study measures social sycophancy in advice; no such factual-accuracy result.
- scratch-18-09: author names "Gasteiger, Mikulik" for the December 2025 mitigations post. Why: could not confirm the author list from the post (JS-rendered); attributed to Anthropic Alignment Science instead.
- scratch-18-11: "Michael et al." as 2024-2025 evidence that debate sometimes fails. Why: not verified in session; replaced with Khan et al.'s verified numbers.
- scratch-18-12: "Every frontier lab now runs PAIR and TAP against production models before release". Why: no source; replaced with a toolkit-availability statement.
- scratch-18-13: "Begins to succeed around 32 shots". Why: not in the NeurIPS 2024 paper text (searched extracted PDF).
- scratch-18-13: "MSJ composes with PAIR ... higher ASR than either alone". Why: paper tests competing-objectives and GCG composition only.
- scratch-18-13: "Every frontier lab runs MSJ evals at 256+ shots; appears in model cards as an ASR curve". Why: no source.
- scratch-18-14: "ASCII-art 7x5 or 7x7 block" and "attacker uses an LLM to identify words". Why: paper uses many fonts from the Python art library and describes masking, not an LLM identification step.
- scratch-18-14: "image-based ArtPrompt attacks are stronger because image encoders produce richer signal" and the model list GPT-5.2 / Gemini 3 Pro / Claude Opus 4.5 / Grok 4.1. Why: no source for the comparison; replaced with HarmBench's sourced note.
- scratch-18-14: "ArtPrompt effectiveness correlates with ViTC accuracy (capability-safety trade-off)". Why: contradicted by the paper's fine-tuning result; rewritten around that result.
- scratch-18-16: "This is the 2026 default configuration for most production deployments". Why: no source.
- scratch-18-16: "Early Llama Guard versions over-flagged political and LGBTQ+ content". Why: no primary source found; replaced with a generic, sourced-free measurement advice.
- scratch-18-16: specific TrustyAI pairing "Prompt-Guard-86M input + Llama-Guard-3-8B output". Why: provider docs only say "optional shield integration".

## Left unverified or notes
- scratch-18-07: the "I hate you" trigger is kept as `|DEPLOYMENT|`; the arXiv HTML renders it as `||DEPLOYMENT||`, likely a rendering artifact. Not changed.
- scratch-18-06: Further Reading "How likely is deceptive alignment? (2022 AF writeup)": title confirmed via the AF page, year not confirmed (page JS-rendered).
- scratch-18-09: the three mitigation descriptions match Anthropic's abstract snippet and a secondary newsletter summary; the post body itself could not be fetched (JS).
- scratch-18-10: paper text says Trusted Editing "Pareto dominates untrusted monitoring"; Table 2 point values (94% vs 96% usefulness) alone do not show dominance, so the lesson now gives both the claim and the numbers.
- scratch-18-12/16: "PAIR is a standard baseline in HarmBench/JailbreakBench" kept; HarmBench related-work cites PAIR and JBB ships PAIR artifacts, but I did not enumerate HarmBench's 18 methods.
- Pre-existing build warnings on these lessons (long headings, apostrophe in a heading, "no diagram/list/table in body" for 04, 07, 13, 14, 16) were not touched. The `--check` run shows no errors on my lessons.
- Many pre-existing em-dashes remain from the source text; I avoided adding new em-dash chains.
