# agents-b2

| lesson | checked | changed | removed |
|---|---|---|---|
| scratch-14-33-instructions-as-executable-constraints | 10 | 3 | 1 |
| scratch-14-34-repo-memory-and-state | 10 | 5 | 1 |
| scratch-14-35-initialization-scripts | 9 | 2 | 1 |
| scratch-14-36-scope-contracts | 11 | 8 | 0 |
| scratch-14-37-runtime-feedback-loops | 7 | 3 | 0 |
| scratch-14-38-verification-gates | 8 | 2 | 0 |
| scratch-14-39-reviewer-agent | 14 | 9 | 0 |
| scratch-14-40-multi-session-handoff | 12 | 6 | 0 |
| scratch-14-41-workbench-for-real-repos | 9 | 6 | 2 |
| scratch-14-42-agent-workbench-capstone | 8 | 4 | 0 |
TOTALS checked=98 changed=48 removed=5

## Corrections
- scratch-14-33: "Cloudflare AI Code Review data (April 2026, 131,246 runs, 5,169 repos in 30 days)" -> kept the figures, stated the data window (March 10 to April 9, 2026), linked the post, and replaced the unsupported expiry claim with the post's verified AGENTS.md reviewer finding (penalizes generic filler and files over 200 lines). Source: https://blog.cloudflare.com/ai-code-review/
- scratch-14-33: Agent RuleZ link note "block/warn/info severity" -> "enforce, warn, and audit policy modes". Source: https://github.com/SpillwaveSolutions/agent_rulez
- scratch-14-33: LangGraph interrupts link (old breakpoints page now only redirects) -> current docs URL. Source: https://docs.langchain.com/oss/python/langgraph/interrupts
- scratch-14-34: "os.replace (atomic rename on POSIX and Windows)" -> Python documents a successful os.replace as atomic as a POSIX requirement; on Windows it also overwrites the target (body and recall). Source: https://docs.python.org/3/library/os.html#os.replace
- scratch-14-34: "LangGraph's checkpointer persists pending writes" -> kept, made precise (stores pending writes of nodes that succeeded in a failed super-step) and linked. Source: https://docs.langchain.com/oss/javascript/langgraph/checkpointers
- scratch-14-34: "OpenAI Agents SDK session store. Pluggable backends, schema-aware" -> "Pluggable session backends (SQLite, SQLAlchemy, Redis, MongoDB, encrypted, custom)". Source: https://openai.github.io/openai-agents-python/sessions/
- scratch-14-34: LangGraph checkpointers link -> docs.langchain.com persistence page. Source: https://docs.langchain.com/oss/python/langgraph/persistence
- scratch-14-34: Microsoft Agent Framework link note "vendor checkpoint manager" -> "vendor compaction strategies" (the page is about compaction). Source: https://learn.microsoft.com/en-us/agent-framework/agents/conversations/compaction
- scratch-14-35: "Claude Code `pre-task` hook ... refuses to launch the agent" -> there is no pre-task hook. Now: a SessionStart hook adds the report to context (SessionStart cannot block), paired with a UserPromptSubmit or PreToolUse hook that blocks, as of December 2026. Source: https://code.claude.com/docs/en/hooks
- scratch-14-35: GitHub composite action link -> current URL (old one redirects). Source: https://docs.github.com/en/actions/tutorials/create-actions/create-a-composite-action
- scratch-14-36: specsmaxxing "rabbit-hole rate 52% -> 21% in three weeks" -> kept, marked as a personal log and linked. Source: https://dev.to/jtorchia/agentic-coding-is-not-a-trap-i-answered-the-viral-hn-post-with-my-own-production-logs-33d9
- scratch-14-36: "agent-guardrails used by Claude Code, Cursor, Windsurf, Codex via MCP" -> "works beside Claude Code, Codex, Cursor, Gemini CLI and OpenCode, with an MCP server" (Windsurf not supported; "used by" overstated). Source: https://github.com/logi-cmd/agent-guardrails
- scratch-14-36: "`violationBudget` per task ... `violationSeverity: "error" | "warning"`" -> config keys `checks.scope.violationBudget` and `checks.scope.violationSeverity`, as documented. Source: https://github.com/logi-cmd/agent-guardrails
- scratch-14-36: "A `/scope` command" -> "A custom `/scope` command" (not built in). Source: https://code.claude.com/docs/en/commands (no built-in /scope)
- scratch-14-36: LangGraph HITL link -> current docs URL. Source: https://docs.langchain.com/oss/python/langgraph/interrupts
- scratch-14-36: "OpenAI Agents SDK tool approval policies" link (redirected to a general guide) -> SDK human-in-the-loop page documenting `needs_approval`. Source: https://openai.github.io/openai-agents-python/human_in_the_loop/
- scratch-14-36: "OpenCode permission globs" link to /docs/agents/ -> /docs/permissions/ ("permission wildcards"). Source: https://opencode.ai/docs/permissions/
- scratch-14-36: Augment spec template "three-tier boundary system (must/ask/never)" -> "(always/ask first/never)". Source: https://www.augmentcode.com/guides/ai-spec-template
- scratch-14-37: "`AKIA[0-9A-Z]{16}` (AWS)" -> labelled as AWS long-term access key IDs. Source: https://docs.aws.amazon.com/IAM/latest/UserGuide/security-creds-programmatic-access.html
- scratch-14-37: Slack redaction pattern `xox[baprs]-` -> added `xapp-` (app-level tokens) in body and recall. Source: https://docs.slack.dev/tools/bolt-python/creating-an-app/
- scratch-14-37: "Claude Code Bash tool already captures stdout, stderr, exit, and duration" -> returns stdout, stderr and an interrupted flag, treats most non-zero exits as failures, runs under a timeout (as of December 2026); duration is not a documented field. Source: https://code.claude.com/docs/en/tools-reference and https://code.claude.com/docs/en/hooks
- scratch-14-38: "microservices.io: the pre-commit hook is non-bypassable" -> the post calls the hook essential because it is deterministic, notes an agent could bypass it, and lists four layers (checklist skill, pre-commit hook, GitHub Actions, PR checks). Recall updated. Source: https://microservices.io/post/architecture/2026/03/09/genai-development-platform-part-1-development-guardrails.html
- scratch-14-38: "Anthropic's 2026 Hybrid Norm pairing" (no such Anthropic term) -> Anthropic's January 2026 evals guide: deterministic graders where possible, LLM graders where necessary (body and recall). Source: https://www.anthropic.com/research/demystifying-evals-for-ai-agents
- scratch-14-39: "Cloudflare April 2026 ... in 30 days" -> data window March 10 to April 9, 2026, linked. Source: https://blog.cloudflare.com/ai-code-review/
- scratch-14-39: specialist list "(security, performance, code quality, docs, release management, compliance, Engineering Codex)" -> compliance and Engineering Codex are one reviewer; the seventh is the AGENTS.md reviewer. Source: https://blog.cloudflare.com/ai-code-review/
- scratch-14-39: "position bias (GPT-4 ~40% inconsistent)" -> MT-Bench: GPT-4 consistent in 65% of swapped pairs. Source: https://arxiv.org/abs/2306.05685
- scratch-14-39: "verbosity bias (~15% score inflation)" -> MT-Bench repetitive-list attack fooled GPT-3.5 and Claude-v1 in 91.3% of cases, GPT-4 in 8.7%. Source: https://arxiv.org/abs/2306.05685
- scratch-14-39: self-preference -> added the MT-Bench figure (GPT-4 about 10% higher win rate for itself). Source: https://arxiv.org/abs/2306.05685
- scratch-14-39: "authority (judges over-rate references to known authors)" -> judges credit answers that cite authorities regardless of evidence (CALM, ICLR 2025). Source: https://llm-judge-bias.github.io/
- scratch-14-39: "Anthropic's 2026 guidance is explicit on this split" -> cites the January 2026 evals guide's actual recommendation. Source: https://www.anthropic.com/research/demystifying-evals-for-ai-agents
- scratch-14-39: "Agent-as-a-Judge (OpenReview / ICLR) ... 366 hierarchical solution requirements" -> arXiv 2410.10934, ICML 2025, 55 tasks with 365 requirements. Source: https://arxiv.org/abs/2410.10934
- scratch-14-39: Masood link note "the 4 biases and mitigations" -> "survey of judge biases and mitigations" (article body not reachable, 403). Source: https://medium.com/@adnanmasood/rubric-based-evals-llm-as-a-judge-methodologies-and-empirical-validation-in-domain-context-71936b989e80
- scratch-14-40: "Codex CLI's POST /v1/responses/compact is a server-side opaque AES blob" -> the endpoint returns an encrypted, opaque compaction item (as of December 2026). Source: https://developers.openai.com/api/docs/guides/compaction
- scratch-14-40: "fallback is a local handoff summary appended as a `_summary` user-role message" -> the local path prompts for a "handoff summary" and re-inserts it into history as a prefixed user message. Source: https://github.com/openai/codex/blob/main/codex-rs/prompts/templates/compact/prompt.md
- scratch-14-40: "Claude Code runs five-stage progressive compaction at 95% of context" -> auto-compacts near a model-dependent auto-compact window, then re-reads recent files and re-injects skills (as of December 2026). Source: https://code.claude.com/docs/en/context-window
- scratch-14-40: "OpenCode does timestamp-based message hiding plus a 5-heading LLM summary" -> configurable free buffer, preserves recent context, local summary by default, opt-in native compaction (as of December 2026). Source: https://opencode.ai/docs/config/
- scratch-14-40: "Hermes Issue #20372 (April 2026)" -> May 2026 (created 2026-05-05). Source: https://github.com/NousResearch/hermes-agent/issues/20372
- scratch-14-40: "playbook reports best results when the session ends at 50-75% instead of 95%" -> JD Hodges recommends wrapping up before 50-75% of context when possible (a recommendation, not a measured result). Source: https://www.jdhodges.com/blog/ai-session-handoffs-keep-context-across-conversations/
- scratch-14-41: "LangChain Anatomy of an Agent Harness (April 2026): from outside the top 30 to rank five ... twenty-five-rank delta" -> published March 2026; "Top 30 to Top 5" as the post says (body and recall). Source: https://www.langchain.com/blog/the-anatomy-of-an-agent-harness
- scratch-14-41: Vercel 80% -> 100% -> kept, named the d0 agent and linked. Source: https://vercel.com/blog/we-removed-80-percent-of-our-agents-tools
- scratch-14-41: "Harvey 2x accuracy" -> 40.8% to 87.7% average across a small 12-task experiment (April 2026). Source: https://www.artificiallawyer.com/2026/04/07/harvey-drives-legal-agent-learning-via-harness-engineering/
- scratch-14-41: preprint framing -> rewrote to what the paper says (harness as control, agency, runtime: authoritative instructions, available actions, state, failure handling); recall updated. Source: https://www.preprints.org/manuscript/202603.1756
- scratch-14-41: preprint link note "88% enterprise failure rate, runtime root causes" -> "the harness layer as control, agency and runtime". Source: https://www.preprints.org/manuscript/202603.1756
- scratch-14-41: LangChain link -> current URL; note "Top 30 to Top 5". Source: https://www.langchain.com/blog/the-anatomy-of-an-agent-harness
- scratch-14-42: "Nx ships one `nx ai-setup` that lays down AGENTS.md, CLAUDE.md, .cursor/rules/, .github/copilot-instructions.md, MCP server" -> `npx nx configure-ai-agents` (February 2026) sets up an MCP server, skills and CLAUDE.md / AGENTS.md for six tools from one source (body and recall). Source: https://nx.dev/blog/nx-ai-agent-skills
- scratch-14-42: "`skillkit install agent-workbench-pack`" -> `skillkit add <your-org>/agent-workbench-pack` (the documented command is `add`; body and recall). Source: https://github.com/rohitg00/skillkit
- scratch-14-42: "across 32 AI agents" -> 46 supported agents, as of December 2026 (body). Source: https://github.com/rohitg00/skillkit
- scratch-14-42: Further Reading "install this skill across 32 AI agents" -> "46 as of December 2026". Source: https://github.com/rohitg00/skillkit

## Removed
- scratch-14-33: "Rule sets with explicit expiry stayed under 30 rules per repo; sets without grew to 80+" (body and recall). Why: read the full Cloudflare post; it has no data on rule expiry or rule counts per repo. No other source found.
- scratch-14-34: "Anthropic and LangChain both call this out [idempotency keys] in 2026 guidance". Why: no Anthropic or LangChain 2026 guidance on tool-call idempotency keys found; kept only the verified LangGraph pending-writes fact.
- scratch-14-35: "Cloudflare's AI Code Review uses last-known-good anchoring to scope reviewer agents" (body and recall). Why: the Cloudflare post has no last-known-good mechanism; it describes incremental re-review against previous findings. The pattern stays as teaching without the attribution.
- scratch-14-41: "88% of enterprise AI agent projects fail to reach production (preprints.org paper)" (body, recall, link note). Why: pulled text from both versions (v1 March 23, v2 April 23, 2026) of preprint 202603.1756; neither has an 88% figure or a production failure rate.
- scratch-14-41: "WebAgent baseline 40-50% success drops to under 10% in long-context conditions" (body and recall). Why: not in the cited preprint (either version), and no primary source found. Kept the qualitative point that long sessions drift into loops and goal loss.

## Left unverified or notes
- scratch-14-39: the Adnan Masood Medium article (April 2026) returns 403 from every route tried, so its content could not be read. The bias figures now come from the primary papers (MT-Bench, CALM), and the article stays only as further reading.
- scratch-14-40: the OpenCode deepwiki link (sst/opencode) was rate limited (429) and was not checked. The repo has moved to anomalyco/opencode, and OpenCode's compaction has since been redesigned, so that deepwiki page may describe older behavior.
- scratch-14-40: the claim that Codex uses the remote compact endpoint only for OpenAI providers comes from Hermes issue #499, which cites `provider.is_openai()` in codex-rs. The current Codex source was not read line by line.
- scratch-14-36: the specsmaxxing 52% to 21% figure comes from a single practitioner's personal log. The author says it is "not science". It is kept and labelled as such.
- Several Further Reading blogs (fast.io, Indium, ICMD, Aport, Andrii Furmanets, mer.vin, Knostic, codex.danielvaughan.com) resolve, but their claims are only link notes and were not audited. Anthropic /engineering/ links now redirect to /research/ and still resolve.
- Some sections say "Three patterns" or "Four patterns" but list one more item than that (14-34, 14-36). This is editorial and was left unchanged.
- The build check (`--check`) reports no errors for these lessons. The only output for them is pre-existing long-heading warnings.
