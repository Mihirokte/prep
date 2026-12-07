---
id: scratch-14-13-langgraph-stateful-graphs
chapter: ai-agent-engineering
title: Stateful Graph Orchestration: Durable Execution and Checkpoints
minutes: 0
---
> Agent is a state machine; nodes are functions; edges are transitions; state is checkpointed after each node. Resume from any failure at the last successful checkpoint. LangGraph is the 2026 reference for this model of low-level stateful orchestration.

**Prerequisites:** [The agent loop and its interface](#/study/ai/ai-agent-loop), [The five workflow patterns](#/study/ai/ai-workflow-patterns)

## Learning Objectives

- Describe LangGraph's core model: state machine with typed state, function nodes, conditional edges, and post-node checkpoints.
- Name the capabilities the docs highlight: durable execution (persistence), streaming, human-in-the-loop, and memory.
- Explain the three orchestration topologies LangGraph supports: supervisor, peer-to-peer (swarm), hierarchical (nested subgraphs).
- Implement a stdlib state graph with typed state, conditional edges, and a checkpoint/resume cycle.

## The Problem

Agents and workflows share a problem: when a 40-step run fails at step 38, you want to resume from step 38, not start over. Second-class state models leave operators hacking retries around a library that assumes fresh runs.

LangGraph's design answer: state is a first-class typed object, mutations are explicit, and checkpoints persist after every step. Resume means invoking the graph again with the same `thread_id` in its config; the checkpointer restores the last saved state.

## The Concept

### The graph

A graph is defined by:

- **State type.** A typed dict (or Pydantic model) that every node reads and mutates.
- **Nodes.** Pure functions `(state) -> state_update`. Updates are merged into state after return.
- **Edges.** Conditional or direct transitions between nodes.
- **Entry and exit.** `START` and `END` sentinel nodes mark the boundary.

Example: an agent with `classify`, `refund`, `bug`, `sales`, `done` nodes — a routing workflow as a graph.

### Durable execution

After each step, the runtime serializes the state and writes it to a checkpointer (SQLite, Postgres, Redis, MongoDB, custom). On failure at step N, you re-invoke the graph with the same `thread_id` and it picks up from the last checkpoint with exact state. The `durability` setting (`"exit"`, `"async"`, `"sync"`) controls how eagerly checkpoints are written.

LangChain says companies such as LinkedIn, Uber, and Klarna run LangGraph agents in production ([LangChain, Designing an agent runtime](https://www.langchain.com/blog/building-langgraph)). The claim isn't the graph shape; it's that the graph shape plus checkpointing makes recovery cheap.

### Streaming

Every node can yield partial output. The graph streams per-node-delta events to the caller so UIs update as the graph runs.

### Human-in-the-loop

Inspect and modify state between nodes. Implementations: pause before a critical node, surface state to a human, accept modifications, resume. The checkpointer makes this easy because state is already serialized.

### Memory

Short-term (within a thread — checkpointed graph state, including conversation history) and long-term (across threads — a separate store for user preferences, facts, and shared knowledge). LangGraph integrates with external memory systems (Mem0, custom) via tools.

### Three topologies

1. **Supervisor.** Central router LLM dispatches to specialist subagents. `create_supervisor()` in `langgraph-supervisor` (though as of December 2026 the [library README](https://github.com/langchain-ai/langgraph-supervisor-py) recommends building the supervisor pattern directly with tool calls for more context control).
2. **Swarm / peer-to-peer.** Agents hand off directly via a shared tool surface. No central router.
3. **Hierarchical.** Supervisors managing sub-supervisors, implemented as nested subgraphs.

### Where this pattern goes wrong

- **Checkpoints too small.** Only checkpointing conversation turns leaves tool state and memory writes unrecoverable. Full state must serialize.
- **Non-deterministic nodes.** Resume assumes node inputs produce the same state update. Random seeds, wall-clock, external APIs must be captured.
- **Over-use of conditional edges.** A graph with every edge conditional is a state machine that cannot be reasoned about. Prefer linear chains with occasional branches.

## Build It

`code/main.py` implements a stdlib stateful graph:

- `State` — a typed dict with `messages`, `step`, `route`, `output`, `human_approval`.
- `Node` — callable taking state and returning an update dict.
- `StateGraph` — nodes + edges + conditional edges + run + resume.
- `SQLiteCheckpointer` (in-memory fake) — serializes state after every node; `load(session_id)` restores.
- A demo graph: classify -> branch(refund / bug / sales) -> human gate -> send.

Run it:
```
python3 code/main.py
```
The trace shows the first run failing at the human gate, persistence, then resume producing the final output.

## Use It

- **LangGraph** — the reference, production-ready. Use `create_agent` (from `langchain.agents`, which replaced LangGraph's deprecated `create_react_agent` prebuilt in v1), `create_supervisor`, or build your own graph.
- **AutoGen v0.4** ([The Actor Model for Agents: Async Messages and Typed Runtimes](#/study/ai/scratch-14-14-autogen-actor-model)) — actor model alternative for high-concurrency scenarios; the repo is now archived, and Microsoft Agent Framework is its successor.
- **Claude Agent SDK** ([The Harness as a Library: Subagents and Session Store](#/study/ai/scratch-14-17-claude-agent-sdk)) — managed harness with built-in session store.
- **Custom** — when you need exact control over state shape or checkpointer backend.

## Ship It

`outputs/skill-state-graph.md` generates a LangGraph-shaped state graph in any target runtime with checkpointing and resume wired in.

Source: [AI Engineering from Scratch, phase 14, 13-langgraph-stateful-graphs](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/13-langgraph-stateful-graphs), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What does LangGraph treat as the core unit of the agent?
A: A state machine with typed state, function nodes, and conditional edges. LangGraph models the agent as a state graph: nodes are pure functions, edges are transitions, state is typed and immutable.
Q: Which problem does durable execution solve?
A: Resuming a 40-step run from step 38 when it fails, with exact state, instead of starting over. Checkpoints after every node let the runtime resume from the last successful step.
Q: Which of these is NOT one of the three topologies LangGraph supports?
A: Gradient ring. Topologies are supervisor, swarm, and hierarchical. Gradient ring is not a LangGraph topology.
Q: Why must nodes be deterministic for resume to work cleanly?
A: Resume assumes the same inputs produce the same state update; random seeds, wall-clock, and external APIs must be captured. If a node depends on uncaptured nondeterminism, resume cannot reconstruct the post-step state.
Q: What is a conditional edge?
A: An edge chosen by a function of state, used to branch the graph. Conditional edges branch based on state; overusing them makes the graph hard to reason about.
Q: What goes wrong when checkpoints are too small?
A: Tool state and memory writes are not recoverable; full state must serialize. Only checkpointing conversation turns leaves tool state and memory writes outside resume's reach.
Q: Where does human-in-the-loop fit into LangGraph's design?
A: Pause before a critical node, surface serialized state to a human, accept modifications, resume; the checkpointer makes this cheap. Because state is already serialized between nodes, human review and edit is a natural pause-and-resume pattern.
```

===DEEPER===
## Exercises

1. Add a conditional edge from `classify` to `end` when classification confidence is below a threshold. Resume the run after a human sets `route` manually.
2. Swap the SQLite-like fake for a real SQLite checkpointer. Measure per-step serialization overhead.
3. Implement parallel edges: two nodes run concurrently, merge by a custom reducer. What does immutable state buy here?
4. Read `langgraph-supervisor` reference. Port the toy to `create_supervisor`. Compare the trace shapes.
5. Add streaming: each node yields partial state while it runs. Print the deltas as they arrive.

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| State graph | "Agent as state machine" | Typed state + nodes + edges + reducers |
| Checkpointer | "Persistence backend" | Serializes state after every node; enables resume |
| Reducer | "State merger" | Function that combines current state with a node's update |
| Conditional edge | "Branch" | Edge chosen by a function of state |
| Subgraph | "Nested graph" | A graph used as a node inside another graph |
| Durable execution | "Resume from failure" | Restart at the last successful node with exact state |
| Supervisor | "Router LLM" | Central dispatcher for specialist subagents |
| Swarm | "P2P agents" | Agents hand off via shared tools; no central router |

## Further Reading

- [LangGraph overview](https://docs.langchain.com/oss/python/langgraph/overview) — the reference docs
- [langgraph-supervisor reference](https://reference.langchain.com/python/langgraph/supervisor/) — supervisor pattern API
- [AutoGen v0.4, Microsoft Research](https://www.microsoft.com/en-us/research/articles/autogen-v0-4-reimagining-the-foundation-of-agentic-ai-for-scale-extensibility-and-robustness/) — actor-model alternative
- [Claude Agent SDK overview](https://platform.claude.com/docs/en/agent-sdk/overview) — session store and subagents
