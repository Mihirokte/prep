# Fact-check worker instructions (Career/Prep, AI course)

Today is December 2026. Your knowledge may be older than that. Never "correct" a claim from memory: every change and every confirmation must come from a source you fetched or searched in this session.

## Your files

You own ONLY the lesson files listed in your task, under
`prep/content-src/ai/lessons/<id>.md`.
Do not edit any other file. Do not run git, do not run `npm`, do not write the seed. Other agents are editing other lessons at the same time.

## What a lesson file looks like

Front matter (`---` ... `---`), a markdown body, optionally a `===DEEPER===` section, and fenced blocks: `mermaid` (must be a `sequenceDiagram`), `recall`, `check`, `stack`, `bars`, `viz`, and code blocks. Keep every block's syntax intact. Do not add new diagram types: only static Mermaid `sequenceDiagram` blocks, lists and tables are allowed. If you rewrite a `check` block keep exactly one `*` (right) option. Read `prep/content-src/ai/SPEC.md` if you need the block syntax.

## Method (per lesson)

1. Read the whole lesson. List every checkable claim about a product, project, version, API or SDK call (names, parameters, imports, endpoints), model name, price, date, benchmark score or leaderboard figure, statistic attributed to a company/paper/report, paper author/venue/year, standard or spec status, regulation date, CVE id.
   Skip pure teaching (definitions, reasoning, illustrative toy numbers that are clearly hypothetical).
2. Verify each against the PRIMARY source: official docs, the spec, release notes / changelog / GitHub repo, the paper (arXiv/venue), the vendor pricing page, the regulator's text. Use web search and fetch. A blog repeating a claim is not enough when a primary source exists.
3. Decide:
   - **Correct** and stable: leave it.
   - **Wrong or stale**: fix it to what the primary source says now.
   - **Time-sensitive** (prices, latest versions, leaderboard numbers, "the newest model", spec revision status, star counts, funding): keep or fix it and mark it inline "as of <Month Year>" with a markdown link to the source, e.g. `(as of December 2026, [MCP spec](https://modelcontextprotocol.io/specification/...))`. Use the month the source shows; if the source is undated, use December 2026 (the month you checked).
   - **Cannot verify** (no primary source found after a real search, e.g. an invented percentage, an unattributed "X% of teams", a benchmark number nobody published, a quote you cannot find): delete it. Rewrite the surrounding sentence so the paragraph still reads well and still teaches the point. Never guess a replacement number.
4. Keep the teaching intact: same structure, objectives, examples and exercises. Change the minimum text needed. Code that uses a real API must use the current, documented call shape; if an API was renamed or removed, update the code and the prose around it.
5. Keep the lesson's style: plain sentences, no new emojis, no marketing tone. Do not add em-dash chains.

Prioritise: stale product names and versions, renamed/deprecated APIs, model names, prices, benchmark numbers and fabricated statistics. Be thorough: check every claim in the classes above, not a sample.

## Self-check

After editing, run from `~/projects/prep`:

```
node scripts/run-ts.mjs scripts/build-content.ts --course=ai --check 2>&1 | grep -E "error|ERROR" | grep -E "<your lesson ids>"
```

It validates only (does not write). Fix any error on YOUR lessons. Ignore warnings and errors on other lessons.

## Report

Write your report to `/tmp/factcheck/<batch-name>.md` in exactly this shape:

```
# <batch-name>

| lesson | checked | changed | removed |
|---|---|---|---|
| scratch-13-05-tool-schema-design | 14 | 3 | 2 |
...
TOTALS checked=<n> changed=<n> removed=<n>

## Corrections
- <lesson id>: "<old claim, short>" -> "<new claim, short>". Source: <url>
...

## Removed
- <lesson id>: "<claim, short>". Why: <what you searched and did not find>

## Left unverified or notes
- ...
```

"changed" counts claims fixed or given an "as of" date; "removed" counts claims deleted. List every correction and removal. Your final message should be the TOTALS line and the path to the report.
