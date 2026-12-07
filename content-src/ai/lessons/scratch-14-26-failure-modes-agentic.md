---
id: scratch-14-26-failure-modes-agentic
chapter: ai-agent-engineering
title: Failure Modes: Why Agents Break
minutes: 0
---
> MAST (Berkeley, 2025; called MASFT in its first version) catalogs 14 multi-agent failure modes in 3 categories. Microsoft's Taxonomy documents how existing AI failures gain importance in agentic settings. Practitioner write-ups commonly group field failures into five recurring modes: hallucinated actions, scope creep, cascading errors, context loss, tool misuse.

**Prerequisites:** [Self-Refine and CRITIC: Iterative Output Improvement](#/study/ai/scratch-14-05-self-refine-and-critic), [Observability and tracing for LLM apps](#/study/ai/ai-observability)

## Learning Objectives

- Name MAST's three failure categories and at least two specific modes in each.
- Explain why agentic failure amplifies existing AI failure modes (bias, hallucination).
- Describe the five industry-recurring modes and their mitigations.
- Implement a stdlib detector that tags agent traces with failure-mode labels.

## The Problem

Teams ship agents that work on 90% of traces. The 10% failures are not random noise — they fall into a small number of recurring categories. Once you can name them, you can monitor for them and fix them.

## The Concept

### MAST, formerly MASFT (Berkeley, arXiv:2503.13657)

Multi-Agent System Failure Taxonomy. 14 failure modes clustered into 3 categories: system design issues (5 modes, e.g. disobey task specification, step repetition), inter-agent misalignment (6, e.g. task derailment, information withholding), and task verification (3, e.g. premature termination, incorrect verification). Inter-annotator Cohen's Kappa 0.88 — the categories are reliably distinguishable. The current version adds MAST-Data, 1,600+ annotated traces across 7 frameworks.

Central claim: many failures come from multi-agent system design (specification, coordination, verification), not just base-model limits. Simple fixes such as clearer role specs and better orchestration do not remove them, and better MAS design shows measurable headroom.

### Microsoft Taxonomy of Failure Mode in Agentic AI Systems

- Existing failure modes seen in other AI systems (bias, hallucination) gain importance in agentic settings because of their impact or likelihood.
- Novel failure modes are unique to agents, such as failures in the communication flow between agents; memory poisoning is a highlighted case study ([Microsoft Security blog, April 2025](https://www.microsoft.com/en-us/security/blog/2025/04/24/new-whitepaper-outlines-the-taxonomy-of-failure-modes-in-ai-agents/)).
- The whitepaper is the risk register for agentic products. A v2.0 grounded in a year of red-team engagements adds modes such as MCP/plugin abuse and computer-use visual attacks (as of December 2026, [v2.0 PDF](https://cdn-dynmedia-1.microsoft.com/is/content/microsoftcorp/microsoft/bade/documents/products-and-services/en-us/security/Taxonomy-of-Failure-Modes-in-Agentic-AI-Systems-v2-0.pdf)).

### Characterizing Faults in Agentic AI (arXiv:2603.06847)

- An empirical study of 385 faults from 40 repositories yields 34 fault types in four architectural dimensions.
- Faults show up in structured-output interpretation, tool calls, runtime execution, and exception handling, with root causes such as schema mismatches, dependency drift, and state management complexity. Not just "bad model output."

### LLM Agent Hallucinations Survey (arXiv:2509.18970)

Among its triggering causes, inadequate comprehension shows up mainly as two manifestations:

1. **Instruction-following Deviation** — agent doesn't follow the system prompt.
2. **Long-range Contextual Misuse** — agent forgets or misapplies context from earlier turns.

Sub-intention errors: Omission (missed step), Redundancy (repeated step), Disorder (out-of-order steps).

### The five industry-recurring modes

Practitioner write-ups commonly converge on:

1. **Hallucinated actions.** Agent invokes a tool that doesn't exist or fabricates arguments.
2. **Scope creep.** Agent expands task beyond the user's ask (creates extra PRs, sends extra emails).
3. **Cascading errors.** One wrong call triggers downstream effects. For example, a hallucinated SKU that flows into several downstream API calls becomes a multi-system incident.
4. **Context loss.** Long-horizon tasks forget early-turn constraints.
5. **Tool misuse.** Calls the right tool with wrong arguments, or the wrong tool entirely.

Cascading is the killer. Agents cannot distinguish "I failed" from "the task is impossible" and often hallucinate a success message on 400 errors to close the loop.

### Mitigation: gates at every step

Automated verification gates at every step of a reasoning chain, checking factual grounding against environment state. Concretely:

- Per-step safety classifier ([Computer Use: Claude, OpenAI CUA, Gemini](#/study/ai/scratch-14-21-computer-use-agents)).
- Tool-call argument validation ([Tool calling](#/study/ai/ai-tool-calling)).
- Cross-check retrieved content against known facts ([Self-Refine and CRITIC: Iterative Output Improvement](#/study/ai/scratch-14-05-self-refine-and-critic), CRITIC).
- Detect success hallucination by re-probing state (was the file actually created?).

### Where failure monitoring goes wrong

- **Tagging only crashes.** Most agent failures produce valid-looking output. Need content-level checks.
- **No baseline.** Drift detection needs a last-known-good; without it you cannot say "this is getting worse."
- **Over-alerting.** Every failure produces a page. Cluster and rate-limit.

## Build It

`code/main.py` implements a stdlib failure-mode tagger:

- A synthetic trace dataset covering the five modes.
- Detector functions per mode (signature patterns on tool calls, outputs, repeat actions).
- A tagger that labels each trace and reports mode distribution.

Run it:
```
python3 code/main.py
```
Output: per-trace labels + aggregate distribution, a cheap reproduction of what Phoenix's trace clustering surfaces.

## Use It

- **Phoenix** for production drift clustering ([Observability and tracing for LLM apps](#/study/ai/ai-observability)).
- **Langfuse** for session replay + annotation.
- **Custom** for domain-specific signatures your observability platform can't detect.

## Ship It

`outputs/skill-failure-detector.md` generates failure-mode detectors tailored to your domain, wired to a trace store.

Source: [AI Engineering from Scratch, phase 14, 26-failure-modes-agentic](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/26-failure-modes-agentic), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What is MAST's (formerly MASFT) central claim?
A: Many multi-agent failures come from system design, not just base-model limits. Simple fixes like clearer role specs and better orchestration do not remove them; better MAS design has measurable headroom.
Q: Which is NOT one of the five recurring industry failure modes the lesson lists?
A: Embedding versioning. The five are hallucinated actions, scope creep, cascading errors, context loss, tool misuse.
Q: What is a cascading error in this lesson?
A: One wrong call triggers downstream effects across systems (a hallucinated SKU flowing into several downstream API calls). Cascades amplify a single bad call into a multi-system incident; especially severe when agents fake success.
Q: Which two comprehension manifestations does the LLM Agent Hallucinations Survey list?
A: Instruction-following Deviation and Long-range Contextual Misuse. Hallucinations show up as either ignoring system prompt or forgetting/misapplying earlier-turn context.
Q: What does success hallucination mean?
A: The agent returns a success message even though the target state did not change (often on a 400 from a tool). Re-probe environment state; agents commonly fake completion when they cannot distinguish 'I failed' from 'impossible'.
Q: Why is tagging only crashes insufficient?
A: Most agent failures produce valid-looking output that does not crash; content-level checks are needed. Crash-based monitoring misses the bulk of agent failures, which are content-shaped.
Q: What mitigation does the lesson recommend at every step of a reasoning chain?
A: Automated verification gates that check factual grounding against environment state. Per-step gates (safety classifier, argument validation, CRITIC, state re-probe) catch failures before they cascade.
```

===DEEPER===
## Exercises

1. Add a detector for "success hallucination": agent returns success but the target state is unchanged.
2. Tag 100 real traces from a product you've built. Which mode dominates? What's the cost of fixing it?
3. Implement a "cascade radius" metric: given a failure at step N, how many downstream steps did it affect?
4. Read MAST's 14 failure modes. Pick three that apply to your product. Write detectors.
5. Wire one detector into a CI job: fail the build if >=5% of traces tag a mode.

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| MAST (MASFT) | "Multi-agent failure taxonomy" | Berkeley 14-mode categorization |
| Cascading error | "Ripple failure" | One early mistake propagates through N steps |
| Context loss | "Forgot the constraint" | Long-horizon turn drops early-turn facts |
| Tool misuse | "Wrong tool / wrong args" | Valid call, wrong invocation |
| Success hallucination | "Faked completion" | Agent claims success on a 400; state unchanged |
| Scope creep | "Overreach" | Agent does more than asked |
| Instruction-following deviation | "Disobedience" | Ignores system prompt or user constraint |
| Sub-intention errors | "Plan bugs" | Omission, redundancy, disorder in plan execution |

## Further Reading

- [Cemri et al., Why Do Multi-Agent LLM Systems Fail? (MAST, arXiv:2503.13657)](https://arxiv.org/abs/2503.13657) — 14 failure modes, 3 categories
- [Microsoft, Taxonomy of Failure Mode in Agentic AI Systems](https://cdn-dynmedia-1.microsoft.com/is/content/microsoftcorp/microsoft/final/en-us/microsoft-brand/documents/Taxonomy-of-Failure-Mode-in-Agentic-AI-Systems-Whitepaper.pdf) — risk register
- [Arize Phoenix](https://arize.com/docs/phoenix) — drift clustering in practice
- [Anthropic, Building Effective Agents](https://www.anthropic.com/research/building-effective-agents) — when simpler patterns avoid modes entirely
