---
id: scratch-16-05-supervisor-orchestrator-pattern
chapter: ai-multi-agent-and-swarms
title: Supervisor / Orchestrator-Worker Pattern
minutes: 0
---
> One lead agent plans and delegates; specialized workers execute in parallel contexts and report back. This is the pattern behind Anthropic's Research system (Claude Opus 4 as lead, Sonnet 4 as subagents), measured at +90.2% over single-agent Opus 4 on internal research evals. Anthropic's engineering post reports that token usage alone explains 80% of the performance variance on BrowseComp — multi-agent wins largely because each subagent gets a fresh context window. This lesson builds the supervisor pattern from the primitives and covers the 2026 engineering lessons from production deployments.

**Prerequisites:** [The Multi-Agent Primitive Model](#/study/ai/scratch-16-04-primitive-model)

## Problem

Research is the prototypical task that single-agent systems fail. You ask "what changed in multi-agent systems between 2023 and 2026?" A single agent reads five papers sequentially, fills half its context with their text, and then has to reason about all of them together. It forgets the first paper by the time it reaches the fifth. It cannot parallelize.

The supervisor pattern fixes this: one lead agent plans the search, delegates each sub-question to a worker, and synthesizes. Each worker gets its own context window for a narrow question. The lead never sees the raw papers — only the worker summaries.

Anthropic's production Research system reports +90.2% on internal research evals vs a single Opus 4. The same post notes that 80% of the BrowseComp performance variance is explained by *token usage alone* (the number of tool calls and the model choice explain most of the rest). Separate context windows per subagent are the main mechanism.

## Concept

### The pattern
```
                 ┌──────────────┐
                 │   Lead       │  plans, decomposes,
                 │  (Opus 4)    │  synthesizes
                 └──┬────┬───┬──┘
                    │    │   │
            ┌───────┘    │   └───────┐
            ▼            ▼           ▼
      ┌─────────┐  ┌─────────┐  ┌─────────┐
      │ Worker1 │  │ Worker2 │  │ Worker3 │
      │(Sonnet) │  │(Sonnet) │  │(Sonnet) │
      └─────────┘  └─────────┘  └─────────┘
         fresh       fresh        fresh
         context     context      context
```
The lead never reads the raw materials. The workers never see each other's work until the lead synthesizes. Each arrow is a handoff with a narrow artifact.

### Why it wins

Three mechanisms:

1. **Fresh context per subagent.** A worker exploring "FIPA-ACL heritage" does not carry the 40k tokens the lead spent planning. It gets its own window for one question.
2. **Specialization via prompt.** The lead's prompt is "decompose and synthesize," not "research." Each worker's prompt is narrow: "find what changed in X." Focused prompts produce focused outputs.
3. **Parallelism.** Workers run concurrently. Wall-clock time is roughly `max(worker_times) + plan + synthesis`, not `sum(worker_times)`.

### Engineering lessons (Anthropic 2025)

The Anthropic post lists several production lessons that are still 2026-relevant:

- **Scale effort to query complexity.** Simple fact-finding: one agent, 3-10 tool calls. Direct comparisons: 2-4 subagents. Complex research: more than 10 subagents. The lead must estimate this, not the caller.
- **Start wide, then narrow.** Subagents start with short, broad queries, see what is available, then progressively narrow their focus.
- **Rainbow deployments.** Agents are long-running and stateful, so you cannot update every running agent at once. Anthropic uses rainbow deployments: traffic shifts gradually from old to new versions while both keep running.
- **Token usage dominates.** In Anthropic's data, single agents use about 4× the tokens of a chat interaction and multi-agent systems about 15×. Only run multi-agent when the task value justifies the cost.

### The graph-native turn

LangGraph originally shipped a `langgraph-supervisor` library with a high-level `create_supervisor` helper. LangChain now recommends implementing the supervisor pattern via tool-calling directly, because tool calls give more control over *what the supervisor sees* (context engineering). The library still works and is being kept compatible with LangChain 1.0 (as of December 2026, [langgraph-supervisor README](https://github.com/langchain-ai/langgraph-supervisor-py)).

### The failure modes

- **Lead hallucinates the plan.** If the lead generates sub-questions that do not decompose the real question, workers do precise research on the wrong target.
- **Workers over-explore.** Without explicit scope boundaries, workers drift beyond their assigned sub-question and pollute the synthesis step.
- **Synthesis conflicts.** Two workers return contradictory facts. The lead must either re-ask (add a round) or note the disagreement explicitly. Silent picking of one side is the worst failure: the user never knows disagreement happened.

### When supervisor is wrong

- **Sequential tasks.** If step 2 literally needs step 1's output, parallelism buys nothing. Use a pipeline (CrewAI Sequential, LangGraph linear graph).
- **Simple queries.** Single-agent handles them faster and cheaper. Use the lead's "scale effort" check before spawning workers.
- **Strict determinism.** Supervisor uses LLM-selected delegation. Static graphs are better when audit/replay matter more than adaptability.

## Build It

`code/main.py` implements a supervisor of three parallel workers using `threading`. The lead decomposes a query into sub-questions, workers run concurrently on each sub-question, and the lead synthesizes. No real LLMs — the workers are scripted to simulate fetch-and-summarize.

Key structure:

- `Lead.plan(query)` splits a query into 3 sub-questions.
- `Worker.run(sub_q)` returns a fake summary (could be any tool-using agent in production).
- `Lead.run(query)` kicks off workers in threads, joins, and synthesizes.

Run:
```
python3 code/main.py
```
Output shows the plan, the parallel worker traces with start/end timestamps, and the final synthesis. You can see the wall-clock wins: three 0.3-second workers run in ~0.35 seconds, not 0.9.

## Use It

`outputs/skill-supervisor-designer.md` takes a user query and produces a supervisor-pattern design: lead system prompt, worker roles, sub-question decomposition rules, and the synthesis template. Use this before building a new research-style agent system.

## Ship It

Checklist before deploying a supervisor pattern:

- **Model pairing.** Lead on a reasoning-tier model (Opus class). Workers on a faster, cheaper model (Sonnet class), mirroring Anthropic's Opus 4 lead with Sonnet 4 subagents.
- **Worker timeout.** Any worker that exceeds 2× median runtime gets killed; the lead either re-spawns with narrower scope or proceeds without it.
- **Token cap per worker.** Hard limit (say 10× the expected synthesis input) prevents a runaway worker from blowing the budget.
- **Observability.** Trace the lead's plan, each worker's tool calls, and the synthesis. This is the basis for any post-hoc debugging.
- **Rainbow rollout.** Stateful long-running agents need gradual version transition, not hot swap.

Source: [AI Engineering from Scratch, phase 16, 05-supervisor-orchestrator-pattern](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/16-multi-agent-and-swarms/05-supervisor-orchestrator-pattern), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: What is the main mechanism behind the supervisor pattern's +90.2% gain on research evals?
A: Fresh context per subagent: each worker gets its own window for one narrow question instead of carrying the lead's planning tokens. Anthropic reports that token usage alone explains 80% of BrowseComp performance variance.
Q: When is the supervisor pattern the wrong choice?
A: For sequential tasks where step 2 needs step 1's output, since parallelism buys nothing; for simple queries a single agent handles faster and cheaper; and when strict determinism for audit or replay matters more than adaptability.
Q: Two workers return contradictory facts. What should the lead do, and what is the worst outcome?
A: The lead should re-ask in another round or state the disagreement explicitly. Silently picking one side is the worst failure, because the user never learns there was a disagreement.
Q: Why can multi-agent research not be the default for every query?
A: Anthropic measured multi-agent systems at about 15x the tokens of a chat interaction (single agents about 4x). The lead should scale effort to complexity (one agent with 3-10 tool calls for simple queries, more than 10 subagents for complex ones) and only go multi-agent when the task value justifies the cost.
Q: Why does Anthropic use rainbow deployments instead of blue-green for these agents?
A: The agents are long-running and stateful, so a hot swap would break in-flight runs. Rainbow shifts traffic gradually from old to new versions while both keep running.
```

===DEEPER===
## Exercises

1. Run `code/main.py`, then modify the lead to spawn 5 workers instead of 3. Observe the wall-clock effect. At what worker count does spawn overhead exceed parallel savings in this demo?
2. Implement a worker timeout: kill any worker that runs longer than 0.5 seconds and have the lead synthesize the remaining results. What observability do you need to know a worker was cut?
3. Add a conflict-detection step to the lead's synthesis: if two workers return contradictory answers, the lead notes the disagreement rather than picking one. How do you detect contradiction without calling an LLM?
4. Read Anthropic's Research-system engineering post. List three practices that this toy demo would need to adopt to run in production.
5. Compare LangGraph's `create_supervisor` (legacy) vs the new tool-calling recommendation. Which gives you better control over what the supervisor sees? Why does Anthropic explicitly pass only sub-answers and not raw worker context into synthesis?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Supervisor | "Lead agent" | An orchestrator agent that plans, delegates, and synthesizes. Does not do the work itself. |
| Worker | "Subagent" | A focused agent invoked by the supervisor with narrow scope and its own context window. |
| Orchestrator-worker | "Supervisor pattern" | Same thing, different name. The 2026 literature uses both. |
| Fresh context | "Clean window" | A worker's context starts from its system prompt and assigned question, not the lead's history. |
| Rainbow deployment | "Gradual rollout" | Long-running stateful agents need versioned drain-and-replace, not blue-green. |
| Token dominance | "Context is the variable" | Token usage alone explains 80% of BrowseComp performance variance per Anthropic; tool calls and model choice are the other two factors. |
| Scale effort | "Match agent count to complexity" | Lead estimates query difficulty, spawns 1 vs 10+ workers accordingly. |
| Synthesis conflict | "Workers disagree" | Two workers return contradictory facts; the lead must surface disagreement, not silently pick one. |

## Further Reading

- [Anthropic engineering — How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) — the production reference for supervisor pattern
- [LangChain multi-agent: subagents](https://docs.langchain.com/oss/python/langchain/multi-agent/subagents) — the tool-calling supervisor form LangChain now recommends
- [LangGraph supervisor reference](https://reference.langchain.com/python/langgraph-supervisor) — the library helper, still maintained but no longer the recommended default
- [OpenAI cookbook — Orchestrating Agents: Routines and Handoffs](https://developers.openai.com/cookbook/examples/orchestrating_agents) — handoff-based supervisor variant
