---
id: scratch-14-09-hybrid-memory-mem0
chapter: ai-agent-engineering
title: Hybrid Memory: Vector + Graph + KV
minutes: 0
---
> Hybrid memory runs several stores in parallel — vector for semantic similarity, KV for fast fact lookup, graph for entity-relationship reasoning — with a scoring layer that fuses them on retrieval. This is a widely used production pattern for external memory; Mem0 (Chhikara et al., 2025) is one reference implementation, and its design has changed since the paper.

**Prerequisites:** [Agent Memory: Virtual Context and Memory Paging](#/study/ai/scratch-14-07-memory-virtual-context-memgpt), [Memory Blocks and Sleep-Time Compute](#/study/ai/scratch-14-08-memory-blocks-sleep-time-compute)

## Learning Objectives

- Explain why a single store (vector only, graph only, KV only) is insufficient for agent memory.
- Name the three parallel stores of the hybrid pattern, what each one optimizes for, and how Mem0's actual stores map onto them.
- Describe fusion scoring — relevance, importance, recency in this lesson's model — and why it is a weighted sum, not a hierarchy.
- Implement a toy three-store memory in stdlib with an `add()` that writes to all three and a `search()` that fuses results.

## The Problem

Each store is right for only one of three query classes:

- **Semantic similarity** — "what did we discuss about agent drift last week?" Vector wins; KV and graph miss.
- **Fact lookup** — "what is the user's phone number?" KV wins; vector is wasteful, graph is overkill.
- **Relationship reasoning** — "which customers share the same billing entity?" Graph wins; vector and KV cannot answer.

Production agents issue all three in one session. A single-store memory is always wrong for two of them. The fix is to wire several stores behind a single `add`/`search` surface with a scoring function that fuses them. Mem0 is the best-known open-source example.

## The Concept

### Three stores in parallel

This lesson's model (and Mem0's early 2024 description, which [AutoGen's Mem0 notebook](https://microsoft.github.io/autogen/0.2/docs/notebooks/agentchat_memory_using_mem0) summarizes as vector, key-value, and graph databases with retrieval that weighs relevance, importance, and recency) works like this on `add(text, user_id, metadata)`:

1. Extract candidate facts from the text (an LLM-driven step).
2. Write each fact to the vector store (embedding) for semantic search.
3. Write each fact to the KV store keyed on (user_id, fact_type, entity) for $O(1)$ lookup.
4. Write each fact to the graph store as typed edges for relationship queries.

On `search(query, user_id)`:

1. Vector store returns top-k by embedding cosine.
2. KV store returns direct hits keyed on query-derived (user_id, type, entity).
3. Graph store returns subgraph reachable from query entities.
4. A scoring layer fuses the three.

What Mem0 actually does has moved on:

- **The paper** (arXiv:2504.19413, April 2025) describes a vector-backed pipeline: an LLM extracts candidate facts, then picks one of four operations per fact (ADD, UPDATE, DELETE, NOOP) against similar existing memories. A graph variant, Mem0g, stores entities and relations in Neo4j.
- **The current system** (as of December 2026, [Mem0 memory evaluation docs](https://docs.mem0.ai/core-concepts/memory-evaluation)) uses three layers: a vector database (memory text and embeddings), a graph/entity store (entities linked to memory IDs), and a SQL database (history log). Extraction is ADD-only: new facts are stored next to old ones instead of overwriting them.

### Fusion scoring
```
score = w_relevance * relevance(q, record)
      + w_importance * importance(record)
      + w_recency * recency(record)
```
- **Relevance** — vector cosine, KV exact match, graph path weight.
- **Importance** — tagged at write time or learned (some facts matter more: names, IDs, policies).
- **Recency** — exponential decay over time since last write or read.

Weights are tuned per product. Higher `w_recency` for chat agents; higher `w_importance` for compliance agents; higher `w_relevance` for retrieval agents.

Current Mem0 retrieval fuses a different set of signals by rank scoring: semantic similarity, BM25 keyword match, entity match, and a temporal score, with semantic relevance dominating. CrewAI's unified `Memory` uses a composite of semantic similarity, recency, and importance, close to this lesson's model.

### Mem0g and temporal reasoning

In the paper, Mem0g adds a conflict detector. When a new fact contradicts an existing edge, an LLM-based resolver marks the existing edge invalid rather than deleting it, so temporal queries ("what was the user's city in March?") can still traverse the history.

This is the compliance-grade behavior Letta's invalidation pattern generalizes.

### Benchmark numbers

The Mem0 paper (2025) evaluates on LOCOMO only, with an LLM-as-a-Judge score: Mem0 66.9 and Mem0g 68.4, against 72.9 for a full-context baseline that feeds the whole conversation (about 26k tokens) to the model. Full context wins on accuracy, but Mem0 cuts p95 latency by 91% and token cost by more than 90%. The paper's accuracy claims are against other memory systems (for example a 26% relative gain over OpenAI's memory).

Mem0's current algorithm reports higher numbers on its managed platform (as of December 2026, [Mem0 memory evaluation docs](https://docs.mem0.ai/core-concepts/memory-evaluation)):

- **LoCoMo** (long-form conversation memory): 92.5
- **LongMemEval** (long-horizon episodic memory): 94.4
- **BEAM 1M / 10M** (1M- and 10M-token memory benchmark): 64.1 / 48.6

These are vendor-reported, at a top-200 retrieval budget of under 7,000 tokens per query. Benchmarks alone don't justify choice — operational shape does — but the latency and token numbers show why teams pay for an external memory tier.

### Scope taxonomy

Mem0 splits memory by scope:

- **User memory** — persists across sessions, keyed on `user_id`.
- **Session memory** — persists within one thread, keyed on `run_id`.
- **Agent memory** — per-agent instance state, keyed on `agent_id`.

Mem0 also accepts an `app_id` for the product surface ([Mem0 add docs](https://docs.mem0.ai/core-concepts/memory-operations/add)). Every write picks one scope. Retrieval filters by scope (for example `search(query, filters={"user_id": "alice"})`). Mixing scopes without thought is how you get "the assistant told Alice about Bob's project" incidents.

### Where this pattern goes wrong

- **Embedding drift.** Vector results that look right on the first hundred queries degrade as the corpus grows. Add periodic re-embedding of the top-N-used records.
- **KV schema creep.** `(user_id, type, entity)` looks simple until every team adds their own `type`. Audit the type set quarterly.
- **Graph explosion.** One noisy extractor adds 50 edges per message. Cap graph writes per `add` call; drop low-confidence edges.

## Build It

`code/main.py` implements the three-store pattern in stdlib:

- `VectorStore` — naive token-overlap similarity as an embedding stand-in.
- `KVStore` — dict keyed on `(user_id, fact_type, entity)`.
- `GraphStore` — typed edges (subject, relation, object, valid).
- `Mem0` — top-level facade with `add()`, `search()`, fusion scoring, and scope-aware retrieval.
- A worked trace on a multi-user, multi-session conversation.

Run it:
```
python3 code/main.py
```
The output shows three separate recall paths plus the fused top-k. Flip the scoring weights at the top of `main()` and watch the ranking change.

## Use It

- **Mem0 (Apache 2.0)** — production-ready. Self-host (library defaults: local Qdrant for vectors, SQLite for history; the Docker server uses Postgres with pgvector) or use the managed platform.
- **Letta** — three-tier core/recall/archival; bring your own vector and graph backends.
- **Zep** — commercial context platform built on Graphiti, an open-source temporal knowledge-graph framework with fact extraction.
- **Custom builds** — when you need exact control over the extractor (compliance) or fusion weights (voice agents where recency dominates).

## Ship It

`outputs/skill-hybrid-memory.md` generates a three-store memory scaffold with a fusion scorer, scope taxonomy, and temporal invalidation wired in.

Source: [AI Engineering from Scratch, phase 14, 09-hybrid-memory-mem0](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/09-hybrid-memory-mem0), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Which query class does a KV store handle best?
A: Direct fact lookup keyed by (user, type, entity). KV is O(1) on exact keys; vector is for similarity, graph is for relationships.
Q: What are the three stores the lesson's hybrid model writes in parallel on each add()?
A: Vector, KV, graph. The model fans every write out to vector, KV, and graph stores; current Mem0 uses vector, graph/entity, and SQL history stores instead.
Q: What three dimensions feed the lesson's fusion score?
A: Relevance, importance, recency. Score is a weighted sum of relevance, importance, and recency; weights tune per product.
Q: What does Mem0g do when an incoming fact contradicts an existing edge?
A: Marks the existing edge invalid but does not delete it, so temporal queries can still traverse. Soft invalidation preserves history for temporal (valid-at-time) queries.
Q: Why does the lesson recommend tuning fusion weights per product?
A: Recency dominates for chat agents while importance dominates for compliance agents and relevance dominates for retrieval agents. Different products want different bias on relevance/importance/recency; one set of weights does not fit all.
Q: What is the scope taxonomy Mem0 uses?
A: User, session, agent. Scopes are user (`user_id`, cross-session), session (`run_id`, one thread), agent (`agent_id`, per-instance state); Mem0 also accepts `app_id`.
Q: What is embedding drift in this pattern, and how does the lesson recommend mitigating it?
A: Vector retrieval quality degrades as the corpus grows; periodically re-embed the top-N most used records. Periodic re-embedding of hot records keeps retrieval quality steady as the corpus grows.
```

===DEEPER===
## Exercises

1. Replace the toy vector similarity with a real embedding model (sentence-transformers, Ollama, OpenAI embeddings). Measure recall@10 on a synthetic long conversation. Does the ranking drift over 1000 writes?
2. Add a temporal query: `search(query, as_of=timestamp)`. Return only records valid at or before that time. Which store needs the most work?
3. Implement a conflict detector: if an incoming fact contradicts a graph edge, invalidate the old edge and log both. Test on "user lives in Berlin" -> "user lives in Lisbon."
4. Port the fusion scorer to include a `user_feedback` dimension (thumbs-up on retrieved records). How do you prevent gaming (the agent only returns records it already liked)?
5. Read the Mem0 docs (`docs.mem0.ai`). Port the toy to `mem0` client calls. Compare retrieval quality on the same 20 test queries.

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Hybrid memory | "Vector plus graph plus KV" | Three stores written in parallel, fused on retrieval |
| Fact extraction | "Memory ingestion" | LLM step that breaks text into (entity, relation, fact) tuples |
| Fusion scoring | "Relevance ranking" | Weighted sum of relevance, importance, recency |
| Scope | "Memory namespace" | user / session / agent — determines who sees what |
| Mem0g | "Memory graph" | Typed edges with temporal validity for relationship queries |
| Temporal invalidation | "Soft delete" | Mark contradicted edges invalid; never delete (current Mem0 goes further with ADD-only writes) |
| Embedding drift | "Retrieval rot" | Vector quality degrades as corpus grows; re-embed periodically |

## Further Reading

- [Chhikara et al., Mem0 (arXiv:2504.19413)](https://arxiv.org/abs/2504.19413) — the original paper
- [Mem0 docs](https://docs.mem0.ai/platform/overview) — production API, SDKs, managed cloud
- [Packer et al., MemGPT (arXiv:2310.08560)](https://arxiv.org/abs/2310.08560) — the virtual-context predecessor
- [Letta, Memory Blocks blog](https://www.letta.com/blog/memory-blocks) — the three-tier sibling design
