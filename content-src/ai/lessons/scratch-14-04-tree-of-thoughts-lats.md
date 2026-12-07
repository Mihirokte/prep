---
id: scratch-14-04-tree-of-thoughts-lats
chapter: ai-agent-engineering
title: Tree of Thoughts and LATS: Deliberate Search
minutes: 0
---
> A single chain-of-thought trajectory has no room to backtrack. ToT (Yao et al., 2023) turns reasoning into a tree with self-evaluation on each node. LATS (Zhou et al., 2024) unifies ToT with ReAct and Reflexion under Monte Carlo Tree Search. Game of 24 goes from 4% (CoT) to 74% (ToT); LATS hits 92.7% pass@1 on HumanEval.

**Prerequisites:** [The agent loop and its interface](#/study/ai/ai-agent-loop), [Reflexion: Verbal Reinforcement Learning](#/study/ai/scratch-14-03-reflexion-verbal-rl)

## Learning Objectives

- Frame reasoning as search: nodes are "thoughts," edges are "expansions," value is "how promising."
- Implement a stdlib ToT-style BFS tree search with self-evaluation scoring.
- Extend to a toy LATS MCTS loop with select / expand / simulate / backpropagate.
- Decide when search is worth the token multiplier (Game of 24, code generation) and when a single trajectory is enough (simple Q&A).

## The Problem

Chain-of-thought is a linear walk. If the first step is wrong, every subsequent step works on a bad premise. On Game of 24 (use four digits with + − × ÷ to make 24), GPT-4 CoT hits 4% accuracy. The model picks the wrong subexpression early and cannot recover.

What reasoning needs is the ability to propose multiple candidates, evaluate them, pick the promising ones, and backtrack when dead ends appear. That is search. Tree of Thoughts and LATS are the two canonical formulations.

## The Concept

### Tree of Thoughts (Yao et al., NeurIPS 2023)

Each node is a coherent intermediate step ("a thought"). Each node can expand to K child thoughts. The LLM self-evaluates each node with a scoring prompt. Search explores the tree — BFS, DFS, or beam.
```
                     (root: "find 24 from 4 6 4 1")
                    /               |            \
           ("6 - 4 = 2")    ("4 + 1 = 5")    ("4 * 6 = 24")  <- Score: HIGH
              /   \              |                  |
          ...    ...          ...                finish
```
Self-evaluation is the load-bearing piece. The paper describes two ways to score states: value each state independently (a `1..10` scalar or a `sure / likely / impossible` classification) or vote across candidates. On Game of 24 it uses the classification (`sure / maybe / impossible`) with BFS keeping the best 5 candidates per step, which lifts GPT-4 from 4% (CoT) to 74%.

### LATS (Zhou et al., ICML 2024)

LATS unifies ToT, ReAct, and Reflexion under MCTS. The LLM plays three roles:

- **Policy**: propose candidate next actions (ReAct-style).
- **Value function**: score a partial trajectory (ToT-style self-eval).
- **Self-reflector**: on failure, write a natural-language reflection (Reflexion-style) and use it to reseed future rollouts.

Environment feedback (observations) mixes into the value function so the search is informed by real tool results, not just model opinions. Results at paper time: HumanEval pass@1 92.7% with GPT-4 (SOTA), WebShop average 75.9 with GPT-3.5 (approaching gradient-based fine-tuning).

### MCTS, minimally

Four phases per iteration:

1. **Select** — walk from root to a leaf using UCT (upper confidence bound for trees).
2. **Expand** — generate K children via the policy.
3. **Simulate** — rollout from a child using the policy, score the leaf with the value function (or environment reward).
4. **Backpropagate** — update visit counts and value estimates up the path.

UCT formula: `Q(s, a) + c * sqrt(ln N(s) / N(s, a))`. First term is exploitation; second is exploration. Tune `c` per task.

### The cost reality

Search explodes tokens. On Game of 24 the ToT paper reports about 5.5k completion tokens per problem, close to the cost of 100 CoT samples, so roughly 100x a single CoT run. LATS is similarly expensive. This is not free; reserve search for:

- Tasks where a single trajectory is demonstrably insufficient (Game of 24, complex code).
- Tasks where wall-clock is less important than correctness.
- Tasks with a cheap, reliable value function (unit tests for code, explicit target for math).

If your task has a single right answer and a noisy evaluator, search often makes things worse — it finds a "good-scoring" wrong answer.

### 2026 positioning

Most production agents do not run LATS. They run ReAct with tool-grounded verification (CRITIC, [Self-Refine and CRITIC: Iterative Output Improvement](#/study/ai/scratch-14-05-self-refine-and-critic)). Search shows up in specialized niches:

- Coding agents that run tests as the value function (HumanEval-style).
- Deep-research agents that explore multiple query paths.
- Planning-heavy workflows inside LangGraph subgraphs.

AlphaEvolve ([Planning with HTN and Evolutionary Search](#/study/ai/scratch-14-11-planning-htn-and-evolutionary)) is the 2025 extreme: evolutionary search over code, machine-checkable fitness, frontier gains (48 scalar multiplications for 4x4 complex matrices, the first improvement on Strassen's algorithm in that setting in 56 years).

## Build It

`code/main.py` implements:

- A tiny ToT BFS on a stylized "pick arithmetic ops" task.
- A toy LATS MCTS loop on the same task (Select / Expand / Simulate / Backpropagate) with UCT selection.
- A value function that composes a symbolic score plus a self-eval score.

Run it:
```
python3 code/main.py
```
The trace shows ToT expanding three candidates per node with BFS, compared to LATS converging on the best rollout via MCTS. Token counts printed for both.

## Use It

LangGraph ships ToT-style exploration as subgraph patterns; the LangChain team's [Reflection Agents post](https://www.langchain.com/blog/reflection-agents), with its LangGraph LATS implementation, is the reference tutorial. LlamaIndex ships a LATS agent integration ([`llama-index-agent-lats`](https://pypi.org/project/llama-index-agent-lats/)). For most 2026 production agents this pattern lives behind an `if task_complexity > threshold: use_search()` gate — see the evaluator-optimizer pattern in [Self-Refine and CRITIC: Iterative Output Improvement](#/study/ai/scratch-14-05-self-refine-and-critic).

## Ship It

`outputs/skill-search-policy.md` selects between linear ReAct, ToT, LATS, and evolutionary search given task shape, budget, and evaluator fidelity.

Source: [AI Engineering from Scratch, phase 14, 04-tree-of-thoughts-lats](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/04-tree-of-thoughts-lats), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Why does chain-of-thought struggle on Game of 24?
A: A linear walk cannot backtrack when an early step is wrong, so later steps compound the error. Without branching, a wrong early subexpression poisons the rest of the chain; the paper measures only 4 percent for CoT.
Q: What is a node in a Tree of Thoughts search?
A: A coherent intermediate step or thought, with K possible child expansions. ToT treats reasoning as a tree where each node is an intermediate thought that can expand into K children.
Q: Which of these three is NOT one of LATS's roles for the LLM?
A: Optimizer that updates model weights between rollouts. LATS is gradient-free; the three LLM roles are policy, value, and self-reflector. There are no weight updates.
Q: Name the four MCTS phases the lesson lists.
A: Select, Expand, Simulate, Backpropagate. MCTS proceeds in select, expand, simulate, backpropagate per iteration.
Q: In UCT, what is the role of the exploration constant c?
A: It weights the exploration term sqrt(ln N / n) against the exploitation term Q. c balances exploitation (Q) against the exploration term; tune per task.
Q: When is search actively harmful compared to a single trajectory?
A: When the evaluator is noisy and there is a single right answer, so the search converges on a good-scoring wrong answer. A noisy value function plus a single correct answer is exactly when search overfits to the noise.
Q: Roughly how much more token usage should you budget for ToT on Game of 24 compared with CoT?
A: About 100x. The ToT paper reports about 5.5k completion tokens per Game of 24 problem, close to the cost of 100 CoT samples.
```

===DEEPER===
## Exercises

1. Run the toy LATS with UCT c=0.1 vs c=2.0. What changes in the trace?
2. Swap the value function for a noisier scorer (add random jitter). Does MCTS still find the best leaf? What is the minimum signal-to-noise it tolerates?
3. Implement beam-search ToT (keep top-k at each level) and compare to BFS. Which is better on a tight token budget?
4. Read LATS Section 5.1. Reproduce the HumanEval trajectory count: how many rollouts does it take to hit the reported pass@1?
5. Read the LATS paper's discussion on "when LATS helps less." Write a one-paragraph decision rule mapping task shape to search strategy.

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Tree of Thoughts | "Branching CoT" | Yao et al. — tree of thought nodes with self-evaluation |
| LATS | "MCTS for LLMs" | Zhou et al. — unifies ToT + ReAct + Reflexion under MCTS |
| UCT | "Upper confidence bound" | Select formula balancing exploitation (Q) and exploration (ln N / n) |
| Value function | "How good is this state" | Prompted LLM score or environment reward; feeds backprop |
| Policy | "Action proposer" | ReAct-style generator; emits candidate next thoughts/actions |
| Rollout | "Simulated trajectory" | Walk from a node to a leaf using policy, score with value |
| Backpropagate | "Update ancestors" | Push the leaf's reward up the path, updating visit counts and Q |
| Search cost | "Token explosion" | About 100x a single CoT run on Game of 24; budget before you adopt |

## Further Reading

- [Yao et al., Tree of Thoughts (arXiv:2305.10601)](https://arxiv.org/abs/2305.10601) — the canonical paper
- [Zhou et al., LATS (arXiv:2310.04406)](https://arxiv.org/abs/2310.04406) — MCTS with Reflexion feedback
- [LangGraph overview](https://docs.langchain.com/oss/python/langgraph/overview) — subgraph patterns for search
- [AlphaEvolve (arXiv:2506.13131)](https://arxiv.org/abs/2506.13131) — evolutionary search with programmatic evaluators
