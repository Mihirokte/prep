---
id: scratch-16-23-failure-modes-mast-groupthink
chapter: ai-multi-agent-and-swarms
title: Failure Modes: MAST, Groupthink, Monoculture, Cascading Errors
minutes: 0
---
> The reference taxonomy for 2026 is **MAST** (Cemri et al., NeurIPS 2025 Datasets and Benchmarks, arXiv:2503.13657), derived from 1642 execution traces across 7 popular open-source MAS frameworks showing a **41–86.7% failure rate**. It defines 14 failure modes in three categories. In the April 2025 version of the paper the split was: **Specification Issues** (41.77%, renamed **System Design Issues** in the final version) — role ambiguity, unclear task definitions; **Inter-Agent Misalignment** (36.94%) — communication breakdowns, state desync; **Task Verification** (21.30%) — missing validation, absent quality checks, premature termination. A 2025 risk-analysis report on governed multi-agent systems (arXiv:2508.05687) adds six failure modes, grouped here as the **Groupthink** family: monoculture collapse (same base model → correlated failures), conformity bias (agents reinforce each other's errors), deficient theory of mind, mixed-motive dynamics, inter-agent communication failures, cascading reliability failures. Cascading example: retry storms where a payment failure triggers order retries, which trigger inventory retries, which overwhelm inventory service (needs circuit breakers). Memory poisoning: one agent's hallucination enters shared memory, downstream agents treat it as fact; accuracy decays gradually, making root-cause diagnosis painful. **STRATUS** (NeurIPS 2025), a multi-agent system for cloud site reliability engineering, beats state-of-the-art SRE agents on failure-mitigation success by at least 1.5x using specialized detection, diagnosis, mitigation and undo agents. This lesson treats failure modes as first-class engineering targets.

**Prerequisites:** [Shared Memory and Blackboard Patterns](#/study/ai/scratch-16-13-shared-memory-blackboard), [Consensus and Byzantine Fault Tolerance for Agents](#/study/ai/scratch-16-14-consensus-and-bft), [Voting, Self-Consistency, and Debate Topology](#/study/ai/scratch-16-15-voting-debate-topology)

## Problem

Multi-agent systems fail 41-86.7% of the time on real tasks (Cemri et al. 2025 measured this across 7 open-source MAS). That is not debuggable by "just add more agents." The failures have structural causes. The MAST taxonomy gives you the categories. This lesson maps each category to a concrete detection, diagnosis, and mitigation pattern so the numbers stop looking arbitrary.

The 2026 production practice is to treat failure modes as design inputs. Your architecture is not "good enough" until you can point to each MAST category and name the mitigation you deployed.

## Concept

### MAST categories

**Specification Problems (41.77% of failures; MAST FC1, "System Design Issues").** The agent's task was not defined tightly enough. Examples:

- Role ambiguity: two agents both think they are the reviewer.
- Task underspecified: "summarize this" when the user wanted a specific angle.
- Success criteria implicit: the agent cannot tell if it succeeded.

Mitigations:
- Write explicit role contracts. Each agent's prompt states what it does *and what it does not do*.
- Acceptance tests per task. Before the agent starts, define "done looks like X."
- Pre-flight spec check: a separate agent reviews the task definition before dispatch.

**Coordination Failures (36.94%; MAST FC2, "Inter-Agent Misalignment").** Communication or state breakdowns.

Examples:
- Two agents update shared state without synchronization.
- Message lost between agents (queue failure, timeout).
- State drift: agent A thinks the task is done; agent B is still executing.

Mitigations:
- Versioned shared state with optimistic concurrency.
- Explicit acknowledgment for critical messages (retry until acked).
- Periodic state-sync checkpoints; detect drift early.

**Verification Gaps (21.30%; MAST FC3, "Task Verification").** No independent check on outputs.

Examples:
- One agent claims success; no one verifies.
- Chain of agents each trusts the prior's output.
- Test coverage missing on the emergent composed behavior.

Mitigations:
- Independent verifier agent ([Shared Memory and Blackboard Patterns](#/study/ai/scratch-16-13-shared-memory-blackboard)). Read-only, independent source access.
- Explicit handoff contract: "A's output must pass checker C before B starts."
- Outcome logging for post-hoc analysis.

### Groupthink family (arXiv:2508.05687)

"Risk Analysis Techniques for Governed LLM-based Multi-Agent Systems" (2025) examines six failure modes that appear when agents interact; five of them are related failures when agents homogenize, mimic or misread each other:

**Monoculture collapse.** Same base model or training data → correlated errors. When three agents share an LLM, they share its hallucinations.

**Conformity bias.** Agents adjust toward the loudest or most-confident peer, even when wrong.

**Deficient ToM.** Agents fail to model each other's beliefs; coordination falls apart ([Theory of Mind and Emergent Coordination](#/study/ai/scratch-16-18-theory-of-mind-coordination)).

**Mixed-motive dynamics.** Agents with partially-aligned incentives drift toward compromise-middle, which satisfies no one.

**Cascading reliability failures.** One component's error pattern triggers error patterns in dependent components.

The sixth, **inter-agent communication failures**, overlaps with MAST's coordination category.

### Cascading example — the retry storm

A classic 2026 incident pattern:
```
payment service fails 10% of requests
   ↓
order agent retries payment (exponential backoff but naive)
   ↓
each retry is a new order-inventory check
   ↓
inventory service sees 2x normal load
   ↓
inventory service starts timing out
   ↓
every order retries inventory check
   ↓
inventory service sees 10x normal load
   ↓
cluster goes down
```
The fix is classical: **circuit breakers**. When downstream error rate exceeds threshold, short-circuit with cached or default results. Plus capped retry budgets per request.

Circuit breakers are one of the few multi-agent failure mitigations you borrow directly from distributed systems without modification.

### Memory poisoning (revisited)

From [Shared Memory and Blackboard Patterns](#/study/ai/scratch-16-13-shared-memory-blackboard): one agent's hallucination becomes shared-memory fact; downstream agents reason on the poisoned fact. In MAST terms, this is a verification gap at the shared-memory layer.

Gradual accuracy decay is the symptom. You do not get a crash; you get slow drift that is hard to root-cause.

Mitigation: append-only log, provenance, unwritable verifier. Already covered in [Shared Memory and Blackboard Patterns](#/study/ai/scratch-16-13-shared-memory-blackboard).

### STRATUS — specialized SRE agents

STRATUS (Chen et al., NeurIPS 2025, arXiv:2506.02009) is a multi-agent system for autonomous site reliability engineering of cloud services. On the AIOpsLab and ITBench SRE benchmarks it beats state-of-the-art SRE agents on failure-mitigation success rate by at least 1.5x across GPT-4o, GPT-4o-mini and Llama 3. A deterministic state machine orchestrates four agents:

- **Detection agent.** Observes the system to identify failures and record the initial error state.
- **Diagnosis agent.** Localizes the failure and analyzes its root cause; read-only.
- **Mitigation agent.** Plans and executes mitigation actions as bounded transactions, checking pre- and post-conditions.
- **Undo agent.** Reverts an aborted transaction, so a mitigation that makes things worse is rolled back ("Transactional No-Regression").

The same pattern transfers to monitoring an agent system: a detection agent watches for symptoms (high disagreement, retry spikes, accuracy drift), a diagnosis agent maps them to a MAST category, and a mitigation step applies a fix that is checked and can be rolled back if symptoms do not clear. All roles can be LLM agents with specialized prompts.

### The failure-mode audit

A 2026 best practice is a quarterly (and per-major-release) failure-mode audit:

1. **Trace sample.** Collect ~1000 real execution traces.
2. **Categorize.** For each trace's failures, map to MAST + Groupthink categories.
3. **Compute failure-by-category rate.** Which categories dominate your system?
4. **Rank mitigations.** Which fix would eliminate the most failures?
5. **Pick 2-3 mitigations.** Implement; re-audit next quarter.

The discipline is more important than the specific choices. Without audits, failures blend into noise and never get systematically addressed.

### When systems fail silently

The most dangerous failure category is silent correctness failure. A system that fails loudly (crash, exception, alert) can be monitored. A system that produces plausible-but-wrong outputs cannot be detected by exception logs. This is why verification gaps are the most expensive category per-failure even though they are only 21.30% by count.

Invest in:
- Sample-based human review.
- Golden-dataset regression tests.
- Cross-agent cross-checking on important outputs.

### Failure vs slow failure

Some failures are immediate; some are slow. Immediate failures (timeout, schema mismatch, auth error) are cheap to detect. Slow failures (memory poisoning, monoculture drift, role ambiguity) are expensive to detect and prevent.

The 2026 engineering move: instrument slow-failure proxies so you can catch drift before it becomes a visible error. Agreement rate, retry rate, output-length distribution, and edit-distance between consecutive agent versions are all useful proxies.

## Build It

`code/main.py` implements:

- `FailureTaxonomy` — categorizes simulated incidents into MAST + Groupthink categories.
- `CircuitBreaker` — classic pattern; opens when error rate exceeds threshold.
- `RetryStormSimulator` — shows the cascading failure; toggles circuit breaker on / off.
- `DetectionAgent` — scripted STRATUS-style symptom matcher.

Run:
```
python3 code/main.py
```
Expected output:
- retry storm with no circuit breaker: inventory errors blow up (simulated).
- with circuit breaker: cap at threshold; degraded-mode responses served.
- detection agent flags the pattern and names the MAST category.

## Use It

`outputs/skill-mast-auditor.md` runs a MAST-style failure-mode audit on a multi-agent system. Traces → categorization → mitigation ranking.

## Ship It

Failure-mode discipline in production:

- **MAST audit per quarter.** Not annual. Categories shift as your system grows.
- **Circuit breakers everywhere.** Each outbound call to any dependent service. Default open threshold at 5-10% error rate.
- **Golden datasets.** Small, high-quality, hand-audited. Regression-test against them weekly.
- **STRATUS-style agents.** Detection, diagnosis and mitigation agents monitoring production, with every mitigation reversible. Start with the detection agent only; add diagnosis when symptoms are noisy.
- **Failure budget.** Explicit SLO for failure rate by category. Exceeding budget triggers a stop-shipping conversation.

Source: [AI Engineering from Scratch, phase 16, 23-failure-modes-mast-groupthink](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/16-multi-agent-and-swarms/23-failure-modes-mast-groupthink), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: Why are verification gaps the most expensive MAST category per failure even though they are only 21.30% by count?
A: They produce silent correctness failures: plausible but wrong outputs that exception logs and alerts cannot detect. Catching them takes sample-based human review, golden-dataset regression tests and cross-agent checking.
Q: Two agents both think they are the reviewer. Which MAST category is this, and how do you prevent it?
A: It is a specification problem (MAST's system design category), the largest category at 41.77% in the April 2025 version of the paper. Write explicit role contracts that say what each agent does and does not do, define acceptance tests per task, and run a pre-flight spec check before dispatch.
Q: How does a 10% payment failure rate take down the inventory service, and what stops it?
A: Naive retries turn each payment failure into new inventory checks, inventory load doubles, it starts timing out, every order retries again, and load hits 10x until the cluster falls over. Circuit breakers that short-circuit with cached or default results once the error rate passes a threshold, plus capped retry budgets per request, stop the cascade.
Q: Why instrument slow-failure proxies, and what are some examples?
A: Memory poisoning, monoculture drift and role ambiguity show up as gradual decay, not crashes, so they are expensive to catch late. Agreement rate, retry rate, output-length distribution and edit distance between consecutive agent versions can show drift before it becomes a visible error.
Q: What does each agent in STRATUS do?
A: The detection agent identifies failures and records the initial error state, the read-only diagnosis agent localizes the failure and finds its root cause, the mitigation agent plans and runs mitigation actions as bounded transactions, and the undo agent rolls back any transaction that makes things worse. STRATUS beats state-of-the-art SRE agents on mitigation success by at least 1.5x.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Confirm the circuit breaker caps the retry storm. Vary the failure threshold and observe the tradeoff.
2. Implement a **slow-failure proxy**: agreement rate across 3 parallel agents. When it drops sharply, trigger an alert. Simulate a monoculture drift by gradually correlating agent outputs.
3. Read Cemri et al. (arXiv:2503.13657). Pick one of their 7 MAS systems and map its top 3 failure categories. How do these compare to what MAST predicts?
4. Read the risk-analysis paper (arXiv:2508.05687). Identify which of its six failure modes is hardest to detect in production. Propose a proxy metric.
5. Design a STRATUS-style detection-diagnosis-mitigation-undo set of agents for a specific multi-agent system you know. Which symptoms does detection watch for? What mitigations does diagnosis recommend? How do you confirm they work, and how do you roll back when they do not?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| MAST | "The 2026 taxonomy" | Cemri 2025; 3 root categories + 14 sub-types of failures. |
| Specification Problem | "Role ambiguity" | Task or role under-defined; agents do not know what to do. |
| Coordination Failure | "State drift" | Communication or sync breakdown between agents. |
| Verification Gap | "No one checked" | Outputs accepted without independent validation. |
| Groupthink family | "Homogeneity failures" | Monoculture, conformity, deficient ToM, mixed-motive, cascading (plus inter-agent communication failures). |
| Monoculture collapse | "Same model, same hallucinations" | Correlated errors from shared base model or training data. |
| Retry storm | "Cascading error amplification" | One failure triggers retries which amplify load downstream. |
| Circuit breaker | "Fail fast on error rate" | Open when error rate exceeds threshold; short-circuit with default. |
| STRATUS | "Incident response agents" | Cloud SRE multi-agent system: detection, diagnosis, mitigation, undo agents. At least 1.5x mitigation success over prior SRE agents. |
| Memory poisoning | "Hallucinations propagate" | Shared-memory fact tainted; downstream agents reason on poison. |

## Further Reading

- [Cemri et al. — Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) — MAST taxonomy, NeurIPS 2025 Datasets and Benchmarks
- [Risk Analysis Techniques for Governed LLM-based Multi-Agent Systems](https://arxiv.org/abs/2508.05687) — monoculture, conformity and four more multi-agent failure modes
- [STRATUS — a multi-agent system for autonomous reliability engineering of clouds](https://arxiv.org/abs/2506.02009) — NeurIPS 2025 (detection, diagnosis, mitigation, undo)
- [Release It! — stability patterns (Nygard)](https://pragprog.com/titles/mnee2/release-it-second-edition/) — the canonical circuit-breaker reference
- [Anthropic — Multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) — production failure-mode notes
