---
id: scratch-14-20-benchmarks-webarena-osworld
chapter: ai-agent-engineering
title: Benchmarks: WebArena and OSWorld
minutes: 0
---
> WebArena tests web-agent capability across four self-hosted apps. OSWorld tests desktop-agent capability across Ubuntu, Windows, macOS. At release (2023–2024) both showed a big gap between best-in-class agents and humans. The gap is narrowing; the failure modes haven't changed.

**Prerequisites:** [Benchmarks: SWE-bench, GAIA, AgentBench](#/study/ai/scratch-14-19-benchmarks-swebench-gaia)

## Learning Objectives

- Describe WebArena's four self-hosted apps and why execution-based evaluation matters.
- Explain why OSWorld reports screenshot-only results separately from accessibility-tree results.
- Name the two primary OSWorld failure modes: GUI grounding and operational knowledge.
- Summarize what OSWorld-G and OSWorld-Human add on top of the base benchmark.

## The Problem

Generalist agents can call tools. Can they drive a browser across 20 clicks to complete a shopping checkout? Can they configure a Linux box using only keyboard and mouse? These are the questions WebArena and OSWorld answer.

## The Concept

### WebArena (Zhou et al., ICLR 2024)

- 812 long-horizon tasks across four self-hosted web apps: a shopping site, a forum, a GitLab-like dev tool, a business CMS.
- Plus utilities: map, calculator, scratchpad.
- Evaluation is execution-based via gym APIs — was the order placed, was the issue closed, was the CMS page updated?
- At release: best GPT-4 agent hit 14.41% success vs human 78.24%.

The self-hosted framing matters — the benchmark is not flaky because the target apps are pinned and reproducible.

### Extensions

- **VisualWebArena** — visually grounded tasks where success depends on interpreting images (screenshots as first-class observations).
- **TheAgentCompany** (Dec 2024) — adds terminal + coding; more like a real remote-work environment.

### OSWorld (Xie et al., NeurIPS 2024)

- 369 real computer tasks in an environment that supports Ubuntu, Windows, and macOS.
- Free-form keyboard and mouse control of real applications.
- Four observation settings: 1920×1080 screenshots, the accessibility (a11y) tree, screenshot plus a11y tree, and Set-of-Mark.
- At release: best model 12.24% (GPT-4 reading the a11y tree) vs human 72.36%; screenshot-only agents with the strongest VLMs reached only about 5.3-5.8% ([OSWorld paper](https://arxiv.org/abs/2404.07972)).

### Primary failure modes

1. **GUI grounding.** Pixel → element mapping. Models struggle to localize UI elements reliably in 1920×1080.
2. **Operational knowledge.** Which menu has the setting, which keyboard shortcut, which preference pane. Knowledge tail that humans build over years.

### Follow-ups

- **OSWorld-G** — 564-sample grounding suite + Jedi training set. Decomposes grounding from planning so you can measure them separately.
- **OSWorld-Human** — manually curated gold action trajectories. Across 16 agents, even the best take 2.7-4.3x more steps than necessary (the trajectory-efficiency gap; v2, May 2026, [arXiv:2506.16042](https://arxiv.org/abs/2506.16042); v1 reported 1.4-2.7x).

### Why this matters

Claude computer use, OpenAI CUA, Gemini 2.5 Computer Use ([Computer Use: Claude, OpenAI CUA, Gemini](#/study/ai/scratch-14-21-computer-use-agents)) all report results on OSWorld and WebArena-style benchmarks at launch. The benchmarks are the target; the production models are the shipped answer.

### Where benchmarking goes wrong

- **Mixed observation settings.** OSWorld reports results per observation setting; comparing an agent that reads the accessibility tree with a screenshot-only agent hides the grounding challenge.
- **Ignoring trajectory length.** Scoring only success-rate misses the 2.7-4.3x step inefficiency OSWorld-Human surfaces.
- **Stale self-hosted apps.** WebArena's apps pin specific versions; update without re-curation breaks comparability.

## Build It

`code/main.py` implements a toy web-agent harness:

- A minimal "shopping app" state machine: list_items, add_to_cart, checkout.
- Gold trajectories for 3 tasks.
- A scripted agent that attempts each task.
- Execution-based evaluator (state check) and trajectory-efficiency metric (steps vs gold).

Run it:
```
python3 code/main.py
```
Output: per-task success rate and trajectory efficiency, mirroring OSWorld-Human's methodology.

## Use It

- **WebArena Verified** ([ServiceNow's re-audited release](https://github.com/ServiceNow/webarena-verified) of the 812 tasks with deterministic evaluators) self-hosted on an internal cluster for continuous evaluation.
- **OSWorld** in a VM fleet for desktop agents.
- **Computer-use agents** ([Computer Use: Claude, OpenAI CUA, Gemini](#/study/ai/scratch-14-21-computer-use-agents)) — Claude, OpenAI CUA, Gemini — all trained on workloads like these.
- **Your own product flows** — capture gold trajectories for your top 20 tasks; run agents against them weekly.

## Ship It

`outputs/skill-web-desktop-harness.md` builds a web/desktop agent harness with execution-based eval and trajectory efficiency metric.

Source: [AI Engineering from Scratch, phase 14, 20-benchmarks-webarena-osworld](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/20-benchmarks-webarena-osworld), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Why does WebArena self-host its four target apps?
A: To pin reproducible versions so evaluation is execution-based and not flaky. Pinned self-hosted apps make execution-based evaluation reliable and comparable over time.
Q: Why does OSWorld report screenshot-only results separately from accessibility-tree results?
A: Screenshot-only input forces real GUI grounding in 1920x1080, which the a11y tree partly bypasses. At release, screenshot-only agents scored about 5-6% while the best a11y-tree agent reached 12.24%.
Q: What two primary failure modes does OSWorld surface?
A: GUI grounding and operational knowledge. Grounding (pixel-to-element) and operational knowledge (menus, shortcuts) are the headline blockers.
Q: What does OSWorld-Human add on top of the base benchmark?
A: Manually curated gold action trajectories that surface a 2.7-4.3x agent step-inefficiency gap. Gold trajectories make trajectory efficiency measurable, not just success rate.
Q: Which release-time number does the lesson cite for WebArena?
A: Best GPT-4 agent 14.41% success vs human 78.24%. The 14.41% vs 78.24% gap is the WebArena release-time number.
Q: What does the lesson warn happens when you compare an accessibility-tree agent with a screenshot-only agent?
A: You hide the grounding challenge. The a11y tree hands the agent element structure, so the comparison skips the pixel-to-element grounding test.
Q: Why is ignoring trajectory length a benchmarking failure?
A: It hides cost and inefficiency that success rate alone misses (the 2.7-4.3x gap OSWorld-Human surfaces). Two agents at 60% success can differ 2-3x in steps; cost and efficiency only show up if you measure trajectory length.
```

===DEEPER===
## Exercises

1. Extend the toy harness with a second app (a forum). Write 3 tasks plus gold trajectories.
2. Add trajectory-efficiency reporting per task. On your toy, is the agent 1x, 2x, or 3x over gold?
3. Implement a "distractor" tool — one the gold trajectory never uses. Does the scripted agent get tempted?
4. Read OSWorld-G. How would you separate grounding failures from planning failures in your own evals?
5. Read WebArena's apps README. What breaks when you upgrade one of the pinned app versions?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| WebArena | "Web agent benchmark" | 812 tasks across 4 self-hosted apps; gym-style evaluation |
| VisualWebArena | "Visual WebArena" | Visually grounded WebArena; screenshots are observations |
| OSWorld | "Desktop agent benchmark" | 369 tasks on real Ubuntu/Windows/macOS |
| GUI grounding | "Pixel-to-element mapping" | Model localizing UI elements in 1920x1080 |
| Operational knowledge | "OS know-how" | Which menu, which shortcut, which preference pane |
| OSWorld-G | "Grounding suite" | 564 grounding-only samples + training set |
| OSWorld-Human | "Gold trajectories" | Manual expert action sequences to measure efficiency |
| Trajectory efficiency | "Steps over gold" | Agent step count divided by human minimum |

## Further Reading

- [Zhou et al., WebArena (arXiv:2307.13854)](https://arxiv.org/abs/2307.13854) — four-app web benchmark
- [Xie et al., OSWorld (arXiv:2404.07972)](https://arxiv.org/abs/2404.07972) — cross-OS desktop benchmark
- [Anthropic, Introducing computer use](https://www.anthropic.com/news/3-5-models-and-computer-use) — Claude's benchmark-shaped capability
- [OpenAI, Computer-Using Agent](https://openai.com/index/computer-using-agent/) — OSWorld and WebArena numbers
