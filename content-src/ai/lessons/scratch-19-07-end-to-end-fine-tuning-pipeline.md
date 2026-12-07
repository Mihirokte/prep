---
id: scratch-19-07-end-to-end-fine-tuning-pipeline
chapter: ai-capstone-projects
title: Capstone 07: End-to-End Fine-Tuning Pipeline (Data to SFT to DPO to Serve)
minutes: 0
---
> An 8B-class model trained on your own data, DPO-aligned on your own preferences, quantized, speculative-decoded, and served at measurable $/1M tokens. The open stack is Axolotl, TRL, Unsloth for iteration, GPTQ/AWQ/GGUF for quantization, vLLM with EAGLE-3 for serving (current versions are listed under Stack). The capstone is to run the whole pipeline reproducibly (YAML in, served endpoint out) and publish a model card graded against the Model Openness Framework (MOF).

**Prerequisites:** The ML Fundamentals chapter (ML), the Deep Learning Core chapter (DL), the Transformers Deep Dive chapter (transformers), the LLMs from Scratch chapter (LLMs from scratch), the Building blocks chapter (LLM engineering), the Infrastructure & Production chapter (infrastructure), the Ethics, Safety & Alignment chapter (safety)
**Phases exercised:** P2 · P3 · P7 · P10 · P11 · P17 · P18

## Problem

Every serious AI team in 2026 keeps a fine-tuning pipeline on tap. Not because they ship a frontier base model, but because downstream adaptation — domain SFT, DPO against labeled preferences, distilled drafts for speculative decoding, serving with EAGLE-3 — is where the measurable wins live. Axolotl handles multi-GPU SFT configs. TRL handles DPO and GRPO. Unsloth gets you fast single-GPU iteration. vLLM with EAGLE-3 speeds up decoding without changing the output distribution; the EAGLE-3 paper reports up to 6.5x speedup and a 1.38x throughput gain at batch size 64 in SGLang ([arXiv:2503.01840](https://arxiv.org/abs/2503.01840)). The tooling works; the craft is in the YAMLs, the data hygiene, and the eval discipline.

You will run an 8B to 14B base (Llama 3.1 8B, Qwen3 14B, or Gemma 3 12B) through SFT then DPO on task-specific data, quantize for serving, and measure gains against lm-evaluation-harness, RewardBench 2, MT-Bench, and MMLU-Pro. You will produce a model card graded against the Model Openness Framework. The point is reproducibility: one command reruns the whole pipeline end to end.

## Concept

The pipeline has five stages. **Data**: dedup (MinHash / Datatrove), quality filter (Nemotron-CC style classifier), PII scrub, split-hygiene check against public benchmark contamination. **SFT**: Axolotl YAML, ZeRO-3 on 8xH100, cosine schedule, packed sequences, 2-3 epochs. **DPO or GRPO**: TRL config, 1 epoch, preference pairs either human-labeled or model-judged, beta tuning. **Quantize**: GPTQ + AWQ + GGUF for deployment flexibility. **Serve**: vLLM with EAGLE-3 speculative heads (or SGLang with SpecForge), K8s deployment, HPA on queue-wait.

Ablations are the deliverable: SFT-only vs SFT+DPO vs SFT+GRPO on three task-specific benchmarks. Serving metrics: tokens/s at batch 1 / 8 / 32, EAGLE-3 acceptance rate, $/1M tokens. Safety eval: Llama Guard 4 pass rate. Model card: bias evaluations, reproducibility seeds, data licensing.

## Architecture
```
raw data (HF datasets + internal)
    |
    v
Datatrove dedup + Nemotron-CC quality filter + PII scrub
    |
    v
split hygiene (MMLU-Pro contamination check)
    |
    v
Axolotl SFT config (YAML)  ---> 8xH100, ZeRO-3
    |
    v
TRL DPO / GRPO config       ---> 4xH100, 1 epoch
    |
    v
GPTQ + AWQ + GGUF quantize
    |
    v
vLLM + EAGLE-3 speculative decoding
    |
    v
K8s deployment, HPA on queue-wait
    |
    v
lm-eval-harness + RewardBench 2 + MT-Bench + MMLU-Pro
    |
    v
model card (MOF) + safety eval (Llama Guard 4)
```

## Stack

- Data: Datatrove for dedup, Nemotron-CC classifier for quality, Presidio for PII
- Base: Llama 3.1 8B, Qwen3 14B, or Gemma 3 12B
- SFT: Axolotl v0.21 with ZeRO-3, Flash Attention 3, packed sequences
- Preference tuning: TRL 1.19 for DPO or GRPO; Unsloth for single-GPU iteration
- Quantization: GPTQ (Marlin), AWQ, GGUF via llama.cpp
- Serving: vLLM 0.34 with EAGLE-3 speculative decoding (or SGLang 1.0 + SpecForge) (Axolotl, TRL, vLLM and SGLang versions are the latest releases as of December 2026: [Axolotl](https://github.com/axolotl-ai-cloud/axolotl/releases), [TRL](https://github.com/huggingface/trl/releases), [vLLM](https://github.com/vllm-project/vllm/releases), [SGLang](https://github.com/sgl-project/sglang/releases))
- Eval: lm-evaluation-harness, RewardBench 2 ([arXiv:2506.01937](https://arxiv.org/abs/2506.01937)), MT-Bench ([arXiv:2306.05685](https://arxiv.org/abs/2306.05685)), MMLU-Pro
- Safety eval: Llama Guard 4 for text; ShieldGemma 2 only if the model handles images (it is an image-safety classifier, [model card](https://ai.google.dev/gemma/docs/shieldgemma/model_card_2))
- Infrastructure: Kubernetes + NVIDIA device plugin, HPA on queue-wait metric
- Observability: W&B for training, Langfuse for inference

## Build It

1. **Data pipeline.** Run Datatrove dedup on raw corpus. Apply Nemotron-CC-style quality classifier. Presidio scrubs PII. Write train/val splits with explicit seed.

2. **Contamination check.** For every validation split, compute MinHash against MMLU-Pro, MT-Bench, RewardBench 2 test sets. Reject any overlap.

3. **Axolotl SFT.** YAML with ZeRO-3, FA3, sequence packing. 2-3 epochs on 8xH100. Log to W&B.

4. **TRL DPO / GRPO.** Take the SFT checkpoint, run one epoch of DPO on preference pairs (or GRPO with a verifiable reward on math/code). Sweep beta.

5. **Quantize.** Produce three quants: GPTQ-INT4-Marlin, AWQ-INT4, GGUF-Q4_K_M for llama.cpp. Record size and nominal throughput.

6. **Serve with speculative decoding.** vLLM config with EAGLE-3 draft heads trained via Red Hat Speculators. Measure acceptance rate and tail latency at batch 1 / 8 / 32. Report $/1M tokens vs Anthropic / OpenAI on the same eval.

7. **Eval matrix.** Run lm-eval-harness, RewardBench 2, MT-Bench, MMLU-Pro on base, SFT-only, SFT+DPO, SFT+GRPO. Produce a table.

8. **Safety eval.** Llama Guard 4 pass rate on the dev set. If the model takes images, add ShieldGemma 2 as an image filter.

9. **Model card.** MOF template: data, training, eval, safety, license, reproducibility section with YAMLs and commit SHAs.

## Use It
```
$ ./pipeline.sh config/llama3.1-8b-domainX.yaml
[data]    300k deduped, 12k filtered, 280k accepted (seed=7)
[SFT]     3 epochs, 8xH100, 6h12m, val loss 1.42 -> 1.03
[DPO]     1 epoch, beta=0.08, 4xH100, 1h40m
[quant]   GPTQ-INT4 4.6 GB, AWQ-INT4 4.8 GB, GGUF-Q4_K_M 5.1 GB
[serve]   vLLM, EAGLE-3 acceptance 0.74, p99 126ms @ bs=8
[eval]    MMLU-Pro +3.2, MT-Bench +0.41, RewardBench 2 +0.08
[card]    model-card.md generated against the MOF
```

## Ship It

`outputs/skill-finetuning-pipeline.md` describes the deliverable. A single command runs data through SFT through DPO through quant through serve through eval, and emits a model card + the served endpoint.

| Weight | Criterion | How it is measured |
|:-:|---|---|
| 25 | Eval delta vs base | Measured gain on target tasks (MMLU-Pro, MT-Bench, task-specific) |
| 20 | Pipeline reproducibility | One command reruns end to end with identical seeds |
| 20 | Data hygiene | Dedup rate, PII scrub coverage, contamination check green |
| 20 | Serving efficiency | tokens/s at bs=1/8/32, EAGLE-3 acceptance rate, $/1M tokens |
| 15 | Model card + safety eval | MOF completeness + Llama Guard 4 pass rate |
| **100** | | |

Source: [AI Engineering from Scratch, phase 19, 07-end-to-end-fine-tuning-pipeline](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/19-capstone-projects/07-end-to-end-fine-tuning-pipeline), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What does the contamination check guard against during data preparation?
A: Test-set leakage from public benchmarks such as MMLU-Pro and MT-Bench into training data.
Q: Why does the pipeline compose SFT then DPO (or GRPO) rather than DPO alone?
A: SFT establishes domain behavior on labeled completions while DPO or GRPO aligns the model against preference pairs or verifiable rewards.
Q: What does EAGLE-3 contribute to the vLLM serving stage?
A: A lightweight draft model proposes several tokens ahead and the target verifies them in one pass, cutting decode latency without changing outputs.
Q: Which metric reports how well a speculative-decoding draft aligns with the target model?
A: Acceptance rate.
Q: Which trio of quants does the pipeline ship for deployment flexibility?
A: GPTQ-INT4-Marlin, AWQ-INT4, and GGUF-Q4_K_M.
Q: Which framework convention does the model card follow in this capstone?
A: The Model Openness Framework (MOF), covering data, training, eval, safety, license, and reproducibility.
Q: Which HPA metric is used to autoscale the serving replicas?
A: Queue-wait time.
```

===DEEPER===
## Exercises

1. Run SFT-only vs SFT+DPO vs SFT+GRPO on the same task-specific benchmark. Report which preference method wins and by how much.

2. Swap Llama 3.1 8B for Qwen3 14B. Measure the $/1M tokens at matched quality.

3. Measure EAGLE-3 acceptance rate on domain data vs generic ShareGPT. Report the delta and what it means for latency budgets.

4. Inject 1% of contamination (leak MMLU-Pro answers into training data) and rerun eval. Watch MMLU-Pro accuracy jump unrealistically. Build a contamination-check CI gate that catches this.

5. Add LoRA SFT as an alternative to full fine-tune. Measure the quality gap at 10x lower memory.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| Axolotl | "SFT trainer" | Unified YAML-driven trainer for SFT, DPO, and distillation |
| TRL | "Preference tuner" | Hugging Face library for DPO, GRPO, PPO on LLMs |
| GRPO | "Group-relative policy optimization" | RL recipe introduced in DeepSeekMath ([arXiv:2402.03300](https://arxiv.org/abs/2402.03300)) and used for DeepSeek-R1, typically with verifiable rewards |
| EAGLE-3 | "Speculative decoding draft" | Draft heads that predict N tokens ahead; vLLM verifies with target model |
| MOF | "Model Openness Framework" | 2024 framework (arXiv:2403.13784) for grading model releases on data, code, license |
| Contamination check | "Split hygiene" | MinHash-based detection of test-set leakage into training |
| Acceptance rate | "EAGLE / MTP metric" | Fraction of drafted tokens the target model accepts |

## Further Reading

- [Axolotl documentation](https://docs.axolotl.ai/) — the reference SFT / DPO trainer
- [TRL documentation](https://huggingface.co/docs/trl) — DPO and GRPO reference implementations
- [Unsloth](https://github.com/unslothai/unsloth) — single-GPU iteration reference
- [DeepSeek R1 paper (arXiv:2501.12948)](https://arxiv.org/abs/2501.12948) — GRPO methodology
- [vLLM + EAGLE-3 documentation](https://docs.vllm.ai) — reference serving stack
- [SGLang SpecForge](https://github.com/sgl-project/SpecForge) — alternate speculative-decoding trainer
- [Model Openness Framework (arXiv:2403.13784)](https://arxiv.org/abs/2403.13784): the open-release grading standard
- [lm-evaluation-harness](https://github.com/EleutherAI/lm-evaluation-harness) — canonical eval runner
