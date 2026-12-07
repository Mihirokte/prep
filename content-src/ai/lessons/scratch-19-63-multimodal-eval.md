---
id: scratch-19-63-multimodal-eval
chapter: ai-capstone-projects
title: Multimodal Evaluation
minutes: 0
---
> Training is half the loop. The other half is measurement. This lesson builds three evaluation surfaces from primitives: image-caption retrieval reported as R@1, R@5, R@10; visual question answering reported as exact match accuracy; and image captioning reported as BLEU-4. Each metric is a function over the model's outputs and a synthetic eval suite that runs in seconds.

**Prerequisites:** The Capstone Projects chapter lessons 58-62 (Track E foundations: encoder, transformer, projection, cross-attention fusion, pretraining)

## Learning Objectives

- Compute Recall@K from a similarity matrix between image and caption embeddings.
- Compute exact-match VQA accuracy from a model that maps (image, question) pairs to a fixed answer vocabulary.
- Compute BLEU-4 from generated and reference token sequences without any external library.
- Run all three evals against a synthetic suite built on top of the trained model from lesson 62.

## The Problem

The temptation is to declare a multimodal model finished when the training loss plateaus. Training loss measures fit on the training distribution; it does not measure whether the model can rank pairs in a held-out batch, answer a question, or write a caption a human would accept. Three eval surfaces are standard:

- **Retrieval (R@1, R@5, R@10).** Build the joint embedding for a query caption; rank every image in the eval pool by cosine; report whether the matching image lands in the top 1, top 5, top 10. Symmetric (image-to-text) form runs the same way.
- **Visual question answering (exact match).** Given (image, question), the model outputs an answer token. Exact match is one-bit per sample: did the predicted answer equal the reference answer? Average over the eval set.
- **Captioning (BLEU-4).** Generate a caption. Compute the geometric mean of 1-gram through 4-gram precisions against reference captions, with a brevity penalty. Multi-reference is the standard form (one image, several reference captions).

Each metric is a thin function. The lesson builds them all in code so the math is concrete and the surface stays under your control. Real benchmark suites (MS-COCO, VQA v2, GQA, OK-VQA) plug into the same function shapes.

## The Concept

From the trained multimodal model:

| Task | Model produces | Metric |
|---|---|---|
| Retrieval | joint embeddings on eval set -> similarity matrix | R at 1, R at 5, R at 10 |
| VQA | predict answer token per question | exact match accuracy |
| Captioning | generated captions | BLEU-4 vs references |

### Recall@K from a similarity matrix

Build the `(N, N)` cosine similarity matrix between image and caption embeddings. For each row, sort the columns by descending similarity. Recall@K is the fraction of rows where the diagonal column index lies within the top K positions. Symmetric Recall@K (caption-to-image) is computed on the transposed matrix. Both numbers are reported. For an N=100 eval, R@1 = 0.6 means 60 of the 100 captions retrieved their correct image as the top match.

### VQA exact match

For each (image, question, answer), encode the image, embed the question, fuse via the decoder, and read out the next token. The predicted token id is compared to the reference id; correct if equal. Average over the eval set. Real VQA datasets ship with multiple human-annotated answers per question and use a soft-accuracy formula (1.0 if at least 3 of 10 annotators agree, scaled below); the lesson uses single-answer exact match for clarity.

### BLEU-4
```math
\text{BLEU-4} = \text{BP} \cdot \exp\big(\text{mean}(\log p_1, \log p_2, \log p_3, \log p_4)\big)
```
Where `p_n` is the modified n-gram precision (clipped count of generated n-grams that appear in any reference, divided by total generated n-grams), and `BP` is the brevity penalty:
```math
\text{BP} = \begin{cases} 1 & \text{if generated length} > \text{reference length} \\ \exp(1 - r/g) & \text{otherwise, where } r \text{ is reference length and } g \text{ is generated} \end{cases}
```
Smoothing is needed for small samples where some `p_n` is zero. The implementation uses a simple add-one rule: when an n-gram order has zero clipped matches, it adds 1 to both the numerator and the denominator of that precision. This belongs to the family surveyed by [Chen and Cherry (2014)](https://aclanthology.org/W14-3346/), though it matches neither of their first two methods exactly: their "smoothing 1" replaces a zero match count with a small epsilon, and their "smoothing 2" (from Lin and Och, 2004) adds 1 to numerator and denominator for every order from 2 to N.

### Synthetic eval suite

A 50-sample eval suite is built in memory from the same mock corpus pattern used in lesson 62, with a held-out seed. Three lists make up the suite:

- `pairs`: 50 (image, caption_ids) pairs for retrieval.
- `vqa`: 50 (image, question_ids, answer_id) triples.
- `caps`: 50 (image, [reference_caption_ids, ...]) entries with up to 3 references per image.

The suite is deterministic from the seed and held out from the training corpus, so the metrics are computed on data the model never saw. Persisting the suite to JSON is left as an exercise (see below).

| Metric | Range | Random baseline (N=50) |
|--------|-------|------------------------|
| R@1 | 0 to 1 | 0.02 (1 / N) |
| R@5 | 0 to 1 | 0.10 |
| R@10 | 0 to 1 | 0.20 |
| VQA EM | 0 to 1 | 1 / vocab |
| BLEU-4 | 0 to 1 | small but nonzero |

For a 50-step training run on synthetic data, the metrics are not expected to be high; they are expected to be above the random baseline, which is what the demo checks.

## Build It

`code/main.py` implements:

- `recall_at_k(sim_matrix, k)`, returning a float in `[0, 1]` for both directions.
- `vqa_exact_match(predictions, references)`, returning the mean over `int` equality.
- `bleu4(generated, references, smoothing=True)`, with multi-reference support.
- `build_eval_suite(seed, n_samples, vocab_size, max_len)`, returning three deterministic eval lists.
- `evaluate(model, suite)`, which runs all three metrics and returns a `dict` of numbers.
- A demo that loads a freshly-initialized multimodal model from lesson 62, evaluates it, then trains it for 50 steps and evaluates again, printing the before/after metrics.

Run it:
```bash
python3 code/main.py
```
Output: the before/after metric table shows retrieval improving from near-random toward the model's learned signal, VQA improving above random, and BLEU-4 improving (the synthetic structure is enough for a 4-gram precision lift).

## Use It

Each metric maps directly onto a production benchmark:

- **Retrieval.** MS-COCO 5K test and Flickr30K are R@K problems on the same similarity matrix. ImageNet zero-shot uses that matrix too, with one prompt embedding per class, but it reports top-1 classification accuracy, which is R@1 over class prompts. Replace the synthetic eval with the real files and the function signature is unchanged.
- **VQA.** VQA v2, GQA, OK-VQA use the same exact-match shape (with the VQA soft accuracy instead of single-answer EM for VQA v2 and OK-VQA; GQA reports plain accuracy).
- **BLEU-4.** MS-COCO captioning, NoCaps, Flickr30K captioning report BLEU-4 alongside CIDEr and METEOR; NoCaps treats CIDEr and SPICE as its primary metrics ([Agrawal et al., 2019](https://arxiv.org/abs/1812.08658)). Adding CIDEr is one more function.

For real benchmarks, swap `build_eval_suite` for a real loader and keep the function bodies. The math is benchmark-agnostic.

## Tests

`code/test_main.py` covers:

- recall@k returns 1.0 on a perfect identity similarity matrix and 0.0 on a flipped one for k < N
- recall@k respects `k <= N` upper bound
- bleu4 returns 1.0 when generated equals one of the references exactly
- bleu4 returns 0.0 on disjoint vocabulary
- vqa exact match equals the fraction of equal pairs
- build_eval_suite returns the expected number of pairs, vqa items, and caption entries

Run them:
```bash
python3 -m unittest code/test_main.py
```

Source: [AI Engineering from Scratch, phase 19, 63-multimodal-eval](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/19-capstone-projects/63-multimodal-eval), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Why is training loss alone an insufficient measure of a multimodal model's quality?
A: Training loss measures fit on the training distribution; eval surfaces (retrieval, VQA, captioning) measure whether the model generalizes to held-out tasks. Loss minimization is necessary but not sufficient. Held-out metrics on three task surfaces measure what the model can actually do.
Q: What is R@5 measuring in a 100-sample retrieval eval?
A: Fraction of queries whose correct match lands in the top 5 retrieved candidates out of 100. R@K = fraction of queries with the target in the top K ranked candidates. Higher is better.
Q: Why does BLEU-4 take the geometric mean of 1- to 4-gram precisions instead of the arithmetic mean?
A: Geometric mean is zero if any n-gram precision is zero, which is the strict matching property BLEU wants; smoothing handles the zero case. The geometric mean enforces that ALL n-gram orders contribute; a 4-gram precision of zero collapses the score before smoothing.
Q: What does the brevity penalty in BLEU-4 protect against?
A: Short captions gaming high precision by emitting only safe high-frequency tokens; BP < 1 when generated < reference length. Without BP a one-word caption matching one reference word would score 1.0. BP shrinks the score for too-short generations.
Q: Why does multi-reference BLEU usually score higher than single-reference BLEU on the same generation?
A: Each n-gram in the generation can match any reference, so the clipped count is higher when more references are available. More references give the n-gram more chances to be matched; clipped counts grow and the precision rises.
Q: Which eval surface uses no model embeddings and only id-level matching?
A: VQA exact match: a predicted answer id is compared directly to a reference id with no embedding step. VQA exact match is an integer comparison after the model emits its answer token; no embedding or similarity math involved.
```

===DEEPER===
## Exercises

1. Add CIDEr to the captioning metrics. CIDEr uses TF-IDF weighting on n-grams, which rewards informative tokens.

2. Implement soft-accuracy VQA: multiple human answers per question, accuracy is `min(human_count / 3, 1)` if any matches. Replicates VQA v2.

3. Add a NaN-safe variant of `bleu4` that handles empty generated sequences without crashing.

4. Compute mean reciprocal rank (MRR) alongside R@K. MRR is sensitive to where the correct item lands beyond the top K; R@K is sensitive to whether it lands in the top K.

5. Run the eval on the model at six checkpoints during training (step 0, 10, 20, 30, 40, 50) and plot the learning curve. Confirm the metric trajectories track the loss trajectory.

## Key Terms

| Term | What it means |
|------|---------------|
| R@K | Fraction of queries where the correct match lands in the top K results |
| Exact match | The simplest VQA scoring: predicted answer equals reference |
| BLEU-4 | Geometric mean of 1- to 4-gram precisions, with brevity penalty |
| Multi-reference | A captioning metric accepts several reference captions per image |
| Held-out | The eval set is sampled from a seed disjoint from the training corpus |

## Further Reading

- VQA v2 paper for the soft-accuracy formula and dataset statistics.
- CIDEr paper for TF-IDF-weighted n-gram captioning.
- BLEU original (Papineni et al., 2002) for the metric definition and brevity penalty.
- Chen and Cherry (2014), "A Systematic Comparison of Smoothing Techniques for Sentence-Level BLEU", for the smoothing variants.
- MS-COCO captioning eval scripts for the canonical reference implementation.
