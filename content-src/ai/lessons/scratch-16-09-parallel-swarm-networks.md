---
id: scratch-16-09-parallel-swarm-networks
chapter: ai-multi-agent-and-swarms
title: Parallel / Swarm / Networked Architectures
minutes: 0
---
> Contrast with supervisor: no central decider. Agents read a shared event bus, pick up work asynchronously, write results back. LangGraph's `langgraph-swarm` library covers the related handoff style, where agents pass control directly to each other with no supervisor. Matrix (arXiv:2511.21686) represents both control and data flow as serialized messages passed through distributed queues to eliminate the orchestrator bottleneck. The tradeoff is explicit: determinism and traceability for scalability. Swarm fits tasks with many independent sub-problems; it does not fit tasks that need a single coherent plan.

**Prerequisites:** [Supervisor / Orchestrator-Worker Pattern](#/study/ai/scratch-16-05-supervisor-orchestrator-pattern), [The Multi-Agent Primitive Model](#/study/ai/scratch-16-04-primitive-model)

## Problem

Supervisor scales to a few workers. What about hundreds? The supervisor itself becomes the bottleneck: every decision about who does what funnels through one agent. One slow plan step stalls the whole system.

Swarm architectures flip the design. Instead of a central planner dispatching work, workers pick work off a shared queue. The "coordination" is baked into the event bus semantics. No orchestrator; the system scales until the queue does.

## Concept

### The shape
```
                ┌──── shared queue ────┐
                │                      │
       ┌────────┼────────┐  ◄──────┬───┘
       ▼        ▼        ▼         │
     Worker  Worker  Worker   Worker
      A       B       C        D
       │        │        │         │
       └────────┴────────┴─────────┘
                 │
                 ▼
            results pool
```
No orchestrator. Each worker repeats: pull a task, process, write result (and optionally enqueue follow-ups).

### When swarm fits

- **Many independent tasks.** Scraping, transforming, classifying. Tasks do not depend on each other.
- **Variable-duration work.** If some tasks take 100ms and others take 10s, a swarm balances load automatically — fast workers pull next jobs. A supervisor has to anticipate duration.
- **Throughput over determinism.** You care about total completion time, not strict ordering.

### When swarm fails

- **Ordered workflows.** If step 3 needs step 2's output, a swarm risks step 3 firing before step 2 is done.
- **Global-plan tasks.** Complex research questions benefit from a planner. A swarm of researchers produces independent facts, not a coherent report.
- **Debugging.** With no central log and asynchronous work, reproducing a bug is expensive.

### Matrix (arXiv:2511.21686)

Matrix (Wang et al., MLSys 2026) takes swarm to its natural conclusion for multi-agent synthetic data generation: both control flow and data flow are serialized messages on distributed queues, and there is no central orchestrator. Each task moves independently through lightweight agents, while heavy work such as LLM inference runs in distributed services. Built on Ray, it scales to tens of thousands of concurrent agentic workflows and reports 2-15× higher data-generation throughput under identical hardware resources.

The design shift: multi-agent coordination becomes "what message topic does this agent subscribe to?" rather than "which agent does the supervisor pick next?" This makes the system look like a pub/sub event mesh.

### Swarm in graph frameworks

LangGraph's `langgraph-swarm` library (`create_swarm`, `create_handoff_tool`) uses the word "swarm" for a different, handoff-based design: agents transfer control to one another based on their specialties, and the system remembers which agent was last active. There is no supervisor, but there is also no shared work queue; one agent is active at a time. Treat it as decentralized routing, not as the queue-driven swarm described in this lesson.

### Failure mode: starvation and hot-spotting

If all workers pull the fastest-available task, long-running tasks never get picked until they are the only ones left. Classic queue starvation.

Mitigations:
- Priority queues with explicit aging (increase priority with wait time).
- Worker specialization: some workers only take "long" tasks.
- Back-pressure: limit how many fast tasks enter the queue.

### The content-based routing link

Swarm pairs naturally with content-based routing ([Production Runtimes: Queue, Event, Cron](#/study/ai/scratch-14-29-production-runtimes)). Instead of a generic queue, have one queue per message type. Specialist workers subscribe only to their type. This is the basis for message-bus architectures that scale to thousands of agents.

## Build It

`code/main.py` implements a swarm of 4 worker threads pulling from a shared `queue.Queue`. Tasks have variable durations (some fast, some slow). The demo contrasts:

- **Sequential baseline:** one worker processes all tasks serially.
- **Fixed assignment:** each task pre-assigned to a specific worker (supervisor-style).
- **Swarm:** workers pull from a shared queue.

Swarm balances load automatically; fixed assignment leaves fast workers idle when their assigned task is slow.

Run:
```
python3 code/main.py
```
Output shows per-worker task counts (swarm distributes unevenly but optimally) and wall-clock times.

## Use It

`outputs/skill-swarm-fit.md` evaluates whether a task should use swarm vs supervisor. Inputs: task independence, duration variance, ordering requirements, debuggability needs.

## Ship It

Checklist:

- **Priority queue with aging.** Prevent long-task starvation.
- **Worker idempotency.** A task may be pulled more than once if a worker crashes mid-run. Workers must be idempotent.
- **Durable queue.** Use Kafka, Redis Streams, or a database-backed queue for production. `queue.Queue` is in-memory only.
- **Observability per task.** Every task has a trace ID; every worker logs start/end with it.
- **Back-pressure.** If the queue grows faster than workers drain it, slow the producer.

Source: [AI Engineering from Scratch, phase 16, 09-parallel-swarm-networks](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/16-multi-agent-and-swarms/09-parallel-swarm-networks), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: Why does a supervisor stop scaling when you go from a few workers to hundreds?
A: Every who-does-what decision funnels through one agent, so the supervisor becomes the bottleneck and one slow plan step stalls the system. A swarm has workers pull from a shared queue, so it scales until the queue does.
Q: Why does a swarm beat fixed assignment on variable-duration work?
A: With fixed assignment, workers whose assigned task is fast sit idle while a slow one finishes. In a swarm, fast workers simply pull the next job, so load balances without anyone predicting durations.
Q: When should you not use a swarm?
A: When steps are ordered, since step 3 may fire before step 2 is done; when the task needs a global plan, since independent researchers produce facts rather than a coherent report; and when debuggability matters, since asynchronous work without a central log is expensive to reproduce.
Q: What causes starvation in a swarm queue, and how do you prevent it?
A: If workers always pull the fastest available task, long tasks are not picked until nothing else is left. Use priority queues with aging, dedicate some workers to long tasks, and apply back-pressure on fast tasks entering the queue.
Q: Why must swarm workers be idempotent?
A: A task may be pulled more than once if a worker crashes mid-run, so processing it twice has to produce the same result.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. How much faster is swarm than sequential on the variable-duration workload? How much faster than fixed assignment?
2. Add a priority queue variant (use `queue.PriorityQueue`). Assign priority by task "importance" field. Observe whether low-priority tasks ever starve under continuous load.
3. Implement a hot-spot detector: log when any worker processes 3× more tasks than the slowest worker. What does that indicate about task-duration distribution?
4. Read the Matrix paper (arXiv:2511.21686) abstract and Section 3. Identify one specific tradeoff Matrix accepts (scalability gain) and one it gives up (traceability, determinism).
5. Convert the swarm demo to use a `queue.Queue` of (task_type, payload) tuples, with workers subscribing only to specific types. What routing rules make sense when tasks are heterogeneous?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Swarm architecture | "Decentralized agents" | Workers pull from shared queue; no central orchestrator. |
| Event bus | "Agents subscribe to topics" | Message broker that routes tasks to workers by type or content. |
| Starvation | "Task never runs" | Low-priority task never gets picked because higher-priority work arrives continuously. |
| Hot-spotting | "One worker drowns" | Load imbalance where one worker gets most tasks. |
| Back-pressure | "Slow down the producer" | Mechanism that signals upstream to stop producing when the queue fills up. |
| Idempotent worker | "Safe to re-run" | A task processed twice produces the same result. Required because workers may crash mid-run. |
| Durable queue | "Survives crashes" | Queue backed by disk or replicated storage; tasks are not lost when a worker crashes. |
| Matrix framework | "Full message-passing swarm" | Both data and control flow are serialized messages on distributed queues. |

## Further Reading

- [langgraph-swarm](https://github.com/langchain-ai/langgraph-swarm-py) — LangGraph's handoff-based "swarm" library
- [Matrix — Peer-to-Peer Multi-Agent Synthetic Data Generation Framework](https://arxiv.org/abs/2511.21686) — full message-passing swarm
- [Anthropic engineering — How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) — a production orchestrator-worker system; notes that synchronous subagent execution creates bottlenecks and that asynchronous execution adds coordination and state-consistency challenges
- [AutoGen v0.4 actor-model docs](https://microsoft.github.io/autogen/stable/) — the event-driven actor rewrite, closer to swarm than v0.2's GroupChat (AutoGen is archived as of December 2026)
