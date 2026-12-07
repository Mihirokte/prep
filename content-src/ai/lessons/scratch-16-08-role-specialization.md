---
id: scratch-16-08-role-specialization
chapter: ai-multi-agent-and-swarms
title: Role Specialization: Planner, Critic, Executor, Verifier
minutes: 0
---
> The most common multi-agent decomposition in 2026: one agent plans, one executes, one critiques or verifies. MetaGPT (arXiv:2308.00352) formalizes this as SOPs encoded into role prompts — Product Manager, Architect, Project Manager, Engineer, QA Engineer — following `Code = SOP(Team)`. ChatDev (arXiv:2307.07924) chains CEO, CTO, programmer, reviewer and tester agents through design, coding and testing phases in a "chat chain" with "communicative dehallucination" (agents explicitly request missing details). The verifier is load-bearing: task verification is one of the three failure categories in Cemri et al.'s MAST taxonomy (arXiv:2503.13657), and adding a task-objective verification step to ChatDev raised its task success by 15.6% in their intervention study. CrewAI's PwC case study reports code-generation accuracy rising from about 10% to 70%+ once agents that generate, execute and iteratively validate code were added.

**Prerequisites:** [The Multi-Agent Primitive Model](#/study/ai/scratch-16-04-primitive-model), [Supervisor / Orchestrator-Worker Pattern](#/study/ai/scratch-16-05-supervisor-orchestrator-pattern)

## Problem

Generic multi-agent systems produce generic output. Three coders in a group chat write three flavors of the same mediocre code. You can add more agents, add more rounds, and still not cross the quality threshold.

The fix is not more agents — it is *different* agents. Assign distinct roles. Give the critic tools the planner does not have. Give the verifier an objective test suite. Now the system has internal disagreement with grounded correction, not just parallel guessing.

## Concept

### The four canonical roles

**Planner.** Reads the goal, produces a step list or a spec. Tools: knowledge retrieval, docs. Output: structured plan.

**Executor.** Reads one plan step at a time, produces the artifact. Tools: the actual work tools (code compiler, shell, API client). Output: the artifact.

**Critic.** Reads the executor's output against the planner's intent. Tools: read-only access to the artifact, static analysis. Output: accept/reject with reasons.

**Verifier.** Reads the artifact and runs a deterministic check. Tools: test runner, type checker, schema validator. Output: pass/fail with evidence.

Critic is subjective, opinionated, often LLM-based. Verifier is objective, deterministic, often code-based. They are not the same role.

### MetaGPT's SOP pattern

MetaGPT (arXiv:2308.00352) encodes software engineering SOPs as role prompts:

- **Product Manager** writes the PRD.
- **Architect** produces the system design.
- **Project Manager** splits tasks.
- **Engineer** implements.
- **QA Engineer** runs tests.

Each role has a strict input/output schema. The role prompt says what the role *is* and what it *must produce*. The `Code = SOP(Team)` formulation — deterministic SOPs turn a team of LLMs into a predictable pipeline.

### ChatDev's communicative dehallucination

ChatDev adds a key move: when the assistant role needs a specific detail that was not in its instructions, it explicitly asks the instructor role before continuing. This prevents the classic LLM failure of plausibly inventing the detail.

Implementation: the role prompt includes "when you need specific information you were not given, ask the relevant role by name before producing output."

### Why verifier matters most

Cemri et al. (MAST) annotated 1642 multi-agent execution traces across seven frameworks. Task-verification failures (premature termination, no or incomplete verification, incorrect verification) made up 23.5% of the failures, and the paper finds that many existing verifiers perform only superficial checks (does the code compile?) even when prompted to verify thoroughly (as of the October 2025 v3, [arXiv:2503.13657](https://arxiv.org/abs/2503.13657)). Verification is the load-bearing role.

CrewAI's PwC case study reports that code-generation accuracy moved from roughly 10% to 70%+ after PwC re-engineered the workflow around agents that generate, execute and iteratively validate code. That is a vendor case study, not a controlled experiment, but it points the same way.

### Critic vs verifier

- A critic is an LLM reviewing an artifact for quality. Subjective. Can be fooled by plausible prose.
- A verifier is a deterministic program running on the artifact. Objective. Gives pass/fail with evidence.

Use both. Critic catches taste issues the verifier cannot articulate. Verifier catches bugs the critic cannot see because they show up only at runtime.

### The anti-pattern

Every role in your system is an LLM and every role's output is "looks good to me." Classic MAST failure mode. Add at least one verifier whose pass/fail is decided by code, not by an LLM.

### Framework mappings

- **CrewAI** — `Agent(role, goal, backstory)` is the textbook specialization surface.
- **LangGraph** — nodes can have specialized prompts; edges enforce the pipeline.
- **AutoGen** — role-specific ConversableAgents with one-word names in a GroupChat.
- **OpenAI Agents SDK** — handoff tools between role-specialized Agents.

## Build It

`code/main.py` implements a 4-role pipeline building a simple Python function:

- **Planner** produces a spec.
- **Executor** generates a code string.
- **Critic** (LLM-simulated) flags obvious issues.
- **Verifier** runs the generated code in a sandbox (`exec`) against a test case.

Demo runs twice: once where the executor produces correct code (critic + verifier both pass), once where the executor produces off-spec code (critic misses the bug because it looks plausible, verifier catches it because the test fails).

Run:
```
python3 code/main.py
```

## Use It

`outputs/skill-role-designer.md` takes a task and produces the role roster (3-5 roles), the input/output schema per role, and the verifier check. Use this before wiring agents into a framework.

## Ship It

Checklist:

- **At least one deterministic verifier.** Never all-LLM.
- **Explicit I/O schema per role.** The planner returns a spec, not prose; the executor reads that schema.
- **Communicative dehallucination.** Executor must ask the planner when info is missing; never invent it.
- **Critic/verifier ordering.** Run critic first (cheap, catches design issues), verifier second (slow, catches bugs).
- **Loop budget.** Max 2 critic-executor revision rounds before escalating to human.

Source: [AI Engineering from Scratch, phase 16, 08-role-specialization](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/16-multi-agent-and-swarms/08-role-specialization), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: How do a critic and a verifier differ, and why use both?
A: A critic is a subjective LLM reviewer that catches taste and design issues but can be fooled by plausible prose. A verifier is a deterministic program such as a test runner that gives pass/fail with evidence and catches bugs that only appear at runtime.
Q: Every role in your pipeline is an LLM that answers "looks good to me". What is wrong and how do you fix it?
A: It is the classic MAST all-LLM anti-pattern: nothing objectively checks the artifact, and task-verification failures were 23.5% of the failures across the 1642 traces Cemri et al. annotated. Add at least one verifier whose pass/fail is decided by code.
Q: What failure does ChatDev's communicative dehallucination prevent?
A: It prevents the executor from plausibly inventing a detail the plan did not give. The role prompt makes the executor ask the relevant role by name for missing information before producing output.
Q: Why run the critic before the verifier, and why cap revision rounds?
A: The critic is cheap and catches design issues first, while the verifier is slower and catches bugs. Capping critic-executor revisions at 2 rounds before escalating to a human stops endless revision loops.
Q: Why does adding more generic agents not fix mediocre output?
A: Three generic coders produce three flavors of the same mediocre code. Distinct roles with different tools, such as a verifier with an objective test suite, create grounded correction instead of parallel guessing.
```

===DEEPER===
## Exercises

1. Run `code/main.py` and observe how the verifier catches the bug the critic missed. Add a static-analysis check (count occurrences of `return`) as an additional verifier. What does it catch that the runtime test misses?
2. Add a 5th role: "requirements analyst" that translates user wish into planner-ready spec. What communicative dehallucination requests should flow up to it?
3. Read MetaGPT Section 3 ("Agents"). List the input/output schema of each of MetaGPT's 5 roles.
4. Read ChatDev's chat-chain diagram (arXiv:2307.07924 Figure 2). Identify where communicative dehallucination breaks a loop that would otherwise be infinite.
5. PwC's reported jump (10% to 70%+) came with a generate-execute-validate loop. Hypothesize three tasks where adding a verifier would not help — where deterministic checking of correctness is impossible or prohibitively expensive.

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Role specialization | "Different agents, different jobs" | Distinct system prompts tuned for planner/executor/critic/verifier roles. |
| SOP pattern | "Encoded standard operating procedure" | MetaGPT's framing: strict I/O schemas per role turn a team into a pipeline. |
| Communicative dehallucination | "Ask before inventing" | ChatDev pattern: executor asks planner when a detail is missing rather than making one up. |
| Critic | "LLM reviewer" | Subjective, opinionated reviewer. Catches taste issues. Can be fooled by plausible prose. |
| Verifier | "Deterministic check" | Code-based pass/fail. Test runner, type checker, schema validator. Cannot be fooled. |
| Verification gap | "No one checked" | MAST's task-verification category: 23.5% of failures in its 1642 annotated traces. Answer shipped without a check that would have caught the bug. |
| Revision loop | "Critic sends it back" | Critic rejection triggers executor re-run with feedback. Needs a budget. |
| All-LLM anti-pattern | "Looks good to me" | Every role is an LLM, no deterministic check. Classic MAST failure. |

## Further Reading

- [Hong et al. — MetaGPT: Meta Programming for A Multi-Agent Collaborative Framework](https://arxiv.org/abs/2308.00352) — the SOP-as-role-prompt reference paper
- [Qian et al. — ChatDev: Communicative Agents for Software Development](https://arxiv.org/abs/2307.07924) — chat chain + communicative dehallucination
- [Cemri et al. — Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) — MAST taxonomy; task verification is 23.5% of failures in v3
- [CrewAI docs — Agent roles](https://docs.crewai.com/en/introduction) — production role specification surface
- [CrewAI case study — PwC](https://crewai.com/case-studies/pwc-accelerates-enterprise-scale-genai-adoption-with-crewai) — the source of the 10% to 70%+ code-generation figure
