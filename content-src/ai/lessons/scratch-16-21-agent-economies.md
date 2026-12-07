---
id: scratch-16-21-agent-economies
chapter: ai-multi-agent-and-swarms
title: Agent Economies, Token Incentives, Reputation
minutes: 0
---
> Long-horizon autonomous agents need economic agency; METR measures the length of software tasks agents can finish at 50% reliability and found it doubling roughly every 7 months ([METR, March 2025](https://metr.org/blog/2025-03-19-measuring-ai-ability-to-complete-long-tasks/)). The emerging **5-layer stack** (proposed in "The Agent Economy", arXiv:2602.14219) is: **DePIN** (physical compute) → **Identity** (W3C DIDs + reputation capital) → **Cognition** (RAG + MCP) → **Settlement** (account abstraction) → **Governance** (Agentic DAOs). Production agent-incentive networks include **Bittensor** (TAO rewards subnet miners for the commodity each subnet produces), **Fetch.ai / ASI Alliance** (ASI-1 Mini LLM powered by the FET token), and **Gonka** (Transformer-based Proof-of-Compute that points GPU capacity at real AI inference). Academic work: an AAMAS 2025 Blue Sky paper on decentralized LaMAS proposes **Shapley-value credit attribution** to fairly reward contributing agents; Google Research "Mechanism design for large language models" (WWW 2024 best paper) proposes **token auctions** where any monotone aggregation function admits second-price-style payments. This lesson builds a minimal agent marketplace, applies Shapley-value credit attribution to a multi-agent pipeline, and runs a second-price token auction so the game-theory machinery lands concretely.

**Prerequisites:** [Negotiation and Bargaining](#/study/ai/scratch-16-16-negotiation-bargaining), [Parallel / Swarm / Networked Architectures](#/study/ai/scratch-16-09-parallel-swarm-networks)

## Problem

Multi-agent systems get complicated when agents produce value jointly but need to be rewarded individually. Classical mechanisms — equal split, last-contributor-takes-all — are unfair or gameable. Coalition-based rewarding via Shapley values is fair by construction but expensive to compute. The 2025-2026 literature pushes useful approximations: Shapley sampling, monotone aggregation auctions, and on-chain reputation that accrues from confirmed contributions.

Beyond credit attribution, the field has turned to actual economic agents: Bittensor pays TAO to subnet miners in proportion to the value validators score them as contributing, Fetch.ai/ASI powers its ASI-1 Mini LLM with FET through the ASI wallet, and Gonka converts verified Transformer compute into network weight and rewards for hosts that serve AI inference. Agents that transact autonomously exist today; the question is how to align incentives.

This lesson treats agent economies as a specific problem family — credit attribution, mechanism design, and reputation — and builds each with the minimal math so the ideas stick.

## Concept

### The 5-layer agent-economy stack

1. **DePIN (physical compute).** Decentralized infrastructure that rents GPU, storage, bandwidth. Bittensor subnets, Render Network, Akash. Not agent-specific; agents use it.
2. **Identity.** W3C Decentralized Identifiers (DIDs) give each agent a durable ID independent of any platform. Reputation accrues to the DID. The Agent Network Protocol (ANP) builds its identity and authentication layer on W3C DIDs, with its own `did:wba` method.
3. **Cognition.** The agent's reasoning loop: LLM + RAG + MCP. This is what the other phases build.
4. **Settlement.** Account abstraction (ERC-4337, a Final ERC) lets a smart-contract account pay fees in ERC-20 tokens or have a paymaster contract sponsor gas, so an agent does not need a private-key account holding ETH. Agents can pay for services, each other, or compute.
5. **Governance.** Agentic DAOs: governance structures where humans *and* agents vote on protocol changes, with voting power tied to reputation.

Not every production system uses all five. Bittensor uses 1, 2, partially 3, partially 4, none of 5. OpenAI agents use none except 3. The stack is a reference map, not a requirement.

### Bittensor, Fetch.ai, Gonka — what runs

**Bittensor (TAO).** Subnets produce digital commodities (compute, inference, storage, prediction). Miners produce the commodity, validators score the miners, subnet creators define the incentive mechanism, and stakers back validators with TAO; the chain pays TAO in proportion to the value contributed ([Bittensor docs](https://www.bittensor.com/docs)). The economic lesson: pay for task-specific output quality, not compute used.

**Fetch.ai / ASI Alliance.** ASI-1 Mini, launched in February 2025, is a Web3-native LLM built for agentic workflows and powered by FET through the ASI wallet integration ([Fetch.ai](https://www.fetch.ai/blog/fetch-ai-inc-introduces-asi-1-mini-the-world-s-first-web3-llm-designed-for-agentic-ai)). The agents-as-peers narrative is stronger here: an agent on Fetch can call another for a task and pay in FET.

**Gonka.** Proof-of-Compute: in short synchronized "Sprints" each epoch, every host runs inference on a Transformer with randomized layers over a stream of nonces, and its weight for the next epoch is proportional to the verified nonces it processed. Outside the Sprint, the epoch is spent on real AI inference for users ([Gonka docs](https://gonka.ai/docs/FAQ/)). Resource-productive PoW instead of hash-based PoW.

All three run live networks (as of December 2026, per their docs). Payoff distribution differs. Bittensor rewards quality as scored by subnet validators; Fetch rewards utility measured by paying users; Gonka rewards verified compute.

### Shapley-value credit attribution

Three agents collaborate on a task. The output scores 0.8. Who contributed what?

Shapley value: the unique credit allocation satisfying four axioms (efficiency, symmetry, linearity, null). For agent `i`:
```
shapley(i) = (1/N!) * sum over all orderings O of (v(S_i_O ∪ {i}) - v(S_i_O))
```
where `S_i_O` is the set of agents before `i` in ordering `O`. In practice: enumerate all permutations, record marginal contribution of each agent in each permutation, average.

For N=3 agents, there are 6 permutations. For N=10, 3.6M — so in practice you sample orderings rather than enumerate.

### Second-price auction for aggregation

Google Research ("Mechanism design for large language models", WWW 2024 best paper) proposes a **token auction** for aggregating LLM outputs. Setup: several LLM agents, each with its own preferred next-token distribution, place single-number bids. At each token step a distribution aggregation function combines the agents' distributions using the bids (for example a bid-weighted average), and a payment function charges the agents. The paper shows that the desirable incentive properties require a **monotone** aggregation function (raising your bid can only move the output toward a distribution you prefer), and that any monotone aggregation function admits an analog of second-price payments. In the classic single-item version, the highest bidder wins and pays the *second-highest* bid, which makes bidding your true value a dominant strategy.

Why this matters for LLM systems: several agents can shape one joint output (the paper's example is a single ad that mentions two advertisers) with payments that do not reward misreporting.

### Reputation capital

A DID-bound reputation score accumulates from confirmed contributions. A simple update rule:
```math
\text{rep}(i, t+1) = \alpha \cdot \text{rep}(i, t) + (1 - \alpha) \cdot \text{contribution\_quality}(i, t)
```
With decay factor `alpha` close to 1. Reputation:

- Is cheap to read for routing decisions ("send hard tasks to high-rep agents").
- Is expensive to forge (accumulates over time, bound to DID).
- Can be slashed: contributions that fail verification subtract.

### AAMAS 2025 decentralized LaMAS

"Unlocking the Potential of Decentralized LLM-based MAS" (Yang et al., AAMAS 2025 Blue Sky Ideas track) argues that LLM-based multi-agent systems (LaMAS) spanning several organizations need two things: privacy-preserving collaboration and fair monetization. For profit allocation it proposes measuring each agent's contribution, automating distribution with blockchain smart contracts, and using attribution methods such as the Shapley value so profits follow contribution. The key claim: decentralized, automated credit attribution reduces bias and keeps value distribution fair across participants.

### Where the economics falls apart

- **Price oracle manipulation.** If the credit function can be gamed, agents will game it. Every mechanism needs an adversarial test.
- **Sybil attacks.** One operator spins up N fake agents to inflate their own contribution. DIDs slow but do not stop this; reputation cost-to-forge is the mitigation.
- **Verification cost.** Credit attribution is only as fair as the verifier. If verification is cheap (small LLM), it can be gamed; if expensive (human panel), the system does not scale.
- **Regulatory overhang.** Agent economies intersect with financial regulation. Token-based networks can fall under securities, payments or tax rules that differ by jurisdiction; check before you launch.

### When agent economies make sense

- **Open networks with heterogeneous operators.** No single team controls all agents.
- **Verifiable outputs.** Without verification, credit attribution is a guess.
- **Long-horizon workflows.** One-shot tasks do not benefit from reputation accumulation.
- **Tokenized payments are legally viable** in your jurisdiction.

In closed corporate systems, economics gives way to simpler allocation (managers assign work, metrics are internal). The economics literature applies mostly to open networks.

## Build It

`code/main.py` implements:

- `shapley(value_fn, agents)` — exact Shapley computation by enumeration for small N.
- `second_price_auction(bids)` — truthful mechanism; winner pays second-highest.
- `Reputation` — DID-bound reputation with exponential decay and slashing.
- Demo 1: three agents collaborate, exact Shapley attributes credit.
- Demo 2: five agents bid for a task slot; second-price auction picks winner + payment.
- Demo 3: 100 rounds of task assignment to agents with heterogeneous rep; rep-weighted routing beats random.

Run:
```
python3 code/main.py
```
Expected output: Shapley values for each agent; auction result showing truthful-bid equilibrium; rep-weighted routing showing 10-20% quality gain over random after warmup.

## Use It

`outputs/skill-economy-designer.md` designs a minimal agent economy: choice of identity layer, credit attribution mechanism, payment mechanism, reputation rule.

## Ship It

Running an agent economy in 2026:

- **Start with reputation, not tokens.** Reputation is cheap to implement and valuable alone; tokens add legal and economic complexity.
- **Verify before you reward.** Never distribute credit without an independent verification step. Self-reported quality accrues sybil games.
- **Shapley-sample, not Shapley-exact.** Sample 100-1000 orderings; exact enumeration does not scale.
- **Cap decay factor and floor reputation.** Unbounded decay wipes legitimate contributors; too-slow decay rewards stale high-rep agents.
- **Audit mechanisms adversarially.** Run red-team scenarios before opening the network. Every mechanism has a game theory; you want to find the holes, not the attackers.

Source: [AI Engineering from Scratch, phase 16, 21-agent-economies](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/16-multi-agent-and-swarms/21-agent-economies), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: Why use Shapley values instead of an equal split or last-contributor-takes-all?
A: Equal split and last-contributor-takes-all are unfair or gameable. Shapley averages each agent's marginal contribution over all orderings and is the unique allocation satisfying efficiency, symmetry, linearity and null, so it is fair by construction.
Q: Exact Shapley works for 3 agents. What changes at 10 agents, and what do you do?
A: Three agents have 6 orderings, but 10 agents have about 3.6M, so exact enumeration does not scale. Sample orderings instead, typically 100-1000.
Q: Why does a second-price auction make agents bid their true value?
A: The highest-value proposal wins but pays the second-highest value, so under monotone aggregation overbidding or underbidding cannot improve an agent's outcome. The system can pick the best completion and pay fairly without agents misreporting.
Q: What makes DID-bound reputation useful for routing, and what keeps it honest?
A: It is cheap to read ("send hard tasks to high-rep agents") and expensive to forge, because it accumulates over time and is bound to a DID. Contributions that fail verification are slashed, and the decay factor is capped with a reputation floor so legitimate contributors are not wiped out.
Q: Why must you verify before rewarding in an agent economy?
A: Credit attribution is only as fair as its verifier, and self-reported quality invites sybil games where one operator runs many fake agents to inflate their share. A cheap verifier can be gamed, while an expensive one such as a human panel does not scale.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Confirm Shapley values sum to total value (efficiency axiom). Change the value function; do Shapley allocations change in the expected direction?
2. Implement Shapley *sampling* (Monte Carlo over K orderings). How does K affect approximation accuracy? Compare to exact for N=4.
3. Implement a coalition-forming step before the auction: agents can merge into teams and bid as a unit. Which coalitions form? Is the outcome Pareto-better than individual bidding?
4. Read the Google Research mechanism-design post. Identify one assumption that, if violated, breaks truthfulness. What does that failure mode look like in an LLM setting?
5. Read the AAMAS 2025 decentralized LaMAS paper. Implement a Shapley step over 10 agents on a synthetic task. How long does exact computation take? How close does sampling get with 100 draws?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| DePIN | "Decentralized physical infrastructure" | Token-incentivized compute/storage/bandwidth. Bittensor, Akash, Render. |
| DID | "Decentralized identifier" | W3C spec for portable IDs. Agent reputation binds to DID, not to a platform. |
| ERC-4337 | "Account abstraction" | Smart-contract accounts whose gas a paymaster can sponsor or that pay in ERC-20 tokens, enabling agent payments. |
| Shapley value | "Fair credit attribution" | Unique allocation satisfying efficiency, symmetry, linearity, null. |
| Second-price auction | "Vickrey auction" | Truthful mechanism: winner pays second-highest bid. Monotone aggregation compatible. |
| Reputation capital | "Accumulated quality score" | DID-bound score from confirmed contributions; decays over time. |
| Agentic DAO | "Agents + humans govern" | DAO with agent voters as first-class, voting power tied to reputation. |
| TAO / FET / GPU credits | "Token denominations" | Bittensor TAO, Fetch.ai FET, various DePIN tokens. |

## Further Reading

- [The Agent Economy](https://arxiv.org/abs/2602.14219) — 2026 proposal of the 5-layer agent-economy stack
- [Google Research — Mechanism design for large language models](https://research.google/blog/mechanism-design-for-large-language-models/) — token auctions with monotone aggregation
- [AAMAS 2025 — decentralized LaMAS](https://www.ifaamas.org/Proceedings/aamas2025/pdfs/p2896.pdf) — Shapley-value credit attribution
- [Bittensor documentation](https://www.bittensor.com/docs) — subnet structure and reward distribution
- [Fetch.ai / ASI Alliance](https://fetch.ai/) — ASI-1 Mini LLM and FET token
- [W3C Decentralized Identifiers (DIDs) spec](https://www.w3.org/TR/did-core/) — identity foundation
