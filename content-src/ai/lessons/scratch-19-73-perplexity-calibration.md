---
id: scratch-19-73-perplexity-calibration
chapter: ai-capstone-projects
title: Perplexity and Calibration
minutes: 0
---
> If your model says 90 percent confident on a thousand answers and gets six hundred right, it is not well calibrated. Calibration is half of trustworthy eval. The other half is perplexity, which tells you whether the model thinks the held-out text is plausible at all.

**Prerequisites:** The Capstone Projects chapter Track B foundations, lessons 70 and 71

## Learning objectives

- Compute token-level perplexity on a held-out corpus from token negative log-probabilities supplied by the model adapter.
- Compute the expected calibration error (ECE) of a classifier or multiple-choice eval from binned predicted probabilities.
- Compute the Brier score (mean squared error against the indicator of correctness) and explain when it does what ECE does not.
- Build the reliability diagram data needed to plot a confidence-versus-accuracy curve.
- Wire all three into the eval harness so the runner can attach `perplexity`, `ece`, and `brier` numbers to a model report.

## What perplexity tells you

Perplexity is the exponentiated average negative log-likelihood per token. Lower is better. A perplexity of one means the model assigns probability one to every actual token. A perplexity of the vocabulary size means the model is uniform and learnt nothing. Real numbers fall in between, and they are only comparable across models that share a tokenizer and an evaluation protocol, because perplexity is measured per token.

The harness does not compute log-probabilities itself. Those come from the model adapter. The harness aggregates: it takes a list of per-token log-probabilities, a list of token counts per sequence, and returns corpus perplexity.
```python
def perplexity(neg_log_probs, token_counts):
    total_nll = sum(neg_log_probs)
    total_tokens = sum(token_counts)
    return math.exp(total_nll / total_tokens)
```
The implementation handles zero-token edge cases and asserts that the negative log-probabilities are non-negative. A common mistake is to forget the negation: an adapter that returns `log p` instead of `-log p` produces a perplexity below one, which is impossible. The function catches that as a contract violation.

## What ECE measures

Expected calibration error groups predictions by their confidence into a fixed number of bins, then measures the average gap between confidence and accuracy across bins, weighted by bin size.

1. **N predictions** with confidence p and correctness y.
2. **Bin by p** into M bins.
3. **For each bin,** compute avg confidence and avg accuracy.
4. **Gap** = abs(avg conf - avg acc).
5. **Weight** each gap by bin size / N.
6. **ECE** = sum of weighted gaps.

Ten equal-width bins on `[0, 1]` is a common choice; [Guo et al. (2017)](https://arxiv.org/abs/1706.04599), the paper that brought ECE into wide use for deep networks, reported ECE with 15 bins. The implementation supports any positive integer count. We expose a `bins` parameter so the runner can pick 10, 15 or another value, as long as every compared model uses the same one.

ECE is biased by bin count and sample size. With ten bins and a hundred predictions, small differences in ECE are within sampling noise. The implementation returns the number of populated bins along with the ECE so the runner can refuse to report a single number on too few samples.

## What Brier score does that ECE does not

ECE only cares about average gaps. A model that is overconfident on half the bins and underconfident on the other half can have low ECE while being poorly calibrated locally. The Brier score measures squared error against the true outcome per prediction, so it penalises spread directly.

For binary outcomes, Brier is `mean((p_i - y_i)^2)`. It decomposes into reliability, resolution, and uncertainty (Murphy, 1973). We compute the score and the decomposition. The runner reports the scalar but logs the decomposition for the dashboard.
```python
def brier(p, y):
    return float(np.mean((p - y) ** 2))
```

## Reliability diagram data

A reliability diagram plots predicted confidence against empirical accuracy in each bin. The diagonal is perfect calibration. The function returns three arrays: per-bin average confidence, per-bin average accuracy, and per-bin count. The plotting code lives downstream; this lesson stops at the data shape.

1. **Predictions, confidences.**
2. **Bin edges 0 to 1.** Feed steps 3, 4 and 5.
3. **Per-bin mean confidence.**
4. **Per-bin mean accuracy.**
5. **Per-bin count.**
6. **Reliability data triple,** built from steps 3, 4 and 5.

The returned tuple is what a calling layer needs to draw the plot or compute a custom ECE variant (adaptive ECE, sweep ECE, etc.). We return numpy arrays so downstream code does not have to convert.

## Confidence sources

The harness does not assume confidence comes from softmax. It accepts any number in `[0, 1]` per prediction. For multiple-choice tasks the natural confidence is `softmax over option log-likelihoods`. For free-text the natural confidence is the model's self-reported probability or the exponential of the average log-likelihood. The eval just consumes the number. Where it comes from is the adapter's job.

## Edge cases

- All predictions wrong: ECE is the average confidence, Brier is high, perplexity is whatever the model thinks of the text.
- All predictions correct with high confidence: ECE near zero, Brier near zero.
- Perfectly uncertain predictor at p=0.5: every prediction lands in one bin, so ECE is `|0.5 - accuracy|`. Brier is exactly 0.25, because `(0.5 - y)^2 = 0.25` whether `y` is 0 or 1.
- Empty input: ECE, Brier, and reliability return `0.0` (or zero-filled arrays). Perplexity returns `NaN` for the zero-token case. None of these paths emit a warning; the runner inspects the values and decides whether to report or skip.

These cases are baked into the tests. A real model on a real benchmark will not hit them, but a buggy adapter or a tiny sample will, and the runner should not crash.

## Dispatch

Calibration is not a per-task metric like F1. It is a per-model report. The runner accumulates `(confidence, correct)` pairs across the entire eval and computes ECE, Brier, and reliability data once. Perplexity is computed over a held-out text corpus, separate from the task-by-task scoring.

The interface is:
```python
report = CalibrationReport.from_predictions(confidences, correct)
report.ece          # float
report.brier        # float
report.reliability  # tuple of three numpy arrays
report.populated_bins  # int
```
`PerplexityResult.from_token_nll(neg_log_probs, token_counts)` returns the perplexity and the average negative log-likelihood per token.

## What this lesson does not do

It does not call a model. It does not implement softmax. It does not estimate confidence from output tokens; that is the adapter's job. It does not do temperature scaling or Platt scaling; those are post-hoc fixes that live in a different lesson. The point of this lesson is to make the three numbers (perplexity, ECE, Brier) trustworthy and reproducible.

## How to read the code

`main.py` defines `perplexity`, `expected_calibration_error`, `brier_score`, `reliability_diagram`, and the `CalibrationReport` / `PerplexityResult` dataclasses. The demo runs on synthetic predictions where the ground truth is known: a well-calibrated model, an overconfident one, and an underconfident one. The tests in `code/tests/test_calibration.py` pin every edge case plus reference values for the synthetic predictors.

Read `main.py` top to bottom. The function ordering goes scalar to vector to report. Each function has a short docstring with the math and the contract.

## Going further

Calibration is often left out of published eval. Many leaderboards report a single accuracy number and call it done; HELM is one exception, reporting calibration alongside accuracy and five other metrics ([Liang et al., 2022](https://arxiv.org/abs/2211.09110)). A model that wins on accuracy and loses on Brier is a worse production deployment than a model that scores a few points lower on accuracy but reliably reports its uncertainty. Once you have the calibration plumbing in place, add temperature scaling on a held-out validation slice, recompute ECE, and watch the gap shrink. That is a separate lesson, but the floor lives here.

Source: [AI Engineering from Scratch, phase 19, 73-perplexity-calibration](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/19-capstone-projects/73-perplexity-calibration), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What does a perplexity of 1.0 imply about a language model on the test corpus?
A: The model assigns probability 1 to every actual token; it is a perfect model. Perplexity equals exp(avg negative log-likelihood). When every token gets probability 1, the NLL is zero, and exp(0) is 1.
Q: Why does the harness require non-negative log-probabilities from the adapter?
A: Negative log-probabilities are non-negative by definition; receiving a negative value means the adapter sent log p, not -log p. -log p of a probability is non-negative. A negative value is a contract violation that would silently give perplexity < 1, which is impossible.
Q: What does expected calibration error measure?
A: The average gap between bin-level confidence and bin-level accuracy, weighted by bin size. ECE bins predictions by confidence, measures the gap between average confidence and average accuracy per bin, weights by bin size.
Q: Why does the implementation also return populated_bins alongside the ECE value?
A: It signals when too few bins are populated for the single number to be trustworthy. With few populated bins the ECE is dominated by noise. Reporting the populated count lets the runner refuse to publish a misleading single number.
Q: What does Brier score capture that ECE does not?
A: It penalises local miscalibration directly, since it is the per-prediction squared error. ECE only looks at averages per bin. Brier squares the error per prediction, so it catches the case where bins cancel out on average but are individually miscalibrated.
Q: Why is calibration a per-model report rather than a per-task metric?
A: Single tasks have too few predictions to estimate bin statistics; the report aggregates across the whole eval. Per-task calibration is dominated by noise. The runner pools confidence/correctness pairs across all tasks before computing ECE, Brier, and the reliability diagram.
```
