# capstone-b3

| lesson | checked | changed | removed |
|---|---|---|---|
| scratch-19-74-leaderboard-aggregation | 2 | 0 | 1 |
| scratch-19-75-end-to-end-eval-runner | 1 | 0 | 0 |
| scratch-19-76-collective-ops-from-scratch | 15 | 6 | 3 |
| scratch-19-78-zero-parameter-sharding | 11 | 2 | 0 |
| scratch-19-79-pipeline-parallel | 12 | 7 | 0 |
| scratch-19-80-checkpoint-sharded-resume | 14 | 4 | 2 |
| scratch-19-81-end-to-end-distributed-train | 8 | 2 | 2 |
| scratch-19-83-prompt-injection-detector | 2 | 0 | 0 |
| scratch-19-84-refusal-evaluation | 0 | 0 | 0 |
| scratch-19-85-content-classifier-integration | 0 | 0 | 0 |
| scratch-19-87-end-to-end-safety-gate | 0 | 0 | 0 |
TOTALS checked=65 changed=21 removed=8

## Corrections
- scratch-19-76-collective-ops-from-scratch: "Every other primitive a training framework offers is a wrapper around these [four]" -> "NCCL also ships reduce, all-to-all, gather and scatter, but data-parallel and sharded training lean mostly on these four". Source: https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/overview.html
- scratch-19-76-collective-ops-from-scratch: "Pipeline parallel needs broadcast for activations across stage groups" -> "moves activations between stages with point-to-point send/recv (torch.distributed.pipelining uses P2POp)". This also matches the lesson's own Ship It section. Source: https://github.com/pytorch/pytorch/blob/main/torch/distributed/pipelining/stage.py
- scratch-19-76-collective-ops-from-scratch: "NCCL runs over PCIe and NVLink with hardware-offloaded reductions" -> "each collective is a single CUDA kernel doing communication and reduction, over PCIe, NVLink, InfiniBand Verbs or IP sockets". Source: https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/overview.html
- scratch-19-76-collective-ops-from-scratch (body): "NCCL topology detector picks ring above ~1 MB and tree below" -> "NCCL chooses among Ring/Tree/CollNet/NVLS/PAT automatically from topology and architecture unless NCCL_ALGO forces one (as of December 2026)". The old NCCL_TREE_THRESHOLD depended on rank count and was removed in 2.5. Source: https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/env.html
- scratch-19-76-collective-ops-from-scratch (recall): the same ~1 MB ring/tree claim -> automatic selection / NCCL_ALGO. Source: same as above
- scratch-19-76-collective-ops-from-scratch: "DeepSpeed ZeRO ... allgather to reconstruct full parameters before forward" -> "allgather updated parameters at end of step for stages 1/2, as each layer is needed for stage 3". Sources: https://www.deepspeed.ai/docs/config-json/ (allgather_partitions), https://arxiv.org/abs/1910.02054
- scratch-19-78-zero-parameter-sharding: "Production stacks default to stage 1" -> "DeepSpeed's zero_optimization.stage defaults to 0 (disabled); stage 1 is the cheapest to turn on first". Source: https://www.deepspeed.ai/docs/config-json/
- scratch-19-78-zero-parameter-sharding: "`deepspeed_config.json` selects stage 1/2/3 and partition sizes" -> "the `zero_optimization` block selects stage 0/1/2/3 and bucket sizes (reduce_bucket_size, allgather_bucket_size)". Source: https://www.deepspeed.ai/docs/config-json/
- scratch-19-79-pipeline-parallel: "interleaved 1F1B schedule used in Megatron-LM and PipeDream" -> "the 1F1B schedule (PipeDream-Flush) that Megatron-LM uses, and its interleaved variant". I also added one sentence saying the interleaved variant divides the bubble by the number of chunks per device. Source: https://arxiv.org/abs/2104.04473
- scratch-19-79-pipeline-parallel (body): "Megatron-LM `--num-layers-per-stage` flag accepts a list" -> "`--decoder-first-pipeline-num-layers`, `--decoder-last-pipeline-num-layers`, `--pipeline-model-parallel-layout` (as of December 2026)". No `--num-layers-per-stage` flag exists. Source: https://github.com/NVIDIA/Megatron-LM/blob/main/megatron/training/arguments.py
- scratch-19-79-pipeline-parallel (recall): the same flag claim -> the real flags. Source: same as above
- scratch-19-79-pipeline-parallel: "ZeRO-1 + pipeline is a common combo for the largest open models" -> "ZeRO-1 + pipeline + tensor parallel is how BLOOM-176B was trained with Megatron-DeepSpeed". Source: https://huggingface.co/blog/bloom-megatron-deepspeed
- scratch-19-79-pipeline-parallel: "PyTorch Pipe ... `torch.distributed.pipeline.sync.Pipe`" -> "`torch.distributed.pipelining` (PipelineStage, ScheduleGPipe, Schedule1F1B, ScheduleInterleaved1F1B); pipeline.sync was retired in PyTorch 2.4". Sources: https://github.com/pytorch/pytorch/releases/tag/v2.4.0, https://docs.pytorch.org/docs/main/distributed/pipelining.html
- scratch-19-79-pipeline-parallel: GPipe reference title "GPipe: Efficient Training of Giant Neural Networks" -> full title "...using Pipeline Parallelism". Source: https://arxiv.org/abs/1811.06965
- scratch-19-79-pipeline-parallel: "Narayanan et al, PipeDream: Generalized Pipeline Parallelism for DNN Training" (arXiv 1806.03377) -> "Harlap et al, PipeDream: Fast and Efficient Pipeline Parallel DNN Training", which is what that arXiv id is. I also added the Megatron-LM 2021 paper to Further Reading. Source: https://arxiv.org/abs/1806.03377
- scratch-19-80-checkpoint-sharded-resume: "A 70B-parameter training job is paused by a node failure every few hours" -> "Meta reports 419 unexpected interruptions in a 54-day window of Llama 3 405B pre-training on 16K GPUs". Source: https://arxiv.org/abs/2407.21783 (section 3.3.4)
- scratch-19-80-checkpoint-sharded-resume: "DeepSpeed's `async_io` flag does exactly this [async checkpoint]" -> "`torch.distributed.checkpoint.async_save` ... returns a future". DeepSpeed's `aio` config is for NVMe offload, not checkpointing. Sources: https://www.deepspeed.ai/docs/config-json/, https://github.com/pytorch/pytorch/blob/main/torch/distributed/checkpoint/state_dict_saver.py
- scratch-19-80-checkpoint-sharded-resume: "`deepspeed.save_checkpoint(tag=step)`" -> "`model_engine.save_checkpoint(save_dir, tag=step)`, with a `latest` file by default (save_latest=True)". Source: https://github.com/deepspeedai/DeepSpeed/blob/master/deepspeed/runtime/engine.py
- scratch-19-80-checkpoint-sharded-resume: "NeMo wraps DeepSpeed and FSDP with a uniform `save_to_checkpoint` API" -> "NeMo uses Megatron Core distributed checkpointing (dist_checkpointing.save/load), parallel save, reshardable load". Same bullet: DCP "Planner" -> "SavePlanner, per-rank .distcp files plus .metadata". Sources: https://docs.nvidia.com/nemo-framework/user-guide/latest/nemotoolkit/checkpoints/dist_ckpt.html, https://github.com/pytorch/pytorch/blob/main/torch/distributed/checkpoint/filesystem.py
- scratch-19-81-end-to-end-distributed-train: "full GPT typically ties the head to the token embedding" -> "GPT-2 ties the head to the token embedding". Source: https://github.com/huggingface/transformers/blob/main/src/transformers/models/gpt2/modeling_gpt2.py (_tied_weights_keys)
- scratch-19-81-end-to-end-distributed-train (recall): "GPT adds LayerNorm running statistics" -> "LayerNorm weights". LayerNorm keeps no running statistics. Source: https://github.com/pytorch/pytorch/blob/main/torch/nn/modules/normalization.py ("uses statistics computed from input data in both training and evaluation modes")

## Removed
- scratch-19-74-leaderboard-aggregation: "Production leaderboards weight tasks". Why: I found no primary source. The Open LLM Leaderboard docs show normalised scores averaged per task (https://huggingface.co/docs/leaderboards/open_llm_leaderboard/normalization), and I found no task weighting documented.
- scratch-19-76-collective-ops-from-scratch: "A 1B-parameter model has tens of thousands of gradient tensors". Why: no source, and it is implausible (a 1B transformer has hundreds of parameter tensors). Rewritten as "one per parameter tensor".
- scratch-19-76-collective-ops-from-scratch: "The overlap halves visible communication time". Why: no PyTorch or paper source gives a fixed fraction. Rewritten as "hides part of the communication time".
- scratch-19-76-collective-ops-from-scratch: "default 25 MB is reasonable for 100Gbit Ethernet". Why: the PyTorch DDP docs/source give the 25 MiB default (kept) but nothing about 100Gbit Ethernet.
- scratch-19-80-checkpoint-sharded-resume (body): "keep the last K checkpoints (typically 3-5)". Why: an unattributed typical value; I found no DeepSpeed, PyTorch or NeMo source for it.
- scratch-19-80-checkpoint-sharded-resume (recall): "Real runs keep 3-5 recent checkpoints". Why: same as above.
- scratch-19-81-end-to-end-distributed-train (body): "production uses wall-clock-based [checkpoint cadence]". Why: no source. Megatron-LM's `--save-interval` counts iterations. Rewritten as a reason to prefer wall-clock cadence.
- scratch-19-81-end-to-end-distributed-train (recall): "production runs typically save every 5-15 minutes of wall-clock". Why: an unattributed range with no primary source. I also reworded the recall question so it no longer presupposes the claim.

## Left unverified or notes
- The batch brief mentions HELM, Open LLM Leaderboard, LMArena, XSTest, OR-Bench, Llama Guard, Prompt Guard and OpenAI moderation. None of these lessons (74, 83, 84, 85, 87) names any of them. They contain only teaching material on self-built rule-based detectors, mock LLMs and metrics, so I had nothing of that kind to verify. I did not add new benchmark content. For context: the Hugging Face leaderboard index describes the Open LLM Leaderboard in the past tense ("was a project"), as of December 2026 (https://huggingface.co/docs/leaderboards/index).
- Verified correct and left as is:
  - DDP `bucket_cap_mb` default of 25 MiB.
  - FSDP SHARD_GRAD_OP = ZeRO-2 and FULL_SHARD = ZeRO-3 (Accelerate docs). I added this citation in lesson 78 but did not count it as a change.
  - ZeRO memory accounting (2P+2P+12P = 16P, K=12) and "stages 1/2 have the same communication volume as DP" (ZeRO paper).
  - GPipe bubble (N-1)/(M+N-1). The 1F1B bubble equals GPipe's, with activations bounded by depth (Megatron 2021).
  - POSIX rename atomicity (opengroup).
  - Horovod arXiv 1802.05799.
  - Patarasuk and Yuan, JPDC 2009.
  - The ZeRO paper's authors and arXiv id.
  - Python `codecs.encode(text, 'rot_13')` and `concurrent.futures.ThreadPoolExecutor`.
  - All Further Reading URLs return 200, and the `#collective-functions` anchor exists in the PyTorch 2.15 distributed docs.
- Internal inconsistencies against the lesson's own code: I did not change these because they are not external claims.
  - Lesson 74 mentions a `weight` field that EvalRun does not define.
  - Lesson 75's recall mentions a "perplexity block" that is not in the JSON envelope.
  - Lesson 85's recall says "trigram cosine" while the body says "trigram overlap".
  - Lesson 79 says ZeRO-3 pays "log(N) hops per layer", but lesson 76 gives ring allgather N-1 steps.
- Lesson 78: "Production runs always pair ZeRO with autocast or bf16 weights" is left as engineering guidance. It has no source, but it is not a statistic.
