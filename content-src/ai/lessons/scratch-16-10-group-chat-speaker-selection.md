---
id: scratch-16-10-group-chat-speaker-selection
chapter: ai-multi-agent-and-swarms
title: Group Chat and Speaker Selection
minutes: 0
---
> Shared-conversation orchestration puts N agents in one conversation; a selector function (LLM, round-robin, or custom) picks who speaks next. This is the archetype of emergent multi-agent conversation — agents do not know their role in a static graph, they just react to the shared pool. AutoGen GroupChat and AG2 GroupChat are the reference implementations: AutoGen v0.2's GroupChat semantics were preserved in the AG2 fork (now packaged as AG2 Classic); AutoGen v0.4 rewrote AutoGen as an event-driven actor model. Microsoft named Microsoft Agent Framework, the successor to both AutoGen and Semantic Kernel, in October 2025; it reached release candidate in February 2026 and 1.0 in April 2026, and AutoGen moved to maintenance mode and has since been archived (as of December 2026, [AutoGen README](https://github.com/microsoft/autogen)). The GroupChat primitive survives in AG2 Classic and in Microsoft Agent Framework's group-chat orchestration — learn it once, use it everywhere.

**Prerequisites:** [The Multi-Agent Primitive Model](#/study/ai/scratch-16-04-primitive-model)

## Problem

Static graphs (LangGraph) are great when the workflow is known. Real conversations are not static: sometimes the coder asks the reviewer, sometimes the researcher, sometimes the writer. Hardcoding every possible handoff produces an edge explosion. You want *agents reacting to a shared pool*, with some function deciding who talks next.

That is exactly what AutoGen GroupChat does.

## Concept

### The shape
```
              ┌─── shared pool ────┐
              │   m1  m2  m3  ...  │
              └─────────┬──────────┘
                        │ (everyone reads all)
      ┌───────┬─────────┼─────────┬───────┐
      ▼       ▼         ▼         ▼       ▼
    Agent A  Agent B  Agent C  Agent D  Selector
                                           │
                                           ▼
                                  "next speaker = C"
```
Every agent sees every message. A selector function is invoked at each turn to pick who speaks next.

### The three selector flavors

**Round-robin.** Fixed cycle. Deterministic. Scales linearly in N but ignores context — a coder gets the turn even when the topic is legal review.

**LLM-selected.** A call to an LLM that reads the recent pool and returns the best next speaker. Context-aware but slow: every turn adds an LLM call. This is the default in AutoGen v0.2 / AG2 Classic (`speaker_selection_method="auto"`).

**Custom.** A Python function with whatever logic you want. Typical: LLM-selected with fallback rules (e.g., "always give the verifier the turn after the coder").

### The ConversableAgent API

This is the AutoGen v0.2 / AG2 Classic API (`pip install ag2-classic`, `from autogen import ConversableAgent, GroupChat, GroupChatManager`). AG2 v1.0 (July 2026) moved to a new `Agent` class and replaced GroupChat with a "Network" of hubs and channels (as of December 2026, [AG2 README](https://github.com/ag2ai/ag2)).
```
agent = ConversableAgent(
    name="coder",
    system_message="You write Python.",
    llm_config={...},
)
chat = GroupChat(agents=[coder, reviewer, tester], messages=[])
manager = GroupChatManager(groupchat=chat, llm_config={...})
```
`GroupChatManager` holds the selector. When an agent completes a turn, the manager calls the selector, which returns the next agent. Loop continues until a termination condition.

### Termination

Three common patterns:

- **Max rounds.** Hard cap on total turns.
- **"TERMINATE" token.** Agents can emit a sentinel message; the manager stops when one appears.
- **Goal-reached check.** A lightweight verifier runs each turn and stops the chat when done.

### Lineage: forks and mergers

In January 2025 Microsoft released AutoGen v0.4, a rewrite around an event-driven actor model. AG2 (created in November 2024, "formerly AutoGen") continued AutoGen v0.2's GroupChat semantics, preserving the API that early adopters had integrated.

In October 2025 Microsoft announced **Microsoft Agent Framework** as the successor to both AutoGen and Semantic Kernel. It reached release candidate in February 2026 and 1.0 in April 2026; AutoGen moved to maintenance mode and its repository has since been archived (as of December 2026). The GroupChat concept survives in both tracks (Agent Framework has a group-chat orchestration with round-robin and selector managers); the implementation details differ. For v0.2-compatible code, use AG2 Classic (`ag2-classic`), since AG2 v1.0 replaced GroupChat with its Network model.

### When GroupChat fits

- **Emergent conversations.** You do not want to pre-wire every possible next-speaker.
- **Role-mixing tasks.** Coder asks researcher, researcher asks archivist, archivist asks coder back. Flow is not a DAG.
- **Exploratory problem-solving.** Think "brainstorm meeting," not "assembly line."

### When it fails

- **Strict determinism.** The LLM selector can be inconsistent. Same prompt, different runs, different next speakers.
- **Sycophancy cascades.** Agents defer to whoever spoke most confidently. Counter-prompt explicitly.
- **Context bloat.** Every agent reads every message; after 10 turns the context is huge. Use projections ([Voting, Self-Consistency, and Debate Topology](#/study/ai/scratch-16-15-voting-debate-topology)) to scope views.
- **Hot speakers.** One agent dominates the conversation because the selector favors its specialties. Introduce speaker balance as a selector feature.

### Group chat vs supervisor

Same primitives, different defaults:

- Supervisor: one agent plans and others execute. Selector is "ask the planner what to do."
- Group chat: all agents are peers; selector is a function over the shared pool.

Both use the four primitives from [The Multi-Agent Primitive Model](#/study/ai/scratch-16-04-primitive-model). Group chat defaults to LLM-selected orchestration and full-pool shared state.

## Build It

`code/main.py` implements a GroupChat from scratch in stdlib. Three agents (coder, reviewer, manager), round-robin and LLM-selected variants, and a termination on a `TERMINATE` token.

The demo prints the conversation transcript plus the selector's decision trace for both variants.

Run:
```
python3 code/main.py
```

## Use It

`outputs/skill-groupchat-selector.md` configures a GroupChat selector for a given task — round-robin vs LLM-selected vs custom, and what selector inputs (recent messages, agent specialties, turn counts) to use.

## Ship It

Checklist:

- **Max rounds cap.** Always. 10-20 for typical tasks.
- **Speaker-balance metric.** Track turns per agent; alert when imbalance exceeds a threshold.
- **Termination token.** `TERMINATE` or a dedicated verifier agent.
- **Projection or scoped memory.** After ~10 messages, consider giving each agent only a scoped view to prevent context bloat.
- **Selector logging.** For LLM-selected variants, log both the selector's input and its choice. Otherwise debugging is impossible.

Source: [AI Engineering from Scratch, phase 16, 10-group-chat-speaker-selection](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/16-multi-agent-and-swarms/10-group-chat-speaker-selection), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: Why use a GroupChat instead of a static graph for some workflows?
A: When who speaks next depends on the conversation (the coder sometimes asks the reviewer, sometimes the researcher), hardcoding every handoff causes an edge explosion. GroupChat lets agents react to a shared pool while a selector picks the next speaker.
Q: How do round-robin and LLM-selected speaker selection trade off?
A: Round-robin is deterministic but ignores context, so the coder gets a turn even during legal review. LLM selection is context-aware but adds an LLM call every turn and can pick different speakers across runs with the same prompt.
Q: After 10 or more turns a GroupChat gets slow and expensive. Why, and what is the fix?
A: Every agent reads every message, so context grows with each turn. Give agents a projection, a role-scoped view of the pool, once the chat passes about 10 messages.
Q: What stops a GroupChat from running forever, and what should you always include?
A: A max-rounds cap, a TERMINATE sentinel the manager watches for, or a goal-reached verifier run each turn. Always set the max-rounds cap, typically 10-20 for normal tasks.
Q: How is a GroupChat different from a supervisor, given both use the same primitives?
A: A supervisor has one agent that plans while others execute, so selection means asking the planner. In a group chat all agents are peers and the selector is a function over the shared pool, defaulting to LLM selection with full-pool state.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Compare the conversation under round-robin vs LLM-selected. Which agent dominates under each?
2. Add a "max-speaks-per-agent" rule in the selector. How does it affect the transcript?
3. Implement a goal-reached termination: stop when the reviewer returns "approved." How often does it trigger before the round cap?
4. Read the AutoGen stable docs on GroupChat (https://microsoft.github.io/autogen/stable/user-guide/core-user-guide/design-patterns/group-chat.html). Identify the default selector used by `GroupChatManager`.
5. Read AG2 Classic (https://github.com/ag2ai/ag2-classic) and compare its v0.2-style GroupChat to the AutoGen v0.4 event-driven version. What concrete property (throughput, fault-tolerance, composability) does v0.4 add?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| GroupChat | "Agents in one chat room" | Shared message pool + selector function. AutoGen / AG2 primitive. |
| Speaker selection | "Who talks next" | The function that picks the next agent. Round-robin, LLM-selected, or custom. |
| GroupChatManager | "The meeting host" | AutoGen component that owns the selector and loops over turns. |
| ConversableAgent | "The base agent" | AutoGen base class; an agent that can send and receive messages. |
| Termination token | "The 'stop' word" | Sentinel string (usually `TERMINATE`) that ends the chat. |
| Hot speaker | "One agent dominates" | Failure mode where the selector keeps picking the same agent. |
| Context bloat | "Pool grows unbounded" | Each agent reads every prior message; context grows with turns. |
| Projection | "Scoped view" | Role-specific view into the shared pool to prevent context bloat. |

## Further Reading

- [AutoGen group chat docs](https://microsoft.github.io/autogen/stable/user-guide/core-user-guide/design-patterns/group-chat.html) — the reference implementation (AutoGen is archived as of December 2026)
- [AG2 Classic repo](https://github.com/ag2ai/ag2-classic) — community AutoGen v0.2 continuation with `ConversableAgent` and `GroupChat`
- [Microsoft Agent Framework docs](https://learn.microsoft.com/en-us/agent-framework/) — the successor to AutoGen and Semantic Kernel, RC February 2026 and 1.0 April 2026
- [AutoGen v0.4 release notes](https://microsoft.github.io/autogen/stable/) — event-driven actor model rewrite details
