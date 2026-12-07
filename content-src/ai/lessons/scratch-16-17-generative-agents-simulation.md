---
id: scratch-16-17-generative-agents-simulation
chapter: ai-multi-agent-and-swarms
title: Generative Agents and Emergent Simulation
minutes: 0
---
> Park et al. 2023 (UIST '23, arXiv:2304.03442) populated **Smallville**, a sandbox of 25 agents, with a three-part architecture: **memory stream** (natural-language log), **reflection** (higher-level syntheses the agent generates about its own stream), and **plan** (day-level behavior, then sub-plans). The landmark result was the Valentine's Day party emergence: one agent seeded with "wants to throw a Valentine's Day party," without further scripting, produced invitations spread through the population, coordinated dates, and the party happened — knowledge of it spread from 1 agent to 13 of the 25 over two simulated days, and 5 of the 12 invited agents showed up. Ablations show that removing reflection, then planning, then observation each hurts believability. The documented failures are spatial-norm errors (entering stores after closing time, sharing a single-person bathroom). This is the reference architecture for agent simulations and multi-agent social evaluation in 2026.

**Prerequisites:** [The Multi-Agent Primitive Model](#/study/ai/scratch-16-04-primitive-model), [Shared Memory and Blackboard Patterns](#/study/ai/scratch-16-13-shared-memory-blackboard)

## Problem

Most multi-agent systems are tightly-scripted teams: planner plans, coder codes, reviewer reviews. That works for well-defined tasks. It does not capture the emergent, unscripted behavior that arises when agents have memory, priorities, and an open world. Research, society simulation, and increasingly game AI need this second kind.

The Smallville architecture is the benchmark for it. Until Park 2023, the best agent simulations were shallow script-followers; after it, the pattern is the default for generative agents in open worlds. If you build an agent simulation in 2026, you are either using Smallville's three components or explicitly justifying why you are not.

## Concept

### The three components

**Memory stream.** An append-only log of observations, actions, reflections, and plans. Each entry has a timestamp, a type, a description (natural language), and derived metadata: **recency**, **importance** (self-rated 1-10 by the agent), and **relevance** (cosine similarity to current query).
```
[2026-02-14 09:12:03] observation: Isabella Rodriguez asked me if I like jazz
[2026-02-14 09:14:22] reflection:   I enjoy long conversations about music
[2026-02-14 10:05:00] plan:         Attend Isabella's Valentine's Day party tonight
```
Memory retrieval combines the three scores: `score = w_recency * e^(-decay * age) + w_importance * importance + w_relevance * cos_sim`. Park et al. use an exponential decay factor of 0.995 per sandbox game hour since the memory was last retrieved. Top-k entries enter the current prompt.

**Reflection.** Periodically (every N memories or on important events), the agent generates higher-order syntheses from recent memories. Reflection entries go back into the stream and are retrievable like any other memory. This is how agents build "understandings" — the architecture's equivalent of long-term beliefs.

**Plan.** Top-down decomposition. First, a day-level plan in broad strokes ("go to work, have dinner with Klaus"). Then hour-level plans. Then action-level plans. Plans are revisable: when an observation contradicts a plan, the agent replans the affected segment.

### Why all three matter (ablation)

Park et al. compared the full architecture to cumulative ablations: no reflection; no reflection and no planning; and no observation, no reflection and no planning (the prior state of the art). Each removal hurts believability:

- Without **observation** the agent misses context and acts on stale beliefs.
- Without **reflection** the agent cannot form higher-order beliefs; interactions stay shallow.
- Without **plan** behavior becomes reactive noise; goals dissipate.

Believability rankings from human evaluators are highest with all three. The gap between the fully ablated baseline and the full architecture is a standardized effect size of d = 8.16, and all pairwise differences were significant except fully ablated vs the human crowdworker condition.

### The Valentine's Day emergence

One agent, Isabella Rodriguez, is seeded with the goal "wants to throw a Valentine's Day party at Hobbs Cafe on Feb 14 from 5 to 7pm." The other agents receive no such seed. Over two simulated days:

1. Isabella's plan includes inviting people.
2. Each invitation becomes an observation in a neighbor's memory stream.
3. That neighbor's reflection generates beliefs: "Isabella is throwing a party."
4. The neighbor's plan incorporates "attend party on Feb 14."
5. Neighbors tell other neighbors. The invitation spreads without central coordination.
6. At 5pm on Feb 14, 5 of the 12 invited agents converge at Hobbs Cafe. Of the 7 who did not come, 3 cited conflicts.

This is emergence in the technical sense: system-level behavior (a party) arose from local interactions (bilateral invitations + individual planning) without a central orchestrator.

### The documented failure modes

Park et al. explicitly document:

- **Spatial norm errors.** Agents walk into stores after their 5pm closing time. Agents enter the college dorm's single-person bathroom while someone is inside. The model does not infer social-physical norms from the environment alone; the authors suggest writing the norm into the location's description ("one-person bathroom").
- **Growing memory.** As the memory set grows, it gets harder to retrieve the most relevant memories and to pick a sensible place for an action. Some agents switched lunch from the cafe to a bar meant for evening get-togethers once they learned about it. Practical remedy: periodic memory compaction (summarize-and-prune) and decay on low-importance entries.
- **Embellishment.** Agents rarely fabricate whole experiences, but they embellish: Isabella correctly knew about Sam's candidacy, then added that "he's going to make an announcement tomorrow," which never came up. Mitigation: the paper's reflection prompt makes the model cite the memory records behind each insight and stores pointers to them; verify those at retrieval time.
- **Instruction-tuning effects.** Agents are overly polite, formal and cooperative, inherited from the underlying model.

These are production-relevant failure modes: any 2026 agent simulation inherits them.

### Three-component implementation rules

1. **Memory is append-only.** Never mutate a memory entry. Corrections are new entries.
2. **Importance scores are cheap.** Call the LLM to rate importance 1-10 at write time. Cache the score.
3. **Retrieval is ranked, not filtered.** Top-k by combined score; do not use hard filters (which lose context).
4. **Reflection runs periodically.** Trigger when the sum of importance of unprocessed memories exceeds a threshold (e.g., 150).
5. **Plans are revisable.** When a new observation contradicts a plan, regenerate the affected segment only, not the whole plan.

### Generative agents beyond Smallville

The 2024-2026 follow-up literature extends the architecture:

- **Multi-agent social simulation for policy / market research.** Smallville-like populations simulate user behavior in response to features. Faster than A/B tests; accuracy is contested.
- **NPC AI for games.** RPGs with Smallville agents produce emergent storylines instead of scripted quests.
- **Generative-agent evaluation benchmarks.** Rather than task accuracy, the metric becomes believability + coherence of behavior over long runs.

The architecture is the reference. Extensions swap components (vector store for memory, retrieval-augmented reflection, neurosymbolic plan) but keep the three-part structure.

### Why this matters for multi-agent engineering

Smallville is the proof of concept that multi-agent emergence is cheap when the components are right. The original ran on ChatGPT, and the code is public, so the pattern can be rebuilt on other models. Any production system that needs **emergent social behavior** uses this shape. Any system that needs **tight task execution** uses the supervisor / roles / primitives patterns from earlier in this phase.

## Build It

`code/main.py` implements the three components in stdlib Python with scripted agent policies (no real LLM). The demo reproduces the Valentine's-party emergence in miniature:

- `MemoryStream` — append-only log with recency/importance/relevance retrieval.
- `reflect(stream)` — scripted reflection over recent high-importance memories.
- `plan(agent_state)` — day-level and hour-level plans based on current beliefs.
- Scenario: 5 agents. Agent 1 starts with "throw party at 5pm." Over simulated ticks, the invitation spreads and agents converge.

Run:
```
python3 code/main.py
```
Expected output: tick-by-tick trace. By the final tick, at least 3 of the 5 agents show the party in their plan, and they converge at the party location. The single seed produced the coordinated arrival without any orchestrator.

## Use It

`outputs/skill-simulation-designer.md` designs a generative-agent simulation: number of agents, memory schema, reflection cadence, plan horizon, and evaluation metric.

## Ship It

Rules for production simulations:

- **Memory is the database.** Pick a real store (vector DB, Postgres) at scale. In-memory stdlib is for prototypes.
- **Log the retrieval trace.** For every action, log the top-k memories that drove it. This is your debug ability.
- **Budget per-agent tokens.** Each agent's retrieve + reflect + plan per tick is $O(k)$ LLM calls. N agents × T ticks × calls-per-tick can dwarf your budget.
- **Compact memory periodically.** Summarize-and-prune low-importance entries. Retention policy is a design decision, not a detail.
- **Detect spatial / social norm violations** explicitly. The architecture does not learn them.

Source: [AI Engineering from Scratch, phase 16, 17-generative-agents-simulation](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/16-multi-agent-and-swarms/17-generative-agents-simulation), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: How does the memory stream decide which memories enter the prompt?
A: Each entry is scored by recency (exponential decay by age), importance (self-rated 1-10 at write time) and relevance (cosine similarity to the current query). The weighted sum ranks entries and the top-k go in; it ranks rather than hard-filtering, which would lose context.
Q: What happens to agent behavior if you remove reflection or planning?
A: Without reflection the agent cannot form higher-order beliefs and its interactions stay shallow. Without planning its behavior becomes reactive noise and goals dissipate; human-rated believability drops for each ablation.
Q: Why does the Valentine's Day party count as emergence?
A: Only Isabella was seeded with the goal. The party arose from bilateral invitations becoming observations, reflections and plans in other agents' streams, with no central orchestrator coordinating arrival.
Q: How do you mitigate embellishment, where agents add details that are not in their memories?
A: Make reflections cite the memory records they are built on, store pointers to those records, and verify them at retrieval time, so every belief can be traced back to real memories.
Q: Why does running a Smallville-style simulation at scale need a token budget and memory compaction?
A: Each agent's retrieve, reflect and plan step per tick costs O(k) LLM calls, so N agents x T ticks can dwarf the budget. Retrieval also gets harder as memory grows on deep runs, so periodically summarize and prune low-importance entries.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Confirm 3+ agents converge at the party. Increase agents to 10 — does the emergence still happen?
2. Remove the reflection step. What does behavior look like? Map to the ablation finding in Park 2023.
3. Introduce a competing seeded goal ("Klaus wants to give a research talk at 5pm"). Do agents split, or does one goal dominate? What determines it?
4. Add spatial constraints: Hobbs Cafe holds at most 4 agents. Does the simulation handle overflow gracefully, or does it hit the "single-person bathroom" failure pattern?
5. Read Park et al. (arXiv:2304.03442) Section 7 (end-to-end evaluation of emergent behavior). Identify one behavior not reproducible in your miniature. What component of the architecture would you need to enhance?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Memory stream | "The agent's diary" | Append-only log of observations, actions, reflections, plans. |
| Recency | "How new is the memory" | Exponential-decay score by age. |
| Importance | "How much does the agent care" | Self-rated 1-10 at write time. Cached. |
| Relevance | "How related to the current query" | Cosine similarity (embedding-based). |
| Reflection | "Higher-order belief" | Synthesis generated from recent memories, re-ingested as a new memory. |
| Plan | "Day/hour/action decomposition" | Top-down plan tree. Revisable when observations contradict. |
| Smallville | "Park 2023's sandbox" | 25-agent simulation that produced the Valentine's Day emergence. |
| Believability | "The quality metric" | Human-rater score for whether behavior seems like a plausible agent. |

## Further Reading

- [Park et al. — Generative Agents: Interactive Simulacra of Human Behavior](https://arxiv.org/abs/2304.03442) — the reference architecture
- [UIST '23 paper page](https://dl.acm.org/doi/10.1145/3586183.3606763) — publication venue
- [Smallville code release](https://github.com/joonspk-research/generative_agents) — reference Python implementation
- [Hayes-Roth 1985 — A Blackboard Architecture for Control](https://www.sciencedirect.com/science/article/abs/pii/0004370285900639) — prior art for structured-memory agents
