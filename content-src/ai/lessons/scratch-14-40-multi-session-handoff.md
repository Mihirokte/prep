---
id: scratch-14-40-multi-session-handoff
chapter: ai-agent-engineering
title: Multi-Session Handoff
minutes: 0
---
> The session is going to end. The work is not. The handoff packet is the artifact that turns "the agent worked for an hour" into "the next session is productive in the first minute." Build it on purpose, not as an afterthought.

**Prerequisites:** [Repo Memory and Durable State](#/study/ai/scratch-14-34-repo-memory-and-state), [Verification Gates](#/study/ai/scratch-14-38-verification-gates), [Reviewer Agent: Separate Builder from Marker](#/study/ai/scratch-14-39-reviewer-agent)

## Learning Objectives

- Identify the seven fields every handoff packet needs.
- Generate a handoff from the workbench artifacts without hand-writing prose.
- Trim large feedback logs into a handoff-sized summary.
- Make the next session's first action deterministic.

## The Problem

The session ends. The agent says "great, we made progress." The next session opens. The next agent asks "where did we leave off?" The first agent's answer is gone. The next agent rediscovers, re-runs the same commands, re-asks the human the same questions, and burns thirty minutes recovering the last thirty seconds of the previous session.

The cost of a bad handoff is paid every session for the life of the task. The fix is a packet generated automatically at session end: what changed, why, what was tried, what failed, what is left, what to do first next time.

## The Concept

1. **Inputs.** `agent_state.json`, `verification_report.json`, `review_report.json` and `feedback_record.jsonl` all feed the generator.
2. **generate_handoff.py.** Produces `handoff.md` + `handoff.json`.
3. **handoff.md + handoff.json.** Passed to the next session.
4. **Next Session.**

### Seven fields every handoff carries

| Field | Question it answers |
|-------|---------------------|
| `summary` | One paragraph of what was done |
| `changed_files` | The diff at a glance |
| `commands_run` | What was actually executed |
| `failed_attempts` | What was tried and why it did not work |
| `open_risks` | What could bite next session, with severity |
| `next_action` | The first concrete step next session takes |
| `verdict_pointer` | Path to the verification + review reports |

The `next_action` field is the load-bearing one. A handoff with everything except `next_action` is a status report, not a handoff.

### Handoffs are generated, not written

A hand-written handoff is a handoff that gets skipped on a hard day. The generator reads the workbench artifacts and emits the packet. The agent's job is to leave the workbench in a state the generator can summarize, not to write the summary.

### Two forms: human-readable and machine-readable

`handoff.md` is what the human reads. `handoff.json` is what the next agent loads. Both come from the same source artifacts. If they diverge, the JSON wins.

### Feedback log trimming

The full `feedback_record.jsonl` may be hundreds of entries. The handoff carries only the last K plus every entry with a non-zero exit. The next session loads the full log if it needs to, but the packet stays small.

### Leave a clean state

A handoff describes the work. A clean state makes the work resumable. They are not the same thing. A perfect `handoff.md` is worthless if the next session opens to a half-applied diff, a temp file the agent forgot, a stray branch, and tests that error before they even run. The next agent then spends its first ten minutes cleaning up after the last one instead of building, and the cost compounds every session for the life of the task.

So the session does not end when the feature works. It ends when the workbench is in a state the generator can summarize and the next session can trust. Cleanup is its own phase, run before the handoff, and it is a check, not a habit, because a habit is the thing that gets skipped on a hard day.

| Check | Clean means | Dirty blocks because |
|-------|-------------|----------------------|
| Working tree | Every change committed or explicitly stashed with a note | A half-applied diff looks like intentional work to the next agent |
| Temp artifacts | No `*.tmp`, scratch dirs, debug prints, or commented-out blocks left behind | Stray files pollute the diff and the next agent's mental model |
| Tests | Green, or red with the failure named in `open_risks` | A silent red test is a trap the next session steps in |
| Feature board | `feature_list.json` status reflects reality ([Scope Contracts and Task Boundaries](#/study/ai/scratch-14-36-scope-contracts)) | A stale board sends the next session to work that is already done |
| Branch | On the expected branch, no detached HEAD, no orphan branches | Wrong branch means the next session's first commit lands in the wrong place |

The cleanup phase emits a `clean_state.json` of blocking issues; an empty list is the precondition the handoff generator asserts before it writes a packet. A handoff built on a dirty tree is not a handoff, it is a forwarded mess. The two artifacts pair: cleanup proves the workbench is safe to leave, the handoff proves the next session knows where to start.

## Build It

`code/main.py` implements:

- A loader that gathers state, verdict, review, and feedback into a single `WorkbenchSnapshot`.
- A `generate_handoff(snapshot) -> (markdown, payload)` function.
- A filter that picks the last K feedback entries plus all non-zero exits.
- A demo run that writes `handoff.md` and `handoff.json` next to the script.

Run it:
```
python3 code/main.py
```
Output: a printed handoff body, plus both files on disk.

## Production patterns in the wild

Codex CLI, Claude Code, and OpenCode each ship a different compaction story; the structured handoff packet sits on top of all three.

**Compaction strategies vary; the packet schema does not.** For OpenAI models, Codex CLI calls the Responses API compact endpoint (`POST /v1/responses/compact`), which returns an encrypted, opaque compaction item ([OpenAI compaction guide](https://developers.openai.com/api/docs/guides/compaction)); the local fallback prompts the model for a "handoff summary" and puts it back into history as a prefixed user message ([Codex source](https://github.com/openai/codex/blob/main/codex-rs/prompts/templates/compact/prompt.md)). Claude Code compacts automatically as the context approaches a model-dependent auto-compact window, then re-reads recently edited files and re-injects skills ([Claude Code docs](https://code.claude.com/docs/en/context-window)). OpenCode keeps a configurable buffer of the window free, preserves recent context and writes a local summary by default, with opt-in native provider compaction ([OpenCode config](https://opencode.ai/docs/config/)). All as of December 2026. Three different mechanisms, same need: serialize what survives compression into a portable artifact. The packet is that artifact.

**Fresh-session handoff is not compaction.** Compaction extends a session; handoff closes one cleanly and starts the next. The Hermes Issue #20372 framing (May 2026) is right: when in-place compression starts degrading, the agent should write a compact handoff, end the session, and resume in fresh context. The packet is what makes that transition cheap. The mistake is to keep compressing until quality collapses; the fix is to budget for an early, clean handoff.

**One active handoff per branch and topic.** Multi-agent coordination breaks down on stale handoffs more than on bad model output. Always include `branch`, `last_known_good_commit`, and a `status` of `active | superseded | archived`. Stale handoffs are archived; only the active one drives the next session. This is the difference between handoff-as-notes and handoff-as-state.

**Wrap up before 50-75% context, not at the wall.** JD Hodges' hand-written pattern (CLAUDE.md + HANDOVER.md) recommends wrapping up the session before 50-75% of the context budget when possible, rather than waiting for auto-compaction. The packet generator runs cleanly before compression artifacts pollute the source state. Cheap to write while context is intact; expensive when the model is already losing its place.

## Use It

Production patterns:

- **Session-end hook.** The runtime fires the generator when the user closes the chat. The packet goes into `outputs/handoff/<session_id>/`.
- **PR template.** The generator's markdown is also a PR body. Reviewers read it without opening five other files.
- **Cross-agent handoff.** Build with one product (Claude Code), continue with another (Codex). The packet is the lingua franca.

The packet is small, regular, and cheap to produce. The cost saving compounds with every session.

## Ship It

`outputs/skill-handoff-generator.md` produces a generator tuned to a project's artifact paths, an end-of-session hook that runs it, and a `handoff.json` schema the next agent reads on startup.

Source: [AI Engineering from Scratch, phase 14, 40-multi-session-handoff](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/40-multi-session-handoff), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Which field is the load-bearing one in a handoff packet?
A: next_action (without it, the document is a status report, not a handoff). A handoff with everything except next_action is a status report; the next concrete step is what makes the next session productive.
Q: Why are handoffs generated, not written?
A: Hand-written handoffs get skipped on a hard day; the generator reads workbench artifacts and emits the packet, so the agent just leaves the workbench in a state the generator can summarize. Automation closes the gap between intention and consistency.
Q: Which two forms does the packet ship in?
A: handoff.md (human-readable) and handoff.json (machine-readable, both from the same source artifacts; JSON wins on divergence). Markdown for humans, JSON for the next agent; both come from the same generator.
Q: How does the lesson distinguish compaction from handoff?
A: Compaction extends a session; handoff closes one cleanly and starts the next in fresh context. The packet is what makes that transition cheap. Hermes Issue 20372 framing: write a compact handoff before in-place compression degrades quality, then resume in a fresh session.
Q: What does the lesson recommend about when to wrap up a session?
A: Before 50-75% context budget, while context is intact; cheap to write before compression artifacts pollute state. Wrapping up early keeps the generator's inputs clean.
Q: What does the lesson recommend trimming the feedback log to in the packet?
A: Last K entries plus every entry with a non-zero exit, so the packet stays small while the failure history survives. Asymmetric trim: failures must survive; trivia at the tail is cheap to keep.
Q: What metadata makes coordination across multi-agent sessions work?
A: branch, last_known_good_commit, and status (active | superseded | archived); only one active handoff per branch and topic. Stale handoffs are the dominant multi-agent failure; status + branch + LKG keep the active set small.
```

===DEEPER===
## Exercises

1. Add an `assumptions_to_validate` field that surfaces every assumption the builder logged but the reviewer did not score above 1.
2. Trim the feedback summary differently for failing runs versus passing ones. Defend the asymmetry.
3. Include a "questions for the human" list. What is the threshold for a question to make it into the packet versus into a chat message?
4. Make the generator idempotent: running it twice produces the same packet. What needs to be stable for that to hold?
5. Add a "next session prereqs" section listing exactly the artifacts the next session must load before acting.

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Handoff packet | "Session summary" | Generated artifact carrying the seven fields, both markdown and JSON |
| Next action | "What to do first" | The one concrete step that starts the next session |
| Feedback trim | "Log summary" | Last K records plus every non-zero exit |
| Status report | "What we did" | A document missing `next_action`; useful, but not a handoff |
| Verdict pointer | "Receipt" | Path to the verification + review reports for traceability |

## Further Reading

- [Anthropic, Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- [OpenAI Agents SDK handoffs](https://openai.github.io/openai-agents-python/handoffs/)
- [Codex Blog, Codex CLI Context Compaction: Architecture, Configuration, Managing Long Sessions](https://codex.danielvaughan.com/2026/03/31/codex-cli-context-compaction-architecture/) — POST /v1/responses/compact and local fallback
- [Justin3go, Shedding Heavy Memories: Context Compaction in Codex, Claude Code, OpenCode](https://justin3go.com/en/posts/2026/04/09-context-compaction-in-codex-claude-code-and-opencode) — three-vendor compaction comparison
- [JD Hodges, Claude Handoff Prompt: How to Keep Context Across Sessions (2026)](https://www.jdhodges.com/blog/ai-session-handoffs-keep-context-across-conversations/) — CLAUDE.md + HANDOVER.md, 50-75% context budget
- [Mervin Praison, Managing Handoffs in Multi-Agent Coding Sessions: Fresh Context Without Losing Continuity](https://mer.vin/2026/04/managing-handoffs-in-multi-agent-coding-sessions-fresh-context-without-losing-continuity/) — distributed-systems framing
- [Hermes Issue #20372 — automatic fresh-session handoff when compression becomes risky](https://github.com/NousResearch/hermes-agent/issues/20372)
- [Hermes Issue #499 — Context Compaction Quality Overhaul](https://github.com/NousResearch/hermes-agent/issues/499) — handoff-oriented prompts in Codex CLI
- [Microsoft Agent Framework, Compaction](https://learn.microsoft.com/en-us/agent-framework/agents/conversations/compaction)
- [OpenCode, Context Management and Compaction](https://deepwiki.com/sst/opencode/2.4-context-management-and-compaction)
- [LangChain, Context Engineering for Agents](https://www.langchain.com/blog/context-engineering-for-agents)
- [Repo Memory and Durable State](#/study/ai/scratch-14-34-repo-memory-and-state) — the state file the generator reads
- [Verification Gates](#/study/ai/scratch-14-38-verification-gates) — the verification verdict the packet points at
- [Reviewer Agent: Separate Builder from Marker](#/study/ai/scratch-14-39-reviewer-agent) — the reviewer report bundled into the packet
