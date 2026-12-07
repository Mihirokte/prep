---
id: scratch-19-04-multimodal-document-qa
chapter: ai-capstone-projects
title: Capstone 04: Multimodal Document QA (Vision-First PDF, Tables, Charts)
minutes: 0
---
> The 2026 document-QA frontier moved away from OCR-then-text and toward vision-first late interaction. ColPali, ColQwen2.5, and ColQwen-Omni treat each PDF page as an image, embed it with multi-vector late interaction, and let the query attend to patches directly. In the ColPali paper this pattern outperformed OCR- and captioning-based text pipelines on the original ViDoRe benchmark ([arXiv:2407.01449](https://arxiv.org/abs/2407.01449)). Build the pipeline end to end on 10k pages and publish the side-by-side against OCR-then-text.

**Prerequisites:** The Computer Vision chapter (computer vision), the NLP, Foundations to Advanced chapter (NLP), the Transformers Deep Dive chapter (transformers), the Building blocks chapter (LLM engineering), the Multimodal AI chapter (multimodal), the Infrastructure & Production chapter (infrastructure)
**Phases exercised:** P4 · P5 · P7 · P11 · P12 · P17

## Problem

Enterprises sit on PDFs that OCR pipelines mangle: scanned 10-Ks with rotated tables, scientific papers dense with equations, charts that only make sense as images, handwritten annotations. Treating these as text-first means losing half the signal. The 2026 answer is late-interaction multi-vector retrieval on raw page images. ColPali (Illuin Tech, ICLR 2025) introduced it; ColQwen2.5-v0.2 and ColQwen-Omni (vidore/colqwen-omni-v0.1) followed on the [vidore Hugging Face org](https://huggingface.co/vidore). Your job is to measure, on ViDoRe v3, how far vision-first retrieval beats OCR-then-text on your corpus, and whether the gap widens on charts, tables, and handwriting.

The trade-off is storage and latency. A ColQwen2.5-v0.2 embedding is up to 768 patch vectors of dimension 128 per page ([model card](https://huggingface.co/vidore/colqwen2.5-v0.2)), not a single 1024-dim vector. Raw storage balloons. DocPruner (2025) prunes 50-60% of patch embeddings with negligible retrieval loss in its paper ([arXiv:2509.23883](https://arxiv.org/abs/2509.23883)). You will index 10k pages, measure ViDoRe v3 nDCG@5, serve answers under 2s, and compare directly against an OCR-then-text baseline.

## Concept

Late interaction means every query token scores against every patch token, and the maximum score per query token is summed. You get fine-grained matching without needing a single pooled vector. A multi-vector index (Vespa or Qdrant multi-vector) stores the per-patch embeddings and runs MaxSim at retrieval time.

The answerer is a vision-language model that takes the query plus the top-k retrieved pages as images and writes an answer with evidence regions (bounding boxes or page references). Qwen3-VL-30B-A3B, Gemini 4 Carbon, and InternVL3 are current choices (Gemini 2.5 Pro is deprecated as of December 2026, [Gemini models](https://aistudio.google.com/docs/models)). For equations and scientific notation, an OCR fallback (Nougat, dots.ocr) is spliced in as an optional text channel.

Evaluation is a two-dimensional matrix. One axis: content type (plain text paragraphs, dense tables, bar/line charts, handwritten notes, equations). Other axis: retrieval approach (vision-first late interaction vs OCR-then-text vs hybrid). Each cell gets nDCG@5 and answer accuracy. The report is the deliverable.

## Architecture
```
PDFs -> page renderer (PyMuPDF, 180 DPI)
           |
           v
  ColQwen2.5-v0.2 embed (multi-vector per page, up to 768 patches)
           |
           +------> DocPruner 50-60% pruning
           |
           v
   multi-vector index (Vespa or Qdrant multi-vector)
           |
query ----+----> retrieve top-k pages (MaxSim)
           |
           v
  VLM answerer: Qwen3-VL-30B-A3B | Gemini 4 Carbon | InternVL3
    inputs: query + top-k page images + optional OCR text
           |
           v
  answer with cited page numbers + evidence regions
           |
           v
  Streamlit / Next.js viewer: highlighted boxes on source page
```

## Stack

- Page rendering: PyMuPDF (fitz) at 180 DPI, portrait-normalized
- Late-interaction model: ColQwen2.5-v0.2 or ColQwen-Omni (vidore team on Hugging Face)
- Index: Vespa with multi-vector field, or Qdrant multi-vector
- Pruning: DocPruner policy (drops redundant patches using each page's patch-attention distribution; 50-60% storage reduction with negligible degradation in the paper)
- OCR fallback (equations / dense tables): dots.ocr or Nougat
- VLM answerer: Qwen3-VL-30B-A3B-Instruct self-hosted or Gemini 4 Carbon hosted (as of December 2026); InternVL3 as fallback
- Evaluation: ViDoRe v3 benchmark, M3DocVQA for multi-page reasoning
- Viewer UI: Next.js 16 (latest major as of December 2026, [Next.js releases](https://github.com/vercel/next.js/releases)) with canvas overlay for evidence regions

## Build It

1. **Ingest.** Walk a corpus of 10k PDF pages across 10-Ks, scientific papers, and scanned documents. Render each page to a 1536x2048 PNG. Persist `{doc_id, page_num, image_path}`.

2. **Embed.** Run ColQwen2.5-v0.2 on each page image. Output shape: up to 768 patch embeddings of dim 128. Apply DocPruner to drop redundant patches. Write to Vespa multi-vector field or Qdrant multi-vector.

3. **Query.** For each incoming query, embed with the query tower (token-level embeddings). Run MaxSim against the index: for every query token, take the max dot-product over page patch embeddings, sum. Return top-k pages.

4. **Synthesize.** Call Qwen3-VL-30B-A3B with the query and the top-5 page images. Prompt: "Answer using only the supplied pages. Cite each claim by (doc_id, page) and name the region (figure, table, paragraph)."

5. **Evidence regions.** Post-process the answer to extract cited regions. If the VLM emits bounding boxes (Qwen3-VL does), render them as overlays in the viewer.

6. **OCR fallback.** For pages identified as equation-dense (heuristic on image variance), run Nougat or dots.ocr and pass the OCR text as an extra channel alongside the image.

7. **Eval.** Run ViDoRe v3 (retrieval nDCG@5) and M3DocVQA (multi-page QA accuracy). Also run OCR-then-text pipeline on the same corpus with the same synthesizer. Produce a content-type × approach matrix.

8. **UI.** Streamlit prototype first; Next.js 16 production viewer with page-by-page evidence-region overlay.

## Use It
```
$ doc-qa ask "what was the 2024 operating margin change for segment EMEA?"
[retrieve]   top-5 pages in 320ms (ColQwen2.5, MaxSim, Vespa)
[synth]      qwen3-vl-30b-a3b, 1.4s, cited (form-10k-2024, p. 88) + (..., p. 92)
answer:
  EMEA operating margin moved from 18.2% to 16.8%, a 140bp decline.
  cited: 10-K-2024.pdf p.88 (Table 4, Segment Operating Margin)
         10-K-2024.pdf p.92 (MD&A, Operating Performance)
[viewer]     open with highlighted bounding boxes overlaid on p.88 Table 4
```

## Ship It

`outputs/skill-doc-qa.md` describes the deliverable: a vision-first multimodal document QA system tuned to a specific corpus and evaluated against an OCR-then-text baseline on ViDoRe v3.

| Weight | Criterion | How it is measured |
|:-:|---|---|
| 25 | ViDoRe v3 / M3DocVQA accuracy | Benchmark numbers vs OCR-text baseline and published leaderboard |
| 20 | Evidence-region grounding | Fraction of cited regions that actually contain the answer span |
| 20 | Storage and latency engineering | DocPruner compression ratio, index p95, answer p95 |
| 20 | Multi-page reasoning | Accuracy on a hand-labeled 100-question multi-page set |
| 15 | Source-inspection UX | Viewer clarity, overlay fidelity, side-by-side comparison tools |
| **100** | | |

Source: [AI Engineering from Scratch, phase 19, 04-multimodal-document-qa](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/19-capstone-projects/04-multimodal-document-qa), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Why does the 2026 frontier prefer vision-first late interaction over OCR-then-text on financial PDFs and scientific papers?
A: OCR pipelines mangle rotated tables, dense equations, and chart imagery, losing half the signal.
Q: What does late interaction mean in ColPali-style retrieval?
A: Each query token scores against every patch token, and per-token maxima are summed via MaxSim.
Q: Roughly how many patch vectors does a ColQwen embedding produce per page, and what storage problem does that create?
A: Up to 768 patch vectors (dimension 128) per page for ColQwen2.5-v0.2, ballooning raw storage compared with single-vector indexes.
Q: What does DocPruner do in this pipeline?
A: Prunes redundant patch embeddings per page, cutting multi-vector storage by about 50-60% with negligible retrieval loss in its paper.
Q: Why is an OCR text channel still spliced in for some pages?
A: Equation-dense and table-heavy pages benefit from a text fallback alongside the image.
Q: Which benchmark does this capstone target for vision-first retrieval evaluation?
A: ViDoRe v3.
Q: What does the rubric mean by evidence-region grounding?
A: Fraction of cited bounding boxes that actually contain the answer span.
```

===DEEPER===
## Exercises

1. Measure ColQwen2.5-v0.2 vs ColQwen-Omni on the same corpus. Which pages does one get right and the other miss? Add a "content class" tag to the index to route by type.

2. Prune embeddings aggressively (75%, 90%). Find the compression cliff: the point where ViDoRe nDCG@5 drops below the OCR baseline.

3. Build a hybrid: run OCR-then-text and ColQwen in parallel, fuse with RRF, rerank with a cross-encoder. Does the hybrid beat either alone? Where does it help most?

4. Swap Qwen3-VL-30B-A3B for a smaller VLM (Qwen2.5-VL-7B). Measure the accuracy-per-dollar curve.

5. Add handwritten-note support. Render the handwriting corpus, embed with ColQwen, measure retrieval. Compare against a handwriting OCR pipeline.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| Late interaction | "ColPali-style retrieval" | Query tokens score against page patches independently; MaxSim aggregates |
| Multi-vector | "Per-patch embedding" | Each document has many vectors, not one pooled vector |
| MaxSim | "Late-interaction scoring" | For every query token, take max similarity over document vectors; sum |
| DocPruner | "Patch compression" | 2025 adaptive pruning that drops 50-60% of patch embeddings with negligible retrieval loss in its paper |
| ViDoRe v3 | "Document-retrieval benchmark" | The current release of the ViDoRe visual-document retrieval benchmark (datasets on the vidore Hugging Face org) |
| Evidence region | "Cited bounding box" | A bbox on the source page that localizes the answer span |
| OCR fallback | "Equation channel" | Text pipeline used alongside vision for equation- or table-heavy pages |

## Further Reading

- [ColPali (Illuin Tech) repository](https://github.com/illuin-tech/colpali) — reference late-interaction doc retrieval
- [ColPali paper (arXiv:2407.01449)](https://arxiv.org/abs/2407.01449) — the foundational method paper
- [ColQwen family on Hugging Face](https://huggingface.co/vidore) — production-ready checkpoints
- [M3DocRAG (UNC Chapel Hill and Bloomberg)](https://arxiv.org/abs/2411.04952) — multi-page multimodal RAG baseline
- [DocPruner paper (arXiv:2509.23883)](https://arxiv.org/abs/2509.23883) — adaptive patch-level embedding pruning
- [Vespa ColQwen2 PDF retrieval example](https://vespa-engine.github.io/pyvespa/examples/pdf-retrieval-with-ColQwen2-vlm_Vespa-cloud.html) — reference serving stack
- [Qdrant multi-vector support](https://qdrant.tech/documentation/concepts/vectors/#multivectors) — alternate index
- [Nougat OCR](https://github.com/facebookresearch/nougat) — equation-capable OCR fallback
