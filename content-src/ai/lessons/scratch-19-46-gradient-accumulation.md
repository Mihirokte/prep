---
id: scratch-19-46-gradient-accumulation
chapter: ai-capstone-projects
title: Gradient Accumulation
minutes: 0
---
> Train at an effective batch you cannot afford, one micro-batch at a time. Scale the loss, hold the optimizer step, and let the gradients pile up.

**Prerequisites:** The Capstone Projects chapter lessons 42 to 45

## Learning Objectives

- Derive the effective batch identity: `effective_batch = micro_batch * accum_steps * world_size`, which is `micro_batch * accum_steps` on the single device this lesson uses.
- Implement loss-per-micro-batch scaling so the accumulated gradient matches a single full-batch backward.
- Skip optimizer synchronization until the last micro-batch (sync-on-last-step).
- Read a throughput against effective batch curve and explain the diminishing return.

## The Problem

You want to train at an effective batch of 512 because the loss curve is smoother and the optimizer step makes more sense at that scale. The accelerator on the desk holds 32 examples before it runs out of memory. Doubling the batch is not an option. Halving the model is not an option. The standard trick is to run 16 backward passes, let the gradients accumulate inside the parameter buffers, and only step the optimizer when the count reaches the target.

The risk is that the loss is no longer the same number it was at the bigger batch. The cross entropy of 16 mini-batches summed naively is 16 times the loss of one full batch. Without scaling, the gradient direction is correct but the magnitude is wrong, and the optimizer step is 16 times too big. The fix is one division. The fix is also easy to forget.

## The Concept

1. start
2. zero grads
3. micro batch 1: forward + scaled backward
4. micro batch 2: forward + scaled backward
5. ...
6. micro batch N: forward + scaled backward + sync
7. optimizer step
8. next effective step

The contract is short:

- Loss for each micro-batch is divided by `accum_steps` before `backward()`. PyTorch sums gradients into `param.grad` by default; the division pushes the running sum back into the right scale.
- The optimizer step fires once per effective batch, after the last micro-batch's backward. Stepping mid-accumulation skews every parameter the rest of the run depends on.
- The optimizer's state (momentum buffers, Adam moments) advances once per effective step, not once per micro-batch. The exponential moving averages would otherwise see the wrong frequency and burn through the schedule.
- On a single device this is bookkeeping. On a multi-rank cluster the same pattern wraps the non-final micro-batches in a `no_sync` context that skips the gradient all-reduce; the last micro-batch reduces the full accumulated gradient in one pass instead of paying the network cost N times.

### The equivalence proof in code
```python
loss = criterion(model(x_full), y_full)
loss.backward()
opt.step()
```
is equivalent to
```python
for x, y in chunks(x_full, y_full, n):
    scaled = criterion(model(x), y) / n
    scaled.backward()
opt.step()
```
up to floating point summation order. The accumulated gradient buffer at the end of the loop is the same tensor that a single full-batch backward would produce. The lesson code asserts this with a max-abs difference under 1e-4 in `equivalence_check`.

### Where the cost goes

Each micro-batch costs one forward and one backward. With accumulation you trade memory for time. The throughput curve in `outputs/accum-curve.json` shows what happens as the effective batch grows at fixed micro-batch:

1. **Fixed micro batch.** Leads to two cases.
2. **Small accum:** low loss noise budget, high stepper churn. Samples per second saturates at hardware limit.
3. **Large accum:** smooth loss, optimizer step rare. Samples per second still hits hardware limit.
4. **Both cases:** total samples per optimizer step scales linearly with accum.

There is no free lunch. Doubling `accum_steps` doubles the wall time per optimizer step. What changes is the variance of the gradient estimate: at the same wall budget you have made fewer optimizer steps but each one was averaged over more samples. The literature treats large batch and small batch as different optimization problems; the lesson here is mechanical, not statistical.

## Build It

`code/main.py` is the runnable artifact. It does three things.

### Step 1: equivalence check

`equivalence_check()` builds two copies of the same network with the same seed. One sees a 16-sample batch in one forward pass. The other sees four 4-sample chunks with the loss divided by four. The function compares the gradient buffers before the optimizer step and the parameters after. The assertion is `max_abs_diff < 1e-4`.

### Step 2: sync-on-last-step pattern

`train_one_optimizer_step` walks micro-batches. For every micro-batch except the last it enters `no_sync_context(model)`. On a single process the context is a no-op; on DDP this is where the gradient all-reduce is skipped. The bookkeeping is the same regardless. A `sync_counter` records how many times we left the no_sync scope; for N micro-batches the count is one per effective step, not N.

### Step 3: the throughput curve

`sweep_effective_batches` runs the same model with a fixed micro-batch and a list of accumulation steps. For each setting it logs:

- `samples_per_sec`: total samples seen divided by wall time
- `median_step_ms`: 50th percentile per effective step
- `sync_calls`: collective points exercised
- `avg_loss`: average across the sweep's optimizer steps

The output lands in `outputs/accum-curve.json` and is reusable from a notebook.

Run it:
```bash
python3 code/main.py
```
The script prints the equivalence diff, then the sweep table, then the JSON path. Exit code zero.

## Use It

In production training, gradient accumulation lives behind one knob: `accumulation_steps = effective_batch // (micro_batch * world_size)`. PyTorch's AMP notes define the effective batch the same way, as `batch_per_iter * iters_to_accumulate` times the number of processes when distributed ([AMP examples](https://docs.pytorch.org/docs/stable/notes/amp_examples.html)). Frameworks that you are not allowed to use here wrap the same loop, but the steps are the same: scale the loss, skip sync on non-final micros, accumulate, step once.

Three patterns in the wild:

- The micro-batch size is chosen to saturate device memory. Anything smaller wastes accelerator cycles. Anything larger crashes.
- The effective batch is chosen from a learning rate schedule. Large effective batches need scaled learning rates and warmup; this is the linear scaling rule from [Goyal et al., 2017](https://arxiv.org/abs/1706.02677).
- The accumulation count is the bridge between the two and the only knob you are free to tune at runtime without rewriting the data loader.

## Ship It

`outputs/skill-gradient-accumulation.md` captures the recipe so a peer can drop it into a new repo: scale loss by `accum_steps`, skip optimizer sync on non-final micros, step the optimizer once per effective batch, log throughput against effective batch as JSON so the trade is visible.

Source: [AI Engineering from Scratch, phase 19, 46-gradient-accumulation](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/19-capstone-projects/46-gradient-accumulation), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What is the effective batch identity that gradient accumulation expresses?
A: effective_batch = micro_batch * accum_steps. Micro batch is what fits in memory; accumulation steps are how many forward + backward passes pile gradients into the same buffer before one optimizer step.
Q: Why must the loss be divided by accum_steps before backward on each micro batch?
A: PyTorch sums gradients into param.grad by default, so without the division the accumulated gradient is N times too large and the optimizer step is N times too aggressive. The accumulation buffer is a sum. Per-micro-batch scaling by 1/N pushes that sum back into the same scale a single full-batch backward would produce.
Q: When does the optimizer step run inside the accumulation loop?
A: Only after the last micro batch in the accumulation window. Stepping mid-accumulation contaminates every parameter the rest of the run depends on. The optimizer step fires once per effective batch.
Q: What does the no_sync context wrap on a real multi-GPU run?
A: The non-final micro batches, so the gradient all-reduce only fires after the last backward instead of N times. DDP's no_sync skips the gradient collective. Wrapping all but the last micro batch turns N collectives per effective step into one.
Q: What does the equivalence_check function in main.py assert?
A: That a single full-batch backward and an accum_steps chunked backward with loss / N produce the same gradient buffer and the same post-step parameters up to a small tolerance. The assertion bound is max-abs-diff under 1e-4. Without the loss scaling the diff blows up; with the scaling it sits at floating point noise.
Q: Reading the throughput against effective batch curve, what stays roughly constant and what scales?
A: Samples per second saturates near the hardware limit while wall time per optimizer step scales linearly with accum_steps; optimizer steps per second is what falls. Each micro batch costs the same forward + backward. Accumulation buys statistical smoothing per optimizer step, not raw throughput; the curve is a useful reality check against folklore.
```

===DEEPER===
## Exercises

1. Re-run the sweep with `--num-steps 100` and plot samples per second against effective batch. Where does the curve flatten?
2. Add a wrong scaling variant (no division) and show the parameter diff at step 1 against the reference.
3. Swap SGD for AdamW and confirm the optimizer state advances once per effective step, not once per micro-batch.
4. Introduce a real `DistributedDataParallel` wrapper and route the `no_sync_context` to its method. Confirm sync_calls drops by N-1 per effective batch.
5. Modify the equivalence check to compare two different micro splits (2 by 8 vs 4 by 4) and explain any tolerance you need to relax.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| Micro batch | The batch you forward | The slice that fits in memory in a single forward pass |
| Accum steps | Backward passes per step | Number of backwards summed before one optimizer step |
| Effective batch | The batch | Micro batch times accum steps times data parallel world size |
| Loss scaling | Divide by N | Per-micro-batch division so summed gradients match full batch |
| Sync on last | Skip the rest | Only run the gradient collective on the last backward in the window |

## Further Reading

- PyTorch docs on `DistributedDataParallel.no_sync` for the production version of the sync-on-last-step trick.
- Goyal et al., 2017, on linear scaling for large batch training, the canonical reason to care about effective batch.
- PyTorch's AMP examples page, section "Gradient accumulation", on keeping gradients scaled until the last micro-batch and calling `scaler.update()` only once per effective batch.
- The Capstone Projects chapter lessons 42 to 45 cover the model, data loader, optimizer, and trainer scaffolding this lesson assumes.
- The Capstone Projects chapter lesson 47 covers checkpoint and resume so a long accumulation run survives a wallclock cap.
