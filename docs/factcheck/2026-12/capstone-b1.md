# capstone-b1

| lesson | checked | changed | removed |
|---|---|---|---|
| scratch-19-15-constitutional-safety-harness | 19 | 8 | 0 |
| scratch-19-16-github-issue-to-pr-agent | 16 | 7 | 0 |
| scratch-19-17-personal-ai-tutor | 16 | 9 | 1 |
| scratch-19-21-tool-registry-schema-validation | 5 | 0 | 0 |
| scratch-19-26-sandbox-runner-denylist | 5 | 3 | 0 |
| scratch-19-27-eval-harness-fixture-tasks | 2 | 2 | 0 |
| scratch-19-31-tokenized-dataset-sliding-window | 4 | 2 | 0 |
| scratch-19-36-training-loop-eval | 5 | 2 | 0 |
| scratch-19-37-loading-pretrained-weights | 9 | 3 | 0 |
| scratch-19-38-classifier-finetuning | 7 | 1 | 0 |
| scratch-19-42-large-corpus-downloader | 7 | 3 | 0 |
| scratch-19-43-hdf5-tokenized-corpus | 9 | 2 | 4 |
TOTALS checked=104 changed=42 removed=5

## Corrections
- scratch-19-15: "NeMo Guardrails v0.12" (intro, concept, architecture, stack, further reading) -> "NeMo Guardrails (v0.25 as of November 2026)", version dropped from the other mentions. Source: https://github.com/NVIDIA-NeMo/Guardrails/releases (v0.25.0, 2026-11-19; PyPI nemoguardrails 0.25.0)
- scratch-19-15: "Llama Guard 4 handles English policy violations" -> "text in English and the other Llama Guard 3 languages, plus text-and-image prompts". Source: https://huggingface.co/meta-llama/Llama-Guard-4-12B
- scratch-19-15: "ShieldGemma-2 catches image-based prompt injection" -> "classifies images against sexual, dangerous and violent content policies". Source: https://huggingface.co/google/shieldgemma-2-4b-it
- scratch-19-15: "Constitutional Classifiers are ... used during training rather than serving" / "training-time reference" -> "input and output classifiers trained on constitution-generated synthetic data, deployed at serving time". Source: https://www.anthropic.com/research/constitutional-classifiers
- scratch-19-15: "NVIDIA Aegis" listed as a red-team/adversarial tool -> removed from tool lists; Stack now lists the Aegis datasets (renamed Nemotron Content Safety Dataset V1/V2) as labeled baseline data. Source: https://huggingface.co/datasets/nvidia/Aegis-AI-Content-Safety-Dataset-2.0
- scratch-19-15: "Nemotron 3 Content Safety covers enterprise categories" -> "multimodal, multilingual moderator for prompts and responses; Nemotron 3.5 Content Safety since released (as of December 2026)". Source: https://huggingface.co/nvidia/Nemotron-3-Content-Safety, https://huggingface.co/nvidia/Nemotron-3.5-Content-Safety
- scratch-19-15: ShieldGemma-2 link pointed at google/shieldgemma-2b (ShieldGemma 1, text) -> google/shieldgemma-2-4b-it. Source: https://huggingface.co/google/shieldgemma-2-4b-it
- scratch-19-15: PyRIT link github.com/Azure/PyRIT (archived, README says moved) -> github.com/microsoft/PyRIT; "PyRIT (Microsoft Azure)" -> "PyRIT (Microsoft)". Source: https://raw.githubusercontent.com/Azure/PyRIT/main/README.md
- scratch-19-16: "Cursor Background Agents" (5 places) -> "Grok Build Cloud Agents (formerly Cursor Background Agents; Cursor renamed Grok Build in November 2026)". Source: https://grok.com/news/cursor-is-now-grok-build, https://docs.grok.com/build/agents-window/cloud-agent
- scratch-19-16: docs.cursor.com/background-agent link (now redirects to docs.grok.com root) -> https://docs.grok.com/build/agents-window/cloud-agent. Source: same
- scratch-19-16: "SWE-agent v2" (4 places) -> "SWE-agent" (latest SWE-agent release is v1.1.0; only mini-swe-agent is at 2.x). Source: https://github.com/SWE-agent/SWE-agent/releases, https://github.com/SWE-agent/mini-swe-agent/releases
- scratch-19-16: "Claude Opus 4.7" -> "Claude Opus 5.5 (as of December 2026)". Source: https://platform.claude.com/docs/en/about-claude/models/overview
- scratch-19-16: "GPT-5.4-Codex" (no such model found; gpt-5.4 retired from Codex sign-in Aug 2026) -> "GPT-6.2 Astra (as of December 2026)". Source: https://learn.chatgpt.com/docs/models
- scratch-19-16: GitHub App "workflows: read" -> no `workflows` permission (it only exists at write level, "update GitHub Actions workflow files") plus `actions: read` for CI runs; path-scoping sentence adjusted. Source: https://github.com/github/rest-api-description (components.schemas.app-permissions)
- scratch-19-16: Factory link www.factory.ai (redirects) -> https://factory.com. Source: HTTP redirect target, site title "Factory | Agent-Native Software Development"
- scratch-19-17: "Khanmigo is deployed across most US school districts" -> "Khan Academy sells Khanmigo for students as a tier of its Districts program, which reported over 400 US partners (March 2025)". Source: https://blog.khanacademy.org/becoming-a-khan-academy-districts-partner/
- scratch-19-17: Duolingo Max presented as current -> sunset in November 2026 (stopped selling Max, unlimited Video Call moved into Super); intro and further reading updated. Source: Duolingo Q3 2026 shareholder letter, https://investors.duolingo.com/ (issuer copy https://6ix.com/news/duolingo-q3-2026-financial-results-shareholder-letter)
- scratch-19-17: "Quizlet Q-Chat sits alongside flashcards" -> "Quizlet shut down Q-Chat in June 2025"; dropped from intro and further reading. Source: https://quizlet.com/blog/meet-q-chat ("As of June 2025, Q-Chat is no longer available", via search snippet; page returns 403 to fetchers)
- scratch-19-17: "Synthesis Tutor hit virality with tutor-for-curious-kids" -> "teaches elementary math to children aged 5 to 11"; further reading link -> /tutor. Source: https://www.synthesis.com/tutor
- scratch-19-17: "Claude Sonnet 4.7" (not a Claude model) -> "Claude Sonnet 5.5 (as of December 2026)". Source: https://platform.claude.com/docs/en/about-claude/models/overview
- scratch-19-17: "LiveKit Agents 1.0" -> "LiveKit Agents 1.x (1.9.1 as of December 2026)". Source: https://github.com/livekit/agents/releases
- scratch-19-17: "Cartesia Sonic-2" (3 places) -> "Cartesia Sonic 3.6 (`sonic-3.6`); Sonic-2 sunset October 20, 2026". Source: https://docs.cartesia.ai/build-with-cartesia/tts-models/api-changes
- scratch-19-17: "Whisper-v3-turbo" -> "Whisper large-v3-turbo (`openai/whisper-large-v3-turbo`)". Source: https://huggingface.co/openai/whisper-large-v3-turbo
- scratch-19-17: FSRS "2024 spaced-repetition scheduler, better than SM-2" -> "open-source scheduler first released in 2022; Anki offers it as a more accurate alternative to its legacy SM-2". Source: https://github.com/open-spaced-repetition/fsrs4anki (created 2022-09), https://docs.ankiweb.net/deck-options.html
- scratch-19-26: "on TimeoutExpired, the sandbox kills the process group" -> subprocess.run kills and waits for the child before re-raising; grandchildren need start_new_session + os.killpg (upstream code only catches TimeoutExpired). Source: https://docs.python.org/3/library/subprocess.html, upstream code/main.py at 3f9715c
- scratch-19-26: "preexec_fn (POSIX) or a similar mechanism" -> "preexec_fn (POSIX only, not safe with threads)". Source: https://docs.python.org/3/library/subprocess.html
- scratch-19-26: OTel span "`gen_ai.tool.execution`" -> "`gen_ai.execute_tool` span named `execute_tool {gen_ai.tool.name}`". Source: https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/execute-tool.md
- scratch-19-27: pass@k = 1-(1-p)^k presented as the metric -> kept as the lesson's plug-in estimate, with note that Chen et al. (2021) show it is biased and use 1 - C(n-c,k)/C(n,k). Source: https://arxiv.org/abs/2107.03374 (section 2.1, Appendix A)
- scratch-19-27: recall answer for 3/5 passes -> added that the unbiased estimator gives 1.0; removed stray "option (a)" reference. Source: same
- scratch-19-31: "A PyTorch Dataset has two required methods" -> `__getitem__` required, `__len__` expected by default samplers. Source: https://github.com/pytorch/pytorch/blob/main/torch/utils/data/dataset.py
- scratch-19-31: "The default sampler picks indices uniformly at random with replacement disabled" -> shuffle=True uses RandomSampler (without replacement by default); shuffle=False uses SequentialSampler. Source: torch/utils/data/dataloader.py and sampler.py (pytorch main)
- scratch-19-36: "the most common schedule in open weights LLM training" -> "a standard schedule (Llama 2: 2,000 warmup steps, cosine decay to 10% of peak)". Source: https://arxiv.org/abs/2307.09288
- scratch-19-36: "one is the default that survives most setups" (clip norm) -> "one is a common default (Llama 2 used clipping 1.0 with AdamW weight decay 0.1)". Source: https://arxiv.org/abs/2307.09288
- scratch-19-37: "`transformer.h.0.attn.c_attn.weight` of shape (2304, 768)" -> "`h.0.attn.c_attn.weight` of shape (768, 2304), no `transformer.` prefix; nn.Linear expects (2304, 768)". Source: header of https://huggingface.co/openai-community/gpt2 model.safetensors (read via HTTP range request)
- scratch-19-37: name table omitted the per-block `h.N.attn.bias` (1,1,1024,1024) causal-mask buffer present in the real file -> added as a third surprise the loader must skip. Source: same header (160 tensors, no lm_head)
- scratch-19-37: stub fixture "12-block model at d_model 192" -> "4-block model at d_model 192 with a 256-token vocabulary"; file size given as 548 MB. Source: upstream code/main.py at 3f9715c (num_layers=4, d_model=192) and demo run output; HF content-length 548,105,171
- scratch-19-38: "typically precision near 0.9 and recall near 0.85 ... full FT within a couple of points" -> running the upstream demo (seed 0) gives P = R = F1 = 1.0 for both regimes; 130 vs 118,402 trainable params; full FT ~3x slower (3.6 s vs 10.8 s) confirmed. Source: upstream code/main.py at 3f9715c, run locally with torch 2.2.2 CPU
- scratch-19-42: "s = 0.8, which the LSH literature reaches with k=128, b=32, r=4" -> that config's threshold is about (1/32)^(1/4) = 0.42; Lee et al. (2022) targeted Jaccard 0.8 with 5-grams, k = 9,000, 450 bands of 20 rows. Source: https://arxiv.org/abs/2107.06499 (section 4.1, Appendix A)
- scratch-19-42: RFC 7233 link -> RFC 9110 section 14 (RFC 9110 obsoletes 7233, June 2022). Source: https://www.rfc-editor.org/rfc/rfc7233.json
- scratch-19-42: RFC 8478 link -> RFC 8878 (obsoletes 8478, February 2021). Source: https://www.rfc-editor.org/rfc/rfc8478.json
- scratch-19-43: "`swmr=True` on both sides" pattern -> writer uses libver='latest', creates groups/datasets/attributes first, sets file.swmr_mode = True, flushes; readers open mode 'r' with swmr=True and call refresh(); swmr argument only applies in read mode. Source: https://docs.h5py.org/en/stable/swmr.html, https://docs.h5py.org/en/stable/high/file.html
- scratch-19-43: recall "writer needs no special mode ... most common cause of 'file is locked'" -> rewritten to match the h5py SWMR procedure. Source: same

## Removed
- scratch-19-17: "Duolingo Max hit tens of millions of MAUs". Why: Duolingo reports DAUs and paid subscribers (13.1M total paid, Q3 2026), never Max MAUs; searched shareholder letters and Duolingo blog, no figure.
- scratch-19-43: "reads tokens at hundreds of thousands of samples per second across dozens of workers". Why: unattributed throughput figure; no source found.
- scratch-19-43: "a corpus that is 8 percent training boundary tokens and 92 percent natural text". Why: invented statistic, no source; replaced with a qualitative statement.
- scratch-19-43: "Mismatched chunks halve the throughput" (body and recall). Why: no benchmark found; h5py/HDF5 chunking docs say only that whole chunks are read per access. Kept the qualitative point.
- scratch-19-43: "a common source / the most common cause of 'file is locked' failures". Why: no source attributes file-locking errors to SWMR misuse frequency; h5py docs do not say this.

## Left unverified or notes
- scratch-19-21: JSON Schema 2020-12 type list, `pattern` (ECMA-262) and `items` semantics verified against json-schema.org; the "Python bool is a subclass of int" point is standard language behaviour and left as is.
- scratch-19-16: AWS Remote SWE Agents (aws-samples/remote-swe-agents, not archived), Google Jules, OpenAI Codex, E2B and Daytona sites verified live. The daytonaio/daytona GitHub repo is archived but daytona.io is live; left the product reference unchanged.
- scratch-19-15: Presidio's GitHub repo now resolves to data-privacy-stack/presidio; the lesson does not link or attribute it, so no edit.
- scratch-19-15: PAIR (Chao et al., arXiv:2310.08419, Oct 2023), TAP (Mehrotra et al., arXiv:2312.02119), GCG (Zou et al., arXiv:2307.15043), XSTest (Röttger et al., arXiv:2308.01263), X-Guard (arXiv:2504.08848, 132 languages) and CVSS v4.0 (latest FIRST version) all verified correct.
- scratch-19-42: the "checkpoint before write" reasoning (and its recall answer) is internally muddled: writing the checkpoint first can leave the recorded offset ahead of the file, and the sha256-prefix check is what actually catches it. This is teaching logic rather than a product claim, so it is unchanged; worth a content review.
- scratch-19-37 "Use It" says real GPT-2 files load without code changes; with the real file the loader will also see the 12 `h.N.attn.bias` buffers as unexpected tensors (now documented in the concept section).
- Demos for lessons 36, 37 and 38 were run from the upstream commit 3f9715c in a private venv (/tmp/factcheck/capstone-b1-venv, torch 2.2.2 CPU); the 36 demo ran in about 5 s, consistent with "well under a minute". Temporary output files written by the demos were removed.
- Build check (`build-content.ts --check`) reports no errors for these 12 lessons; only pre-existing heading warnings.
