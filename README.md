# Career

A local web app, served only through [UI Hub](../ui-hub) (`#/app/career`), with two areas:

- **Prep**: interview study and practice. Seven study areas (DSA plus six courses: low-level design, system design, architecture, AI engineering, production and ops, security), 148 DSA problems with a Python editor and local tests, 29 pattern cards, spaced review, company research, and an assistant (⌘J) that edits any record through natural-language commands, with a diff to approve and one-click undo.
- **Jobs**: the front end of [Job Crawler](https://github.com/Mihirokte/job-crawler) (private), which finds founding-engineer roles and early-stage companies every 4 hours and tracks applications sent in over Telegram. Jobs reads its database read-only (`~/Library/Application Support/JobCrawler/jobcrawler.db`, or `JOBCRAWLER_HOME`) and shows runs, problems, each item's journey through the pipeline, opportunities by segment with ways to apply, applications and storage. Run now starts the engine from `jobs.repoPath` in `settings.json` (default `~/projects/career/job-crawler`). Without Job Crawler installed, the area says so and the rest of the app is unaffected.

The design system is in [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md): night by default, day on the switch in the toolbar. The app was called Prep until December 2026, and was a Mac app (Electron) until the same month; it still keeps its data in `~/Library/Application Support/Prep`.

Everything Prep needs ships in this repository and runs offline; only the assistant talks to anything else (a local CLI, see below).

## How it runs

Career is a plain Node server (`dist/server/index.cjs`) and the pages it serves. There is no app window: UI Hub starts the server on demand and shows it in its own frame, on the Mac and on the phone alike.

- UI Hub's manifest `~/projects/ui-hub/registry/career.json` runs `exec node dist/server/index.cjs` in this folder and proxies `127.0.0.1:5390` at `/a/career/`. Open it at `https://<this-mac>.<tailnet>.ts.net:4747/#/app/career`. This repository stays its own project; the hub only connects to it.
- The server listens on loopback only. It answers only requests that Tailscale stamps with the login that owns this Mac (`Tailscale-User-Login`), checks the Host and Origin, and lets only the hub origins frame it. So it does not start when Tailscale is off or signed out, and `http://127.0.0.1:4747` (no login) gets 403.
- Every feature works in the browser, phone included: lessons, review, DSA problems with the editor, the Python test runner (Pyodide loads only on problem pages with tests) and tutor review, question generation, the assistant, the to-do list, and all five Jobs screens. Links open in a new tab; there is no Reveal in Finder.
- The assistant's and the tutor's progress lines, library changes, progress from another device and Job Crawler runs reach every open page over one event stream (`/api/events`).
- Progress and the to-do list merge by record (newer wins), so a phone that was offline cannot erase newer progress.
- Idle cost is a listening socket. Files are compressed once and cached; there are no timers while nobody is connected.
- `{"web": {"port": N}}` in `settings.json` in the data folder changes the port (change the hub manifest to match); `{"web": {"hubOrigins": [...]}}` replaces the hub origins.

By hand, without the hub: `npm run build && npm run serve` (stop it with Ctrl-C). `PREP_USER_DATA=/some/dir` points it at another data folder.

## Prerequisites

| Requirement | Why | Installed by `setup.sh`? |
|---|---|---|
| macOS (Linux works too, apart from the data path) | the data folder is in `~/Library/Application Support` | — |
| Xcode Command Line Tools | provides `git`; Homebrew needs them | requests the system install dialog |
| Homebrew | used only to install Node | yes, with confirmation |
| Node.js 22.12 or newer (26 is what this was built with) | the server and the build | yes, with confirmation |
| Tailscale, signed in | the server answers only your tailnet login | no |
| UI Hub (`~/projects/ui-hub`) | starts the server and shows the pages | no |
| Antigravity CLI (`agy`), optional | the ⌘J assistant | no — see [The assistant](#the-assistant-j) |

No Xcode, no Rust, no Python install: the Python runtime (Pyodide) is a
dependency and is served to the browser. Electron is a dev dependency used only
as the test browser of `npm run verify:app`.

## Install from a fresh clone

```sh
git clone https://github.com/Mihirokte/prep.git
cd prep
./scripts/setup.sh
```

`setup.sh` checks the machine, installs anything missing from the table above
(asking first; pass `--yes` to skip the questions), runs `npm ci` and
`npm run build`. It is safe to re-run. By hand: `npm ci && npm run build`.

After pulling changes, run `npm run build`; pages pick up the new files on the
next load. For a server change, stop the running server (the hub starts it
again on the next visit): `pkill -f 'node dist/server/index.cjs'`.

## Keys

| | |
|---|---|
| ⌘K | search every lesson, problem, pattern and company |
| ⌘J | the assistant |
| ⌘[ / ⌘] | back / forward |
| ⌘⌥S | show or hide the sidebar |
| ⌘Enter | check syntax (problem page) |
| / | focus search (DSA list) |

## Where your data lives

`~/Library/Application Support/Prep/`:

- `data/content.json` — every course, lesson, drill, pack, pattern and
  company. The source of truth; created from `seed/content.json` on first
  launch.
- `data/history/` — a snapshot before every applied assistant change or
  content update (last 100), for Undo.
- `data/seed-state.json` — which bundled content revision this folder has.
  When a newer app ships newer lessons, records you have not touched are
  updated, records you edited or deleted are left alone, and anything you
  created is kept (see `src/shared/seedMerge.ts`).
- `progress.json` — problem status, notes and code.
- `agent/log.jsonl` — every assistant command, plan, error and applied change.
- `agent/memory.json` — what the assistant remembers about how you learn.
- `settings.json` (optional) — `{"agent": {"effort": "low" | "medium" | "high",
  "model": "...", "timeoutSec": 300, "agyPath": "/path/to/agy"}}`.

Progress can be exported and imported as JSON from the Overview page.

## The assistant (⌘J)

Commands go to the local [Antigravity CLI](https://github.com/google-antigravity/antigravity-cli)
(`agy`) in headless print mode with a JSON schema; the app looks for it in
`~/.local/bin`, `/opt/homebrew/bin`, `/usr/local/bin` and the login shell's
PATH, or at `agent.agyPath` in `settings.json`. Without it the rest of the app
is unaffected and the panel says so.

The CLI gets no tools. The app sends a compact index of every record plus the
full records the command names, and agy returns a plan in a small operation
language (create / update / delete / move / add_items / remove_items / link /
unlink). The plan is applied to an immutable copy and validated as a whole —
schemas, unique ids, every reference resolves; rejected plans go back to agy
with the errors (twice at most). Nothing changes until you press Apply, and
every applied plan can be undone.

The CLI also cannot reach the web, so the app reads web pages and GitHub
repositories for it. URLs in a command are read before the first call, and
agy can ask for more URLs (for example a directory or a file it saw in a
repository listing). A GitHub repository URL gives its description, licence,
README and a two-level directory listing. Only public http(s) hosts are read,
with a time and size limit. The panel lists every source a reply used. To see
what agy would get for a URL:

```sh
node scripts/run-ts.mjs scripts/read-sources.ts <url> [<url> ...]
```

A command too large for one plan (more than about four lessons) comes back
as slices. The app runs the slices three at a time and joins them into one
plan to review. Every lesson a plan writes must have well-formed diagram
blocks, or the plan goes back to agy with the errors.

### Ask about a passage

Select text on any page and an Ask button appears at the end of the
selection. It opens a small panel tied to that passage, and agy receives the
passage plus the full record the page shows:

- A question gets a direct teaching answer. Nothing changes.
- A change request or feedback ("too abstract, add an example") becomes a
  plan to review, usually a `replace_text` edit of that one passage. Apply,
  Discard and Undo work as in the main panel.
- A preference about how you learn ("always show numbers before a formula")
  is saved to the assistant memory, `agent/memory.json` in the data folder.
  Every later command reads it. The Memory button in the assistant panel
  lists the notes, and each one has Forget.

### Teaching method

Every lesson the assistant writes or rewrites, and every answer it gives,
follows `src/shared/teaching.ts`: one win per lesson, problem before
definition, concrete before general, a mid-lesson `check` question, a named
misconception, a "Use it" transfer section, and a recall deck at the end. The
method is distilled from three published skills (credited in that file). To
bring an existing lesson to it, select its title and ask "Rewrite this whole
lesson following the teaching method". A rewrite takes several minutes.

A `check` block is one question with instant feedback:

````md
```check
Q: question
- wrong option
* right option (exactly one)
- wrong option
Why: why the right one is right and the tempting one is wrong
```
````

## Content

Lessons are authored as markdown in `content-src/<course>/lessons/<id>.md`
(front matter, body, optional `===DEEPER===` section) and assembled into
`seed/content.json`:

```sh
node scripts/run-ts.mjs scripts/build-content.ts --course=ai [--check]
```

The script validates every diagram block, recomputes reading time and
replaces that course's chapters in the seed. After changing lessons, bump
`seed/revision.json` so existing installs pick them up. Lessons can embed, as
fenced blocks: `flow` (boxes and arrows with a travelling packet), `mermaid`
sequence diagrams, `stack` and `bars` charts, `steps`, `recall` (self-check
cards that feed the Review page) and `viz <scene-id>` (algorithm
walk-throughs). The syntax is specified in `content-src/ai/SPEC.md`.

### Lessons from AI Engineering from Scratch

The lessons with ids that start with `scratch-` come from
[AI Engineering from Scratch](https://github.com/rohitg00/ai-engineering-from-scratch)
(MIT). They are part of the AI Engineering course (and, for the reverse
engineering chapter, the Security course), and you edit them like any other
lesson. Lessons that taught a topic an existing lesson already teaches were
removed, so each topic has one lesson.
`content-src/ai/SOURCE-ai-engineering-from-scratch.md` records the source
commit and its licence.

## Design

The look is Bootstrap 5.3: the system font, Bootstrap's light and dark
palettes, 6px radii, 1px borders, blue for links and the primary action.
Colours are Bootstrap's, darkened only where a pair failed WCAG AA. Tokens live
at the top of `src/renderer/prep.css`; Bootstrap itself is not a dependency,
its values are mapped onto the existing Tailwind and shadcn components.

## Tutor: Generate and Verify

Generate (lesson questions) and Verify (code review) run through two fixed
LangGraph graphs in the main process (`src/main/tutor.ts`). Each graph has one
model step, agy with schema-enforced JSON, between deterministic steps:

- **Questions:** load lesson, generate, ground, then retry or save. A question
  is kept only if it has 4 distinct options, one answer, an explanation, and a
  quote found word for word in the lesson. Up to 3 tries; needs 5 to save.
- **Verify:** prepare, cache, critique, validate, then retry or save. A review
  is kept only if every issue quotes code you wrote, the pattern key exists,
  and a partial or incorrect verdict names an issue. The same code for the same
  problem returns the saved review without calling the model.

The rules are pure functions in `src/shared/tutor.ts`. Generated questions and
reviews are stored in `~/Library/Application Support/Prep/agent/tutor.json`.

## Verify

```sh
npm run verify:seed    # seed/content.json: schemas, unique ids, every reference resolves,
                       # and that a content update keeps the user's edits
npm run verify:app     # builds, then starts the real server on a throwaway data dir and
                       # drives its pages in Electron (desktop and 390px phone windows):
                       # every route renders, Pyodide validator, progress persistence,
                       # ⌘K palette, assistant panel, the login and frame checks;
                       # screenshots → verify-report/
npm run verify:jobs    # the Jobs database reader, prompt saving, runs and the Jobs calls
npm run verify:curriculum # curriculum order and every algorithm trace
npm run verify:tutor   # tutor rules and both graphs with a scripted model;
                       # PREP_VERIFY_AGENT=1 adds real agy runs
npm run verify:judge    # every pack's reference solution passes its tests and its starter code does not
npm run verify:progress # progress import and seed migration from older revisions
```

`verify:app` also audits the rendered UI against the visual-design principles
the design follows (Nielsen Norman Group, "5 Principles of Visual Design in
UX"), on every route at night and every screen type by day:

- **Scale:** text uses only 32 (title), 20 (heading), 16 (body), 14 (secondary)
  and 12 (diagram labels), with at most one 32px title.
- **Contrast:** every drawn text meets WCAG AA against its resolved background
  (4.5:1, or 3:1 at 24px and up), and no text is faded with opacity.
- **Shape:** no blurred shadows, blur filters or gradients.
- **Balance:** page content is centered in its pane.

A self-test plants one violation of each kind first, so a clean result is not
vacuous. Hover states are outside the audit.

Two opt-in extensions of `verify:app`:

- `PREP_VERIFY_AGENT=1` runs fourteen real natural-language commands through
  agy (one through the panel UI): CRUD, passage questions and edits, a saved
  learning preference and a full lesson rewrite. It then undoes them all and
  checks the store is byte-for-byte the seed again. Needs agy and about 20
  minutes.
- `PREP_VERIFY_WEBSITE=<url>` compares the visible text of every route with a
  deployment of the web portal this app was extracted from.

`PREP_VERIFY_PHONE=1 npx electron dist/verify/index.cjs` runs only the phone
and web-server checks. Inside a sandboxed shell (an agent runner, some CI), add
`PREP_VERIFY_NO_SANDBOX=1`; macOS cannot nest sandboxes. If the shell sets
`ELECTRON_RUN_AS_NODE` (T3 Code does), unset it, or Electron runs as plain Node.

## Layout

```
scripts/
├── setup.sh             clean-machine setup → build
├── build-main.mjs       server and verify bundles (esbuild)
├── copy-pyodide.mjs     Pyodide runtime from node_modules into the renderer's public dir
├── build-content.ts     content-src/<course> → seed/content.json (validates diagram blocks)
├── verify-seed.ts       seed integrity and update semantics
└── import/              optional: re-import the seed from a web-portal checkout (PORTFOLIO=…)
seed/content.json        the data every fresh install starts from
seed/revision.json       bumped when the bundled content changes
seed/legacy.json         record hashes of revision 1, so older installs can be updated safely
content-src/             lessons as markdown, by course
src/
├── shared/              pure core, used by the server and the renderer
│   ├── types.ts           the content model (areas, drills, packs, courses, patterns, companies)
│   ├── schema.ts          strict runtime schemas for every record
│   ├── validate.ts        whole-store integrity: schemas, unique ids, every reference resolves
│   ├── ops.ts             the assistant's operation language + all-or-nothing apply, cascades, previews
│   ├── seedMerge.ts       carry a newer bundled seed into an existing store without losing edits
│   ├── digest.ts          the assistant's context: compact index + records a command mentions
│   └── prompt.ts          instructions and the structured-output schema
├── main/                the server, plain Node (the only code with disk or process access)
│   ├── serve.ts           entry: `npm run serve`, UI Hub's service command
│   ├── server.ts          builds the stores, assistant, tutor and Jobs, starts the web server
│   ├── webserver.ts       HTTP: login, Host, Origin and frame checks, /api/call, /api/events, pages
│   ├── handlers.ts        the call table, every argument validated
│   ├── store.ts           content.json + gzipped undo snapshots
│   ├── progress.ts        progress.json behind redux-persist
│   ├── agent.ts           plan → validate → repair loop, proposals, apply, undo, log
│   ├── agy.ts             the agy CLI adapter (argv only, never a shell)
│   └── verify.ts          the end-to-end verification entry (Electron as test browser)
└── renderer/            the UI (React 19, Tailwind v4, shadcn/Radix, CodeMirror)
    ├── model/             live model built from the store
    ├── routes/            one file per screen
    ├── components/        shell (sidebar, toolbar, assistant), palette, editor, markdown
    │   └── blocks/        flow / sequence / chart / steps / recall renderers
    ├── viz/               algorithm walk-through engine and the 29 scenes
    └── public/            validate-worker.mjs; pyodide/ is copied in at build time
```

## Origin

Prep began as a section of a personal website. This repository is the
standalone extraction: the data was imported once into `seed/content.json`,
the renderer is the same React code, and the server, store, assistant
and verification are new. Nothing here reads from or builds against that site.
`scripts/import/` can re-import the seed from a checkout of it, but only when
`PORTFOLIO=/path/to/that/checkout` is given explicitly.
