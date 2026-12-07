---
id: scratch-09-06-policy-gradients-reinforce
chapter: ai-reinforcement-learning
title: Policy Gradient: REINFORCE from Scratch
minutes: 0
---
> Stop estimating value. Parameterize the policy directly, compute the gradient of expected return, step uphill. Williams (1992) wrote it in one theorem. It is why PPO, GRPO, and every LLM RL loop exist.

**Prerequisites:** [Backpropagation from Scratch](#/study/ai/scratch-03-03-backpropagation), [Monte Carlo Methods: Learning from Complete Episodes](#/study/ai/scratch-09-03-monte-carlo-methods), [Temporal Difference: Q-Learning & SARSA](#/study/ai/scratch-09-04-q-learning-sarsa)

## The Problem

Q-learning and DQN parameterize the *value* function. You pick actions by `argmax Q`. That is fine for discrete actions and discrete states. It breaks when actions are continuous (which `argmax` over a 10-dimensional torque?) or when you want a stochastic policy (`argmax` is deterministic by construction).

Policy gradients parameterize the *policy* instead. $\pi_\theta(a \mid s)$ is a neural net that outputs a distribution over actions. Sample from it to act. Compute the gradient of expected return with respect to $\theta$. Step uphill. No `argmax`. No Bellman recursion. Just gradient ascent on $J(\theta) = \mathbb E_{\pi_\theta}[G]$.

The REINFORCE theorem (Williams 1992) tells you this gradient is computable: $\nabla J(\theta) = \mathbb E_\pi[ G \cdot \nabla_\theta \log \pi_\theta(a \mid s) ]$. Run an episode. Compute the return. Multiply by $\nabla \log \pi_\theta(a \mid s)$ at every step. Average. Gradient-ascent. Done.

Every LLM-RL algorithm in 2026 — PPO, DPO, GRPO — is a refinement of REINFORCE. Understanding it in your fingers is the prerequisite for the rest of this phase, and for [RLHF: Reward Model + PPO](#/study/ai/scratch-10-07-rlhf) and [DPO: Direct Preference Optimization](#/study/ai/scratch-10-08-dpo).

## The Concept

**The policy gradient theorem.** For any policy $\pi_\theta$ parameterized by $\theta$:
```math
\nabla J(\theta) = \mathbb{E}_{\tau \sim \pi_\theta}[ \sum_{t=0}^{T} G_t \cdot \nabla_\theta \log \pi_\theta(a_t \mid s_t) ]
```
where $G_t = \sum_{k=t}^{T} \gamma^{k-t} r_{k+1}$ is the discounted return from step $t$. The expectation is over full trajectories $\tau$ sampled from $\pi_\theta$.

**The proof is short.** Differentiate $J(\theta) = \sum_\tau P(\tau; \theta) G(\tau)$ under the expectation. Use $\nabla P(\tau; \theta) = P(\tau; \theta) \nabla \log P(\tau; \theta)$ (the log-derivative trick). Factor $\log P(\tau; \theta) = \sum \log \pi_\theta(a_t \mid s_t) + \text{environment terms that do not depend on } \theta$. The environment terms vanish. Two lines of algebra give you the theorem.

**Variance reduction tricks.** Vanilla REINFORCE has murderous variance — returns are noisy, $\nabla \log \pi$ is noisy, their product is very noisy. Two standard fixes:

1. **Baseline subtraction.** Replace $G_t$ with $G_t - b(s_t)$ for any baseline $b(s_t)$ that does not depend on $a_t$. Unbiased because $\mathbb{E}[b(s_t) \cdot \nabla \log \pi(a_t \mid s_t)] = 0$. Typical choice: $b(s_t) = \hat{V}(s_t)$ learned by a critic → actor-critic ([Actor-Critic: A2C and A3C](#/study/ai/scratch-09-07-actor-critic-a2c-a3c)).
2. **Reward-to-go.** Replace $\sum_t G_t \cdot \nabla \log \pi_\theta(a_t \mid s_t)$ with $\sum_t G_t^{\text{from } t} \cdot \nabla \log \pi_\theta(a_t \mid s_t)$. Only future returns matter for a given action — past rewards contribute zero-mean noise.

Combined, you get:
```math
\nabla J \approx (1/N) \sum_{i=1}^{N} \sum_{t=0}^{T_i} [ G_t^{(i)} - \hat{V}(s_t^{(i)}) ] \cdot \nabla_\theta \log \pi_\theta(a_t^{(i)} \mid s_t^{(i)})
```
which is REINFORCE with a baseline — the direct ancestor of A2C ([Actor-Critic: A2C and A3C](#/study/ai/scratch-09-07-actor-critic-a2c-a3c)) and PPO ([Proximal Policy Optimization (PPO)](#/study/ai/scratch-09-08-ppo)).

**Softmax policy parameterization.** For discrete actions, the standard choice:
```math
\pi_\theta(a \mid s) = \exp(f_\theta(s, a)) / \sum_{a'} \exp(f_\theta(s, a'))
```
where $f_\theta$ is any neural net that outputs a score per action. The gradient has a clean form:
```math
\nabla_\theta \log \pi_\theta(a \mid s) = \nabla_\theta f_\theta(s, a) - \sum_{a'} \pi_\theta(a' \mid s) \nabla_\theta f_\theta(s, a')
```
i.e., score of the taken action minus its expected value under the policy.

**Gaussian policy for continuous actions.** $\pi_\theta(a \mid s) = N(\mu_\theta(s), \sigma_\theta(s))$. $\nabla \log N(a; \mu, \sigma)$ has a closed form. That is all [Actor-Critic: A2C and A3C](#/study/ai/scratch-09-07-actor-critic-a2c-a3c)'s SAC needs.

## Build It

### Step 1: softmax policy network
```python
def policy_logits(theta, state_features):
    return [dot(theta[a], state_features) for a in range(N_ACTIONS)]

def softmax(logits):
    m = max(logits)
    exps = [exp(l - m) for l in logits]
    Z = sum(exps)
    return [e / Z for e in exps]
```
Use a linear policy (one weight vector per action) for a tabular env. For Atari, swap in a CNN and keep the softmax head.

### Step 2: sampling and log-probability
```python
def sample_action(probs, rng):
    x = rng.random()
    cum = 0
    for a, p in enumerate(probs):
        cum += p
        if x <= cum:
            return a
    return len(probs) - 1

def log_prob(probs, a):
    return log(probs[a] + 1e-12)
```
### Step 3: rollout with log-probs captured
```python
def rollout(theta, env, rng, gamma):
    trajectory = []
    s = env.reset()
    while not done:
        logits = policy_logits(theta, s)
        probs = softmax(logits)
        a = sample_action(probs, rng)
        s_next, r, done = env.step(s, a)
        trajectory.append((s, a, r, probs))
        s = s_next
    return trajectory
```
### Step 4: REINFORCE update
```python
def reinforce_step(theta, trajectory, gamma, lr, baseline=0.0):
    returns = compute_returns(trajectory, gamma)
    for (s, a, _, probs), G in zip(trajectory, returns):
        advantage = G - baseline
        grad_log_pi_a = [-p for p in probs]
        grad_log_pi_a[a] += 1.0
        for i in range(N_ACTIONS):
            for j in range(len(s)):
                theta[i][j] += lr * advantage * grad_log_pi_a[i] * s[j]
```
The gradient $\nabla \log \pi(a \mid s) = e_a - \pi(\cdot \mid s)$ (onehot of $a$ minus probabilities) is the heart of softmax policy gradients. Burn it into muscle memory.

### Step 5: baselines

A running mean of $G$ over recent episodes is enough variance reduction to get a 4×4 GridWorld running; it takes ~500 episodes to converge. Upgrade the baseline to a learned $\hat{V}(s)$ and you get actor-critic.

## Pitfalls

- **Exploding gradients.** Returns can be huge. Always normalize $G$ to `~N(0, 1)` across the batch before multiplying by $\nabla \log \pi$.
- **Entropy collapse.** The policy converges to a near-deterministic action too early, stops exploring, gets stuck. Fix: add entropy bonus $\beta \cdot H(\pi(\cdot \mid s))$ to the objective.
- **High variance.** Vanilla REINFORCE needs thousands of episodes. A critic baseline ([Actor-Critic: A2C and A3C](#/study/ai/scratch-09-07-actor-critic-a2c-a3c)) or TRPO/PPO's trust region ([Proximal Policy Optimization (PPO)](#/study/ai/scratch-09-08-ppo)) is the standard fix.
- **Sample inefficiency.** On-policy means you throw away every transition after one update. Off-policy corrections via importance sampling bring back data, at the cost of variance (PPO's ratio is a clipped IS weight).
- **Non-stationary gradients.** The same gradient from 100 episodes ago uses old $\pi$. On-policy methods update every few rollouts for this reason.
- **Credit assignment.** Without reward-to-go, past rewards contribute noise. Always use reward-to-go.

## Use It

In 2026, REINFORCE is rarely run directly but its gradient formula is everywhere:

| Use case | Derived method |
|----------|---------------|
| Continuous control | PPO / SAC with Gaussian policy |
| LLM RLHF | PPO with KL penalty, running on token-level policy |
| LLM reasoning (DeepSeek) | GRPO — REINFORCE with group-relative baseline, no critic |
| Multi-agent | Centralized-critic REINFORCE (MADDPG, COMA) |
| Discrete action robotics | A2C, A3C, PPO |
| Preference-only settings | DPO — REINFORCE rewritten as a preference-likelihood loss, no sampling |

When you read `loss = -advantage * log_prob` in a 2026 training script, that is REINFORCE with a baseline. Entire papers (DPO, GRPO, RLOO) are variance-reduction tricks on top of this one line.

## Ship It

Save as `outputs/skill-policy-gradient-trainer.md`:
```markdown
---
name: policy-gradient-trainer
description: Produce a REINFORCE / actor-critic / PPO training config for a given task and diagnose variance issues.
version: 1.0.0
phase: 9
lesson: 6
tags: [rl, policy-gradient, reinforce]
---

Given an environment (discrete / continuous actions, horizon, reward stats), output:

1. Policy head. Softmax (discrete) or Gaussian (continuous) with parameter counts.
2. Baseline. None (vanilla), running mean, learned `V̂(s)`, or A2C critic.
3. Variance controls. Reward-to-go on by default, return normalization, gradient clip value.
4. Entropy bonus. Coefficient β and decay schedule.
5. Batch size. Episodes per update; on-policy data freshness contract.

Refuse REINFORCE-no-baseline on horizons > 500 steps. Refuse continuous-action control with a softmax head. Flag any run with `β = 0` and observed policy entropy < 0.1 as entropy-collapsed.
```

Source: [AI Engineering from Scratch, phase 9, 06-policy-gradients-reinforce](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/09-reinforcement-learning/06-policy-gradients-reinforce), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

```recall
Q: When do you parameterize the policy directly instead of picking actions by argmax Q?
A: When actions are continuous, since you cannot argmax over a 10-dimensional torque, or when you want a stochastic policy, since argmax is deterministic. Policy gradients sample from pi_theta(a|s) and do gradient ascent on expected return with no Bellman recursion.
Q: Why do the environment's transition probabilities drop out of the policy gradient?
A: The log-derivative trick turns the gradient into an expectation of G times grad log P(tau; theta). Log P(tau; theta) splits into a sum of log pi_theta(a_t|s_t) plus environment terms that do not depend on theta, so those terms have zero gradient.
Q: Why does subtracting a baseline b(s_t) leave the gradient unbiased, and what does it buy?
A: The expectation of b(s_t) * grad log pi(a_t|s_t) is zero because b does not depend on the action. It cuts variance; making b a learned V-hat(s) turns REINFORCE into actor-critic.
Q: Why use reward-to-go instead of the full episode return for each action?
A: An action can only affect future rewards, so past rewards add zero-mean noise to its gradient. Reward-to-go is still correct and has lower variance.
Q: Your policy goes near-deterministic early and stops improving. What happened and what is the fix?
A: Entropy collapse: the policy stopped exploring and got stuck. Add an entropy bonus beta * H(pi(.|s)) to the objective; a run with beta = 0 and entropy below 0.1 is flagged as collapsed.
```

===DEEPER===
## Exercises

1. **Easy.** Implement REINFORCE on 4×4 GridWorld with a linear softmax policy. Train for 1,000 episodes without a baseline. Plot the learning curve; measure variance (std of returns).
2. **Medium.** Add a running-mean baseline. Train again. Compare sample efficiency and variance to the vanilla run. By how much does the baseline reduce steps to convergence?
3. **Hard.** Add an entropy bonus $\beta \cdot H(\pi)$. Sweep $\beta \in \lbrace 0, 0.01, 0.1, 1.0 \rbrace$. Plot final return and policy entropy. Where is the sweet spot on this task?

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Policy gradient | "Train the policy directly" | $\nabla J(\theta) = \mathbb{E}[G \cdot \nabla \log \pi_\theta(a \mid s)]$; derived from the log-derivative trick. |
| REINFORCE | "The original PG algorithm" | Williams (1992); Monte Carlo returns multiplied by log-policy gradient. |
| Log-derivative trick | "Score function estimator" | $\nabla P(\tau;\theta) = P(\tau;\theta) \cdot \nabla \log P(\tau;\theta)$; makes gradients of expectations tractable. |
| Baseline | "Variance reduction" | Any $b(s)$ subtracted from $G$; unbiased because $\mathbb{E}[b \cdot \nabla \log \pi] = 0$. |
| Reward-to-go | "Only future returns count" | $G_t^{\text{from } t}$ instead of the full $G_0$; correct and lower-variance. |
| Entropy bonus | "Encourage exploration" | $+\beta \cdot H(\pi(\cdot \mid s))$ term keeps the policy from collapsing. |
| On-policy | "Train on what you just saw" | Gradient expectation is w.r.t. the current policy — cannot reuse old data directly. |
| Advantage | "How much better than average" | $A(s, a) = G(s, a) - V(s)$; the signed quantity REINFORCE-with-baseline multiplies. |

## Further Reading

- [Williams (1992). Simple Statistical Gradient-Following Algorithms for Connectionist Reinforcement Learning](https://link.springer.com/article/10.1007/BF00992696) — the original REINFORCE paper.
- [Sutton et al. (2000). Policy Gradient Methods for Reinforcement Learning with Function Approximation](https://papers.nips.cc/paper_files/paper/1999/hash/464d828b85b0bed98e80ade0a5c43b0f-Abstract.html) — the modern policy-gradient theorem with function approximation.
- [Sutton & Barto (2018). Ch. 13 — Policy Gradient Methods](http://incompleteideas.net/book/RLbook2020.pdf) — textbook presentation.
- [OpenAI Spinning Up — VPG / REINFORCE](https://spinningup.openai.com/en/latest/algorithms/vpg.html) — clear pedagogical exposition with PyTorch code.
- [Peters & Schaal (2008). Reinforcement Learning of Motor Skills with Policy Gradients](https://homes.cs.washington.edu/~todorov/courses/amath579/reading/PolicyGradient.pdf) — variance-reduction and the natural-gradient view that connects REINFORCE to the trust-region family (TRPO, PPO).
