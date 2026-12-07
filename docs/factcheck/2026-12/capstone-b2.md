# capstone-b2

| lesson | checked | changed | removed |
|---|---|---|---|
| scratch-19-45-gradient-clipping-amp | 13 | 5 | 1 |
| scratch-19-46-gradient-accumulation | 7 | 3 | 1 |
| scratch-19-50-hypothesis-generator | 0 | 0 | 0 |
| scratch-19-51-literature-retrieval | 5 | 1 | 0 |
| scratch-19-52-experiment-runner | 2 | 0 | 0 |
| scratch-19-53-result-evaluator | 2 | 0 | 0 |
| scratch-19-54-paper-writer | 0 | 0 | 0 |
| scratch-19-55-critic-loop | 0 | 0 | 0 |
| scratch-19-56-iteration-scheduler | 2 | 0 | 0 |
| scratch-19-60-projection-layer-modality-align | 18 | 11 | 0 |
| scratch-19-63-multimodal-eval | 12 | 5 | 0 |
| scratch-19-70-task-spec-format | 1 | 0 | 0 |
| scratch-19-72-code-exec-metric | 6 | 3 | 1 |
| scratch-19-73-perplexity-calibration | 7 | 3 | 2 |
TOTALS checked=77 changed=31 removed=5

## Corrections
- scratch-19-45-gradient-clipping-amp: "Mixed precision pushes throughput by 2-3x" -> "NVIDIA reports up to 3x overall speedup on Tensor Core GPUs for the most arithmetically intense models" (with link). Source: https://docs.nvidia.com/deeplearning/performance/mixed-precision-training/
- scratch-19-45-gradient-clipping-amp: "autocast runs eligible ops in FP16" -> "FP16 by default on CUDA, BF16 by default on CPU", plus a note that torch.cuda.amp.* / torch.cpu.amp.* autocast and GradScaler are deprecated in favour of torch.amp.autocast("cuda"/"cpu") and torch.amp.GradScaler("cuda"/"cpu"). Source: https://docs.pytorch.org/docs/2.15/amp.html
- scratch-19-45-gradient-clipping-amp: "The GradScaler on CPU is a stub" -> "CPU autocast defaults to BF16, which needs no loss scaling, so the CPU scaler has little to do; the lesson still constructs torch.amp.GradScaler("cpu")" (PyTorch documents a real CPU GradScaler with the same defaults as CUDA). Source: https://docs.pytorch.org/docs/2.15/amp.html
- scratch-19-45-gradient-clipping-amp: "max_norm = 1.0 is the modern default for LM training" -> "a common choice; LLaMA used gradient clipping of 1.0". Source: https://arxiv.org/abs/2302.13971
- scratch-19-45-gradient-clipping-amp: "set_to_none=True lets the optimizer skip computation; free throughput improvement" -> "default since PyTorch 2.0; docs say lower memory, modest performance gain, and optimizers skip the step for params whose grad is None". Sources: https://docs.pytorch.org/docs/2.15/generated/torch.optim.Optimizer.zero_grad.html, https://github.com/pytorch/pytorch/pull/92731
- scratch-19-46-gradient-accumulation: "linear scaling rule talked about since 2017" -> "the linear scaling rule from Goyal et al., 2017" (linked). Source: https://arxiv.org/abs/1706.02677
- scratch-19-46-gradient-accumulation: "PyTorch's pattern is accumulation_steps = ..." -> formula kept, attribution changed to PyTorch's AMP notes defining effective batch as batch_per_iter * iters_to_accumulate (* num_procs). Source: https://docs.pytorch.org/docs/2.15/notes/amp_examples.html
- scratch-19-46-gradient-accumulation: Further Reading "PyTorch issue tracker on accumulation + mixed precision unscaling" (no specific issue) -> "PyTorch AMP examples page, section Gradient accumulation". Source: https://docs.pytorch.org/docs/2.15/notes/amp_examples.html
- scratch-19-51-literature-retrieval: "standard Okapi BM25 with default parameters k1=1.5, b=0.75" -> "k1=1.5, b=0.75 are the lesson's settings; Lucene's BM25Similarity defaults to k1=1.2, b=0.75 with the same log(1+...) idf". Source: https://github.com/apache/lucene/blob/main/lucene/core/src/java/org/apache/lucene/search/similarities/BM25Similarity.java
- scratch-19-60-projection-layer-modality-align: "the recipe LLaVA shipped in 2023, that BLIP-2 reframed as a Q-Former" -> "the recipe LLaVA-1.5 shipped in 2023 (original LLaVA used a single linear layer); BLIP-2, released earlier, uses a Q-Former instead". Sources: https://arxiv.org/abs/2304.08485, https://arxiv.org/abs/2310.03744, https://arxiv.org/abs/2301.12597
- scratch-19-60-projection-layer-modality-align: "every open-weight VLM since has adopted [it]" -> "many open-weight VLMs since use some form of small trainable connector". Source: same as above (no source supports "every")
- scratch-19-60-projection-layer-modality-align: "Mean pooling ... is what SigLIP uses" -> "SigLIP's vision tower uses a learned multi-head attention pooling head". Source: https://github.com/huggingface/transformers/blob/main/src/transformers/models/siglip/modeling_siglip.py
- scratch-19-60-projection-layer-modality-align: "LLaVA-NeXT used GLU" -> "LLaVA-NeXT reuses the LLaVA-1.5 MLP connector". Source: https://llava-vl.github.io/blog/2024-01-30-llava-next/
- scratch-19-60-projection-layer-modality-align: "Qwen-VL used a stack of attention layers" -> "single-layer cross-attention adapter with 256 learned queries". Source: https://arxiv.org/abs/2308.12966
- scratch-19-60-projection-layer-modality-align: "two-layer MLP is what BLIP-2's Q-Former projection head ships with" -> "BLIP-2 runs a Q-Former and then a single fully connected layer into the LLM". Source: https://arxiv.org/abs/2301.12597
- scratch-19-60-projection-layer-modality-align: "GELU ... empirically enough to align" -> grounded in LLaVA-1.5's finding that a two-layer MLP improved over the linear projection. Source: https://arxiv.org/abs/2310.03744
- scratch-19-60-projection-layer-modality-align: Use It bullet "LLaVA 1.5: CLIP-ViT-L hidden to LLaMA embedding dim" -> "CLIP-ViT-L-336px features to Vicuna v1.5 embedding dim". Source: https://arxiv.org/abs/2310.03744
- scratch-19-60-projection-layer-modality-align: Use It bullet "BLIP-2 ... projection head at the very end of Q-Former" -> "a single fully connected layer projects the 32 query outputs to the LLM dim". Source: https://arxiv.org/abs/2301.12597
- scratch-19-60-projection-layer-modality-align: Use It bullet "Qwen-VL: cross-attention adapter with several layers" -> "single-layer cross-attention adapter compressing to 256 query tokens". Source: https://arxiv.org/abs/2308.12966
- scratch-19-60-projection-layer-modality-align: recall "LLaVA and its descendants ship this two-layer MLP" -> "LLaVA-1.5 and its descendants ... it outperformed the original LLaVA's single linear projection". Source: https://arxiv.org/abs/2310.03744
- scratch-19-60-projection-layer-modality-align: Further Reading "Qwen-VL ... cross-attention adapters as deeper projection heads" -> "a single-layer cross-attention adapter as an alternative to an MLP head". Source: https://arxiv.org/abs/2308.12966
- scratch-19-63-multimodal-eval: "Chen and Cherry method 1 (add 1 to numerator and denominator for any zero count)" -> describes the lesson code's add-one-on-zero rule and states that Chen & Cherry smoothing 1 uses epsilon for zero counts and smoothing 2 (Lin & Och) adds 1 for orders 2..N. Sources: https://aclanthology.org/W14-3346/, lesson code https://github.com/rohitg00/ai-engineering-from-scratch/blob/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/19-capstone-projects/63-multimodal-eval/code/main.py
- scratch-19-63-multimodal-eval: "MS-COCO 5K val" (retrieval) -> "MS-COCO 5K test". Source: https://arxiv.org/abs/2103.00020 (CLIP: "MSCOCO performance is reported on the 5k test set")
- scratch-19-63-multimodal-eval: "soft-acc instead of EM for VQA v2" -> "VQA soft accuracy for VQA v2 and OK-VQA; GQA reports plain accuracy". Sources: https://arxiv.org/abs/1906.00067, https://arxiv.org/abs/1902.09506, https://arxiv.org/abs/1505.00468
- scratch-19-63-multimodal-eval: "COCO, NoCaps, Flickr30K all use BLEU-4 plus CIDEr and METEOR" -> "report BLEU-4 alongside CIDEr and METEOR; NoCaps treats CIDEr and SPICE as primary". Source: https://arxiv.org/abs/1812.08658
- scratch-19-63-multimodal-eval: Further Reading "BLEU original (Papineni 2002) for the smoothing variants" -> "for the definition and brevity penalty", plus Chen & Cherry 2014 for smoothing. Source: https://aclanthology.org/W14-3346/
- scratch-19-72-code-exec-metric: "HumanEval, MBPP, BigCodeBench, LiveCodeBench all use a subprocess sandbox. Some layer Docker on top." -> "HumanEval, BigCodeBench, LiveCodeBench run candidates in a separate multiprocessing.Process with a timeout; HumanEval adds reliability_guard; BigCodeBench also ships a Docker image and E2B sandbox option". Sources: https://github.com/openai/human-eval/blob/master/human_eval/execution.py, https://github.com/bigcode-project/bigcodebench, https://github.com/LiveCodeBench/LiveCodeBench/blob/main/lcb_runner/evaluation/compute_code_generation_metrics.py
- scratch-19-72-code-exec-metric: "unbiased estimator used by HumanEval and friends" -> "introduced with HumanEval (Chen et al., 2021)" (linked). Source: https://arxiv.org/abs/2107.03374
- scratch-19-72-code-exec-metric: "Different Python versions handle SIGKILL differently on Windows" -> "on POSIX Popen.kill() sends SIGKILL; on Windows it is an alias for terminate()". Source: https://docs.python.org/3/library/subprocess.html
- scratch-19-73-perplexity-calibration: "standard formulation uses ten bins ... publishing convention (10) and comparison convention (15)" -> "10 bins is a common choice; Guo et al. (2017) reported ECE with 15 bins; pick one and keep it fixed across models". Source: https://arxiv.org/abs/1706.04599
- scratch-19-73-perplexity-calibration: "Brier decomposes into reliability, resolution, and uncertainty" -> attributed to Murphy (1973). Source: https://journals.ametsoc.org/view/journals/apme/12/4/1520-0450_1973_012_0595_anvpot_2_0_co_2.xml
- scratch-19-73-perplexity-calibration: "Calibration is the most ignored axis ... Most leaderboards report a single accuracy number" -> "often left out; many leaderboards report only accuracy; HELM reports calibration alongside accuracy and five other metrics". Source: https://arxiv.org/abs/2211.09110

## Removed
- scratch-19-45-gradient-clipping-amp: "scaling factor saturates near 2^17 or 2^18". Why: PyTorch docs give only init_scale=65536 (2^16), growth_factor=2, backoff_factor=0.5, growth_interval=2000; no source gives a typical saturation exponent. Replaced with the documented defaults.
- scratch-19-46-gradient-accumulation: "the trick the field reached for in 2017". Why: no primary source dates gradient accumulation to 2017 (Goyal et al. 2017 is about the linear scaling rule, not accumulation). Sentence now says "The standard trick is...".
- scratch-19-72-code-exec-metric: "MBPP ... uses a subprocess sandbox". Why: MBPP's official release (google-research/mbpp) is a dataset; I found no official MBPP execution harness to confirm a sandbox design. Dropped MBPP from the list.
- scratch-19-73-perplexity-calibration: "a strong 2026 base model on WikiText-103 sits around eight to twelve; a bad one at fifty plus". Why: no published source for these ranges; perplexity also depends on tokenizer. Replaced with a note that perplexity is only comparable across models sharing a tokenizer and protocol.
- scratch-19-73-perplexity-calibration: "with ten bins and a hundred predictions you cannot distinguish 0.02 ECE from random noise". Why: specific threshold has no source. Kept the qualitative point that small ECE differences are within sampling noise at that size.

## Left unverified or notes
- Lessons 50, 54, 55 contain no external product, API, paper, or statistic claims (all lesson-internal design). Nothing to check.
- Lessons 52, 53, 56, 70: verified resource.setrlimit is Unix-only (Python docs), log(32)/log(28) arithmetic (0.0385, shown as 0.039), UCB1 = mean + sqrt(2 ln n / n_j) (Auer et al. 2002, matches c = sqrt(2)), asyncio.wait(return_when=FIRST_COMPLETED) semantics, and that BIG-bench, HELM, lm-eval harnesses exist. No changes needed.
- Confirmed correct and left unchanged in 45: GradScaler call order (scale.backward, unscale_, clip, step, update) and clipping between unscale_ and step, from PyTorch AMP examples; clip_grad_norm_ returns the total pre-clip norm; arXiv ids 1710.03740 (Micikevicius) and 1211.5063 (Pascanu).
- Confirmed in 60: ViT-Base 86M params and 768 hidden (ViT paper), 1.3M projector arithmetic, MiniGPT-4 single linear projection, BLIP-2 32 queries, LLaVA two-stage training.
- Confirmed in 63/72: VQA accuracy min(#humans/3, 1) (VQA paper), BLEU brevity penalty form, pass@k estimator and n - c < k -> 1.0 edge case (human-eval code), subprocess.run kills the child on timeout and re-raises TimeoutExpired.
- The lesson 63 code's BLEU smoothing (add 1 to numerator and denominator only when a count is zero) matches neither Chen & Cherry smoothing 1 nor 2 exactly; the prose now describes what the code does. The code's docstring still says "method 1". The code is outside my file scope, so I did not change it.
- Self-check: build-content --check reports no errors on these lessons. The only output for them is a pre-existing "long heading" warning on 19-73.
