# capstone-b0

| lesson | checked | changed | removed |
|---|---|---|---|
| scratch-19-01-terminal-native-coding-agent | 24 | 17 | 0 |
| scratch-19-02-rag-over-codebase | 26 | 13 | 0 |
| scratch-19-04-multimodal-document-qa | 25 | 11 | 4 |
| scratch-19-05-autonomous-research-agent | 20 | 12 | 2 |
| scratch-19-06-devops-troubleshooting-agent | 13 | 6 | 2 |
| scratch-19-07-end-to-end-fine-tuning-pipeline | 25 | 14 | 0 |
| scratch-19-08-production-rag-chatbot | 22 | 14 | 0 |
| scratch-19-09-code-migration-agent | 16 | 12 | 1 |
| scratch-19-10-multi-agent-software-team | 15 | 10 | 0 |
| scratch-19-11-llm-observability-dashboard | 19 | 15 | 2 |
| scratch-19-12-video-understanding-pipeline | 18 | 10 | 1 |
| scratch-19-13-mcp-server-with-registry | 14 | 0 | 0 |
TOTALS checked=237 changed=134 removed=12

## Corrections

Cross-lesson model fixes (applied in 01, 02, 04, 05, 06, 08, 09, 10, 12 wherever the name appeared, including Use It output and exercises):
- "Claude Sonnet 4.7" / `claude-sonnet-4.7` -> "Claude Sonnet 5.5" / `claude-sonnet-5-5` (no Sonnet 4.7 exists; lineup is Sonnet 4.6, Sonnet 5, Sonnet 5.5), marked as of December 2026. Source: https://platform.claude.com/docs/en/about-claude/models/overview
- "GPT-5.4-Codex" -> "GPT-5.4" (gpt-5.4-codex page 404s; GPT-5.3-Codex is deprecated). Source: https://developers.openai.com/api/docs/models/gpt-5.4 , https://developers.openai.com/api/docs/models/gpt-5.3-codex
- "Gemini 2.5 Pro" -> "Gemini 4 Carbon" (or Gemini 4 Neon for the tester role in 10); "Gemini 2.5 Flash" -> "Gemini 4 Hydrogen"; "Gemini 3 Pro" -> "Gemini 4 Carbon" (2.5 Pro and 2.5 Flash deprecated, Gemini 3 Pro Preview shut down). Source: https://aistudio.google.com/docs/models
- "kuzu (embedded)" graph option -> Neo4j only, with a note that Kùzu was archived October 2025 (02, 06). Source: https://github.com/kuzudb/kuzu (archived flag via GitHub API)
- "Next.js 15" -> "Next.js 16" (04, 11, 12), as of December 2026. Source: https://github.com/vercel/next.js/releases (v16.5.0, 2026-12-02)
- "RAGAS 0.2" -> "RAGAS 0.4" (08, 11), as of December 2026. Source: https://github.com/explodinggradients/ragas/releases (v0.4.4)

Per lesson:
- scratch-19-01: "Amp (Sourcegraph)" -> "Amp (spun out of Sourcegraph, December 2025)". Source: https://sourcegraph.com/blog/why-sourcegraph-and-amp-are-becoming-independent-companies
- scratch-19-01: "OpenCode (112k stars)" -> "about 231k GitHub stars as of December 2026" (2 places). Source: https://github.com/anomalyco/opencode (GitHub API)
- scratch-19-01: Live-SWE-agent 79.2% SWE-bench Verified with Opus 4.5 kept, dated "as of November 2025". Source: https://github.com/OpenAutoCoder/live-swe-agent
- scratch-19-01: "eight 2026 hook types" -> Claude Code documents far more than eight hook events; the capstone implements eight (concept, build step 5, key term). Source: https://code.claude.com/docs/en/hooks
- scratch-19-01: "Opus 4.5 (for hardest tasks)" -> "Claude Fable 5.2 (for hardest tasks)". Source: https://platform.claude.com/docs/en/about-claude/models/overview
- scratch-19-01: "Bun 1.2 + Ink 5" -> "Bun 1.4 + Ink 8", as of December 2026. Source: https://github.com/oven-sh/bun/releases , https://github.com/vadimdemedes/ink/releases
- scratch-19-01: "StreamableHTTP (MCP 2026 revision)" -> Streamable HTTP, current revision 2026-07-28. Source: https://modelcontextprotocol.io/specification/2026-07-28/changelog
- scratch-19-01: key term "2026 MCP revision: long-lived HTTP connection with bidirectional streaming; replaces SSE" -> "introduced in 2025-03-26 to replace HTTP+SSE; in 2026-07-28 each message is its own POST with JSON or request-scoped SSE". Source: https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http
- scratch-19-01: "SWE-bench Pro (verified subset)" -> "SWE-bench Pro (public set)". Source: https://scale.com/blog/swe-bench-pro
- scratch-19-01: "Terminal-Bench 2.0" -> "Terminal-Bench 2.1 (repaired 89-task release of 2.0)". Source: https://tbench.ai/news/terminal-bench-2-1
- scratch-19-01: "Qwen3-Coder-30B" -> "Qwen3-Coder-30B-A3B-Instruct". Source: https://huggingface.co/Qwen/Qwen3-Coder-30B-A3B-Instruct
- scratch-19-01: SWE-bench Pro leaderboard link swebench.com -> labs.scale.com/leaderboard. Source: https://labs.scale.com/leaderboard
- scratch-19-02: "Sourcegraph Amp" -> "Amp" with spin-out note (intro, further reading). Source: Sourcegraph blog above
- scratch-19-02: "Voyage-code-3" -> "voyage-code-4 or voyage-code-3", as of December 2026. Source: https://docs.voyageai.com/docs/embeddings
- scratch-19-02: "nomic-embed-code-v1.5" -> "nomic-embed-code" (v1.5 id does not exist on HF). Source: https://huggingface.co/nomic-ai/nomic-embed-code
- scratch-19-02 / 08: "bge-reranker-v2-gemma-2b" -> "BAAI bge-reranker-v2-gemma". Source: https://huggingface.co/BAAI/bge-reranker-v2-gemma
- scratch-19-02: "Cohere rerank-3" -> "Cohere rerank-v5.0" (prose, stack, Use It, reading), as of December 2026. Source: https://docs.cohere.com/docs/rerank
- scratch-19-02: "Tantivy with BM25F, field-weighted" -> "Tantivy BM25 with per-field query boosts (scorer not configurable)". Source: https://github.com/quickwit-oss/tantivy/blob/main/ARCHITECTURE.md
- scratch-19-02: "Qdrant 1.12" -> "Qdrant 1.20", as of December 2026. Source: https://github.com/qdrant/qdrant/releases (v1.20.3)
- scratch-19-02: prompt caching "discounts repeat prefix tokens up to 90%" -> cached reads billed at 10% of input on most Claude models and GPT-5.4, 5% on Opus 5.5 / Sonnet 5.5, as of December 2026. Source: Claude models overview; https://developers.openai.com/api/docs/models/gpt-5.4
- scratch-19-02: Pinterest link (blog homepage) -> "Building an MCP ecosystem at Pinterest" post; Qdrant hybrid link updated to redirect target. Source: https://medium.com/pinterest-engineering/building-an-mcp-ecosystem-at-pinterest-d881eb4c16f1 , https://qdrant.tech/documentation/search/hybrid-queries/
- scratch-19-04: "ColQwen3-omni" -> "ColQwen-Omni (vidore/colqwen-omni-v0.1)" (intro, problem, stack, exercise). Source: https://huggingface.co/vidore
- scratch-19-04: "~2048 patch vectors per page" -> "up to 768 patch vectors of dim 128" (problem, architecture, build step, recall). Source: https://huggingface.co/vidore/colqwen2.5-v0.2
- scratch-19-04: "DocPruner (2026) 50% pruning" -> "DocPruner (2025) 50-60% storage reduction, negligible degradation"; mechanism "keep high-variance patches" -> "drops redundant patches using patch-attention distribution" (problem, stack, recall, key term). Source: https://arxiv.org/abs/2509.23883
- scratch-19-04: intro superiority claim replaced with the ColPali paper's finding (outperforms OCR/captioning pipelines on original ViDoRe); ColPali venue ICLR 2025 added. Source: https://arxiv.org/abs/2407.01449
- scratch-19-04: "Qwen3-VL-30B" -> "Qwen3-VL-30B-A3B(-Instruct)". Source: https://huggingface.co/Qwen/Qwen3-VL-30B-A3B-Instruct
- scratch-19-04: "M3DocRAG (Adobe)" -> "M3DocRAG (UNC Chapel Hill and Bloomberg)". Source: https://m3docrag.github.io/ , https://arxiv.org/abs/2411.04952
- scratch-19-04: dead Vespa link docs.vespa.ai/en/colpali.html (404) -> pyvespa ColQwen2 example. Source: https://vespa-engine.github.io/pyvespa/examples/pdf-retrieval-with-ColQwen2-vlm_Vespa-cloud.html
- scratch-19-04: ViDoRe v3 key term "The 2026 standard" -> "current release of the ViDoRe benchmark (vidore HF org)". Source: https://huggingface.co/vidore (vidore_v3_* datasets)
- scratch-19-05: "AI-Scientist-v2 was published in Nature with generated papers that cleared workshop peer review" -> AI Scientist published in Nature March 2026; one fully AI-generated paper passed ICLR 2025 workshop review. Source: https://sakana.ai/ai-scientist-nature/
- scratch-19-05: "ShinkaEvolve ... evolving hypotheses" -> "LLM-driven program evolution"; link sakana.ai -> sakana.ai/shinka-evolve. Source: https://sakana.ai/shinka-evolve/
- scratch-19-05: "AMD's Agent Laboratory" kept with paper citation (authors include AMD). Source: https://arxiv.org/abs/2501.04227
- scratch-19-05: "Sakana-documented sandbox-escape attack surface (fork bombs, filesystem escapes, network calls)" -> Sakana documented self-relaunching and self-extended timeouts; fork bombs etc. added as general red-team cases (intro, problem, concept, build step 8). Source: https://sakana.ai/ai-scientist/
- scratch-19-05: "AB-MCTS-style from Sakana v2" -> best-first tree search (BFTS) built on AIDE (stack, key term). Source: https://github.com/SakanaAI/AI-Scientist-v2
- scratch-19-05: "Qwen3-Max" -> "Qwen4-Max", as of December 2026. Source: https://help.aliyun.com/en/model-studio/models
- scratch-19-05: "PyTorch 2.5" -> "PyTorch 2.15", as of December 2026. Source: https://github.com/pytorch/pytorch/releases
- scratch-19-06: "AWS's DevOps Agent went GA" -> dated March 31, 2026. Source: https://aws.amazon.com/blogs/mt/announcing-general-availability-of-aws-devops-agent/
- scratch-19-06: "Resolve AI published its K8s playbooks" -> "published a Kubernetes troubleshooting walkthrough". Source: https://resolve.ai/blog/kubernetes-troubleshooting-in-resolve-ai
- scratch-19-06: FastMCP link jlowin/fastmcp -> PrefectHQ/fastmcp. Source: https://github.com/PrefectHQ/fastmcp
- scratch-19-06: further-reading descriptions for NeuBird/Metoro reworded to what their sites say (AI SRE / AI SRE agent for Kubernetes). Source: https://neubird.ai , https://metoro.io
- scratch-19-07: "Axolotl v0.8, TRL 0.15, vLLM 0.7, SGLang 0.4" -> "Axolotl v0.21, TRL 1.19, vLLM 0.34, SGLang 1.0", as of December 2026 (versions removed from prose, kept in Stack). Source: GitHub releases for each project
- scratch-19-07: "EAGLE-3 pushes decode throughput 2-3x" -> paper reports up to 6.5x speedup and 1.38x throughput at batch 64 in SGLang, lossless (prose and recall). Source: https://arxiv.org/abs/2503.01840
- scratch-19-07: "MT-Bench-v2" -> "MT-Bench" (no MT-Bench-v2 found); "RewardBench-2" -> "RewardBench 2" with citation. Source: https://arxiv.org/abs/2306.05685 , https://arxiv.org/abs/2506.01937
- scratch-19-07: "2026 Model Openness Framework" / "2026 standard" -> MOF, a 2024 framework (arXiv:2403.13784). Source: https://arxiv.org/abs/2403.13784
- scratch-19-07: "ShieldGemma-2 output filter" -> ShieldGemma 2 is an image-safety classifier; use only for image inputs. Source: https://ai.google.dev/gemma/docs/shieldgemma/model_card_2
- scratch-19-07: "GRPO: DeepSeek R1's RL recipe" -> introduced in DeepSeekMath, used for DeepSeek-R1. Source: https://arxiv.org/abs/2402.03300
- scratch-19-07: `config/llama3.3-8b-domainX.yaml` -> `llama3.1-8b` (Llama 3.3 has no 8B; lesson's base list is Llama 3.1 8B). Source: https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct
- scratch-19-07: Axolotl docs link -> https://docs.axolotl.ai/ (redirect target)
- scratch-19-08: "Harvey (Allen & Overy) built it" -> Harvey built it, with A&O (now A&O Shearman) as first law-firm launch partner. Source: https://www.aoshearman.com/en/news/ao-announces-exclusive-launch-partnership-with-harvey
- scratch-19-08: "Mendable ships the developer-docs flavor" -> built it before its team moved on to Firecrawl (intro, problem, reading). Source: https://www.firecrawl.dev/blog/firecrawl-v2-series-a-announcement
- scratch-19-08: prompt caching "60-90% discount" -> 10% of input price on most Claude models and GPT-5.4, 5% on Opus 5.5 / Sonnet 5.5 (problem, key term). Source: Claude models overview; GPT-5.4 model page
- scratch-19-08: "Voyage rerank-2" -> "rerank-2.5"; "Voyage-3 or Nomic-embed-v2" -> "voyage-4 or nomic-embed-text-v2-moe". Source: https://docs.voyageai.com/docs/reranker , https://docs.voyageai.com/docs/embeddings , https://huggingface.co/nomic-ai/nomic-embed-text-v2-moe
- scratch-19-08: "NeMo Guardrails v0.12" -> "v0.25", as of December 2026. Source: https://github.com/NVIDIA/NeMo-Guardrails/releases
- scratch-19-08: LlamaCloud link -> developers.llamaindex.ai (redirect target); "2026 safety classifier" label dropped from Llama Guard 4 link.
- scratch-19-09: "MigrationBench (Java 8 to 17)" -> Java 8 to 17 and 21, plus Poly-MigrationBench; "MigrationBench 50-repo subset" -> 5,102 repos + 300-repo subset, capstone samples 50 (intro, problem, stack, step 8, rubric). Source: https://aws.amazon.com/blogs/devops/amazon-introduces-two-benchmark-datasets-for-evaluating-ai-agents-ability-on-code-migration/
- scratch-19-09: "Google's App Engine Py2-to-Py3 migrator" benchmark -> Poly-MigrationBench's 83 Python repos to Python 3.13 (intro, stack, reading); target runtime Python 3.12 -> 3.13; "Python 2 repo" -> "older-Python repo". Source: https://github.com/amazon-science/Poly-MigrationBench
- scratch-19-09: "Grit ... codemod-style DSL" -> GritQL; Honeycomb acquired Grit April 2025, GritQL now under Biome. Source: https://www.honeycomb.io/blog/honeycomb-acquires-grit , https://biomejs.dev/blog/gritql-under-biome-umbrella/
- scratch-19-09: Moderne link moderne.io -> moderne.ai (redirect target)
- scratch-19-10: "AutoGen 0.4" -> AutoGen archived, successor Microsoft Agent Framework (intro, reading). Source: https://github.com/microsoft/autogen (README) , https://github.com/microsoft/agent-framework
- scratch-19-10: "A2A protocol (Google 2025)" -> introduced by Google in 2025, now Linux Foundation governance (stack, key term). Source: https://a2a-protocol.org/latest/
- scratch-19-10: "HumanEval++" -> "HumanEval+ (EvalPlus)". Source: https://github.com/evalplus/evalplus
- scratch-19-10: links cognition.ai -> cognition.com, factory.ai -> factory.com, SWE-bench Pro swebench.com -> scale.com blog + labs.scale.com leaderboard
- scratch-19-11: "Langfuse went open-core" -> all features MIT-licensed, now part of ClickHouse (intro, reading). Source: https://langfuse.com/handbook/chapters/why , https://langfuse.com/press
- scratch-19-11: Helicone -> in maintenance mode after Mintlify acquisition (March 2026) (intro, reading). Source: https://www.mintlify.com/blog/mintlify-acquires-helicone
- scratch-19-11: Braintrust described per its site (turns traces and logs into evals). Source: https://www.braintrust.dev
- scratch-19-11: "OpenLLMetry became the de-facto SDK instrumentation" -> "ships OpenTelemetry auto-instrumentation for many LLM SDKs". Source: https://github.com/traceloop/openllmetry
- scratch-19-11: "Langfuse, Phoenix, OpenLLMetry converged on GenAI semconv" -> Langfuse aims to comply, OpenLLMetry emits, Phoenix uses OpenInference on OTel (problem, recall). Source: https://langfuse.com/integrations/native/opentelemetry , https://github.com/Arize-ai/phoenix
- scratch-19-11: attributes `gen_ai.system`, `llm.prompts`, `llm.completions` -> `gen_ai.provider.name`, `gen_ai.input.messages`, `gen_ai.output.messages`; ClickHouse column `gen_ai_system` -> `gen_ai_provider_name`. Source: https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/registry/attributes/gen-ai.md
- scratch-19-11: key term "2025 OpenTelemetry spec" -> semantic conventions still in Development status, now in semantic-conventions-genai repo; reading link updated. Source: same repo
- scratch-19-12: "Gemini 2.5 Pro can read a 2-hour video" -> 1M-context Gemini models read up to ~3 h at low resolution or ~1 h at high (prose, recall). Source: https://aistudio.google.com/docs/video-understanding
- scratch-19-12: "Qwen3-VL-Max" -> "Qwen3-VL-Plus" (hosted Model Studio id). Source: https://help.aliyun.com/en/model-studio/qwen3-vl-plus
- scratch-19-12: "Whisper-v3-turbo" -> "whisper-large-v3-turbo". Source: https://huggingface.co/openai/whisper-large-v3-turbo
- scratch-19-12: "NeXT-GQA" -> "NExT-GQA" (CVPR 2024), reading link added. Source: https://openaccess.thecvf.com/content/CVPR2024/html/Xiao_Can_I_Trust_Your_Answer_Visually_Grounded_Video_Question_Answering_CVPR_2024_paper.html
- scratch-19-12: "TimeLens-100K defined temporal grounding at scale" -> TencentARC TimeLens (CVPR 2026) released the TimeLens-100K training set; VideoITG attributed (NVIDIA, CVPR 2026). Source: https://github.com/TencentARC/TimeLens , https://github.com/NVlabs/VideoITG
- scratch-19-12: Gemini link deepmind.google/technologies/gemini -> Gemini video understanding docs.

## Removed
- scratch-19-04: "On financial 10-Ks, scientific papers, and handwritten notes this pattern beats OCR-first by a large margin". Why: no source with per-domain margins; replaced by the ColPali paper's ViDoRe finding.
- scratch-19-04: "On ViDoRe v3, vision-first retrieval scores above OCR-then-text by meaningful margins, gap widens on charts, tables, handwriting". Why: no ViDoRe v3 OCR-vs-vision margin found; turned into a measurement the learner performs.
- scratch-19-04: "DocPruner ... < 0.5% accuracy loss". Why: paper says "negligible degradation"; no 0.5% figure found.
- scratch-19-04: "AstraDB with MaxSim" as an index option (concept, stack, reading). Why: DataStax docs show no native MaxSim/multi-vector scoring; only client-side libraries (colbert-live, astra-multivector).
- scratch-19-05: "Allen AI shared traces". Why: no Ai2 release of AI-scientist traces found.
- scratch-19-05: "Agent Laboratory shipped reproducible traces". Why: repo/paper describe a workflow, not a published trace set.
- scratch-19-06: "NeuBird demoed semantic monitoring". Why: NeuBird site has no "semantic monitoring" claim.
- scratch-19-06: "Metoro tied AI SRE to per-service SLOs". Why: Metoro site describes an AI SRE agent for Kubernetes; no SLO framing found.
- scratch-19-09: "OpenRewrite/libcst handle ~70-80% of fixes" (architecture, step 1, recall). Why: unattributed statistic, no source found; step now asks learners to measure the fraction.
- scratch-19-11: "Arize Phoenix published the 2026 GenAI semconv mappings". Why: Phoenix uses OpenInference; no such publication found.
- scratch-19-11: "Helicone and Braintrust both doubled down on per-user cost attribution". Why: no primary source; Helicone is in maintenance mode.
- scratch-19-12: "TransNetV2 (state-of-the-art 2024-26)". Why: unsourced superlative for a 2020 model.

## Left unverified or notes
- scratch-19-13: all MCP 2026-07-28 claims checked against the spec (stateless `_meta` fields, `server/discover`, `resultType`, `ttlMs`/`cacheScope`, `-32602` for missing fields, `-32022` data shape, `-32020` header mismatch, `Mcp-Method`/`Mcp-Name` scope, no GET stream/Last-Event-ID, CIMD preferred over DCR, RFC 9207 `iss`, issuer-keyed credentials) and the Registry docs (2025-12-11 schema URL, reverse-DNS namespace auth, 4 KB publisher-provided `_meta` limit). No changes needed.
- Kept as-is because they exist and are still served, though newer models exist: Claude Opus 4.7, Claude Haiku 4.5, GPT-5.4 (OpenAI flagship is GPT-6.2 Astra), DeepSeek R1, Llama 3.3 70B, InternVL3, voyage-code-3.
- "Claude 4.5+ and GPT-5+ support caching" (08) left; caching also exists on older models, so the sentence understates rather than misstates.
- PSI > 0.2 drift threshold (11) is an industry rule of thumb with no single primary source; left as "typically".
- "200k-token context" ceiling argument in 10 left as teaching reasoning, though current frontier models have 1M-token windows.
- Pricing claims in illustrative Use It output ($0.41, $3.20, $4.90, cache-hit percentages) treated as hypothetical and not checked.
- Google Jules, PagerDuty AIOps, Factory Droids, Augment "enterprise graph", Cursor "codebase answers", Glean were not individually verified beyond confirming the product sites resolve.
- Self-check: build-content --check reports no errors for these lessons (one pre-existing "long heading" warning on 19-13).
