---
id: scratch-14-03-reflexion-verbal-rl
chapter: ai-agent-engineering
title: Reflexion: Verbal Reinforcement Learning
minutes: 0
---
> Gradient-based RL needs thousands of trials and a GPU cluster to fix a failure mode. Reflexion (Shinn et al., NeurIPS 2023) does it in natural language: after each failed trial, the agent writes a reflection, stores it in episodic memory, and conditions the next trial on that memory. This is the pattern behind Letta's sleep-time compute, Claude Code's CLAUDE.md learnings, and pro-workflow's learn-rule.

**Prerequisites:** [The agent loop and its interface](#/study/ai/ai-agent-loop), [ReWOO and Plan-and-Execute: Decoupled Planning](#/study/ai/scratch-14-02-rewoo-plan-and-execute)

## Learning Objectives

- Name the three components of Reflexion (Actor, Evaluator, Self-Reflector) and the role of episodic memory.
- Implement a stdlib Reflexion loop with binary evaluator, reflection buffer, and fresh re-attempts.
- Choose between scalar, heuristic, and self-evaluated feedback sources for a given task.
- Explain why verbal reinforcement catches errors that gradient-based RL would need thousands of trials to fix.

## The Problem

An agent fails a task. In standard RL you would run thousands more trials, compute gradients, update weights. Expensive, slow, and most production agents do not have a training budget for every failure.

Reflexion (Shinn et al., arXiv:2303.11366) asks a different question: what if the agent just thought about why it failed and tried again with that thought in its prompt? No weight updates. No gradient. Just natural language stored between trials.

The result: on ALFWorld, ReAct + Reflexion completes 130 of 134 tasks, an absolute gain of 22% over the ReAct baseline. On HotpotQA it improves over ReAct by about 20%. On HumanEval (Python) it reaches 91% pass@1, a new state of the art at the time (GPT-4 alone scored 80%); on MBPP Python it trails the GPT-4 baseline (77.1% vs 80.1%). All without a single gradient step.

## The Concept

### The three components
```
Actor         : generates a trajectory (ReAct-style loop)
Evaluator     : scores the trajectory — binary, heuristic, or self-eval
Self-Reflector: writes a natural-language reflection on the failure
```
Plus one data structure:
```
Episodic memory: list of prior reflections, prepended to the next trial's prompt
```
One trial runs the Actor. Evaluator scores it. If the score is low, Self-Reflector produces a reflection ("I picked the wrong tool because I misread the question as asking about X when it was asking about Y"). The reflection goes into episodic memory. Next trial starts fresh but sees the reflection.

### Three evaluator types

1. **Scalar** — an external binary signal. ALFWorld succeeds or fails. HumanEval tests pass or fail. Simplest, highest-signal.
2. **Heuristic** — predefined failure signatures. The paper's ALFWorld heuristic: if the agent repeats the same action and gets the same response for more than 3 cycles, or takes more than 30 actions, trigger a reflection.
3. **Self-evaluated** — the LLM scores its own trajectory. Needed when no ground truth is available. Weaker signal; pairs well with tool-grounded verification ([Self-Refine and CRITIC: Iterative Output Improvement](#/study/ai/scratch-14-05-self-refine-and-critic) — CRITIC).

The 2026 default is a mix: scalar when available, self-eval when not, heuristics as safety rails.

### Why this generalizes

Reflexion is not a new algorithm so much as a named pattern. Almost every production "self-healing" agent runs some variant:

- Letta's sleep-time compute ([Memory Blocks and Sleep-Time Compute](#/study/ai/scratch-14-08-memory-blocks-sleep-time-compute)): a separate agent reflects on past conversations and writes to memory blocks.
- Claude Code's `CLAUDE.md` / "save memory" pattern: reflections captured as learnings, prepended to future sessions.
- pro-workflow's `/learn-rule` command: corrections captured as explicit rules.
- LangGraph's reflection nodes: a node that scores output and routes to refine if needed.

All derive from the same insight: natural language is a rich-enough medium to carry "what I learned from failure" between runs.

### When it works and when it does not

Reflexion works when:

- There is a clear failure signal (test failure, tool error, wrong answer).
- The task class is reproducible (the same type of question can be asked again).
- The reflection has room to improve on the trajectory (enough action budget).

Reflexion does not help when:

- The agent already succeeds on the first try.
- The failure is external (network down, tool broken) — reflection on "the network was down" does not help future runs.
- The reflection turns into superstition — storing a narrative about a one-off flaky run.

2026 pitfall: memory rot. Reflections accumulate; some are obsolete or wrong; re-runs get slower as the episodic buffer grows. Mitigation: periodic compaction ([Tool calling](#/study/ai/ai-tool-calling)), TTL on reflections, or a separate sleep-time cleanup agent (Letta).

## Build It

`code/main.py` implements Reflexion on a toy puzzle: produce a 3-element list that sums to a target. The Actor emits candidate lists; the Evaluator checks the sum; the Self-Reflector writes a line about what went wrong. The reflection goes into episodic memory for the next trial.

Components:

- `Actor` — a scripted policy that improves when it sees reflections.
- `Evaluator.binary()` — pass/fail on the target sum.
- `SelfReflector` — generates a one-line diagnosis of the failure.
- `EpisodicMemory` — a bounded list with TTL semantics.

Run it:
```
python3 code/main.py
```
The trace shows three trials. Trial 1 fails, a reflection is stored, trial 2 sees the reflection and improves but still fails, trial 3 succeeds. Compare with a baseline run (no reflection) — it stays stuck at trial 1's answer.

## Use It

LangGraph ships reflection as a node pattern. Claude Code's `/memory` command and pro-workflow's `/learn-rule` externalize the episodic buffer as a markdown file. Letta's sleep-time compute runs the Self-Reflector on downtime so the primary agent stays latency-bound. OpenAI Agents SDK does not ship Reflexion directly; you build it with a custom Guardrail that rejects trajectories by score and a memory `Session` that survives across runs.

## Ship It

`outputs/skill-reflexion-buffer.md` creates and maintains an episodic buffer with reflection capture, TTL, and deduplication. Given a task class and a failure, it emits a reflection that actually helps the next trial (not a generic "be more careful").

Source: [AI Engineering from Scratch, phase 14, 03-reflexion-verbal-rl](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/03-reflexion-verbal-rl), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What does Reflexion replace in standard reinforcement learning?
A: Gradient updates with natural-language reflections stored between trials. Reflexion uses natural-language reflections in episodic memory instead of weight updates.
Q: What three components define a Reflexion system?
A: Actor, Evaluator, Self-Reflector. Reflexion factors the agent into an Actor that runs trajectories, an Evaluator that scores them, and a Self-Reflector that writes lessons.
Q: Which evaluator type uses an external binary signal like a unit test or a known correct answer?
A: Scalar. Scalar evaluators read pass/fail signals from ground truth (ALFWorld success, HumanEval tests).
Q: Why is self-evaluation a weaker signal than scalar feedback?
A: The model judging itself has no external grounding so it can rubber-stamp its own answer. Self-eval lacks an external check, so a confident hallucination scores well; pair it with tool-grounded verification.
Q: Which case does the lesson list as a place where Reflexion does NOT help?
A: An external transient failure like the network being down. Reflecting on a transient external outage produces a reflection that does not help future runs.
Q: What is memory rot in the Reflexion pattern?
A: Episodic buffer fills with obsolete or wrong reflections and slows or biases future trials. Accumulated stale or wrong reflections degrade behavior; mitigate with compaction or TTL.
Q: Which production pattern is the lesson's clearest match for Reflexion?
A: Claude Code's CLAUDE.md learnings prepended to future sessions. CLAUDE.md learnings, pro-workflow's learn-rule, and Letta's sleep-time compute all externalize the episodic reflection buffer.
```

===DEEPER===
## Exercises

1. Switch from binary to scalar evaluator that returns a distance metric (how far from target). Does it converge faster?
2. Add a TTL of 10 trials to reflections. Do older reflections hurt or help after that point?
3. Implement heuristic evaluator: mark the trial as stuck if the same action repeats. How does this interact with Self-Reflector?
4. Run Reflexion with an adversarial Actor that ignores reflections. What is the minimum reflection prompt engineering that forces the Actor to notice them?
5. Read Section 4 of the Reflexion paper on AlfWorld. Reproduce the 130-of-134-tasks result conceptually: what is the key delta vs vanilla ReAct?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Reflexion | "Self-correction" | Shinn et al. 2023 — Actor, Evaluator, Self-Reflector plus episodic memory |
| Verbal reinforcement | "Learning without gradients" | Natural-language reflection prepended to the next trial's prompt |
| Episodic memory | "Per-task reflections" | Bounded buffer of prior reflections for one task class |
| Scalar evaluator | "Binary success signal" | Pass/fail or numeric score from ground truth |
| Heuristic evaluator | "Pattern-based detector" | Predefined failure signatures (e.g. stuck-loop, too-many-steps) |
| Self-evaluator | "LLM-as-judge on own trace" | Lower-signal fallback when no ground truth — pair with tool-grounded verification |
| Memory rot | "Stale reflections" | Episodic buffer fills with obsolete entries; fix with compaction/TTL |
| Sleep-time reflection | "Async self-reflection" | Run Self-Reflector off the hot path so primary agent stays fast |

## Further Reading

- [Shinn et al., Reflexion: Language Agents with Verbal Reinforcement Learning (arXiv:2303.11366)](https://arxiv.org/abs/2303.11366) — the canonical paper
- [Letta, Sleep-time Compute](https://www.letta.com/blog/sleep-time-compute) — async reflection in production
- [Anthropic, Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) — managing the episodic buffer as part of context
- [LangGraph overview](https://docs.langchain.com/oss/python/langgraph/overview) — reflection node pattern
