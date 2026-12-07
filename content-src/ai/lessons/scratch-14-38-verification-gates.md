---
id: scratch-14-38-verification-gates
chapter: ai-agent-engineering
title: Verification Gates
minutes: 0
---
> The agent does not get to mark its own work as done. A verification gate reads the scope contract, the feedback log, the rule report, and the diff, and answers a single question: is this task actually complete? If the gate says no, the task is not done, no matter what the chat says.

**Prerequisites:** [Agent Instructions as Executable Constraints](#/study/ai/scratch-14-33-instructions-as-executable-constraints), [Scope Contracts and Task Boundaries](#/study/ai/scratch-14-36-scope-contracts), [Runtime Feedback Loops](#/study/ai/scratch-14-37-runtime-feedback-loops)

## Learning Objectives

- Define a verification gate as a deterministic function over workbench artifacts.
- Combine rule report, scope report, feedback records, and diff into a single verdict.
- Emit a `verification_report.json` the reviewer agent and CI can both read.
- Refuse to advance a task on any block-severity failure, without exception.

## The Problem

Agents declare success too easily. Three failure shapes dominate:

- "Looks good." The model read its own diff and decided it was correct.
- "Tests passed." Said with confidence. No record of the test actually running.
- "Acceptance met." Acceptance criteria interpreted loosely enough to mean "anything resembling done."

The workbench fix is a single verification gate that reads the artifacts the agent has already produced and makes the call. The gate is deterministic. The gate is in version control. The gate is wired into CI. The agent cannot bribe it.

## The Concept

1. **Diff, scope_report.json, rule_report.json, feedback_record.jsonl.** All four go into verify_agent.py.
2. **verify_agent.py.** Produces verification_report.json.
3. **verification_report.json.** Goes to the passed? check.
4. **passed?** If yes, go to step 5. If no, go to step 6.
5. **Reviewer Agent.**
6. **refuse done + surface to human.**

### What the gate checks

| Check | Source artifact | Severity |
|-------|-----------------|----------|
| All acceptance commands ran | `feedback_record.jsonl` | block |
| All acceptance commands exited zero | `feedback_record.jsonl` | block |
| Scope check has no forbidden writes | `scope_report.json` | block |
| Scope check has no off-scope writes | `scope_report.json` | block or warn |
| All block-severity rules pass | `rule_report.json` | block |
| No `null` exit codes in feedback | `feedback_record.jsonl` | block |
| Touched files match `scope.allowed_files` | both | warn |

A `warn` finding annotates the verdict; a `block` finding prevents `passed: true`.

### Deterministic, not probabilistic

The gate must produce the same verdict for the same artifact set every time. No LLM judges. LLM judges belong on the reviewer side ([Reviewer Agent: Separate Builder from Marker](#/study/ai/scratch-14-39-reviewer-agent)) where the goal is qualitative evaluation, not status.

### One report, one path

The gate emits one `verification_report.json` per task close-out, written under `outputs/verification/<task_id>.json`. CI consumes the same path. Multiple gates with different paths fork the source of truth.

### Refuse without exception

Block-severity findings cannot be overridden by the agent. They can only be overridden by a human, with a recorded `override_reason` and an `overridden_by` user id. The override is a signed change, not an agent decision.

## Build It

`code/main.py` implements:

- A loader for each input artifact, all stubbed locally so the lesson is self-contained.
- A `verify(task_id, artifacts) -> VerdictReport` pure function.
- A printer that shows the per-check results and the final pass/fail.
- A demo with three task scenarios: clean pass, scope creep, missing acceptance.

Run it:
```
python3 code/main.py
```
Output: three verdict reports, each saved next to the script.

## Production patterns in the wild

Five patterns elevate the gate from "another lint job" to "the deciding edge."

**Defense-in-depth, not single gate.** Pre-commit hook → CI status check → pre-tool authz hook → pre-merge gate. Each layer is deterministic so a failure in one layer is caught by the next. microservices.io's March 2026 post layers a pre-commit checklist skill, a Git pre-commit hook, a GitHub Actions workflow and automated pull request checks. It calls the hook essential because, unlike a Claude Code skill, it is deterministic and does not rely on the agent following the checklist, and it keeps the CI layer because an agent could still bypass the hook ([microservices.io](https://microservices.io/post/architecture/2026/03/09/genai-development-platform-part-1-development-guardrails.html)). The verification gate sits at the CI / pre-merge layer.

**Defense by deterministic check, model-judge only for nuance.** Anthropic's January 2026 guide to agent evals recommends deterministic graders where possible and LLM graders where necessary: code-based graders (tests, static analysis, outcome checks) are fast, objective and reproducible, while rubric-based model graders capture nuance but are non-deterministic and need calibration against human graders ([Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)). Exit codes and schema checks answer "did the code solve the problem?"; LLM rubrics answer "is the code readable, secure, on-style?" The gate runs the first class; the reviewer ([Reviewer Agent: Separate Builder from Marker](#/study/ai/scratch-14-39-reviewer-agent)) runs the second. Mixing them collapses the signal.

**Signed override log, not Slack threads.** Every override emits a row in `outputs/verification/overrides.jsonl` with: timestamp, finding code, reason, signing user, current HEAD commit. The runtime refuses any override that lacks the signature; the audit trail is git-tracked. This is the line between an override policy and an override theater.

**Coverage floor as a first-class check.** A `coverage_report.json` feeds a `coverage_floor` (default 80%) check. The gate fails if measured coverage drops below the floor or below the previous merge's floor by more than 1 percentage point. Without this check, agents quietly delete tests that fail and the verification reports stay green.

**`--strict` mode promotes warns to blocks.** For release branches, ship-blocking PRs, or post-incident triage, `--strict` makes every warning a hard fail. The flag is opt-in by branch; not the global default, because strict-on-everything corrodes day-to-day flow.

## Use It

Production patterns:

- **CI step.** A `verify_agent` job runs the gate against the agent's final artifacts. Merge protection refuses without `passed: true`.
- **Pre-handoff hook.** The agent runtime calls the gate before generating the handoff doc. No green verdict, no handoff.
- **Manual triage.** Operators read the report when an agent claims success and a human suspects it.

The gate is the deciding edge in the workbench flow. Every other surface is upstream of it.

## Ship It

`outputs/skill-verification-gate.md` wires the gate into a specific project: which acceptance commands feed it, which rules are block-severity, which off-scope writes are tolerated, how the override audit log is stored.

Source: [AI Engineering from Scratch, phase 14, 38-verification-gates](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/38-verification-gates), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What single question does the verification gate answer?
A: Is this task actually complete? (reading scope, rule, feedback, and diff artifacts). The gate is a deterministic function over workbench artifacts producing a pass/fail verdict.
Q: Why must the gate be deterministic?
A: The same artifact set must produce the same verdict every time; LLM judges belong in the reviewer (qualitative), not the gate (status). Mixing model judgment into the gate collapses the deterministic/qualitative split.
Q: What is the gate's override discipline?
A: Block-severity findings can only be overridden by a human with a recorded override_reason and overridden_by user id in a signed audit log. Signed overrides land in outputs/verification/overrides.jsonl; agent cannot self-override.
Q: What deterministic-versus-model-judge split does the lesson cite from Anthropic's evals guide?
A: Deterministic graders where possible (tests, schemas, exit codes answer 'did it solve the problem?'); LLM graders where necessary (rubrics answer 'is it readable, secure, on-style?'). Anthropic's January 2026 evals guide: the gate runs the first class; the reviewer (Lesson 39) runs the second.
Q: How does defense-in-depth layer the gates?
A: Pre-commit hook -> CI status check -> pre-tool authz hook -> pre-merge gate; each layer is deterministic so failure in one is caught by the next. If an agent bypasses one layer, the next still catches the problem.
Q: What does a coverage_floor check protect against?
A: Agents quietly deleting tests that fail; the gate fails if measured coverage drops below the floor or last merge by more than 1 percentage point. Without a floor, agents can silently lower coverage to keep the verdict green.
Q: When should --strict mode promote every warn to block?
A: Release branches, ship-blocking PRs, post-incident triage; not the daily default because strict-on-everything corrodes flow. --strict is opt-in by branch; reserve for high-stakes moments.
```

===DEEPER===
## Exercises

1. Add a `coverage_floor` check: the test command must produce a coverage report with at least 80%. Decide which artifact carries the floor.
2. Support a `--strict` mode that promotes every `warn` to `block`. Document the cases where strict mode is the right default.
3. Make the gate produce a Markdown summary in addition to JSON. Defend which fields belong in the summary.
4. Add a `time_since_last_human_touch` check: any file edited within 60 seconds of a human keystroke is exempt from off-scope flags.
5. Run the gate on a real agent diff from your product. How many findings are real and how many are noise? Where does the gate need to grow?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Verification gate | "The check that stops things" | Deterministic function over workbench artifacts producing a pass/fail verdict |
| Block severity | "Hard fail" | A finding that prevents `passed: true` and requires a signed override |
| Override log | "Why we let it through" | Signed entries with reason and user id, audited by review |
| Acceptance command | "The proof" | A shell command whose zero exit is what `done` means |
| One report path | "Source of truth" | `outputs/verification/<task_id>.json`, consumed by CI and humans alike |

## Further Reading

- [Anthropic, Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- [OpenAI Agents SDK guardrails](https://openai.github.io/openai-agents-python/guardrails/)
- [microservices.io, GenAI dev platform: guardrails](https://microservices.io/post/architecture/2026/03/09/genai-development-platform-part-1-development-guardrails.html) — defense in depth between pre-commit and CI
- [ICMD, The 2026 Playbook for Agentic AI Ops](https://icmd.app/article/the-2026-playbook-for-agentic-ai-ops-guardrails-costs-and-reliability-at-scale-1776661990431) — approval-gate ladder (draft → approval → auto under thresholds)
- [Type-Checked Compliance: Deterministic Guardrails (arXiv 2604.01483)](https://arxiv.org/pdf/2604.01483) — Lean 4 as the upper bound of deterministic gating
- [logi-cmd/agent-guardrails — merge gate spec](https://github.com/logi-cmd/agent-guardrails) — scope + mutation-testing gates
- [Guardrails AI x MLflow](https://guardrailsai.com/blog/guardrails-mlflow) — deterministic validators as CI scorers
- [Prompt injection and agent security](#/study/ai/ai-prompt-injection) — prompt injection defenses (the gate's adversarial pair)
- [Scope Contracts and Task Boundaries](#/study/ai/scratch-14-36-scope-contracts) — the scope contract this gate enforces
- [Runtime Feedback Loops](#/study/ai/scratch-14-37-runtime-feedback-loops) — the feedback log this gate scores
- [Reviewer Agent: Separate Builder from Marker](#/study/ai/scratch-14-39-reviewer-agent) — the reviewer agent the gate hands off to
