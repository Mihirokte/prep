---
id: scratch-16-15-voting-debate-topology
chapter: ai-multi-agent-and-swarms
title: Voting, Self-Consistency, and Debate Topology
minutes: 0
---
> The cheapest aggregation: sample N independent agents, majority-vote. Wang et al. 2022 self-consistency did this with one model sampled N times. Multi-agent extends it with **heterogeneous** agents to escape monoculture — different models, different prompts, different temperatures, different contexts. Beyond majority vote, debate topology matters: MultiAgentBench (arXiv:2503.01935, ACL 2025) evaluated star / chain / tree / graph coordination and found **graph best for research**, with a "coordination tax" as teams grow (overall milestone KPI fell as agents were added from 1 to 7). AgentVerse (ICLR 2024) documents three emergent patterns — volunteer, conformity and destructive behaviors — and conformity is both a feature (aligning a drifting agent with the group goal) and a risk (groupthink, [Evaluation and Coordination Benchmarks](#/study/ai/scratch-16-24-evaluation-coordination-benchmarks)). This lesson maps the topology space, builds each variant, and measures the coordination tax.

**Prerequisites:** [Society of Mind and Multi-Agent Debate](#/study/ai/scratch-16-07-society-of-mind-debate), [Consensus and Byzantine Fault Tolerance for Agents](#/study/ai/scratch-16-14-consensus-and-bft)

## Problem

Debate can improve accuracy (Du et al., arXiv:2305.14325). It can also degrade it. Whether debate helps depends on four structural choices:

1. Who talks to whom (topology).
2. How many rounds (Du 2023: both rounds and agents matter independently).
3. Whether agents are heterogeneous (different base models break monoculture).
4. Whether an adversarial voice is present (steel-manning vs. straw-manning).

Teams that bolt "run 5 agents and vote" onto a task often regress vs. a single agent. The failures are not random. They track topology and heterogeneity. This lesson is the topology map.

## Concept

### Self-consistency, the single-model baseline

Wang et al. 2022 ("Self-Consistency Improves Chain of Thought Reasoning") sampled the same model N times at temperature > 0 and majority-voted on reasoning-path answers. The result on GSM8K: sampling 40 reasoning paths gave +17.9% absolute accuracy over a single greedy chain-of-thought decode. Self-consistency is the single-agent precursor to multi-agent voting.

Limit: self-consistency uses one base model. Errors are correlated by construction. If the model has a systematic bias, all N samples share it.

### Multi-agent vote, the heterogeneous extension

Replace N samples with N *different* agents. Different base models (Claude, GPT, Llama), different prompts, different tool access. The benefit: uncorrelated errors. The cost: different agents cost different amounts; coordinating them adds overhead.

There is no single canonical name for heterogeneous debate. One named example is **A-HMAD** (Adaptive Heterogeneous Multi-Agent Debate, 2025, [Journal of King Saud University CIS](https://link.springer.com/10.1007/s44443-025-00353-3)), which combines diverse specialized agents, dynamic debate routing and a learned consensus mechanism to reduce correlated errors from monoculture collapse.

### The four topologies
```
star                chain               tree                graph

    ┌─A─┐           A─B─C─D         ┌──A──┐              A───B
    │   │                           │     │              │ × │
    B   C                           B     C              D───C
    │   │                          / \   / \
    D   E                         D   E F   G           (fully connected)
```
Star: one hub, all others talk only to hub. Equivalent to supervisor-worker without back-channel.
Chain: linear, each agent sees the prior one's output. Pipeline-like.
Tree: hierarchical, used by hierarchical agent systems ([Hierarchical Architecture and Its Failure Mode](#/study/ai/scratch-16-06-hierarchical-architecture)).
Graph: any-to-any. Includes fully-connected clique and arbitrary DAGs.

### The coordination tax (MultiAgentBench)

MultiAgentBench (MARBLE, ACL 2025, arXiv:2503.01935) covers six scenarios (research, Minecraft, database error analysis, coding, Werewolf, bargaining) and compared star, chain, tree and graph protocols in the research scenario. Key measured results:

- **Graph** topology wins on research tasks, with the best task performance, planning efficiency and token usage. Information flows any-to-any; agents can critique each other.
- **Star** reached task scores similar to graph. Hub filters and consolidates.
- **Tree** did worst: highest token consumption and the lowest task and coordination scores.
- **Chain** is described as suited to tasks with sequential dependencies, at the cost of parallelism.
- **Coordination tax.** In an ablation with 1, 3, 5 and 7 agents, overall milestone KPI fell as agents were added. Coordination score jumped from 1 to 3 agents while task score rose only gradually.

The team-size ceiling is empirical, not fundamental. One plausible cause is context capacity: each agent's context fills with peers' outputs, and the marginal value of adding agent N+1 drops once everyone can see everyone.

### Multi-Agent Debate Strategies ("Should we be going MAD?")

arXiv:2311.17371 (Smit et al., 2023) benchmarks MAD strategies against other prompting strategies on cost, time and accuracy. Its key finding: MAD systems in their current form do not reliably outperform self-consistency or ensembling over multiple reasoning paths. With hyperparameter tuning some MAD systems, such as Multi-Persona (one agent argues against the other), do better, and adjusting how strongly agents are pushed to agree lifted debate above every non-debate protocol the authors tested. MAD is more sensitive to settings, not inherently worse.

### AgentVerse emergent patterns

AgentVerse (ICLR 2024, https://proceedings.iclr.cc/paper_files/paper/2024/file/578e65cdee35d00c708d4c64bce32971-Paper-Conference.pdf) documents three behaviors that emerge from multi-agent collaboration (observed mainly in Minecraft and tool-use tasks) even without explicit design:

- **Volunteer.** An agent offers its time, resources or help to peers unprompted ("I can help gather that"). Useful: it speeds up the shared goal.
- **Conformity.** An agent that drifted off-task adjusts its behavior to the group goal after others critique it. AgentVerse frames this as positive, but the same pressure is the debate-equivalent of sycophancy when the critic is wrong ([Consensus and Byzantine Fault Tolerance for Agents](#/study/ai/scratch-16-14-consensus-and-bft)); AgentVerse itself saw GPT-3.5 group discussion lower math-reasoning accuracy because of incorrect agent feedback.
- **Destructive.** An agent occasionally takes harmful shortcuts, such as harming other agents or destroying a village library to get materials.

Conformity under wrong critique is why debate-until-agreement rewards bullies. Bounded rounds with a separate judge mitigate.

### Heterogeneity: the actual knob that moves accuracy

A systematic evaluation of 5 MAD methods across 9 benchmarks and 4 foundation models ([arXiv:2502.08788](https://arxiv.org/abs/2502.08788), 2025) found MAD often fails to beat Chain-of-Thought and Self-Consistency even with more inference compute, and found model heterogeneity consistently improved every MAD framework tested. The intuition is monoculture: each new independent-error source is worth more than an additional correlated sample.

In the limit, heterogeneity beats numerosity on tasks with clean ground truth: diverse models are worth more than extra copies of one model.

### Jury methods

The Sibyl framework (arXiv:2407.10718), guided by Minsky's Society of Mind, adds a multi-agent debate-based "jury" that self-refines the final answer before it is returned. Unlike plain majority vote, a jury has roles: its minimal version has an Actor that answers and explains its reasoning, and a Critic that looks for logical errors. Jury methods are a midpoint between plain vote (cheap, monoculture-prone) and full MAD (expensive, conformity-prone).

### When vote-with-debate dominates

- The question has ground truth (fact, math, code behavior). Vote convergence is meaningful.
- Agents can access different sources or tools (heterogeneity is available).
- Rounds are bounded (2-3 typical) and there is a separate judge or verifier.
- Budget allows 3-5 agents. Beyond 5-7 on graph topology, coordination tax dominates.

### When vote-with-debate hurts

- The question is opinion-shaped. Agents converge to whichever answer looks most confident, not most correct.
- All agents share a base model. Monoculture makes consensus meaningless.
- Rounds are unbounded. Conformity wins every time.
- The task is simple. A single agent with self-consistency at N=5 is cheaper and as accurate.

## Build It

`code/main.py` implements:

- `run_star(agents, hub, question)` — hub polls each worker, aggregates.
- `run_chain(agents, question)` — sequential refinement.
- `run_tree(root, children, question)` — hierarchical with depth-2 aggregation.
- `run_graph(agents, question, rounds)` — all-to-all debate, bounded rounds.
- A scripted heterogeneity dial: each agent has an `error_bias` indicating its systematic wrongness.
- A measurement harness that runs each topology at N=3, 5, 7 and reports (accuracy, total_tokens, wallclock_simulated).

Run:
```
python3 code/main.py
```
Expected output: a table of topology × N → (accuracy, tokens, latency). Graph wins at N=3-5 on the research-style tasks; star wins on the fast-factual tasks; graph at N=7 shows the coordination tax (latency inflates faster than accuracy).

## Use It

`outputs/skill-topology-picker.md` is a skill that reads a task description and recommends a topology (star / chain / tree / graph), an N (number of agents), a heterogeneity profile (base models to use), and a round bound.

## Ship It

For any ensemble:

- Start with **self-consistency at N=5** using one strong base model. It is the cheap baseline.
- Upgrade to **heterogeneous voting at N=3** if accuracy matters. Measure the delta.
- Only upgrade to **debate topology** if the task has structure (research, multi-step) and bounded rounds are feasible.
- Always log the minority cluster. When a minority is persistently right, you have a diversity signal.
- Benchmark wall-clock and tokens alongside accuracy. "Better accuracy at 10x cost" is a business decision.

Source: [AI Engineering from Scratch, phase 16, 15-voting-debate-topology](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/16-multi-agent-and-swarms/15-voting-debate-topology), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: Why does swapping one agent for a different base model usually help more than adding one more agent?
A: Self-consistency and same-model ensembles have correlated errors by construction, so another copy adds little. Each new independent-error source is worth more, which is why a 2025 evaluation found model heterogeneity consistently improved every MAD framework it tested.
Q: What did MultiAgentBench find when it compared topologies in its research scenario?
A: Graph won, with the best task performance, planning efficiency and token usage, because agents can critique any-to-any. Star reached similar task scores, and tree did worst, with the highest token use and the lowest task and coordination scores.
Q: What is the coordination tax, and what did MultiAgentBench's agent-count ablation show?
A: Adding agents raises cost and coordination overhead faster than quality. Going from 1 to 7 agents, overall milestone KPI fell, while coordination score improved mostly from 1 to 3 agents. Each agent's context fills with peers' outputs, so the marginal value of one more agent drops once everyone sees everyone.
Q: When does multi-agent debate tend to lose to plain self-consistency?
A: In its untuned form, MAD does not reliably beat self-consistency or multi-path ensembling. Tuned variants such as Multi-Persona, where one agent argues against the other, and adjusting how strongly agents are pushed to agree can make debate win, and heterogeneous models help consistently.
Q: Why is AgentVerse's conformity behavior a reason to bound debate rounds and add a separate judge?
A: Conformity means an agent adjusts to the group after critique. That helps when the critic is right, but the same pressure pulls agents toward a wrong critic, so debate-until-agreement rewards bullies. Bounded rounds with a separate judge limit that pressure.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Plot the coordination-tax curve for graph topology: accuracy vs N, tokens vs N. At what N does the curve inflect?
2. Implement A-HMAD: three agents with deliberately different biases. How does the all-same-bias baseline compare to A-HMAD on the monoculture attack from [Consensus and Byzantine Fault Tolerance for Agents](#/study/ai/scratch-16-14-consensus-and-bft)?
3. Add a "judge" role to the graph topology that does not vote, only scores the final consensus. Does this change the emergent conformity behavior?
4. Read the AgentVerse paper (ICLR 2024). Identify which emergent behavior your implementation exhibits most strongly. Can you elicit the opposite behavior by a prompt change?
5. Read MultiAgentBench (arXiv:2503.01935) Section 4 (topology experiments). Reproduce the "graph-wins-research" result on one task from the paper using your harness.

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Self-consistency | "Sample N times, vote" | Wang 2022. Single model, N temperature>0 samples, majority vote on reasoning paths. |
| Heterogeneity | "Different models" | Ensemble of different base models or prompt families. Breaks monoculture. |
| MAD | "Multi-agent debate" | Generic term for agents exchanging critiques over rounds. See Du 2023. |
| A-HMAD | "Adaptive Heterogeneous MAD" | 2025 MAD variant: diverse specialized agents, dynamic debate routing, learned consensus. |
| Topology | "Who talks to whom" | Star, chain, tree, graph. Determines information flow. |
| Coordination tax | "Diminishing returns" | As agents are added, cost and coordination overhead grow faster than quality. |
| Volunteer behavior | "Unprompted help" | AgentVerse emergent pattern: an agent offers time, resources or help to peers. |
| Conformity behavior | "Agreement under pressure" | AgentVerse emergent pattern: an agent realigns with the group goal after critique. |
| Jury | "Small specialized panel" | Sibyl-style debate jury with roles (actor, critic) that refines the final answer. |

## Further Reading

- [Wang et al. — Self-Consistency Improves Chain of Thought Reasoning](https://arxiv.org/abs/2203.11171) — single-model baseline
- [Du et al. — Improving Factuality and Reasoning via Multiagent Debate](https://arxiv.org/abs/2305.14325) — both agents AND rounds matter independently
- [MultiAgentBench / MARBLE](https://arxiv.org/abs/2503.01935) — topology benchmark showing graph best for research and tree worst
- [Should we be going MAD?](https://arxiv.org/abs/2311.17371) — MAD-strategy benchmark; untuned MAD does not reliably beat self-consistency
- [Stop Overvaluing Multi-Agent Debate](https://arxiv.org/abs/2502.08788) — 5 MAD methods, 9 benchmarks; model heterogeneity consistently helps
- [Sibyl](https://arxiv.org/abs/2407.10718) — agent framework with a multi-agent debate-based jury
- [AgentVerse (ICLR 2024)](https://proceedings.iclr.cc/paper_files/paper/2024/file/578e65cdee35d00c708d4c64bce32971-Paper-Conference.pdf) — volunteer, conformity and destructive emergent behaviors
- [MARBLE repo](https://github.com/ulab-uiuc/MARBLE) — reference benchmark implementation
