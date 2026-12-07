---
id: scratch-16-06-hierarchical-architecture
chapter: ai-multi-agent-and-swarms
title: Hierarchical Architecture and Its Failure Mode
minutes: 0
---
> Hierarchical is supervisor nested. Manager agents over sub-managers over workers. CrewAI `Process.hierarchical` is the textbook version: a manager (`manager_llm` or a custom `manager_agent`) delegates tasks and validates outputs. The LangGraph library equivalent is a `create_supervisor` whose agents are themselves compiled `create_supervisor` teams. It is the natural pattern when the task is a real org chart. It is also the pattern most likely to collapse into managerial looping — manager agents assign work poorly, misinterpret sub-outputs, or fail to reach consensus. Sequential often beats it.

**Prerequisites:** [Supervisor / Orchestrator-Worker Pattern](#/study/ai/scratch-16-05-supervisor-orchestrator-pattern)

## Problem

Once the supervisor pattern clicks, the natural next step is "what if the workers are themselves supervisors?" Teams have sub-teams; companies have departments of departments. Hierarchical architectures mirror that.

The issue: LLM managers are not the same as human managers. A human manager has stable priors about what their reports know. An LLM manager re-reasons the org every turn from whatever is in its context. Tiny drift in that context, and the whole tree misallocates work.

## Concept

### The shape
```
                 Manager
                 ┌─────┐
                 └──┬──┘
           ┌────────┴────────┐
           ▼                 ▼
       Sub-Mgr A         Sub-Mgr B
       ┌─────┐           ┌─────┐
       └──┬──┘           └──┬──┘
         ┌┴──┬──┐          ┌┴──┐
         ▼   ▼  ▼          ▼   ▼
       W1  W2  W3         W4  W5
```
Every internal node plans, delegates, and synthesizes. Only leaves do work.

### Where it shines

- **Clear org mapping.** If the real task is departmental ("legal review the doc, finance review the doc, engineering review the doc, then summarize for exec"), the hierarchy is explicit.
- **Local summarization.** Each sub-manager synthesizes its team's output before the top manager sees it. Top manager sees three sub-manager summaries, not fifteen worker outputs.

### Where it breaks

Three failure modes recur:

1. **Task assignment error.** The manager reads the goal, hallucinates a decomposition, and delegates to the wrong sub-manager. Because the sub-manager obediently works on what it was given, the error only surfaces at the top synthesis — one level removed from where a human could have caught it.
2. **Output misinterpretation.** Sub-manager returns "unable to verify claim X." Top manager summarizes as "claim X not confirmed." Meaning drifts at every level.
3. **Consensus loops.** Two sub-managers disagree; top manager asks them to reconcile; they re-delegate down; workers re-run; sub-managers return slightly different answers; loop. CrewAI bounds this with iteration limits (each agent's `max_iter`, default 20), but the limit itself is now a hyperparameter.

### The deciding question

Sequential (linear pipeline) vs hierarchical: does your task actually have independent sub-teams, or is it one linear flow pretending to be a tree? If the latter, use sequential. If the former, use hierarchical but budget explicit reconciliation rules.

### Role-framework implementation

CrewAI's `Process.hierarchical` wires a manager (set `manager_llm` or `manager_agent`; one is required) over specialist agents. The manager:

- receives the top-level task,
- assigns subtasks to agents,
- evaluates their outputs,
- decides whether to accept, re-delegate, or iterate.

Documentation: https://docs.crewai.com/en/learn/hierarchical-process.

### Graph-framework implementation

LangGraph's `langgraph-supervisor` library nests supervisors: you compile an inner supervisor team and pass it as an agent to an outer `create_supervisor`. The outer supervisor treats the inner graph as an opaque node. This is cleaner than CrewAI for debugging (you can step through each graph separately) but harder to express dynamic reshaping of the tree. LangChain now recommends building supervisors directly with tool calling rather than with this library (as of December 2026, [langgraph-supervisor README](https://github.com/langchain-ai/langgraph-supervisor-py)).

Reference: https://reference.langchain.com/python/langgraph-supervisor.

## Build It

`code/main.py` runs a 3-level hierarchy:

- top manager: splits a task into "engineering" and "legal" branches,
- engineering sub-manager: splits into "frontend" and "backend" workers,
- legal sub-manager: one worker.

Demo contrasts happy path (everyone agrees) against a **perturbed path** where the top manager's decomposition mislabels "legal" as "finance" and watches the error cascade — the sub-manager obediently does finance work, the top synthesizer reports finance findings, the original legal question goes unanswered.

Run:
```
python3 code/main.py
```
Output shows both paths with a clear side-by-side of "what was asked" vs "what was delivered."

## Use It

`outputs/skill-hierarchy-fitness.md` evaluates whether a given task should use hierarchical, sequential, or flat supervisor. Inputs: task description, org structure, reconciliation budget. Output: pattern recommendation with the specific failure modes to guard against.

## Ship It

If you ship hierarchical:

- **Cap tree depth at 2.** Three levels already hides most errors from observability.
- **Explicit reconciliation budget.** Set max rounds before the top manager must commit. Usually 2.
- **Provenance on every synthesis.** Each node's summary must cite which leaf outputs produced it.
- **Alert on decomposition drift.** Log the manager's decomposition per step; diff against the user query. If the decomposition no longer covers the query, fire an alert.

Source: [AI Engineering from Scratch, phase 16, 06-hierarchical-architecture](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/16-multi-agent-and-swarms/06-hierarchical-architecture), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: Why does a decomposition error in a hierarchy surface so late?
A: The manager delegates to the wrong sub-manager, and the sub-manager obediently works on what it was given. The error only shows at the top synthesis, one level removed from where a human could have caught it.
Q: Why are LLM managers more fragile than human managers in a hierarchy?
A: A human manager has stable priors about what their reports know, while an LLM manager re-reasons the org every turn from whatever is in its context. Tiny context drift makes the whole tree misallocate work.
Q: How does a consensus loop form, and what is the cost of CrewAI's guard against it?
A: Two sub-managers disagree, the top manager asks them to reconcile, they re-delegate, workers re-run and return slightly different answers, and the cycle repeats. CrewAI caps it with iteration limits (`max_iter`), but that limit becomes another hyperparameter to tune.
Q: How do you decide between a sequential pipeline and a hierarchy?
A: Ask whether the task really has independent sub-teams or is one linear flow pretending to be a tree. If it is linear use sequential; if the sub-teams are real use hierarchical with explicit reconciliation rules.
Q: Why cap tree depth at 2, and what else should guard a shipped hierarchy?
A: Three levels already hide most errors from observability. Also set a reconciliation budget (usually 2 rounds), require provenance on every synthesis, and alert when the logged decomposition no longer covers the user query.
```

===DEEPER===
## Exercises

1. Run `code/main.py` and compare happy vs perturbed. How many levels of manager hand-off does it take before the top output fully diverges from the user's question?
2. Add a third level (top → sub → sub-sub → worker). Measure how often the perturbed path corrects itself vs fully diverges as depth grows.
3. Implement a "canary" worker at each sub-manager that is always asked the original user question unchanged. Use the canary answer to detect decomposition drift. How should the manager react when the canary disagrees with the synthesized answer?
4. Read CrewAI's `Process.hierarchical` docs. Identify one concrete guardrail CrewAI applies (step limit, manager_llm constraint) and describe what failure mode it targets.
5. Compare nested LangGraph supervisors to CrewAI hierarchical. Which makes reconciliation loops cheaper to detect?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Hierarchical | "Org chart pattern" | Supervisors over supervisors; only leaves do work. |
| Manager LLM | "The boss" | The LLM that decomposes, assigns, and validates at an internal node. |
| Decomposition drift | "The boss lost the plot" | Top manager's split no longer covers the original question. |
| Reconciliation loop | "Endless meetings" | Sub-managers disagree; top re-delegates; workers re-run; loop until budget exhausted. |
| Depth-2 ceiling | "Don't go deeper than 2 levels" | Empirical guardrail: 3+ levels collapses observability. |
| Canary question | "Ground truth at every level" | A worker that is always asked the original query unchanged, to detect drift. |
| Provenance chain | "Who said what" | Trace from each synthesis back to the leaf outputs that produced it. |

## Further Reading

- [CrewAI hierarchical process](https://docs.crewai.com/en/learn/hierarchical-process) — textbook hierarchical with a manager LLM
- [LangGraph supervisor reference](https://reference.langchain.com/python/langgraph-supervisor) — nested supervisors via `create_supervisor`
- [Anthropic engineering — Research system](https://www.anthropic.com/engineering/multi-agent-research-system) — a production system with a single lead over parallel subagents, and the coordination limits it reports
- [Cemri et al. — Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) — MAST taxonomy; its inter-agent misalignment category covers failures such as task derailment
