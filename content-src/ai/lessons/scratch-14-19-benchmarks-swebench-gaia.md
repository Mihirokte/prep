---
id: scratch-14-19-benchmarks-swebench-gaia
chapter: ai-agent-engineering
title: Benchmarks: SWE-bench, GAIA, AgentBench
minutes: 0
---
> Three benchmarks anchor agent evaluation in 2026. SWE-bench tests code patching. GAIA tests generalist tool use. AgentBench tests multi-environment reasoning. Know their composition, their contamination story, and what they do not measure.

**Prerequisites:** [Tool calling](#/study/ai/ai-tool-calling)

## Learning Objectives

- Name SWE-bench's test harness (FAIL_TO_PASS) and explain why it gates on unit tests.
- Explain why SWE-bench Verified (OpenAI, 500 tasks) exists and what it removes.
- Describe GAIA's design: simple for humans, hard for AI; three difficulty levels.
- Name AgentBench's eight environments and its primary blocker for open-source LLMs.
- Summarize the SWE-bench+ contamination finding and its implications.

## The Problem

Leaderboards tell you which model wins on one benchmark. They do not tell you:

- Whether the benchmark is contaminated (solutions in training data, test leakage).
- Whether the benchmark measures what you care about (code vs browsing vs generalist).
- Whether the evaluator is robust (AST matching, state checks, human review).

Know the three anchoring benchmarks and their failure modes before you quote a number.

## The Concept

### SWE-bench (Jimenez et al., ICLR 2024 oral)

- 2,294 real GitHub issues from 12 popular Python repos.
- Agent gets: the codebase at the pre-fix commit + natural-language issue description.
- Agent produces: a patch.
- Evaluator: apply patch, run the repo's test suite. The patch must flip FAIL_TO_PASS tests (previously failing, now passing) without breaking PASS_TO_PASS tests.

SWE-agent (Yang et al., 2024) hit 12.5% at release by emphasizing agent-computer interfaces (file editor commands, search syntax the model understands).

### SWE-bench Verified

OpenAI, Aug 2024. Human-curated 500-task subset. Removes ambiguous issues, unreliable tests, and tasks where the fix was unclear. It became the standard coding number in frontier model releases, but in 2026 OpenAI stopped reporting it: an audit found flawed tests on most of the hard tasks it examined and evidence that frontier models had seen gold patches in training ([Why we no longer evaluate SWE-bench Verified](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)). OpenAI then recommended SWE-Bench Pro and later retracted that too, estimating about 30% of Pro tasks are broken (as of December 2026, [Separating signal from noise in coding evaluations](https://openai.com/index/separating-signal-from-noise-coding-evaluations/)).

### Contamination

- Over 94% of SWE-bench issues were created before the studied models' knowledge cutoffs (SWE-bench+ paper).
- **SWE-bench+** (Aleithan et al., 2024) audited SWE-Agent + GPT-4's successful patches and found 32.67% leaked solutions in the issue text (model saw the fix in the description), and 31.08% were suspicious due to weak test coverage.
- Verified is cleaner but not contamination-free; the SWE-bench+ authors saw the same issues in Lite and Verified.

Practical implication: after filtering the problematic issues, SWE-Agent + GPT-4's resolution rate dropped from 12.47% to 3.97% ([SWE-bench+, arXiv:2410.06992](https://arxiv.org/abs/2410.06992)). Report contamination context alongside any SWE-bench claim.

### GAIA (Mialon et al., Nov 2023)

- 466 questions; 300 retained for the private leaderboard at huggingface.co/gaia-benchmark.
- Design philosophy: "conceptually simple for humans (92%) but hard for AI (GPT-4 with plugins: 15%)."
- Tests reasoning, multi-modality, web, tool use.
- Three difficulty levels; Level 3 requires long tool chains across modalities.

GAIA is what you run to measure "generalist capability." Do not confuse with code-specific benchmarks.

### AgentBench (Liu et al., ICLR 2024)

- 8 environments in three groups: code (Operating System, Database, Knowledge Graph), games (Digital Card Game, Lateral Thinking Puzzles, House-Holding via ALFWorld), and web (Web Shopping via WebShop, Web Browsing via Mind2Web).
- Multi-turn; the Dev and Test splits need about 4k and 13k model generations respectively ([AgentBench repo](https://github.com/THUDM/AgentBench)).
- Primary finding: top commercial LLMs far outperform open models of 70B or smaller, and poor long-term reasoning, decision-making, and instruction following are the main obstacles to usable LLM agents.

### What these do not measure

- Real-world operational cost (tokens, wall-clock).
- Safety behavior in adversarial conditions.
- Performance on your domain (use your own evals, [Eval-Driven Agent Development](#/study/ai/scratch-14-30-eval-driven-agent-development)).
- Tail failures (benchmarks average; production operators care about the worst 1%).

### Where benchmarking goes wrong

- **Single-number fixation.** SWE-bench 50% tells you less than the P50/P75/P95 cost + step distribution.
- **Contaminated claims.** Reporting SWE-bench without contamination context (Verified, SWE-bench+, OpenAI's 2026 audit) is misleading.
- **Benchmark-as-development-target.** Optimizing for the benchmark diverges from production usefulness.

## Build It

`code/main.py` implements a toy SWE-bench-like harness:

- Synthetic bug-fix tasks (3 tasks).
- A scripted "agent" that proposes patches.
- A test runner that checks FAIL_TO_PASS (bug now fixed) and PASS_TO_PASS (nothing broken).
- A GAIA-style difficulty classifier based on question decomposition depth.

Run it:
```
python3 code/main.py
```
The output shows resolution rate per task + per difficulty and makes the evaluator rules concrete.

## Use It

- **SWE-bench Verified** for code agents, as a historical comparison point. Report which split you used and note its known contamination; OpenAI no longer reports it (as of December 2026).
- **GAIA** for generalist agents. Use the private leaderboard split.
- **AgentBench** for multi-environment comparison.
- **Custom evals** ([Eval-Driven Agent Development](#/study/ai/scratch-14-30-eval-driven-agent-development)) for your product's actual shape.

## Ship It

`outputs/skill-benchmark-harness.md` builds a SWE-bench-style harness for any codebase-task pair with FAIL_TO_PASS / PASS_TO_PASS gating.

Source: [AI Engineering from Scratch, phase 14, 19-benchmarks-swebench-gaia](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/14-agent-engineering/19-benchmarks-swebench-gaia), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: What does SWE-bench's evaluator check on a candidate patch?
A: Previously failing tests now pass (FAIL_TO_PASS) and previously passing tests still pass (PASS_TO_PASS). The harness gates on test transitions: bug-revealing tests must flip while regression tests must stay green.
Q: Why does SWE-bench Verified exist?
A: OpenAI's 500-task human-curated subset removes ambiguous issues and unreliable tests. Verified was the cleaner subset, though OpenAI stopped reporting it in 2026 over flawed tests and contamination.
Q: What did SWE-bench+ find about successful patches?
A: 32.67% leaked solution text in the issue and 31.08% had suspiciously weak test coverage. SWE-bench+ flagged solution leakage and weak coverage on a large fraction of successful patches.
Q: What is GAIA's design philosophy?
A: Conceptually simple for humans (about 92%) but hard for AI (early GPT-4 with plugins: about 15%). GAIA is intentionally easy-for-humans, hard-for-AI, testing reasoning + tools + modality.
Q: Which is NOT one of AgentBench's environment categories?
A: Gradient (RL, IRL). AgentBench covers code, games, and web environments. There is no gradient category.
Q: What does the lesson identify as the wrong way to report SWE-bench numbers?
A: Reporting one aggregate number without mentioning Verified or SWE-bench+ context. Single-number fixation hides contamination and cost; always state the split and per-distribution context.
Q: Which dimension do these benchmarks NOT measure?
A: Real-world operational cost (tokens, wall-clock), adversarial safety, and your own domain. Benchmarks aggregate; they do not capture cost, adversarial robustness, or your domain.
```

===DEEPER===
## Exercises

1. Port the toy harness to run on a real repo (pick one of yours). Write 3 FAIL_TO_PASS tests for known bugs.
2. Add a step-count metric. On your 3 tasks, how many agent steps per resolution?
3. Read the SWE-bench+ paper. Implement a solution-leakage check (pattern-match the issue text against the diff).
4. Download a GAIA question from the public split. Trace what a GPT-4-class agent would do. What tools does it need?
5. Read AgentBench's per-environment breakdown. Which environment mirrors your product surface? What does "SOTA" look like there?

## Key Terms

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| SWE-bench | "Code agent benchmark" | 2,294 GitHub issues; patch must flip FAIL_TO_PASS tests |
| SWE-bench Verified | "Clean SWE-bench" | 500 human-curated tasks, OpenAI |
| FAIL_TO_PASS | "Fix gate" | Tests previously failing that must pass after the patch |
| PASS_TO_PASS | "No-regression gate" | Tests that were passing and must still pass |
| GAIA | "Generalist benchmark" | 466 human-easy / AI-hard multi-tool questions |
| AgentBench | "Multi-env benchmark" | 8 environments; long-horizon multi-turn |
| Contamination | "Training-set leak" | Benchmark tasks present in model training |
| SWE-bench+ | "Contamination audit" | 32.67% solution leakage found in successful SWE-bench patches |

## Further Reading

- [Jimenez et al., SWE-bench (arXiv:2310.06770)](https://arxiv.org/abs/2310.06770) — the original benchmark
- [OpenAI, SWE-bench Verified](https://openai.com/index/introducing-swe-bench-verified/) — the curated subset
- [Mialon et al., GAIA (arXiv:2311.12983)](https://arxiv.org/abs/2311.12983) — generalist benchmark
- [Liu et al., AgentBench (arXiv:2308.03688)](https://arxiv.org/abs/2308.03688) — multi-environment suite
