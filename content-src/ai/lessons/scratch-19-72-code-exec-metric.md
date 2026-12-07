---
id: scratch-19-72-code-exec-metric
chapter: ai-capstone-projects
title: Code Exec Metric
minutes: 0
---
> Generated code is right when it passes the tests. The eval harness has to extract code, run it without crashing the host, and tally pass-rates honestly. This lesson builds that surface.

**Prerequisites:** The Capstone Projects chapter Track B foundations, lessons 70 and 71

## Learning objectives

- Extract a code block from a free-form generation in a way that matches the post-process rule from lesson 70.
- Execute candidate code in an isolated subprocess with a wall-clock timeout, output cap, and an import denylist.
- Score a task as the fraction of supplied assertion strings that pass against the candidate.
- Compute pass-at-k for tasks that sample multiple generations from one model.
- Treat sandbox crashes, syntax errors, and timeouts as first-class fail modes with distinct exit codes the runner can log.

## Why an isolated subprocess

Inline `exec` is a security and stability hazard. A generated `while True: pass` blocks the eval forever. A generated `import shutil; shutil.rmtree('/')` is exactly as catastrophic as it sounds. The fix is to spawn a fresh Python interpreter per candidate, pass the code on stdin, write the assertion results to stdout, and kill the process if it overruns. The host eval process keeps running.

Reference harnesses keep candidate code out of the evaluator's own process. HumanEval, BigCodeBench, and LiveCodeBench each run a candidate in a separate child process (`multiprocessing.Process`) with a timeout; HumanEval also disables destructive functions with a `reliability_guard` ([human-eval execution.py](https://github.com/openai/human-eval/blob/master/human_eval/execution.py)). BigCodeBench additionally ships a Docker evaluation image and a remote E2B sandbox option ([BigCodeBench README](https://github.com/bigcode-project/bigcodebench)). We stop at the subprocess for a reason: it is portable, it is stdlib, and it catches the failure modes that matter for educational eval. Production deployments add seccomp, network isolation, and a read-only filesystem. The next lesson on hardening lives outside this track.

## The shape of a code-exec task

A `code_exec` task carries assertion strings in `targets`. The runner extracts a fenced code block from the generation, builds a test harness around it, and runs the result.

1. **generation text.** extract_code_block turns it into the code string.
2. **code string.** Feeds the runner script.
3. **task.targets list of assertions.** Feeds the runner script.
4. **build runner script.** Feeds the subprocess.
5. **spawn python subprocess (timeout, denylist, output cap).** stdout JSON -> per-assertion results. Timeout -> result: timeout. Nonzero exit -> result: error.
6. **per-assertion results.** Feed the score.
7. **result: timeout.** Feeds the score.
8. **result: error.** Feeds the score.
9. **score = passed / total.**

The score is a fraction in `[0, 1]`. A task with three assertions where two pass scores 0.667. The runner returns the same shape no matter what fails: the subprocess crashes are mapped to a normalised error code, not a Python traceback bubbling up to the harness.

## The denylist

The denylist is import-based. Before running candidate code, the runner script rewrites imports of dangerous modules to a stub that raises `ImportError("denied")`. The list is deliberately conservative: `os.system`, `subprocess`, `socket`, `requests`, `urllib`, `urllib.request`, `urllib.error`, `urllib.parse`, `ctypes`, `shutil`, `http.client`, `asyncio.subprocess`.

We do not pretend this is bulletproof. Determined adversarial code can escape any in-process sandbox in Python. The denylist is a backstop. The wall-clock timeout and the output cap are the load-bearing controls.
```python
DENIED = {
    "os.system": True,
    "subprocess": True,
    "socket": True,
    "shutil": True,
    "requests": True,
    "urllib": True,
    "ctypes": True,
}
```
We wrap the candidate by prepending `import sys` and a guard that monkey-patches `os.system` to raise. The full template is in `main.py`.

## Wall-clock timeout

Every subprocess gets a default budget of three wall-clock seconds. The runner uses `subprocess.run(..., timeout=t)`. If the timeout fires, the runner catches `TimeoutExpired`, kills the process, and records a `timeout` exit reason for the task. The score for that task is zero. The runner moves on.

The timeout is the `timeout_s` argument to `run_candidate`; the lesson 75 runner sets it once per run through `code_exec_timeout_s`. Long-running unit tests can ask for more, but `run_candidate` clamps the value to between 0.1 and thirty seconds to keep the suite bounded.

## Output cap

The subprocess can flood stdout, exhausting host memory. The runner streams stdout into a buffer and kills the child as soon as the running total crosses 256 KB. The result is recorded as `exit_code = error` with the detail string `"output overflow"`. This shows up in practice when a generation accidentally writes an infinite loop that prints.

## Pass-at-k

Pass-at-k is the unbiased estimator introduced with HumanEval ([Chen et al., 2021](https://arxiv.org/abs/2107.03374)). Given `n` independent samples per task and `c` of them passing, the probability that a sample of size `k` from the `n` contains at least one passing solution is:
```
pass_at_k(n, c, k) = 1 - C(n - c, k) / C(n, k)
```
When `n - c < k`, the numerator `C(n - c, k)` is zero by the usual convention (you cannot pick `k` failures from fewer than `k`), so the value is `1`. The implementation handles the edge case directly. We expose `pass_at_k(n, c, k)` for use by the leaderboard layer in lesson 74.

1. **task with n=10 samples.**
2. **run each sample.**
3. **c samples passed.** Feeds all three metrics below.
4. **pass_at_1 = c/n.**
5. **pass_at_5 = 1 - C(n-c, 5) / C(n, 5).**
6. **pass_at_10 = 1 if c>0 else 0.**

## Exit codes

The runner returns one of five outcomes per task:

- `pass` when every assertion passed.
- `assertion_fail` when the code ran but at least one assertion failed.
- `syntax_error` when the code did not import or had a SyntaxError.
- `timeout` when the wall clock expired.
- `error` for any other crash, including denylist hits and output overflow (overflow surfaces with detail `"output overflow"`).

The score is still a fraction. The exit code is metadata. Downstream lessons can decide whether to count a timeout as zero or as missing data.

## What this lesson does not do

It does not give you a real sandbox. It does not run untrusted code from the open web. It does not handle stateful tasks like file I/O or network calls. Those need a container or a microVM. The point of this lesson is the contract: an isolated subprocess, a denylist, a timeout, an output cap, a clean exit-code vocabulary, and pass-at-k math.

## How to read the code

`main.py` defines `extract_code`, `run_candidate`, `score_code_exec`, and `pass_at_k`. The subprocess runner script is built as a string and passed as `-c` to a fresh Python interpreter. The tests in `code/tests/test_exec.py` exercise the four exit codes plus pass-at-k against worked examples drawn from the HumanEval style.

Read `main.py` top to bottom. The runner template is the load-bearing piece. Stare at the assertion loop until you can predict the JSON envelope it writes back to the parent process.

## Going further

Once the subprocess shape works, the next concern is portability. Kill semantics differ across platforms: on POSIX `Popen.kill()` sends SIGKILL, while on Windows it is an alias for `terminate()` ([Python subprocess docs](https://docs.python.org/3/library/subprocess.html)). The cleanest fix is to put the runner in a Docker image. The next thing after that is replacing assertion strings with real unit test files so the eval matches what production CI does. Stop calling assertion strings tests at that point; they are toy tests and they have toy failure modes.

Source: [AI Engineering from Scratch, phase 19, 72-code-exec-metric](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/19-capstone-projects/72-code-exec-metric), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Why does the runner spawn a fresh Python subprocess per candidate rather than calling exec inline?
A: It isolates timeouts, output overruns, and dangerous imports from the host eval process. An infinite loop or runaway memory allocation in candidate code crashes only the subprocess. The host eval keeps making progress.
Q: What is the score for a task with three assertions when two pass and one fails?
A: 0.667. Score is passed divided by total. Two of three is 0.667. The exit code is assertion_fail.
Q: Which exit code does the runner return when the candidate code does not parse?
A: syntax_error. compile() raises SyntaxError inside the runner, the inner script catches it and writes exit_code=syntax_error.
Q: Why is wall-clock timeout the load-bearing control rather than the import denylist?
A: Most failures are infinite loops, and a determined adversary can bypass any in-process denylist. Denylists catch lazy code, timeouts catch infinite loops. The denylist is a backstop, the timeout is the floor.
Q: What does pass_at_k(n, c, k) return when n - c < k?
A: One, because the sample must contain at least one passing solution. If there are fewer fails than the sample size, every sample of size k necessarily includes at least one pass, so the probability is 1.
Q: How does the runner surface an output overflow, and why is the cap 256 KB?
A: Stdout from the subprocess is streamed; once the 256 KB running total is crossed the child is killed and the task is recorded as exit_code=error with detail "output overflow". The cap protects the host. Candidate code that floods stdout gets killed mid-stream; the runner normalises the result under exit_code=error with detail "output overflow" rather than minting a new exit code.
```
