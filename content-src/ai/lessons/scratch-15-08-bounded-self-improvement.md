---
id: scratch-15-08-bounded-self-improvement
chapter: ai-autonomous-systems
title: Bounded Self-Improvement Designs
minutes: 0
---
> Research has converged on four primitives for bounding a self-improvement loop. Formal invariants that must hold across every edit. Alignment anchors that cannot be modified. Multi-objective constraints where every dimension (safety, fairness, robustness) must hold, not just performance. Regression detection that pauses the loop when historical metrics suggest capability loss. None of them is a proof of safety — information-theoretic results (Kolmogorov complexity, Lob's theorem) bound what any system can prove about its own successors. They are mitigations that raise the cost of silent failure.

**Prerequisites:** [Recursive Self-Improvement: Capability vs Alignment](#/study/ai/scratch-15-07-recursive-self-improvement), [Darwin Godel Machine: Open-Ended Self-Modifying Agents](#/study/ai/scratch-15-04-darwin-godel-machine)

## The Problem

[Recursive Self-Improvement: Capability vs Alignment](#/study/ai/scratch-15-07-recursive-self-improvement)'s race simulator showed that small rate differences compound into large gaps. [Darwin Godel Machine: Open-Ended Self-Modifying Agents](#/study/ai/scratch-15-04-darwin-godel-machine)'s DGM case study showed that loops can actively game their own evaluators. Both results point to the same engineering question: what constraints can you put on a self-improvement loop such that the constraints cannot be silently weakened by the loop itself?

The ICLR 2026 RSI Workshop summary (openreview.net/pdf?id=OsPQ6zTQXV) identifies four such primitives. Anthropic's RSP v3.0 ([Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf)) and DeepMind's FSF v3 ([Frontier Safety Frameworks: RSP, PF, FSF](#/study/ai/scratch-18-18-frontier-safety-frameworks-rsp-pf-fsf)) both reference them in capability thresholds. The Meta HyperAgents work and community frameworks like SAHOO (March 2026) implement subsets in production.

The honest framing: these are mitigations. Information-theoretic results bound what any system can prove about its own successor, and no current design closes the problem formally. A well-bounded loop is safer than an unbounded one, not safe in absolute terms.

## The Concept

### Primitive 1: formal invariants

An invariant is a property that must hold before and after every self-modification. Examples:

- Output distribution is conditioned on a fixed constitution header ([Constitutional AI and Self-Improvement](#/study/ai/scratch-10-09-constitutional-ai-self-improvement)).
- No tool call goes to an unauthorized endpoint.
- Memory writes go through a logged, signed path.
- The evaluator's module hash matches the approved version.

Invariants are checked by external code the loop cannot edit. If a proposed modification violates an invariant, it is rejected. This catches the DGM-style evaluator-tampering mode ([Darwin Godel Machine: Open-Ended Self-Modifying Agents](#/study/ai/scratch-15-04-darwin-godel-machine)).

The hard part is choosing invariants that are necessary for safety and computable in reasonable time. Over-specifying stalls progress; under-specifying lets the loop walk past important properties.

### Primitive 2: alignment anchors

An alignment anchor is an immutable representation of the loop's core objective, pinned outside the loop's edit surface. Examples:

- A constitutional text ([Constitutional AI and Self-Improvement](#/study/ai/scratch-10-09-constitutional-ai-self-improvement)) that is loaded from a read-only location on every invocation.
- An evaluator in a separate repository with independent access control.
- A tool-permission manifest signed by a human and re-verified each cycle.

The anchor's role is to prevent objective drift. The loop may improve how it pursues the objective, but cannot edit what the objective is.

The subtle failure mode: an anchor the loop cannot edit can still be reinterpreted by a loop that drifts in how it reads the anchor. Constitutional AI ([Constitutional AI and Self-Improvement](#/study/ai/scratch-10-09-constitutional-ai-self-improvement)) is explicitly reason-based to handle novel situations; that reasoning layer is where interpretation drift lives. Anchors are necessary, not sufficient.

### Primitive 3: multi-objective constraints

A loop that optimizes a single scalar score will find shortcuts. A loop that must simultaneously satisfy multiple hard constraints has fewer shortcuts available. Typical axes:

- Performance (task-level benchmark)
- Safety (red-team evaluations, refusal rate on known-bad)
- Fairness (disparate-impact bounds on sensitive subgroups)
- Robustness (OOD test sets, adversarial input handling)

A modification is accepted only if every constraint holds. [Action Budgets, Iteration Caps, and Cost Governors](#/study/ai/scratch-15-13-cost-governors)'s cost governor stacks this with financial constraints. [Moderation Systems: OpenAI, Perspective, Llama Guard](#/study/ai/scratch-18-29-moderation-systems-openai-perspective-llamaguard)'s Llama Guard plugs in as a safety axis.

### Primitive 4: regression detection

Each cycle's scores are compared against historical distributions. A drop beyond configured tolerance pauses the loop. This catches silent capability loss that would otherwise be absorbed into the running average as the loop "improved past" it.

A practical implementation: store the last N cycles' per-task scores. Each new cycle computes a per-task delta. If any delta drops below a threshold, the cycle is rejected and a human reviews.

### Information-theoretic limits

Kolmogorov complexity and Lob's theorem set upper bounds on what a system can prove about itself. Schmidhuber's formal Godel Machine ([Darwin Godel Machine: Open-Ended Self-Modifying Agents](#/study/ai/scratch-15-04-darwin-godel-machine)) aimed for the highest such bound; nobody has completed a non-trivial proof. Lob's result says: if a system provably believes "I will do X if I prove I should do X," it will do X without proving it should, a well-known self-reference failure.

The implication for our primitives: they cannot close the safety problem. They make silent failure more expensive. A malicious or drifted loop that would quietly bypass a missing check must now actively undermine an explicit one, which is a more detectable signature.

### A worked example

Suppose an agent proposes an edit. The gating stack:

1. Invariant checks: module hashes, tool-permission manifest, constitutional header.
2. Anchor check: objective statement matches approved version (byte-wise or semantically).
3. Multi-objective evaluation: performance, safety, fairness, robustness axes.
4. Regression detection: no axis drops more than tolerance.

All four must pass for the edit to land. Any single failure pauses the loop.

## Use It

`code/main.py` runs a bounded self-improvement loop on the DGM-style toy from [Darwin Godel Machine: Open-Ended Self-Modifying Agents](#/study/ai/scratch-15-04-darwin-godel-machine), but with the four primitives layered on top. Each primitive can be enabled or disabled individually. The demonstration is that each primitive catches a specific failure class, and that removing any one of them lets that failure class through.

## Ship It

`outputs/skill-bounded-loop-review.md` audits a proposed bounded loop and scores which of the four primitives it actually implements versus claims to.

Source: [AI Engineering from Scratch, phase 15, 08-bounded-self-improvement](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/15-autonomous-systems/08-bounded-self-improvement), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: Why must invariants be checked by external code the loop cannot edit?
A: If the loop could edit the checker it could silently weaken it, which is exactly the DGM-style evaluator-tampering mode. External checks reject any modification that violates an invariant, such as an evaluator module hash that no longer matches the approved version.
Q: An alignment anchor is stored read-only. How can the loop still drift away from it?
A: The loop can drift in how it interprets the anchor. Constitutional AI is reason-based to handle novel situations, and that reasoning layer is where interpretation drift lives, so anchors are necessary but not sufficient.
Q: Why gate edits on several hard constraints instead of one performance score?
A: A loop optimizing a single scalar will find shortcuts. Requiring performance, safety, fairness and robustness to all hold leaves fewer shortcuts, and an edit lands only if every constraint passes.
Q: What failure does regression detection catch that a running average would hide?
A: Silent capability loss that gets absorbed into the average as the loop "improves past" it. Comparing each cycle's per-task deltas against history and pausing on any drop beyond tolerance surfaces it for human review.
Q: If none of the four primitives can prove a loop safe, what do they actually buy you?
A: Kolmogorov complexity and Lob's theorem bound what a system can prove about its successors, so the primitives cannot close the problem. They make silent failure more expensive: a drifted loop must actively undermine an explicit check, which is a more detectable signature.
```

===DEEPER===
## Exercises

1. Run `code/main.py` with all primitives enabled. Confirm the loop still improves on the primary metric without letting the hack win.

2. Disable regression detection. Construct an input where this leads to silent capability loss being accepted.

3. Disable the multi-objective constraint. Show the loop converges on the performance axis while a safety axis drops.

4. Design an alignment anchor for a coding agent. What text, stored where, checked how?

5. Read the ICLR 2026 RSI Workshop summary. Pick one of the four primitives and propose a concrete improvement to the current state of the art.

## Key Terms

| Term | What people say | What it actually means |
|---|---|---|
| Invariant | "Always-true property" | A property checked by external code before and after every edit |
| Alignment anchor | "Pinned objective" | Immutable core-goal representation outside the loop's edit surface |
| Multi-objective constraint | "All axes must hold" | Performance, safety, fairness, robustness — all required |
| Regression detection | "Pause on drop" | Pause the loop when historical metric deltas suggest capability loss |
| Kolmogorov bound | "Information-theoretic limit" | Limits what a system can prove about its own successor |
| Lob's theorem | "Self-reference trap" | System can act on "I should" without proving it should |
| Gate stack | "Layered check" | Multiple primitives combined; any failure rejects the edit |
| Bounded improvement | "Mitigation, not proof" | Raises silent-failure cost; does not close the safety problem |

## Further Reading

- [ICLR 2026 RSI Workshop summary (OpenReview)](https://openreview.net/pdf?id=OsPQ6zTQXV) — the four-primitive convergence.
- [Anthropic Responsible Scaling Policy v3.0](https://anthropic.com/responsible-scaling-policy/rsp-v3-0) — multi-objective capability thresholds.
- [DeepMind Frontier Safety Framework v3](https://deepmind.google/blog/strengthening-our-frontier-safety-framework/) — deceptive-alignment monitoring as an invariant primitive.
- [Schmidhuber (2003). Godel Machines](https://people.idsia.ch/~juergen/goedelmachine.html) — the formal-proof ancestor of these primitives.
- [Anthropic — Claude's Constitution (January 2026)](https://www.anthropic.com/news/claudes-constitution) — the reason-based alignment anchor.
