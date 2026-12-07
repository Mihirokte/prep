---
id: scratch-16-13-shared-memory-blackboard
chapter: ai-multi-agent-and-swarms
title: Shared Memory and Blackboard Patterns
minutes: 0
---
> Two approaches coexist in 2026 multi-agent systems: the **message pool** (everyone sees everyone's messages, as in AutoGen GroupChat) and the **blackboard with subscription** (agents subscribe to relevant messages, as in MetaGPT's shared message pool, with relatives such as Context-Aware MCP's shared context store and the Matrix framework's message queues). Both are the only stateful part of a multi-agent system — which means both are where the interesting bugs live. The reference failure mode is **memory poisoning**: one agent hallucinates a "fact," other agents treat it as verified, and accuracy decays gradually in a way that is much harder to debug than an immediate crash. This lesson builds both structures from stdlib, injects a poisoning attack, and shows the three mitigations that actually work in production.

**Prerequisites:** [The Multi-Agent Primitive Model](#/study/ai/scratch-16-04-primitive-model), [Parallel / Swarm / Networked Architectures](#/study/ai/scratch-16-09-parallel-swarm-networks)

## Problem

Multi-agent systems need a place for agents to share facts. A literal option is "pass everything in messages" — but that reinvents shared state with extra copying. Another is "give everyone a global log" — but global logs grow unbounded and poison easily. A third is "project a view per agent" — scalable but schema-heavy.

When one of the agents hallucinates and writes the hallucination to shared state, every downstream agent that reads that state adopts the hallucination as fact. By the time the human notices, the reasoning chain is five steps deep and the root cause is the third message ever written. Debugging multi-agent accuracy decay is harder than debugging a crash.

This is memory poisoning. It is not a named mode in the MAST failure taxonomy (Cemri et al., arXiv:2503.13657), but it is structural: any shared-memory design without provenance and an unwritable verifier will exhibit it eventually.

## Concept

### The two main topologies

**Full message pool.** Every agent reads every message. AutoGen GroupChat uses this. Simple, transparent, inspectable, but does not scale past ~10 agents because each agent's context fills with other agents' work.
```
agent-A ──write──▶ ┌────────────────┐ ◀──read── agent-D
                   │ message pool   │
agent-B ──write──▶ │                │ ◀──read── agent-E
                   │ (global log)   │
agent-C ──write──▶ └────────────────┘ ◀──read── agent-F
```
**Blackboard with subscription.** Agents declare interest in topics; the substrate routes only relevant messages. MetaGPT's shared message pool works this way: agents publish structured messages and subscribe to the ones relevant to their role profiles. Related designs include CA-MCP (arXiv:2601.11595), where MCP servers read from and write to a Shared Context Store, and Matrix (arXiv:2511.21686), which passes control and data as messages through distributed queues. Scales further, but requires upfront schema design to make subscriptions meaningful.
```
                   ┌─ topic: prices ──┐
agent-A ──pub────▶ │                  │ ──▶ agent-D (subscribed)
                   ├─ topic: orders ──┤
agent-B ──pub────▶ │                  │ ──▶ agent-E (subscribed)
                   ├─ topic: alerts ──┤
agent-C ──pub────▶ │                  │ ──▶ agent-F (subscribed)
                   └──────────────────┘
```
### When each wins

- **Full pool** wins when agents are few (< 10), heterogeneous, and the conversation is short-horizon. Reasoning about who said what is trivial when everyone sees everything.
- **Blackboard** wins when agents are many, homogeneous in role but numerous in instance (swarms), and the conversation is long-running. Routing saves token cost and context pollution.

Production systems often mix: a small full pool at the top (planning layer), blackboards below (worker layer).

### Memory poisoning, in one scenario

Three agents work on a research task. Agent A is a retrieval agent. Agent B is a summarizer. Agent C is an analyst.

1. A fetches a page and writes a message to shared state: "The study reports a 42% accuracy improvement."
2. The fetched page actually said "4.2% improvement." A hallucinated a decimal.
3. B, reading shared state, writes: "Large 42% accuracy gain reported (source: A)."
4. C, reading shared state, writes: "Recommend adoption — 42% lift is transformative."
5. The final report cites a 42% number that never existed.

No agent crashed. No test failed. The system "worked." The hallucination crossed from one agent's context into every downstream agent's reasoning via shared state.

### Why this is structural

Without shared state, agent A's hallucination stays in A's context. Downstream agents would re-fetch or re-derive and might catch the error. With naive shared state, A's context becomes everyone's context, and the hallucination is laundered into fact.

The problem is not shared state per se — it is shared state **without provenance and without an independent verifier**. Three mitigations address this:

1. **Attribute provenance on every write.** Every entry in shared state records who wrote it, when, under what prompt, and (if applicable) what source the agent cited. Downstream agents read with skepticism keyed to provenance.
2. **Version writes; treat them as append-only.** A correction is a new entry that supersedes the old, not an in-place update. The audit trail is preserved.
3. **Keep at least one agent that cannot write to shared state.** A read-only verifier agent samples entries, re-fetches sources, and flags inconsistencies. It still reads the pool, so it can be fooled by a bad entry, but it checks each entry against the original source and cannot write, so its verdicts never feed a poisoned fact back into shared state.

### Blackboard precedent (Hayes-Roth, 1985)

The blackboard pattern predates LLM agents by four decades. Hayes-Roth (1985, "A Blackboard Architecture for Control") described specialist Knowledge Sources that observe a global blackboard, contribute partial solutions, and trigger other sources. The 2026 blackboard (CA-MCP, Matrix) is the same pattern with LLM agents as Knowledge Sources and JSON blobs as partial solutions. The old literature has documented solutions to write contention, opportunistic control, and consistency that modern systems rediscover.

### Projection vs full view

A pure blackboard gives every subscriber the same projection (topic-scoped). A more aggressive design is **per-agent projection**: each agent gets a view customized to its role. In LangGraph the closest tools are multiple schemas (input and output schemas that are subsets of the full state, plus private channels shared by internal nodes) and subgraphs with their own state; reducers decide how each node's updates merge into a shared key.

Per-agent projection scales further but needs a schema. Without one, you rebuild ad-hoc projection in every agent's prompt.

### Write-contention patterns

Multiple agents writing simultaneously is a concurrency problem, not just an LLM problem. Three patterns work:

- **Sequential writer (single producer).** All writes go through one coordinator agent that serializes. Simple, but a bottleneck.
- **Optimistic concurrency with versioning.** Each entry has a version; writers fail on version mismatch and retry. Classic database technique.
- **Topic partitioning.** Different agents own different topics. No cross-topic contention. Requires designed partition boundaries.

A single sequential writer is often good enough in practice, because LLM calls are slow enough that contention is rare and the bottleneck does not hurt.

### The unwritable verifier

The most load-bearing mitigation is the read-only verifier. Implementation rules:

- Verifier shares state with the team (reads the blackboard or pool).
- Verifier has no write handle to shared state — only to a separate verification channel.
- Verifier independently fetches sources cited in writes. Flags disagreement.
- Verifier's own outputs are routed to a human or a separate decision agent, never fed back into the pool.

Without this separation, the verifier's outputs become new entries in the pool, which means a poisoned pool poisons the verifier, which poisons its verifications.

## Build It

`code/main.py` implements both topologies in stdlib Python plus a toy poisoning attack and the three mitigations.

- `MessagePool` — thread-safe append-only log with full read-out.
- `Blackboard` — topic-keyed pub/sub with per-agent subscriptions.
- `ProvenanceEntry` — every write records (writer, timestamp, prompt_hash, source_uri).
- `PoisoningScenario` — runs a three-agent research task where agent A hallucinates a decimal. Prints final report.
- `Verifier` — a read-only agent that re-fetches sources and flags inconsistencies. Runs the same scenario with the verifier present.

Run:
```
python3 code/main.py
```
Expected output:
- Run 1 (no verifier): the hallucinated 42% propagates to the final report.
- Run 2 (with verifier): the verifier flags the inconsistency, the pool is labeled "flagged", the final report includes a retraction.

## Use It

`outputs/skill-memory-auditor.md` is a skill that audits any multi-agent system's shared-memory design for provenance, versioning, and verifier separation. Run it on new multi-agent architectures before production.

## Ship It

For any shared-memory design:

- Record provenance on every write: `(writer, timestamp, prompt_hash, tool_calls_cited, source_uri)`.
- Make the log append-only. Corrections are new entries that reference the superseded one.
- Deploy at least one read-only verifier agent with independent source access.
- Route verifier output to a separate channel, not back into the shared pool.
- Log the ratio of writes that are supersessions — a rising ratio is early evidence of hallucination patterns.

Source: [AI Engineering from Scratch, phase 16, 13-shared-memory-blackboard](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/16-multi-agent-and-swarms/13-shared-memory-blackboard), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: Why is memory poisoning harder to debug than a crash?
A: Nothing fails: one agent writes a hallucinated fact (42% instead of 4.2%), downstream agents adopt it from shared state, and accuracy decays gradually. By the time a human notices, the reasoning chain is several steps deep and the root cause is an early write.
Q: When does a full message pool beat a blackboard with subscriptions, and when is it the reverse?
A: A full pool wins with few (under ~10) heterogeneous agents on short-horizon work, because who-said-what is trivial when everyone sees everything. A blackboard wins with many agents of the same role over long runs, because topic routing saves tokens and context pollution, though it needs upfront schema design.
Q: Why must the verifier have no write handle to shared state?
A: If its outputs became pool entries, a poisoned pool would poison the verifier and then its verifications. It reads the pool, re-fetches cited sources independently, and sends its flags to a separate channel for a human or decision agent.
Q: Why make shared-memory writes append-only with provenance instead of updating entries in place?
A: Provenance (writer, timestamp, prompt hash, source) lets downstream agents read with skepticism and lets you trace errors. Append-only corrections supersede old entries while keeping the audit trail, and a rising supersession ratio is an early sign of hallucination patterns.
Q: Why is a single sequential writer often good enough despite the bottleneck?
A: LLM calls are slow enough that write contention is rare, so serializing writes through one coordinator does not hurt much. Optimistic versioning and topic partitioning are the alternatives when it does.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Confirm run 1 propagates the hallucination and run 2 catches it.
2. Add a second hallucination: agent B invents a dataset size. The verifier should catch both without being hand-tuned for either.
3. Switch the full pool to a blackboard with topic partitions (`prices`, `summaries`, `analyses`). Which poisoning scenarios does topic partitioning make harder to pull off, and which does it not help with?
4. Read Hayes-Roth (1985, "A Blackboard Architecture for Control"). Identify two control patterns from the paper not discussed in this lesson that 2026 systems would benefit from.
5. Read CA-MCP (arXiv:2601.11595). Map its Shared Context Store to either the MessagePool or Blackboard class in `code/main.py`. Which primitives does CA-MCP add on top?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Message pool | "Shared chat history" | Append-only log that every agent reads. Full transparency, poor scaling. |
| Blackboard | "Shared workspace" | Topic-keyed pub/sub. Agents subscribe to relevant topics. Scales farther. |
| Provenance | "Who wrote what" | Metadata on each write: writer, timestamp, prompt, sources. |
| Memory poisoning | "Hallucinations spreading" | One agent's error enters shared state, downstream agents adopt it as fact. |
| Append-only | "No in-place updates" | Corrections are new entries that supersede. Preserves audit trail. |
| Unwritable verifier | "Independent auditor" | Read-only agent that re-fetches sources and flags inconsistencies. |
| Projection | "Scoped view" | Per-agent view computed from global state. LangGraph's input/output schemas and private channels are one implementation. |
| Knowledge Source | "Specialist agent" | Hayes-Roth's 1985 term for a blackboard participant. |

## Further Reading

- [Cemri et al. — Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) — MAST taxonomy of multi-agent failures (system design, inter-agent misalignment, task verification)
- [CA-MCP — Enhancing Model Context Protocol (MCP) with Context-Aware Server Collaboration](https://arxiv.org/abs/2601.11595) — Shared Context Store for coordinated MCP servers
- [Matrix — Peer-to-Peer Multi-Agent Synthetic Data Generation Framework](https://arxiv.org/abs/2511.21686) — message-queue-based coordination without a central orchestrator
- [LangGraph graph API: state, schemas and reducers](https://docs.langchain.com/oss/python/langgraph/graph-api) — multiple schemas, private channels and reducers
- [Anthropic — How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) — citation-accuracy evaluation, production tracing, and subagents writing artifacts to external storage
