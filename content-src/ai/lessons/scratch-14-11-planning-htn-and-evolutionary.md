---
id: scratch-14-11-planning-htn-and-evolutionary
chapter: ai-agent-engineering
title: Planning with HTN and Evolutionary Search
minutes: 0
---
> Symbolic planning handles the cases where the plan is provably correct. Evolutionary code search handles the cases where the fitness function is machine-checkable. ChatHTN (2025) and AlphaEvolve (2025) show what each unlocks when paired with an LLM.

**Prerequisites:** [ReWOO and Plan-and-Execute: Decoupled Planning](#/study/ai/scratch-14-02-rewoo-plan-and-execute)

## Learning Objectives

- Explain Hierarchical Task Networks: tasks, methods, operators, preconditions, effects.
- Describe ChatHTN's hybrid loop — symbolic search with LLM fallback decomposition.
- Explain AlphaEvolve's evolutionary loop and why it only works with a programmatic evaluator.
- Implement a toy HTN planner plus a toy evolutionary search in stdlib.

## The Problem

ReWOO ([ReWOO and Plan-and-Execute: Decoupled Planning](#/study/ai/scratch-14-02-rewoo-plan-and-execute)), Plan-and-Execute, and ReAct cover most agent planning. Two cases they don't cover well:

1. **Plans with provable correctness.** Scheduling, flight pathing, compliance workflows — the plan must be sound by construction. A fluent LLM plan that sometimes hallucinates a step is unacceptable.
2. **Optimizations with a machine-checkable fitness function.** Matrix multiplication, scheduling heuristics, compiler passes — the goal is not "a correct plan" but "the best plan."

HTN planning and AlphaEvolve solve the two different problems. Both use LLMs as amplifiers, not replacements.

## The Concept

### Hierarchical Task Networks

An HTN is:

- **Tasks** — compound (to be decomposed) and primitive (directly executable).
- **Methods** — ways to decompose a compound task into subtasks, with preconditions.
- **Operators** — primitive actions with preconditions and effects.
- **State** — a set of facts.

Planning: given a goal task and an initial state, find a decomposition into primitive operators whose preconditions are satisfied in sequence.

HTN is older than LLMs and still the reference for provably-correct plans.

### ChatHTN (Munoz-Avila et al., NeuS 2025)

ChatHTN (arXiv:2505.11814, presented at the 2nd International Conference on Neuro-symbolic Systems) interleaves symbolic HTN with ChatGPT queries:

1. Try to decompose the current compound task with existing methods.
2. If no method applies, ask the LLM: "how would you decompose `task` in state `s`?"
3. Translate the LLM response into a sequence of primitive tasks.
4. Append a verifier task that checks the compound task's effects actually hold; reject decompositions that fail it.
5. Recurse.

The paper's central claim: every plan produced is provably sound because LLM suggestions only enter as candidate decompositions, never as direct plan edits. The symbolic layer owns correctness; the LLM expands the method library.

Online method learning (arXiv:2511.12901, OpenReview `gwYEDY9j2x`, 2025 follow-up) adds a learner that generalizes LLM-produced decompositions into reusable methods using goal regression. The authors report fewer calls to ChatGPT while solving at least as many problems.

### AlphaEvolve (Novikov et al., 2025)

AlphaEvolve (arXiv:2506.13131, DeepMind, June 2025) is a different beast: evolutionary code search orchestrated by a Gemini 2.0 Flash/Pro ensemble.

Loop:

1. Start with a seed program + a programmatic evaluator (returns a fitness score).
2. Ensemble of LLMs proposes mutations.
3. Run mutations through the evaluator.
4. Keep the best; mutate again.

Published wins:

- First improvement over Strassen for 4x4 complex matrix multiplication in 56 years (48 scalar multiplications).
- 0.7% of Google's fleet-wide compute recovered on average via a data-center scheduling heuristic (Borg).
- 32% speedup of a FlashAttention kernel for the configuration of interest.

The hard constraint: the fitness function must be machine-checkable. Evolutionary search over prose answers does not converge.

### When to use which

| Problem class | Use | Why |
|---------------|-----|-----|
| Scheduling with hard constraints | HTN + ChatHTN | Provable soundness |
| Compiler optimization | AlphaEvolve | Machine-checkable fitness |
| Multi-step task execution | ReAct / ReWOO | LLM in the loop, no formal guarantees |
| Code improvement with tests | AlphaEvolve | Tests are the evaluator |
| Policy-bound automation | HTN | Preconditions encode policy |

### Where this pattern goes wrong

- **HTN without operators.** Without precondition/effect schemas the soundness claim collapses. ChatHTN's "LLM suggests decomposition" requires the schema to reject invalid moves.
- **AlphaEvolve without a real evaluator.** "Ask the LLM if the code is better" is not a fitness function. The evaluator must be deterministic and fast.
- **Over-engineering.** Most agent tasks don't need either. Reach for ReAct or ReWOO first.

## Build It

`code/main.py` implements two toys:

- A stdlib HTN planner with operators, methods, preconditions, effects, and a `LLMFallback` that kicks in when no method matches a compound task. The "LLM" is a scripted decomposer so the planner runs offline.
- A stdlib evolutionary search over arithmetic programs: grow expressions whose output minimizes `|f(x) - target|` over a test set. Evaluator is deterministic.

Run it:
```
python3 code/main.py
```
The trace shows the HTN planner decomposing a compound task (with a mid-plan LLM fallback) and the evolutionary loop converging on a target expression.

## Use It

- **HTN planners** — `pyhop`, `SHOP3`, or build your own for domain-specific policy enforcement.
- **ChatHTN** — research code; the pattern (symbolic + LLM fallback) ports cleanly to any HTN planner.
- **AlphaEvolve** — DeepMind paper; the pattern (ensemble + evaluator) is reproducible. Google made it generally available on Google Cloud's Gemini Enterprise Agent Platform in July 2026 ([Google announcement](https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/alphaevolve-on-cloud/)). [OpenEvolve](https://github.com/algorithmicsuperintelligence/openevolve) is an open-source implementation.
- **Agent frameworks** — none of the general agent frameworks in this chapter ship first-class HTN or AlphaEvolve-style search. Build it as a subagent or a background worker.

## Ship It

`outputs/skill-hybrid-planner.md` generates a hybrid planner scaffold (HTN or evolutionary) with the LLM role explicitly scoped.

Source: [AI Engineering from Scratch, phase 14, 11-planning-htn-and-evolutionary](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/11-planning-htn-and-evolutionary), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What does an HTN add over a free-form LLM plan?
A: Provable correctness when operator preconditions and effects are enforced. HTN's symbolic operators with preconditions and effects guarantee soundness by construction.
Q: Which problem class is AlphaEvolve built for?
A: Optimizations with a machine-checkable, deterministic fitness function. Evolutionary search needs a deterministic evaluator; AlphaEvolve targets domains where one exists.
Q: How does ChatHTN preserve plan soundness while using an LLM?
A: LLM suggestions only enter as candidate decompositions, validated against the operator schema; the symbolic layer owns correctness. The LLM expands the method library but cannot bypass operator preconditions and effects.
Q: Which AlphaEvolve result does the lesson cite?
A: First improvement over Strassen for 4x4 complex matrix multiplication in 56 years. AlphaEvolve found 48 scalar multiplications for 4x4 complex matmul, the first improvement on Strassen in 56 years.
Q: Which element of an HTN is a primitive directly-executable action with preconditions and effects?
A: Operator. Operators are the primitives; methods decompose compound tasks; state is a set of facts.
Q: What is the lesson's warning about AlphaEvolve without a real evaluator?
A: Asking an LLM whether the code is better is not a fitness function; the evaluator must be deterministic and fast. Without a deterministic evaluator the search has no signal to converge on.
Q: When should you reach for ReAct or ReWOO instead of HTN or AlphaEvolve?
A: When you do not need formal soundness or a machine-checkable fitness; most agent tasks land here. The lesson explicitly warns against over-engineering: most tasks do not need formal planning or evolutionary search.
```

===DEEPER===
## Exercises

1. Extend the HTN planner with backtracking: when an operator's postcondition fails at runtime, roll back and try the next method.
2. Add a LLM-method cache to ChatHTN: when the LLM decomposes task `T` in state pattern `P`, store the result. Re-check the method library first on the next call.
3. Swap the evolutionary search evaluator to a real test suite. Evolve a sort function that passes 20 test cases; report generations to convergence.
4. Read AlphaEvolve's evaluator design notes. Design an evaluator for a domain you care about (SQL query optimization, test-suite minimization, deployment YAML).
5. Combine: use HTN to decompose a compound task into subtasks, then use evolutionary search on each subtask's primitive operator. Where does it shine, where does it over-engineer?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| HTN | "Hierarchical planner" | Task decomposition with operators, preconditions, effects |
| Method | "Decomposition rule" | Way to break a compound task into subtasks |
| Operator | "Primitive action" | Concrete step with precondition and effect |
| ChatHTN | "LLM + HTN" | Symbolic planner asks LLM when no method matches |
| AlphaEvolve | "Evolutionary code search" | Ensemble LLMs mutate code; deterministic evaluator selects |
| Fitness function | "Evaluator" | Deterministic, machine-checkable score over outputs |
| Online method learning | "Cached LLM decomposition" | Store + generalize LLM plans to cut query cost |

## Further Reading

- [Munoz-Avila et al., ChatHTN (arXiv:2505.11814)](https://arxiv.org/abs/2505.11814) — symbolic + LLM hybrid planner
- [Novikov et al., AlphaEvolve (arXiv:2506.13131)](https://arxiv.org/abs/2506.13131) — evolutionary code search with LLM mutations
- [Anthropic, Building Effective Agents](https://www.anthropic.com/research/building-effective-agents) — when to reach for a planner vs a simple loop
