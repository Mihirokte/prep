import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { dbFile, rawDir } from './paths'
import { MIGRATION_002_SQL, SCHEMA_SQL } from './schema'

// A synthetic Job Crawler home for tests and verify:app. Every row is invented
// (example.com domains, made-up people); this repository is public, so nothing
// here may come from a real database. Shaped like job-crawler's
// app/seed_sample.py, with the edge cases the safety rules care about.

const j = (v: unknown) => JSON.stringify(v)

export const FIXTURE = {
  runs: {
    latest: 'run_20260105T080000Z_aa11',
    earlier: 'run_20260105T040000Z_bb22',
    failed: 'run_20260104T230000Z_cc33',
  },
  raw: { northwind: 'raw_northwind_fe', contoso: 'raw_contoso_be', broken: 'raw_broken_page', founder: 'raw_founder_post' },
  opps: {
    northwind: 'opp-northwind-fe',
    northwindPlatform: 'opp-northwind-platform',
    contoso: 'opp-contoso-be',
    forge: 'opp-forge-fe',
    founder: 'opp-founder-idea',
    dismissed: 'opp-dismissed',
  },
  apps: { inside: 1, outside: 2, none: 3 },
  /** Prompt 2 is active; the latest run used it, the two before used Prompt 1. */
  prompts: {
    first: { id: 1, version: 1, text: 'Founding engineer roles at early-stage startups, remote or in a large city. Python and TypeScript.' },
    active: { id: 2, version: 2, text: 'Small teams building robot tooling or developer tools. First or founding engineer. Remote. Not big companies, not sales.' },
  },
} as const

const P = FIXTURE.prompts
const R = FIXTURE.runs

/** The answer the fixture's active prompt has: real citations, one id that is not stored, and links that must stay inert. */
export const ACTIVE_ANSWER = [
  '**Small teams stand out for this prompt.** [First Engineer](opp:opp-forge-fe) at Tiny Forge is the closest fit: three people building developer tools.',
  '',
  'A founder exploring robot tooling wants a co-builder: [Founding Engineer (robot tooling, pre-product)](opp:opp-founder-idea). Northwind Labs is a seed team, but not tooling ([Founding Engineer](opp:opp-northwind-fe)).',
  '',
  '- Try naming a stack if the matches feel broad.',
  '- [A role that was removed](opp:opp-not-stored) no longer shows.',
  '- [Not a link](javascript:alert(1)) and [notes](https://notes.example.com/robot-tooling).',
].join('\n')

const FIRST_ANSWER = 'Northwind Labs leads for this prompt: [Founding Engineer](opp:opp-northwind-fe) and [Platform Engineer](opp:opp-northwind-platform).'

// prompt id, opportunity id, score, reason, run id
const MATCHES: [number, string, number, string, string][] = [
  [P.active.id, 'opp-forge-fe', 0.88, 'Three-person team building developer tools that asks for a first engineer.', R.latest],
  [P.active.id, 'opp-founder-idea', 0.81, 'Founder exploring robot tooling, looking for a co-builder.', R.latest],
  [P.active.id, 'opp-northwind-fe', 0.64, 'Seed team hiring a founding engineer, but it does not build tooling.', R.latest],
  [P.active.id, 'opp-northwind-platform', 0.42, 'Platform work at a seed team; not tooling.', R.latest],
  [P.active.id, 'opp-contoso-be', 0.12, 'A big company, which the prompt rules out.', R.latest],
  [P.active.id, 'opp-dismissed', 0.95, 'Hidden: the role is dismissed.', R.latest],
  [P.first.id, 'opp-northwind-fe', 0.9, 'Founding engineer at a seed startup, remote.', R.earlier],
  [P.first.id, 'opp-northwind-platform', 0.7, 'Python platform role at a seed startup.', R.earlier],
  [P.first.id, 'opp-contoso-be', 0.55, 'Backend role, but at a big company.', R.earlier],
]


// id, trigger, started, finished, status, summary, prompt id
const RUNS: [string, string, string, string | null, string, unknown, number][] = [
  [R.latest, 'schedule', '2026-01-05T08:00:00Z', '2026-01-05T08:03:10Z', 'partial', { counts: { raw: 4, unchanged: 1, opportunities: 3, signals: 2, agent_calls: 6 }, segments: { big: 1, startup: 1, tiny: 2 } }, 2],
  [R.earlier, 'schedule', '2026-01-05T04:00:00Z', '2026-01-05T04:01:00Z', 'ok', { counts: { raw: 1, unchanged: 0, opportunities: 1, signals: 0, agent_calls: 2 }, segments: { big: 1 } }, 1],
  [R.failed, 'manual', '2026-01-04T23:00:00Z', '2026-01-04T23:00:15Z', 'failed', { stages: { source: { error: 1 } } }, 1],
]

const SOURCE_RUNS: [string, string, string, string, string | null, string, number, number, string | null][] = [
  [R.latest, 'board_api', 'open', '2026-01-05T08:00:01Z', '2026-01-05T08:00:40Z', 'ok', 2, 0, null],
  [R.latest, 'launch_feed', 'signals', '2026-01-05T08:00:02Z', '2026-01-05T08:00:20Z', 'failed', 0, 1, 'HTTP 503 from https://feeds.example.com/launches'],
  [R.latest, 'social_posts', 'browser', '2026-01-05T08:00:03Z', '2026-01-05T08:00:03Z', 'skipped', 0, 0, 'browser profile not logged in'],
  [R.latest, 'pro_network', 'browser', '2026-01-05T08:00:04Z', '2026-01-05T08:00:04Z', 'skipped', 0, 0, 'min_interval_h not reached (6h)'],
  [R.latest, 'forum_threads', 'open', '2026-01-05T08:00:05Z', '2026-01-05T08:01:30Z', 'partial', 2, 1, 'rate limited after 1 page'],
  [R.earlier, 'board_api', 'open', '2026-01-05T04:00:01Z', '2026-01-05T04:00:30Z', 'ok', 1, 0, null],
  [R.failed, 'board_api', 'open', '2026-01-04T23:00:01Z', '2026-01-04T23:00:12Z', 'failed', 0, 1, 'URLError: name resolution failed'],
]

const RAW: [string, string, string, string, string, string][] = [
  [FIXTURE.raw.northwind, R.latest, 'board_api', 'https://jobs.example.com/northwind/7', 'application/json', j({ id: 7, title: 'Founding Engineer' })],
  [FIXTURE.raw.contoso, R.earlier, 'board_api', 'https://jobs.example.com/contoso/55', 'application/json', j({ id: 55, title: 'Backend Engineer' })],
  [FIXTURE.raw.broken, R.latest, 'forum_threads', 'https://forum.example.org/t/1', 'text/html', '<html><body>Just a moment...</body></html>'],
  [FIXTURE.raw.founder, R.latest, 'forum_threads', 'https://forum.example.org/t/2', 'text/html', '<p>Exploring tooling for robots; looking for a founding engineer.</p>'],
]

const COMPANIES: [string, string, string | null, string, string, number, string, unknown, unknown][] = [
  ['northwind', 'Northwind Labs', 'northwind.example.com', 'startup', 'seed', 9, 'Remote', [{ round: 'seed', amount_usd: 2000000, date: '2025-12-20' }], { careers: 'https://northwind.example.com/careers', x: 'javascript:alert(1)' }],
  ['contoso', 'Contoso', 'contoso.example.com', 'big', 'public', 9000, 'Seattle', [], { careers: 'https://contoso.example.com/jobs' }],
  ['tinyforge', 'Tiny Forge', 'tinyforge.example.org', 'tiny', 'pre_seed', 3, 'Remote', [], { email: 'hello@tinyforge.example.org', site: 'https://tinyforge.example.org' }],
]

const PEOPLE: [string, string, string, string | null, unknown][] = [
  ['p-ada', 'Ada Example', 'Co-founder, Northwind Labs', 'northwind', { email: 'ada@northwind.example.com', linkedin: 'https://www.linkedin.com/in/ada-example' }],
  ['p-sam', 'Sam Sample', 'Building robot tooling', null, { x: 'https://x.com/sam_sample' }],
]

const SIGNALS: [string, string, string | null, string | null, string | null, string, string | null, string][] = [
  ['sig-northwind-seed', 'funding', 'northwind', 'p-ada', FIXTURE.raw.northwind, '2025-12-20T00:00:00Z', 'https://news.example.com/northwind-seed', 'Northwind Labs raised a seed round'],
  ['sig-sam-idea', 'founder_idea', null, 'p-sam', FIXTURE.raw.founder, '2026-01-05T07:30:00Z', 'https://forum.example.org/t/2', 'Founder exploring robot tooling'],
]

// id, company, person, title, segment, url, fit, reason, status, source, raw
const OPPS: [string, string | null, string | null, string, string, string | null, number | null, string, string, string, string | null][] = [
  [FIXTURE.opps.northwind, 'northwind', 'p-ada', 'Founding Engineer', 'startup', 'https://jobs.example.com/northwind/7', 0.91, 'Seed-stage team asking for a founding engineer.', 'new', 'board_api', FIXTURE.raw.northwind],
  [FIXTURE.opps.northwindPlatform, 'northwind', null, 'Platform Engineer', 'startup', 'https://jobs.example.com/northwind/8', 0.6, 'Python platform work at a seed team.', 'new', 'board_api', null],
  [FIXTURE.opps.contoso, 'contoso', null, 'Backend Engineer, Platform', 'big', 'https://jobs.example.com/contoso/55', 0.4, 'Big-company platform role.', 'applied', 'board_api', FIXTURE.raw.contoso],
  [FIXTURE.opps.forge, 'tinyforge', null, 'First Engineer', 'tiny', 'https://tinyforge.example.org/jobs', 0.78, 'Three-person team, broad scope.', 'saved', 'forum_threads', null],
  [FIXTURE.opps.founder, null, 'p-sam', 'Founding Engineer (robot tooling, pre-product)', 'tiny', null, 0.7, 'Pre-product founder looking for a co-builder.', 'new', 'forum_threads', FIXTURE.raw.founder],
  [FIXTURE.opps.dismissed, 'contoso', null, 'Dismissed role', 'big', null, 0.99, 'Hidden.', 'dismissed', 'board_api', null],
]

const ROUTES: [string, string, string, string | null][] = [
  [FIXTURE.opps.northwind, 'ats', 'https://jobs.example.com/northwind/7/apply', 'Board application'],
  [FIXTURE.opps.northwind, 'email', 'ada@northwind.example.com', 'Short notes welcome'],
  [FIXTURE.opps.northwind, 'linkedin_dm', 'ada-example', null],
  [FIXTURE.opps.contoso, 'ats', 'https://contoso.example.com/jobs/55', null],
  [FIXTURE.opps.founder, 'x_dm', '@sam_sample', 'DMs open'],
  [FIXTURE.opps.founder, 'email', 'sam@example.org?body=hi', 'not a plain address'],
]

const MANY_STATUSES = ['ok', 'failed', 'cancelled', 'partial'] as const

/** Add `n` older runs (late 2025, one hour apart, each with two source runs)
 *  to a synthetic home, for long-list and beyond-the-snapshot tests. Each run's
 *  failed source carries "synthetic error for <run id>". Returns the ids, newest first. */
export function addSyntheticRuns(home: string, n: number): { id: string; status: string }[] {
  const db = new DatabaseSync(dbFile(home))
  const out: { id: string; status: string }[] = []
  try {
    const run = db.prepare('INSERT INTO runs (id, "trigger", started_at, finished_at, status, summary_json) VALUES (?,?,?,?,?,?)')
    const src = db.prepare('INSERT INTO source_runs VALUES (?,?,?,?,?,?,?,?,?)')
    const base = Date.parse('2025-12-31T00:00:00Z')
    for (let i = 0; i < n; i++) {
      const start = new Date(base - i * 3_600_000)
      const iso = (ms: number) => new Date(start.getTime() + ms).toISOString().replace(/\.\d{3}Z$/, 'Z')
      const id = `run_${iso(0).replace(/[-:]/g, '')}_s${String(i).padStart(3, '0')}`
      const status = MANY_STATUSES[i % MANY_STATUSES.length]
      run.run(id, 'schedule', iso(0), iso(60_000), status, j({ counts: { raw: i % 5, opportunities: i % 3 } }))
      src.run(id, 'board_api', 'open', iso(1000), iso(20_000), 'ok', 2, 0, null)
      src.run(id, 'launch_feed', 'signals', iso(2000), iso(9000), 'failed', 0, 1, `synthetic error for ${id}`)
      out.push({ id, status })
    }
  } finally {
    db.close()
  }
  return out
}

/** Build `<home>/jobcrawler.db` and a few raw files. Replaces what is there.
 *  `prompts: false` stops at schema version 1, as before migration 002. */
export function buildSyntheticHome(home: string, { prompts = true }: { prompts?: boolean } = {}): void {
  rmSync(home, { recursive: true, force: true })
  mkdirSync(path.join(home, 'logs'), { recursive: true })
  const appDir = path.join(home, 'applications', 'northwind')
  mkdirSync(appDir, { recursive: true })
  writeFileSync(path.join(appDir, 'resume.md'), 'synthetic\n')

  const db = new DatabaseSync(dbFile(home))
  try {
    db.exec('PRAGMA journal_mode = WAL')
    db.exec(SCHEMA_SQL)
    if (prompts) db.exec(MIGRATION_002_SQL)
    const ins = (sql: string, rows: unknown[][]) => {
      const st = db.prepare(sql)
      for (const r of rows) st.run(...(r as (string | number | null)[]))
    }
    if (prompts) {
      ins('INSERT INTO prompts (id, version, text, query_json, created_at, active) VALUES (?,?,?,?,?,?)', [
        [P.first.id, P.first.version, P.first.text, j({ include: ['founding engineer', 'python', 'typescript'], roles: ['founding engineer', 'backend engineer'], locations: ['Remote'], company_kinds: ['startup'], seniority: ['early career'] }), '2026-01-01T09:00:00Z', 0],
        [P.active.id, P.active.version, P.active.text, j({ include: ['robot tooling', 'developer tools'], exclude: ['sales', 'big companies'], roles: ['first engineer', 'founding engineer'], locations: ['Remote'], company_kinds: ['tiny', 'startup'], seniority: [] }), '2026-01-05T07:00:00Z', 1],
      ])
      ins('INSERT INTO runs (id, "trigger", started_at, finished_at, status, summary_json, prompt_id) VALUES (?,?,?,?,?,?,?)', RUNS.map((r) => [...r.slice(0, 5), j(r[5]), r[6]]))
    } else {
      ins('INSERT INTO runs (id, "trigger", started_at, finished_at, status, summary_json) VALUES (?,?,?,?,?,?)', RUNS.map((r) => [...r.slice(0, 5), j(r[5])]))
    }
    ins('INSERT INTO source_runs VALUES (?,?,?,?,?,?,?,?,?)', SOURCE_RUNS)
    ins(
      'INSERT INTO raw_items VALUES (?,?,?,?,?,?,?,?)',
      RAW.map(([id, run, source, url, type, body]) => {
        const rel = `${run}/${source}/${id}.${type.includes('json') ? 'json' : 'html'}`
        const file = path.join(rawDir(home), rel)
        mkdirSync(path.dirname(file), { recursive: true })
        writeFileSync(file, body)
        return [id, run, source, '2026-01-05T08:00:10Z', url, type, rel, Buffer.byteLength(body)]
      }),
    )
    ins(
      'INSERT INTO stage_events (run_id, raw_item_id, source, stage, status, started_at, duration_ms, agent, detail_json, error_text) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [
        [R.latest, FIXTURE.raw.northwind, 'board_api', 'source', 'ok', '2026-01-05T08:00:10Z', 420, null, j({ bytes: 40 }), null],
        [R.latest, FIXTURE.raw.northwind, 'board_api', 'parse', 'ok', '2026-01-05T08:00:11Z', 12, null, j({ parsed: 1, kind: 'posting' }), null],
        [R.latest, FIXTURE.raw.northwind, 'board_api', 'extract', 'error', '2026-01-05T08:00:12Z', 30000, 'agent-b', j({ attempt: 1 }), 'agent-b timed out after 30s; falling back'],
        [R.latest, FIXTURE.raw.northwind, 'board_api', 'extract', 'ok', '2026-01-05T08:00:43Z', 8400, 'agent-a', j({ role: 'founding engineer', stack: ['python', 'typescript'] }), null],
        [R.latest, FIXTURE.raw.northwind, 'board_api', 'classify', 'ok', '2026-01-05T08:00:52Z', 5100, 'agent-a', j({ segment: 'startup', fit_score: 0.91 }), null],
        [R.latest, FIXTURE.raw.northwind, 'board_api', 'store', 'ok', '2026-01-05T08:00:58Z', 4, null, j({ opportunities: [FIXTURE.opps.northwind], signals: ['sig-northwind-seed'] }), null],
        [R.latest, FIXTURE.raw.broken, 'forum_threads', 'source', 'ok', '2026-01-05T08:01:00Z', 300, null, j({}), null],
        [R.latest, FIXTURE.raw.broken, 'forum_threads', 'parse', 'error', '2026-01-05T08:01:01Z', 3, null, j({}), 'No title found: page looks like a bot challenge'],
        [R.failed, null, 'board_api', 'source', 'error', '2026-01-04T23:00:12Z', 11000, null, j({}), 'URLError: name resolution failed'],
      ],
    )
    ins('INSERT INTO companies VALUES (?,?,?,?,?,?,?,?,?,?,?)', COMPANIES.map((c) => [...c.slice(0, 7), j(c[7]), j(c[8]), '2026-01-01T00:00:00Z', '2026-01-05T08:00:00Z']))
    ins('INSERT INTO people VALUES (?,?,?,?,?,?,?)', PEOPLE.map((p) => [...p.slice(0, 4), j(p[4]), '2026-01-01T00:00:00Z', '2026-01-05T08:00:00Z']))
    ins('INSERT INTO signals VALUES (?,?,?,?,?,?,?,?,?)', SIGNALS.map((s) => [...s, '{}']))
    ins(
      'INSERT INTO opportunities (id, company_id, person_id, title, segment, url, fit_score, fit_reason, status, source, raw_item_id, location, remote, comp_json, stack_json, first_seen, last_seen) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      OPPS.map((o) => [...o, 'Remote', 'remote', j({ min: 100000, currency: 'USD' }), j(['python']), '2026-01-05T08:00:00Z', '2026-01-05T08:00:00Z']),
    )
    ins('INSERT INTO apply_routes (opportunity_id, kind, target, note) VALUES (?,?,?,?)', ROUTES)
    ins(
      'INSERT INTO applications (id, opportunity_id, state, via, applied_at, updated_at, notes, artifacts_json) VALUES (?,?,?,?,?,?,?,?)',
      [
        [FIXTURE.apps.inside, FIXTURE.opps.northwind, 'awaiting_confirm', 'ats', null, '2026-01-05T08:10:00Z', 'Tailored resume ready', j({ application_dir: appDir })],
        [FIXTURE.apps.outside, FIXTURE.opps.contoso, 'interview', 'ats', '2026-01-02T10:00:00Z', '2026-01-04T15:00:00Z', 'Phone screen booked', j({ application_dir: '/etc' })],
        [FIXTURE.apps.none, FIXTURE.opps.forge, 'preparing', null, null, '2026-01-05T08:12:00Z', null, '{}'],
      ],
    )
    if (prompts) {
      ins('INSERT INTO prompt_matches (prompt_id, opportunity_id, score, reason, run_id, matched_at) VALUES (?,?,?,?,?,?)', MATCHES.map((m) => [...m, '2026-01-05T08:02:00Z']))
      ins('INSERT INTO prompt_answers (prompt_id, run_id, created_at, answer, agent) VALUES (?,?,?,?,?)', [
        [P.first.id, R.failed, '2026-01-04T23:00:15Z', 'An older answer, superseded by the next run.', null],
        [P.first.id, R.earlier, '2026-01-05T04:01:00Z', FIRST_ANSWER, 'agent-a'],
        [P.active.id, R.latest, '2026-01-05T08:03:10Z', ACTIVE_ANSWER, 'agent-a'],
      ])
    }
  } finally {
    db.close()
  }
}
