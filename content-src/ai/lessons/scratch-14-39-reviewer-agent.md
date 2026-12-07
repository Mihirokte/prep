---
id: scratch-14-39-reviewer-agent
chapter: ai-agent-engineering
title: Reviewer Agent: Separate Builder from Marker
minutes: 0
---
> The agent that wrote the code cannot grade it. A reviewer is a second loop with a different system prompt, a different goal, and read-only access to everything the builder produced. The gap between builder and reviewer is where most reliability lives.

**Prerequisites:** [Verification Gates](#/study/ai/scratch-14-38-verification-gates)

## Learning Objectives

- State why the same agent cannot reliably review its own work.
- Build a reviewer agent loop that consumes builder artifacts and emits a structured review report.
- Author a reviewer rubric that grades specific dimensions, not vibes.
- Wire the reviewer into the workbench so the human review step starts from a real artifact.

## The Problem

You ask the agent to fix a bug. It edits four files, runs the tests, and reports done. The verification gate ([Verification Gates](#/study/ai/scratch-14-38-verification-gates)) confirms acceptance ran and scope held. The gate says `passed: true`. You merge. Two days later you find that the fix solved the wrong half of the bug.

Acceptance is necessary, not sufficient. The reviewer asks the questions acceptance cannot ask: did this solve the right problem? Did it expand scope without flagging it? Did it document assumptions that should have been questioned? Did it leave the workbench in a state the next session can pick up?

## The Concept

1. **Builder Agent.** Produces the artifacts.
2. **Artifacts:** diff + state + feedback + verdict. They go to the reviewer.
3. **Reviewer Agent.** Uses the rubric and writes the report.
4. **Rubric:** `reviewer_checklist.md`.
5. **Report:** `review_report.json`. It goes to the human.
6. **Human Sign-Off.**

### Reviewer rubric

Five dimensions, each scored 0 to 2.

| Dimension | Question |
|-----------|----------|
| Problem fit | Did the change solve the task as stated, not a nearby task? |
| Scope discipline | Were edits confined to the contract or was the contract grown deliberately? |
| Assumptions | Are all hidden assumptions written down somewhere reviewable? |
| Verification quality | Does the acceptance command actually prove the goal, or did it prove a weaker version? |
| Handoff readiness | Could the next session pick up cleanly from the current state? |

Total out of 10. A run below 7 is a soft fail; a run below 5, or any dimension at 0, is a hard fail.

### The reviewer is a separate role, not a separate model

You can run the reviewer with the same model as the builder. The discipline is the role separation: different system prompt, different inputs, no write access to the diff. The change in posture is the change in signal.

### The reviewer cannot edit the diff

The reviewer reads the diff, the state, the feedback, the verdict. It writes a report. It does not patch the diff. If the report says "fix this," the next builder turn does the fix; the reviewer goes back to reviewing. Mixing roles defeats the gap.

### Reviewer rubric versus verification gate

The gate ([Verification Gates](#/study/ai/scratch-14-38-verification-gates)) checks deterministic facts: did acceptance run, did rules pass, did scope hold. The reviewer makes qualitative judgments: was this the right work, is it documented, is the handoff usable. Both are required.

## Build It

`code/main.py` implements:

- A `ReviewerInputs` dataclass bundling the artifacts the reviewer reads.
- A rubric scorer with one function per dimension. Each function is deterministic and stub-grade for the lesson; real implementations would call an LLM.
- A `review_report.json` writer with the five scores, the total, and a verdict (`pass`, `soft_fail`, `hard_fail`).
- Two demo cases: a clean change and a "right tests, wrong problem" change.

Run it:
```
python3 code/main.py
```
Output: two review reports written to disk and a console table of dimensional scores.

## Production patterns in the wild

The receipts: Cloudflare's AI Code Review system ran 131,246 review runs across 48,095 merge requests in 5,169 repos between March 10 and April 9, 2026 ([Cloudflare, April 2026](https://blog.cloudflare.com/ai-code-review/)). Median review completed in 3 minutes 39 seconds. Up to seven specialist reviewers (security, performance, code quality, documentation, release management, compliance with Cloudflare's internal Engineering Codex, and an AGENTS.md reviewer) ran in parallel under a Review Coordinator that deduplicated findings and judged severity. Top-tier models were reserved exclusively for the coordinator; specialists ran on cheaper tiers.

Four patterns make this work at scale.

**Specialist pool, not one big reviewer.** One reviewer with a 5-dimension rubric works for solo repos. Once the codebase has security-critical, performance-critical, and docs surfaces, split into specialists with smaller prompts. The coordinator does deduplication; the specialists never run the full rubric. Model-tier separation falls out: cheap specialists, expensive coordinator.

**Bias mitigation as design requirement, not optimization.** LLM judges show four documented biases. Position bias: in the MT-Bench study, GPT-4 gave consistent verdicts in only 65% of pairs when the two answers were swapped ([Zheng et al., 2023](https://arxiv.org/abs/2306.05685)). Verbosity bias: judges favor longer answers, and padded "repetitive list" answers fooled GPT-3.5 and Claude-v1 in 91.3% of cases (GPT-4: 8.7%) in the same study. Self-preference: judges favor outputs from their own model family (GPT-4 gave itself about a 10% higher win rate). Authority: judges give extra credit to answers that cite authorities, regardless of evidence ([CALM, ICLR 2025](https://llm-judge-bias.github.io/)). Mitigations: evaluate both orderings and only count consistent wins; use 1-4 scales that explicitly reward conciseness; rotate judges across model families; strip author names and citations before scoring.

**Calibration set, not vibes.** A 10-20 task historical set with known correct verdicts. Run the reviewer over it on every prompt change. If agreement with the historical record falls below 80%, the rubric needs revision before the reviewer ships. This is what every team eventually rediscovers; better to start with it.

**Hybrid norm with the gate.** Verification gate ([Verification Gates](#/study/ai/scratch-14-38-verification-gates)) handles the deterministic checks (did acceptance run, did tests pass, did scope hold). Reviewer handles the semantic checks (was this the right work, are assumptions documented, is the handoff usable). Anthropic's January 2026 evals guide recommends deterministic graders where possible and LLM graders where necessary ([Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)), so don't ask the reviewer to redo what the gate already proves.

## Use It

Production patterns:

- **Claude Code subagents.** A reviewer subagent runs after the builder closes a task. It posts a comment on the PR with the rubric scores.
- **OpenAI Agents SDK handoffs.** Builder hands off to Reviewer on task completion. Reviewer can hand back with a list of findings or up to a human.
- **Two-model pairing.** Builder runs on a faster cheaper model. Reviewer runs on a stronger model with smaller context, focused on judgment.

The reviewer is the second pair of eyes the workbench grows when humans cannot do every review themselves.

## Ship It

`outputs/skill-reviewer-agent.md` generates a project-specific reviewer rubric, a reviewer agent stub wired to the builder's artifacts, and an integration with the verification gate so human review starts from a written report instead of a blank page.

Source: [AI Engineering from Scratch, phase 14, 39-reviewer-agent](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/39-reviewer-agent), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Why cannot the builder reliably grade its own work?
A: Acceptance is necessary but not sufficient; problem-fit, scope discipline, documented assumptions, and handoff readiness need a different role with different inputs. The gap between builder and reviewer is where reliability lives; acceptance only proves a weaker version.
Q: Which is NOT one of the five rubric dimensions?
A: Inference latency. The five are problem fit, scope discipline, assumptions, verification quality, handoff readiness.
Q: What does role separation require?
A: A different system prompt and different inputs; the same model can play both roles if posture changes and the reviewer has no write access to the diff. Discipline is in posture and inputs, not in the model identity.
Q: What does Cloudflare's 2026 review architecture look like?
A: Up to seven specialist reviewers in parallel under a Review Coordinator that deduplicates findings; top-tier model only for the coordinator, cheaper tiers for specialists. Cloudflare ran 131,246 review runs in 30 days using specialist + coordinator architecture.
Q: Which of these is NOT one of the four LLM-judge biases the lesson lists?
A: Vector locality. The four are position, verbosity, self-preference, authority; vector locality is not one of them.
Q: What is a calibration set?
A: 10-20 historical task close-outs with known correct verdicts; rerun on every prompt change; if reviewer agreement falls below 80%, fix the rubric before shipping. Calibration sets keep the reviewer honest; if agreement drifts you fix the rubric, not the data.
Q: Where does the reviewer's report integrate with the rest of the workbench?
A: It bundles into the handoff packet (Lesson 40); human review starts from the report, not from a blank page. The review report feeds the handoff so the next session and the human reviewer start from a written verdict.
```

===DEEPER===
## Exercises

1. Add a sixth dimension specific to your product domain. Defend why it is not absorbed by the existing five.
2. Run the reviewer with two different system prompts (terse, verbose). Which produces a report a human is more likely to read?
3. Add a `confidence` field per dimension. Refuse to ship the report when confidence in the lowest dimension is below 0.6.
4. Build a calibration set: 10 historical task close-outs with known correct verdicts. Run the reviewer over them. Where does it disagree with the historical record?
5. Add a "request more evidence" affordance: the reviewer can ask the builder for a specific test run before scoring. What is the right back-off so this does not loop?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Reviewer rubric | "Checklist" | Five-dimension 0-2 scoring with a written question per dimension |
| Soft fail | "Needs revisions" | Total below 7; builder gets findings to address |
| Hard fail | "Reject" | Total below 5 or any dimension at 0; halt and surface to human |
| Role separation | "Different prompt" | Same model can be both roles; the discipline is inputs and posture |
| Confidence floor | "Don't ship low-signal reports" | Refuse to emit a verdict when the rubric is uncertain |

## Further Reading

- [OpenAI Agents SDK handoffs](https://openai.github.io/openai-agents-python/handoffs/)
- [Anthropic Claude Code subagents](https://code.claude.com/docs/en/sub-agents)
- [Cloudflare, Orchestrating AI Code Review at Scale](https://blog.cloudflare.com/ai-code-review/) — 7-specialist + coordinator architecture, 131k runs / 30 days
- [Agent-as-a-Judge: Evaluate Agents with Agents (Zhuge et al., arXiv 2410.10934; ICML 2025)](https://arxiv.org/abs/2410.10934) — DevAI benchmark, 55 tasks with 365 hierarchical requirements
- [Adnan Masood, Rubric-Based Evaluations and LLM-as-a-Judge: Methodologies, Biases, Empirical Validation](https://medium.com/@adnanmasood/rubric-based-evals-llm-as-a-judge-methodologies-and-empirical-validation-in-domain-context-71936b989e80) — survey of judge biases and mitigations
- [MLflow, LLM-as-a-Judge Evaluation](https://mlflow.org/llm-as-a-judge) — production tooling for separated builder/evaluator
- [LangChain, How to Calibrate LLM-as-a-Judge with Human Corrections](https://www.langchain.com/articles/llm-as-a-judge) — calibration-set workflow
- [Evidently AI, LLM-as-a-judge: a complete guide](https://www.evidentlyai.com/llm-guide/llm-as-a-judge)
- [Arize, LLM as a Judge — Primer and Pre-Built Evaluators](https://arize.com/llm-as-a-judge/)
- [Self-Refine and CRITIC: Iterative Output Improvement](#/study/ai/scratch-14-05-self-refine-and-critic) — Self-Refine and CRITIC (single-agent self-review baseline)
- [Eval-Driven Agent Development](#/study/ai/scratch-14-30-eval-driven-agent-development) — Eval-driven agent development (calibration set generator)
- [Verification Gates](#/study/ai/scratch-14-38-verification-gates) — the verification gate the reviewer reads
- [Multi-Session Handoff](#/study/ai/scratch-14-40-multi-session-handoff) — the handoff packet the reviewer report feeds
