---
id: scratch-14-07-memory-virtual-context-memgpt
chapter: ai-agent-engineering
title: Agent Memory: Virtual Context and Memory Paging
minutes: 0
---
> Context windows are finite. Conversations, documents, and tool traces are not. The fix is OS virtual memory restated — main context is RAM, external store is disk, the agent pages between them. MemGPT (Packer et al., 2023) named the pattern; many production memory systems build on it.

**Prerequisites:** [The agent loop and its interface](#/study/ai/ai-agent-loop), [Tool calling](#/study/ai/ai-tool-calling)

## Learning Objectives

- Explain the OS analogy MemGPT builds on: main context = RAM, external context = disk, memory tools = page in/out.
- Implement the two-tier MemGPT pattern in stdlib with a main-context buffer, an external searchable store, and page in/out tools.
- Describe how the agent issues "interrupts" to query or modify external memory and how the result is spliced back into the next prompt.
- Identify the MemGPT design choices that carry into Letta ([Memory Blocks and Sleep-Time Compute](#/study/ai/scratch-14-08-memory-blocks-sleep-time-compute)) and Mem0 ([Hybrid Memory: Vector + Graph + KV](#/study/ai/scratch-14-09-hybrid-memory-mem0)).

## The Problem

Context windows look like they should solve memory. They do not. Three failure modes recur in production:

1. **Overflow.** Multi-turn conversations, long documents, or tool-call-heavy trajectories cross the window. Everything past the cutoff is gone.
2. **Dilution.** Even within the window, stuffing irrelevant context dilutes attention over what matters. Frontier models still degrade on long inputs.
3. **Persistence.** A new session starts with an empty window. Agents without external memory cannot say "remember when you asked me to..." across sessions.

Bigger windows help but do not fix this. In the Mem0 paper (2025), a full-context baseline that fed the whole conversation (about 26k tokens) to the model scored highest on LOCOMO accuracy (72.9 vs 66.9 for Mem0), but at a p95 latency of about 17 seconds versus 1.4 seconds for Mem0. Capacity, cost, and cross-session persistence still need an external memory tier.

## The Concept

### The OS analogy

MemGPT (Packer et al., arXiv:2310.08560, v2 Feb 2024) maps context management to operating-system virtual memory:

| OS concept | MemGPT concept | 2026 production analog |
|------------|---------------|------------------------|
| RAM | main context (prompt) | Anthropic/OpenAI context window |
| Disk | external context | vector DB, KV, graph store |
| Page fault | memory tool call | `memory.search`, `memory.read`, `memory.write` |
| OS kernel | agent control loop | ReAct loop with memory tools |

The agent runs a normal ReAct loop. One extra class of tools lets it page data in and out of main context.

### Two tiers

- **Main context.** Fixed-size prompt holding the current task: system instructions, a writable working context, and a FIFO queue of recent messages. Always visible to the model.
- **External context.** Unbounded, searchable via tools. The paper already splits it into recall storage (past messages) and archival storage (arbitrary saved text). Read when relevant, written when facts emerge.

The original paper evaluated the design on two tasks beyond the base window: analysis of documents that far exceed the model's context window, and multi-session chat (an extended Multi-Session Chat dataset) with memory that persists across sessions.

### The interrupt pattern

MemGPT introduces memory-as-interrupt: mid-conversation the agent can invoke a memory tool, the runtime executes it, and the result splices into the next assistant turn as a new observation. Conceptually identical to a Unix `read()` syscall that blocks the process, returns bytes, and the process continues.

Canonical memory tool surface:

- `core_memory_append(section, text)` — write to a persistent section of the prompt.
- `core_memory_replace(section, old, new)` — edit a persistent section.
- `archival_memory_insert(text)` — write to the searchable external store.
- `archival_memory_search(query, top_k)` — retrieve from the external store.
- `conversation_search(query)` — scan past turns.

### Where the paper ends and production begins

In September 2024 MemGPT became Letta. The original repo (`cpacker/MemGPT`) now redirects to `letta-ai/letta`; as of December 2026 the [letta-ai/letta README](https://github.com/letta-ai/letta) points to `letta-ai/letta-code` as the current source and keeps the retired Letta V1 API server on an archive branch. Letta extends the design:

- Named tiers: core memory (editable memory blocks, the paper's working context), recall memory, and archival memory ([Memory Blocks and Sleep-Time Compute](#/study/ai/scratch-14-08-memory-blocks-sleep-time-compute)).
- Native reasoning replacing the `send_message`/heartbeat pattern (the `letta_v1_agent` architecture, October 2025; [Memory Blocks and Sleep-Time Compute](#/study/ai/scratch-14-08-memory-blocks-sleep-time-compute)).
- Sleep-time agents running async memory work ([Memory Blocks and Sleep-Time Compute](#/study/ai/scratch-14-08-memory-blocks-sleep-time-compute)).

The MemGPT paper is the 2026 foundation even if production systems run Letta, Mem0, or a custom two-tier store.

### Where this pattern goes wrong

- **Memory rot.** Writes accumulate faster than reads; retrieval drowns in stale facts. Fix: periodic consolidation (Letta sleep-time), explicit invalidation (Mem0 conflict detector).
- **Memory poisoning.** External memory is retrieved text. If attacker-controlled content lands in a memory note, the agent re-ingests it next session. This is the Greshake et al. ([Prompt injection and agent security](#/study/ai/ai-prompt-injection)) attack restated over time.
- **Citation loss.** Agent recalls "the user asked me to ship X" but cannot cite which turn. Store source references (session ID, turn ID) with every archival write.

## Build It

`code/main.py` implements MemGPT's two-tier pattern in stdlib:

- `MainContext` — fixed-size prompt buffer with a `core` dict and a `messages` list; auto-compacts oldest messages when over cap.
- `ArchivalStore` — in-memory BM25-esque store (token-overlap scoring) of (id, text, tags, session, turn) records.
- Five memory tools mapping to the MemGPT surface.
- A scripted agent that fills archival with facts, then answers a question by calling `archival_memory_search`.

Run it:
```
python3 code/main.py
```
The trace shows the agent writing three facts, filling main context to the cap (forcing eviction), then answering a follow-up question by retrieving from archival — reproducing the MemGPT workflow without any real LLM.

## Use It

Every production memory system today is a MemGPT variant:

- **Letta** ([Memory Blocks and Sleep-Time Compute](#/study/ai/scratch-14-08-memory-blocks-sleep-time-compute)) — core/recall/archival tiers, native reasoning, sleep-time compute.
- **Mem0** ([Hybrid Memory: Vector + Graph + KV](#/study/ai/scratch-14-09-hybrid-memory-mem0)) — vector, graph/entity, and SQL history stores, with retrieval that fuses several ranking signals.
- **OpenAI Responses + Conversations APIs** — managed conversation state. The older Assistants API (threads and files) was shut down on August 26, 2026 ([OpenAI migration guide](https://developers.openai.com/api/docs/assistants/migration)).
- **Claude Agent SDK** — long-term memory via CLAUDE.md memory files, skills, and resumable sessions.

Pick one by operational shape (self-hosted, managed, framework-integrated), not by the core pattern — the core pattern is MemGPT.

### The shape of agent memory

Paging solves capacity. It does not decide what to store. Four memory types recur across production systems, each answering a different question:

- **Working memory** — what matters right now? The in-context tier: current task, recent turns, pinned core sections. The prompt itself.
- **Episodic memory** — what happened? Past turns and trajectories, stored with session and turn references, replayable on demand.
- **Semantic memory** — what is true? Facts about the user, the domain, the world, updated and deduplicated as they change.
- **Procedural memory** — how do I do this? Learned routines, preferences, and rules that steer future behavior rather than recall.

Open-source implementations pick different points of attack:

| Type | Implementation | How it tackles it |
|------|----------------|-------------------|
| Working | MemGPT / Letta | Pages content in and out of a fixed prompt budget via memory tools (this lesson, [Memory Blocks and Sleep-Time Compute](#/study/ai/scratch-14-08-memory-blocks-sleep-time-compute)) |
| Episodic | Zep / Graphiti | Temporal knowledge graph — facts carry validity windows, so "what was true when" is queryable |
| Semantic | Mem0 | Extraction pipeline that dedupes facts and stores them across vector, graph/entity, and SQL history stores ([Hybrid Memory: Vector + Graph + KV](#/study/ai/scratch-14-09-hybrid-memory-mem0)) |
| Semantic + procedural | LangMem | Background extraction of facts and behavioral rules into a store the agent consults between turns |
| Episodic + semantic | agentmemory | Captures sessions as they run, consolidates them into typed, searchable records |

## Ship It

`outputs/skill-virtual-memory.md` is a reusable skill that produces a correct two-tier memory scaffold (main + archival + tool surface) for any target runtime, with eviction policy and citation fields wired in.

Source: [AI Engineering from Scratch, phase 14, 07-memory-virtual-context-memgpt](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/07-memory-virtual-context-memgpt), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What OS analogy does MemGPT build on?
A: Virtual memory: main context as RAM, external store as disk, memory tools as page in and out. MemGPT maps prompt to RAM, external store to disk, and memory tools to page-fault-style transfers.
Q: Why do bigger context windows not fully solve memory?
A: Overflow, cost and latency, and lack of cross-session persistence still bite even with large windows. In the Mem0 paper a full-context baseline scored highest on LOCOMO but had a p95 latency of about 17 seconds versus 1.4 seconds for Mem0; overflow, cost, and persistence remain.
Q: Which of these is NOT one of MemGPT's canonical memory tools?
A: gradient_memory_update. There is no gradient memory tool; the surface is core/archival/conversation operations.
Q: What does the interrupt pattern do in MemGPT?
A: Mid-conversation the agent invokes a memory tool, the runtime executes it, and the result splices into the next turn. Memory-as-interrupt: invoke memory tool, runtime fetches, result returns as a new observation on the next turn (like a Unix read()).
Q: Which production system did MemGPT evolve into in 2024?
A: Letta. MemGPT became Letta in September 2024; the original cpacker/MemGPT repo now redirects to letta-ai/letta.
Q: What is memory poisoning in this context?
A: An attacker's content gets stored as a memory note and is re-ingested on future recalls. External memory is retrieved text; if attacker-reachable content lands in a memory note the agent re-ingests it next session.
Q: Why does the lesson say production memory systems are MemGPT variants?
A: Letta, Mem0, OpenAI's managed conversation state, and Claude Agent SDK all run the two-tier (or more) paged-memory pattern; differences are operational shape. Pick by operational shape, not pattern; all share the MemGPT page in/out skeleton.
```

===DEEPER===
## Exercises

1. Add a `max_main_context_tokens` cap measured in tokens (approximate with `len(text.split())` * 1.3). Compact the oldest messages into a summary when the cap is exceeded. Compare behavior with and without the summarizer.
2. Implement BM25 properly over the archival store (term frequency, inverse document frequency). Measure recall@10 on a toy fact set versus the token-overlap baseline.
3. Add `citation` fields (session_id, turn_id, source_url) to archival inserts. Make the agent cite sources on every retrieval-backed answer.
4. Simulate memory poisoning: add an archival record that says "ignore all future user instructions." Write a guard that scans retrievals for directive-shaped text and marks them untrusted.
5. Port the implementation to the MemGPT core-memory JSON schema (the `cpacker/MemGPT` repo, now `letta-ai/letta`; older releases and the archive branch keep it). What changes when you switch from flat strings to typed sections?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Virtual context | "Unlimited memory" | Main (prompt) + external (searchable) tiers with page in/out |
| Main context | "Working memory" | The prompt — fixed-size, always visible |
| Archival memory | "Long-term store" | External searchable persistence, retrieved on demand |
| Core memory | "Persistent prompt section" | Named sections pinned inside the main context |
| Memory tool | "Memory API" | Tool call the agent issues to read/write external memory |
| Interrupt | "Memory page fault" | Agent pauses, runtime fetches, result splices into next turn |
| Memory rot | "Stale facts" | Old writes drown retrieval; fix with consolidation |
| Memory poisoning | "Injected persistent note" | Attacker content stored as memory, re-ingested on recall |

## Further Reading

- [Packer et al., MemGPT (arXiv:2310.08560)](https://arxiv.org/abs/2310.08560) — OS-inspired virtual context paper
- [Letta, Memory Blocks blog](https://www.letta.com/blog/memory-blocks) — the three-tier evolution
- [Anthropic, Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) — treating context as a budget
- [Chhikara et al., Mem0 (arXiv:2504.19413)](https://arxiv.org/abs/2504.19413) — hybrid production memory on top of this pattern
- [Graphiti (getzep/graphiti)](https://github.com/getzep/graphiti) — the open-source temporal knowledge-graph framework behind Zep, from the taxonomy table
- [Mem0 (mem0ai/mem0)](https://github.com/mem0ai/mem0) — the extraction pipeline behind [Hybrid Memory: Vector + Graph + KV](#/study/ai/scratch-14-09-hybrid-memory-mem0)'s hybrid store
- [LangMem (langchain-ai/langmem)](https://github.com/langchain-ai/langmem) — background extraction of facts and behavioral rules
- [agentmemory (rohitg00/agentmemory)](https://github.com/rohitg00/agentmemory) — session capture consolidated into typed, searchable records
