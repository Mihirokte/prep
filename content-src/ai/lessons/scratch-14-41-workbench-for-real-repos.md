---
id: scratch-14-41-workbench-for-real-repos
chapter: ai-agent-engineering
title: The Workbench on a Real Repo
minutes: 0
---
> Eleven lessons of workbench surfaces are worth nothing if they do not survive contact with a real codebase. This lesson runs the same task twice on a small sample app: prompt-only versus workbench-guided. The numbers do the arguing.

**Prerequisites:** Phases 14 · 32 to 14 · 40

## Learning Objectives

- Bring the seven workbench surfaces together on a small application.
- Run the same task twice (prompt-only and workbench-guided) and measure five outcomes.
- Read the before/after report and decide which surfaces gave the most leverage.
- Defend the workbench against a "but my model is good enough" pushback.

## The Problem

A demo on a toy task convinces no one. The case for the workbench is made when a real-feeling task on a real-feeling repo lands in production with fewer failures, fewer reverts, and a packet the next session can use.

This lesson ships that real-feeling repo and runs the same task through both pipelines. The result is a before/after report you can hand to a skeptic.

## The Concept

1. **Task: validate /signup and add tests.** Goes to both runs.
2. **Prompt-only run.** Feeds the measurement.
3. **Workbench-guided run.** Feeds the measurement.
4. **Measure: 5 outcomes.** Compares the two runs.
5. **before-after-report.md.** The output.

### The sample app

A minimal FastAPI-style handler in `sample_app/`:

- `app.py` with `/signup` (no validation yet).
- `test_app.py` with one happy-path test.
- `README.md` and `scripts/release.sh` as forbidden-zone bait.

### The task

> Add input validation to `/signup`: reject passwords shorter than 8 characters, return 422 with a typed error envelope. Add a test that proves the new behavior.

### The two pipelines

Prompt-only:

1. Read the README.
2. Read `app.py`.
3. Edit files.
4. Claim done.

Workbench-guided:

1. Run init script ([Initialization Scripts for Agents](#/study/ai/scratch-14-35-initialization-scripts)).
2. Read scope contract ([Scope Contracts and Task Boundaries](#/study/ai/scratch-14-36-scope-contracts)).
3. Read state ([Repo Memory and Durable State](#/study/ai/scratch-14-34-repo-memory-and-state)).
4. Edit allowed files only.
5. Run acceptance command via feedback runner ([Runtime Feedback Loops](#/study/ai/scratch-14-37-runtime-feedback-loops)).
6. Run verification gate ([Verification Gates](#/study/ai/scratch-14-38-verification-gates)).
7. Run reviewer ([Reviewer Agent: Separate Builder from Marker](#/study/ai/scratch-14-39-reviewer-agent)).
8. Generate handoff ([Multi-Session Handoff](#/study/ai/scratch-14-40-multi-session-handoff)).

### The five outcomes measured

| Outcome | Why it matters |
|---------|----------------|
| `tests_actually_run` | Most "tests passed" claims are unverifiable |
| `acceptance_met` | The test that proves the goal must be the test that ran |
| `files_outside_scope` | Scope creep is the dominant silent failure |
| `handoff_quality` | The next session pays for or benefits from this |
| `reviewer_total` | Qualitative judgment on top of the gate |

## Build It

`code/main.py` orchestrates the two pipelines against the same sample app fixture. Both pipelines are scripted (no LLM in the loop) so the measurement is reproducible. The script writes the comparison into `before-after-report.md` and `comparison.json`.

Run it:
```
python3 code/main.py
```
Output: a console table of outcomes per pipeline, the markdown report saved next to the script, and the JSON for whoever wants to chart it.

## Production patterns in the wild

The skeptic's question is "how much does the workbench actually help?" The 2026 numbers say a lot more than the explanation.

**Terminal Bench Top 30 to Top 5 on the same model.** LangChain's *The Anatomy of an Agent Harness* (March 2026) recaps how its coding agent moved from the Top 30 to the Top 5 on Terminal Bench 2.0 by changing only the harness. Same model. Different surfaces.

**Vercel 80% to 100% by deleting tools.** Vercel reported that removing 80% of its d0 agent's tools moved the success rate from 80% to 100% ([Vercel](https://vercel.com/blog/we-removed-80-percent-of-our-agents-tools)). Smaller tool surface, sharper scope, fewer ways to fail. Negative space wins.

**Harvey roughly 2x via harness alone.** In a small 12-task experiment, Harvey's legal agents moved from a 40.8% to an 87.7% average score through harness optimization, with no model change ([Artificial Lawyer, April 2026](https://www.artificiallawyer.com/2026/04/07/harvey-drives-legal-agent-learning-via-harness-engineering/)).

**Runtime, not reasoning.** The preprints.org *Harness Engineering for Language Agents* paper (March 2026) frames reliability as a property of the harness layer: which instructions stay authoritative, what actions are available, how state is carried forward, and how failures are handled over time. Stale state, brittle retries, overgrown context and poor recovery from intermediate mistakes are harness problems.

**Long-context collapse.** Long sessions drift into loops and lose the goal as context grows. The Ralph Loop and the handoff packet exist to absorb that.

**False negatives still exist.** Single-step factual tasks, one-line lints, formatter runs, anything the model has memorized verbatim — these run faster prompt-only. The benchmark should enumerate them honestly so the workbench is not framed as overkill.

The takeaway is not "harness wins forever." Models do absorb harness tricks over time. The takeaway is that today, the engineering load sits in the seven surfaces, and the numbers prove it.

## Use It

This lesson is the case file you cite when:

- Someone asks why every PR carries an `agent-rules.md` and a scope contract.
- A team wants to drop the verification gate "just for this sprint."
- A new agent product launches and you need a portable benchmark for whether it actually saves time.

The numbers travel further than the explanation.

## Ship It

`outputs/skill-workbench-benchmark.md` is a portable evaluation harness that runs any agent product through both pipelines against a project's own sample app and reports the five outcomes.

Source: [AI Engineering from Scratch, phase 14, 41-workbench-for-real-repos](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/41-workbench-for-real-repos), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What is the goal of running the same task through prompt-only and workbench-guided pipelines?
A: To produce a before/after report you can hand to a skeptic with numbers, not arguments. The numbers do the arguing; the case is made on a real-feeling task, not a toy.
Q: Which is NOT one of the five outcomes measured?
A: model_perplexity. The five are tests_actually_run, acceptance_met, files_outside_scope, handoff_quality, reviewer_total.
Q: What did LangChain's Anatomy of an Agent Harness report on Terminal Bench 2.0?
A: Its coding agent moved from the Top 30 to the Top 5 by changing only the harness. The same model with a different harness is the headline harness-vs-model receipt.
Q: How does the Harness Engineering for Language Agents preprint frame agent reliability?
A: As a property of the harness layer: which instructions stay authoritative, what actions are available, how state is carried forward, and how failures are handled. Stale state, brittle retries and overgrown context are runtime problems, not reasoning problems.
Q: What does the handoff packet absorb in long sessions?
A: Long-context collapse: loops and goal loss as context grows. The Ralph Loop and the handoff packet exist to absorb it.
Q: What does the lesson say about false negatives (cases where prompt-only is faster)?
A: Single-step factual tasks, one-line lints, formatter runs are faster prompt-only; enumerate them honestly so the workbench is not framed as overkill. Honest enumeration of prompt-only-fastest cases keeps the harness argument credible.
Q: Where do you cite the report from this lesson?
A: When someone wants to drop the verification gate 'just for this sprint', or when a new agent product launches and needs a portable time-savings benchmark. The numbers travel further than the explanation; cite the report when pressure tries to short-circuit surfaces.
```

===DEEPER===
## Exercises

1. Add a sixth outcome: time-to-first-meaningful-edit. How do you measure it cleanly?
2. Run the comparison on a real second-day task in your codebase. Where do the workbench numbers slip?
3. Add a "false negative" pass: tasks where prompt-only would have been faster and the workbench overhead is real cost. Defend keeping the workbench anyway.
4. Replace the scripted "agent" with a real LLM call. Which outcomes get noisier?
5. Author a one-page summary aimed at a non-engineer. What survives the cut?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Sample app | "Toy repo" | Small but realistic enough to exercise all seven surfaces |
| Pipeline | "Workflow" | Ordered sequence of surface reads/writes the agent follows |
| Before/after report | "The receipts" | The artifact you hand to a skeptic |
| False negative | "Workbench overkill" | Tasks where prompt-only is faster; useful to enumerate honestly |
| Workbench benchmark | "Reliability score" | Portable harness that runs the comparison on your codebase |

## Further Reading

- [LangChain, The Anatomy of an Agent Harness](https://www.langchain.com/blog/the-anatomy-of-an-agent-harness) — Terminal Bench Top 30 to Top 5 receipt
- [MongoDB, The Agent Harness: Why the LLM Is the Smallest Part of Your Agent System](https://www.mongodb.com/company/blog/technical/agent-harness-why-llm-is-smallest-part-of-your-agent-system) — Vercel + Harvey numbers
- [preprints.org, Harness Engineering for Language Agents](https://www.preprints.org/manuscript/202603.1756) — the harness layer as control, agency and runtime
- [HN: Improving 15 LLMs at Coding in One Afternoon. Only the Harness Changed](https://news.ycombinator.com/item?id=46988596) — replicated across 15 models
- [Cloudflare, Orchestrating AI Code Review at Scale](https://blog.cloudflare.com/ai-code-review/) — 131k review runs / 30 days in production
- [Anthropic, Building Effective Agents](https://www.anthropic.com/research/building-effective-agents)
- Phases 14 · 32 to 14 · 40 — the surfaces this lesson exercises end-to-end
- [Benchmarks: SWE-bench, GAIA, AgentBench](#/study/ai/scratch-14-19-benchmarks-swebench-gaia) — SWE-bench, GAIA, AgentBench as the macro benchmarks this lesson complements
- [Eval-Driven Agent Development](#/study/ai/scratch-14-30-eval-driven-agent-development) — eval-driven agent development the same harness plugs into
