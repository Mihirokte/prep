---
id: scratch-19-02-rag-over-codebase
chapter: ai-capstone-projects
title: Capstone 02: RAG over Codebase (Cross-Repo Semantic Search)
minutes: 0
---
> Every serious engineering org in 2026 runs an internal code search that understands meaning, not just strings. Amp, Cursor's codebase answers, Augment's enterprise graph, Aider's repomap, Pinterest's internal MCP ecosystem — same shape. Ingest many repos, parse with tree-sitter, embed function- and class-level chunks, hybrid-search, re-rank, answer with citations. This capstone asks you to build one that handles 2M lines of code across 10 repos and survives incremental re-indexing on every git push.

**Prerequisites:** The NLP, Foundations to Advanced chapter (NLP foundations), the Transformers Deep Dive chapter (transformers), the Building blocks chapter (LLM engineering), the Tools & Protocols chapter (tools), the Infrastructure & Production chapter (infrastructure)
**Phases exercised:** P5 · P7 · P11 · P13 · P17

## Problem

By 2026 every frontier coding agent ships with a codebase retrieval layer because context windows alone do not solve cross-repo questions. Claude's 1M-token context helps; it does not eliminate the need for ranked retrieval. Naive cosine search over raw chunks poisons results on generated code, on monorepo duplication, and on the long tail of rarely-imported symbols. The production answer is a hybrid (dense + BM25) search over AST-aware chunks with a re-ranker, backed by a graph of symbol references.

You learn this by indexing a real fleet — not one tutorial repo — and measuring MRR@10, citation faithfulness, and incremental freshness. The failure modes are infrastructural: a 100k-file monorepo, a push that retouches half the files, a query that needs to cross four repos to answer correctly.

## Concept

An AST-aware ingestion pipeline parses each file with tree-sitter, extracts function and class nodes, and chunks at node boundaries rather than fixed token windows. Each chunk gets three representations: a dense embedding (voyage-code-4 or nomic-embed-code), sparse BM25 terms, and a short natural-language summary. The summary adds a third retrievable modality — users ask "how is X authorized" and the summary mentions "authz", even if the code only has `check_permission`.

Retrieval is hybrid. A query fires both dense and BM25 searches, merges top-k, and hands the union to a cross-encoder re-ranker (Cohere rerank-v5.0 or BAAI bge-reranker-v2-gemma). The re-ranked list goes to a long-context synthesizer (Claude Sonnet 5.5 with prompt caching, or Llama 3.3 70B self-hosted) with instructions to cite every claim by file and line range. Answers without citations are rejected by a post-filter.

Incremental freshness is the infrastructure problem. Git push triggers a diff: which files changed, which symbols changed. Only affected chunks re-embed. Affected cross-file symbol edges (imports, method calls) get recomputed. The index stays consistent without reprocessing 2M lines each commit.

## Architecture
```
git push --> webhook --> ingest worker (LlamaIndex Workflow)
                           |
                           v
             tree-sitter parse + AST chunk
                           |
            +--------------+----------------+
            v              v                v
          dense        BM25 index       summary (LLM)
        (Voyage / bge)  (Tantivy)        (Haiku 4.5)
            |              |                |
            +------> Qdrant / pgvector <----+
                            |
                            v
                      symbol graph (Neo4j)
                            |
  query --> LangGraph agent (retrieve -> rerank -> synth)
                            |
                            v
                 Claude Sonnet 5.5 1M context
                            |
                            v
                 answer + file:line citations
```

## Stack

- Parsing: tree-sitter with 17 language grammars (Python, TS, Rust, Go, Java, C++, etc.)
- Dense embeddings: voyage-code-4 or voyage-code-3 (hosted, [Voyage models](https://docs.voyageai.com/docs/embeddings), as of December 2026) or nomic-embed-code (self-host), bge-code-v1 fallback
- Sparse index: Tantivy (Rust) BM25, with per-field query boosts on symbol name vs body (Tantivy's BM25 scorer itself is not configurable, [Tantivy architecture notes](https://github.com/quickwit-oss/tantivy/blob/main/ARCHITECTURE.md))
- Vector DB: Qdrant 1.20 with hybrid search (latest release as of December 2026, [Qdrant releases](https://github.com/qdrant/qdrant/releases)), or pgvector + pgvectorscale for teams under 50M vectors
- Chunk summary model: Claude Haiku 4.5 or Gemini 4 Hydrogen, prompt-cached (Gemini 2.5 Flash is deprecated as of December 2026, [Gemini models](https://aistudio.google.com/docs/models))
- Re-ranker: Cohere rerank-v5.0 (as of December 2026, [Cohere rerank docs](https://docs.cohere.com/docs/rerank)) or BAAI bge-reranker-v2-gemma self-hosted
- Orchestration: LlamaIndex Workflows for ingestion, LangGraph for query agent
- Synthesizer: Claude Sonnet 5.5 (1M context) with prompt caching (as of December 2026, [Claude models](https://platform.claude.com/docs/en/about-claude/models/overview))
- Symbol graph: Neo4j for import and call edges (the embedded Kùzu database was archived in October 2025, [kuzudb/kuzu](https://github.com/kuzudb/kuzu))
- Observability: Langfuse spans per retrieval + synthesis step

## Build It

1. **Ingestion walker.** Iterate git history on every push hook. Collect changed files. For each file, parse with tree-sitter, extract function and class nodes with their full source span. Emit chunk records `{repo, path, start_line, end_line, symbol, body}`.

2. **Chunk summarizer.** Batch chunks into Haiku 4.5 calls with prompt caching on the system preamble. Prompt: "Summarize this function in one sentence, naming its public contract and side effects." Store summary alongside the chunk.

3. **Embedding pool.** Two parallel queues: dense (voyage-code-4 batch 128) and summary (same model, but on the summary string). Write vectors to Qdrant with payload `{repo, path, start_line, end_line, symbol, kind}`.

4. **BM25 index.** Field-boosted Tantivy index: symbol name boost 4, symbol body boost 1, summary boost 2. Enables "find the function named X" queries alongside "find the function that does X".

5. **Symbol graph.** For each chunk, record edges: imports (this file uses symbol Y from repo Z), calls (this function calls method M on class C), inheritance. Store in Neo4j. Used at query time to expand retrieval across repo boundaries.

6. **Query agent.** LangGraph with three nodes. `retrieve` fires dense + BM25 in parallel, deduplicates by (repo, path, symbol). `rerank` runs the cross-encoder on top-50 and keeps top-10. `synth` calls Claude Sonnet 5.5 with the reranked chunks in context, caches the system prompt, requires file:line citations.

7. **Citation enforcement.** Parse the model output; any claim without a `(repo/path:start-end)` anchor gets flagged for re-ask or dropped. Return cited-only answer to the user.

8. **Incremental re-index.** On each webhook, compute the symbol-level diff. Only re-embed chunks whose text changed. Recompute symbol edges for chunks whose imports changed. Measure: a 50-file push re-indexed in under 60 seconds for a 2M-LOC fleet.

9. **Eval.** Label 100 cross-repo questions with gold file:line answers. Measure MRR@10, nDCG@10, citation faithfulness (fraction of claims with verifiable anchors), and p50/p99 latency.

## Use It
```
$ code-rag ask "how is S3 multipart abort wired into our retry budget?"
[retrieve]  12 chunks dense + 7 chunks bm25, 16 unique after dedup
[rerank]    top-5 kept (cohere rerank-v5.0-fast)
[synth]     claude-sonnet-5-5, cache hit rate 68%, 2.1s
answer:
  Multipart aborts are triggered by `AbortMultipartOnFail` in
  services/uploader/retry.go:122-148, which decrements the per-bucket
  retry budget defined in config/budgets.yaml:34-51 ...
  citations: [services/uploader/retry.go:122-148, config/budgets.yaml:34-51,
              libs/s3client/multipart.ts:44-61]
```

## Ship It

Deliverable skill `outputs/skill-codebase-rag.md`. Given a corpus of repos, it stands up the ingestion pipeline, the hybrid index, and the query agent, and returns a cited answer for any cross-repo question. Rubric:

| Weight | Criterion | How it is measured |
|:-:|---|---|
| 25 | Retrieval quality | MRR@10 and nDCG@10 on a 100-question held-out set |
| 20 | Citation faithfulness | Fraction of answer claims with verifiable file:line anchors |
| 20 | Latency and scale | p95 query latency at 10k QPS on the indexed corpus size |
| 20 | Incremental indexing correctness | Time from git push to searchable on a 50-file commit |
| 15 | UX and answer formatting | Citation clickability, snippet previews, follow-up affordance |
| **100** | | |

Source: [AI Engineering from Scratch, phase 19, 02-rag-over-codebase](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/19-capstone-projects/02-rag-over-codebase), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Why is naive cosine search over raw chunks insufficient for cross-repo code retrieval?
A: It poisons results on generated code, monorepo duplication, and rarely imported symbols.
Q: What does AST-aware chunking mean in the ingestion pipeline?
A: Cutting at tree-sitter node boundaries such as function and class spans.
Q: Which three retrievable modalities does each chunk get in this pipeline?
A: Dense embedding, BM25 terms, and a natural-language summary.
Q: What is the role of the cross-encoder reranker after the hybrid retrieval step?
A: It scores each query-candidate pair together for higher accuracy than cosine alone.
Q: Why does the synthesizer reject answers without (repo/path:start-end) anchors?
A: Citation faithfulness gates the answer so users can verify each claim.
Q: What does incremental re-index require to stay under 60 seconds on a 50-file push?
A: Re-embedding only chunks whose text changed and recomputing affected symbol edges.
Q: Which metric measures whether retrieved claims are verifiable in the source?
A: Citation faithfulness.
```

===DEEPER===
## Exercises

1. Swap voyage-code-4 for nomic-embed-code self-hosted. Measure the MRR@10 delta. Report whether the gap closes with re-ranking enabled.

2. Inject 20% generated code (LLM-produced boilerplate) into the corpus and re-evaluate. Observe retrieval poisoning. Add a "generated" flag to the payload and down-weight those hits.

3. Benchmark Qdrant hybrid search vs pgvector + pgvectorscale at your corpus size. Report p99 at batch size 1.

4. Add a sampling-based drift check: weekly, rerun the 100-question eval. Alert on MRR@10 drop > 5%.

5. Extend to cross-language symbol resolution: a Python function that calls a Go service over gRPC. Use the symbol graph to link them.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| AST-aware chunking | "Function-level splits" | Cutting code at tree-sitter node boundaries instead of fixed token windows |
| Hybrid search | "Dense + sparse" | Run BM25 and vector search in parallel, merge top-k, rerank |
| Cross-encoder rerank | "Second-stage rank" | Model that scores each (query, candidate) pair together, more accurate than cosine |
| Prompt caching | "Cached system prompt" | Claude / OpenAI feature that bills repeat prefix tokens at a fraction of the input price: 10% on most Claude models and GPT-5.4, 5% on Claude Opus 5.5 and Sonnet 5.5 (as of December 2026, [Claude models](https://platform.claude.com/docs/en/about-claude/models/overview), [GPT-5.4](https://developers.openai.com/api/docs/models/gpt-5.4)) |
| Symbol graph | "Code graph" | Edges for imports, calls, inheritance across files and repos |
| Citation faithfulness | "Grounded answer rate" | Fraction of claims a user can verify by clicking the anchor and reading the referenced span |
| Incremental re-index | "Push-to-search time" | Wall-clock from git push to the changed symbols being queryable |

## Further Reading

- [Amp](https://ampcode.com) — coding agent from the team that spun out of Sourcegraph in December 2025
- [Sourcegraph Cody RAG architecture](https://sourcegraph.com/blog/how-cody-understands-your-codebase) — the reference deep-dive for this capstone
- [Aider repo-map](https://aider.chat/docs/repomap.html) — tree-sitter ranked repo view
- [Augment Code enterprise graph](https://www.augmentcode.com) — commercial symbol-graph RAG
- [Qdrant hybrid search docs](https://qdrant.tech/documentation/search/hybrid-queries/) — reference implementation
- [Voyage AI code embeddings](https://docs.voyageai.com/docs/embeddings) — voyage-code-4 and voyage-code-3 details
- [Cohere rerank](https://docs.cohere.com/reference/rerank) — cross-encoder reference
- [Building an MCP ecosystem at Pinterest](https://medium.com/pinterest-engineering/building-an-mcp-ecosystem-at-pinterest-d881eb4c16f1) — internal-platform reference
