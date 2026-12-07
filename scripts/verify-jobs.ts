// Jobs area checks. Run with `npm run verify:jobs`.
// 1. Links: only http(s) with a host, and mailto: a plain valid address.
// 2. Paths: Reveal in Finder stays inside the data folder or the applications folder.
// 3. Queries: every Jobs query against a synthetic database built from schema.sql.
// 4. The service: missing database, the link and reveal boundary.
// 5. Run now: argv, run id from the first line, one at a time, Cancel -> 143.
// Everything runs on invented data in a temp folder; nothing reads the real database.
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  activePrompt,
  answerFor,
  filterRoles,
  groupApplications,
  groupByCompany,
  groupProblems,
  nextScheduledRun,
  oppLinkId,
  parsePromptSet,
  phoneSnapshot,
  problemCount,
  promptChanged,
  promptRoles,
  queryFacets,
  runCounts,
  shortDate,
  sourcesNeedingSetup,
  type Application,
  type Opportunity,
  type PromptVersion,
  type RunState,
} from '../src/shared/jobs'
import { JOBS_SCREENS, parseJobsHash, PHONE_SCREENS } from '../src/renderer/jobs/route'
import { checkedLink, fallbackRoutes, isAllowedLink, linkTarget, mailtoLink, routeLink, webLink } from '../src/shared/jobsLinks'
import { JobsDb, MissingDatabase, withDb } from '../src/main/jobs/db'
import { promptInput, PROMPT_SET_ARGS, setPrompt } from '../src/main/jobs/prompt'
import { addSyntheticRuns, buildSyntheticHome, FIXTURE } from '../src/main/jobs/fixture'
import { applicationDir, jobsHome, rawFile, revealTarget } from '../src/main/jobs/paths'
import { WEB_JOBS_CHANNELS } from '../src/main/jobs/phone'
import { RunManager } from '../src/main/jobs/runner'
import { JobsService } from '../src/main/jobs/service'

const results: [string, boolean, string][] = []
const check = (name: string, ok: boolean, detail = '') => results.push([name, ok, detail])
const tmp = mkdtempSync(path.join(os.tmpdir(), 'prep-jobs-'))

/** Text files under `roots` (relative to the project) whose contents include `needle`. */
function sourceFilesContaining(needle: string | RegExp, roots: string[]): string[] {
  const has = (body: string) => (typeof needle === 'string' ? body.includes(needle) : needle.test(body))
  const project = process.cwd() // npm runs scripts from the project root
  const text = /\.(ts|tsx|mjs|cjs|js|json|md|css|html|py|sh)$/
  const out: string[] = []
  const walk = (p: string) => {
    const st = statSync(p, { throwIfNoEntry: false })
    if (!st) return
    if (st.isDirectory()) {
      for (const name of readdirSync(p)) if (name !== 'node_modules' && name !== '__pycache__') walk(path.join(p, name))
    } else if (text.test(p) && has(readFileSync(p, 'utf8'))) out.push(path.relative(project, p))
  }
  for (const r of roots) walk(path.join(project, r))
  return out
}

// ---- 0. grouping and the prompt helpers ----
{
  const o = (id: string, companyId: string | null, companyName: string | null, fitScore: number | null, personId: string | null = null) =>
    ({ id, companyId, companyName, personId, personName: personId ? 'Ada Founder' : null, fitScore, segment: 'startup', companyStage: 'seed', companyHeadcount: 4, companyHq: 'Remote' }) as unknown as Opportunity
  const g = groupByCompany([o('a1', 'acme', 'Acme', 0.5), o('b1', 'beta', 'Beta', 0.9), o('a2', 'acme', 'Acme', 0.8), o('p1', null, null, 0.7, 'ada'), o('n1', null, null, null)], (x) => x, (x) => x.fitScore)
  check('listings group by company, best group first, roles by score',
    g.map((x) => `${x.name}:${x.items.map((y) => y.id).join(',')}`).join(' ') === 'Beta:b1 Acme:a2,a1 Ada Founder:p1 Unknown company:n1',
    JSON.stringify(g.map((x) => [x.name, x.best])))
  check('a group carries its best score and company facts', g[1].best === 0.8 && g[3].best === null && g[0].facts.join(' · ') === 'Startups · seed · ~4 people · Remote', g[0].facts.join(' · '))
  const facets = queryFacets(JSON.stringify({ seniority: [], roles: ['founding engineer'], include: ['robotics', ' ', 'llm'], exclude: 'sales', extra_note: ['x'], locations: null }))
  check('query_json reads as labelled chips in a fixed order, empty lists dropped, unknown keys last',
    facets.map((f) => `${f.label}=${f.values.join('|')}`).join(' ; ') === 'Include=robotics|llm ; Exclude=sales ; Roles=founding engineer ; Extra note=x',
    facets.map((f) => `${f.label}=${f.values.join('|')}`).join(' ; '))
  check('query_json that is not an object reads as nothing', queryFacets('not json').length === 0 && queryFacets('[]').length === 0)
  check('prompt set: the last stdout line is the reply',
    JSON.stringify(parsePromptSet('reading the prompt\n{"id":3,"version":3,"created":true}\n')) === '{"id":3,"version":3,"created":true}' &&
      parsePromptSet('{"id":"3","version":3,"created":true}') === null && parsePromptSet('') === null && parsePromptSet('{"id":3,"version":3}') === null)
  check('opp: citations name an opportunity id; other schemes do not',
    oppLinkId('opp:opp-forge-fe') === 'opp-forge-fe' && oppLinkId('opp:') === null && oppLinkId('opp:a b') === null && oppLinkId('https://x.example.com') === null && oppLinkId('javascript:opp:x') === null && oppLinkId(undefined) === null)
  const active = { text: 'Founding roles  ' } as PromptVersion
  check('Save is live only when the text changed and is not blank',
    !promptChanged('Founding roles', active) && !promptChanged('  Founding roles\n', active) && promptChanged('Founding roles, India', active) && !promptChanged('   ', null) && promptChanged('x', null))
  check('dates read "2 Dec", with the year outside this one',
    shortDate('2026-12-02T10:00:00Z', Date.parse('2026-12-08T00:00:00Z')) === '2 Dec' && shortDate('2025-12-02T10:00:00Z', Date.parse('2026-12-08T00:00:00Z')) === '2 Dec 2025' && shortDate(null) === '—')
  const apps = groupApplications([
    { id: 1, company: 'Acme', updatedAt: '2026-01-02T00:00:00Z' },
    { id: 2, company: 'Beta', updatedAt: '2026-01-03T00:00:00Z' },
    { id: 3, company: 'Acme', updatedAt: '2026-01-04T00:00:00Z' },
    { id: 4, company: '', updatedAt: '2026-01-01T00:00:00Z' },
  ] as Application[])
  check('applications group by company, most recently updated first', apps.map((x) => `${x.company}:${x.items.map((a) => a.id).join(',')}`).join(' ') === 'Acme:3,1 Beta:2 Unknown company:4')
  check('Jobs routes: Discover, a version, a role, Activity, and unknown pages refused',
    JSON.stringify(parseJobsHash('#/jobs')) === '{"screen":"discover","version":null,"id":null}' &&
      JSON.stringify(parseJobsHash('#/jobs/prompt/3/opp%3Ax')) === '{"screen":"discover","version":3,"id":"opp:x"}' &&
      parseJobsHash('#/jobs/activity/run_1')?.id === 'run_1' &&
      parseJobsHash('#/jobs/prompt/0') === null && parseJobsHash('#/jobs/prompt/abc') === null && parseJobsHash('#/jobs/runs') === null && parseJobsHash('#/jobs/storage/x') === null &&
      JOBS_SCREENS.map((x) => x.label).join() === 'Discover,Activity,Applications,Journey,Storage')
}

// ---- 1. links ----
check('an https URL with a host is a web link', webLink(' https://jobs.example.com/a?b=1 ') === 'https://jobs.example.com/a?b=1')
check(
  'javascript:, file:, data:, hostless and spaced URLs are not web links',
  ['javascript:alert(1)', 'file:///etc/passwd', 'data:text/html,hi', 'http:foo', 'http:///x', 'https://', 'https://a b.example.com', 'ftp://example.com'].every((u) => webLink(u) === null),
)
check('a plain address becomes mailto:', mailtoLink('ada@example.com') === 'mailto:ada@example.com' && mailtoLink('mailto:ada@example.com') === 'mailto:ada@example.com')
check(
  'mailto: with a query, a display name or two recipients is refused',
  ['ada@example.com?body=x', 'Ada <ada@example.com>', 'a@example.com,b@example.com', 'ada@localhost', 'ada@-bad.example.com'].every((a) => mailtoLink(a) === null),
)
check('the open boundary allows only web links and valid mailto:', isAllowedLink('https://example.com/') && isAllowedLink('mailto:ada@example.com') && !isAllowedLink('mailto:ada@example.com?attach=/etc/passwd') && !isAllowedLink('javascript:alert(1)') && !isAllowedLink(42))
check('the open boundary hands on the normalised URL', checkedLink('https://Example.COM') === 'https://example.com/')
check(
  'routes: email, LinkedIn and X handles, bare domains, http URLs',
  routeLink('email', 'ada@example.com') === 'mailto:ada@example.com' &&
    routeLink('linkedin_dm', 'ada-example') === 'https://www.linkedin.com/in/ada-example' &&
    routeLink('x_dm', '@sam_sample') === 'https://x.com/sam_sample' &&
    routeLink('careers_page', 'example.com/jobs') === 'https://example.com/jobs' &&
    routeLink('ats', 'https://example.com/apply') === 'https://example.com/apply',
)
check(
  'routes that are not links stay plain text',
  routeLink('email', 'not an address') === null && routeLink('form', 'javascript:alert(1)') === null && routeLink('warm_intro', 'ask Ada') === null && routeLink('x_dm', '') === null && routeLink('x_dm', 'a?b#c') === 'https://x.com/a%3Fb%23c',
)
check('a label with an explicit link uses it only when allowed', linkTarget('x', 'javascript:alert(1)') === null && linkTarget('https://example.com/') === 'https://example.com/')
const fb = fallbackRoutes('https://jobs.example.com/7', {
  id: 'c',
  name: 'C',
  domain: 'c.example.com',
  segment: null,
  stage: null,
  headcount: null,
  hq: null,
  fundingJson: '[]',
  linksJson: JSON.stringify({ careers: 'https://jobs.example.com/7', x: 'javascript:alert(1)', email: 'hi@c.example.com' }),
})
check(
  'fallback routes: posting first, deduped, unsafe links dropped, website last',
  fb.map((r) => r.label).join() === 'posting,email,website' && fb[2].link === 'https://c.example.com/',
  fb.map((r) => `${r.label}=${r.link}`).join(' '),
)

// ---- 2. paths ----
const home = path.join(tmp, 'JobCrawler')
buildSyntheticHome(home)
const outside = path.join(tmp, 'outside')
mkdirSync(outside)
writeFileSync(path.join(outside, 'secret.txt'), 'x')
symlinkSync(outside, path.join(home, 'escape'))
const roots = [home, path.join(tmp, 'resumes', 'applications')]
check('a file inside the data folder can be revealed', revealTarget(path.join(home, 'jobcrawler.db'), roots)?.endsWith('jobcrawler.db') === true)
check('a missing file reveals its nearest existing folder inside the root', revealTarget(path.join(home, 'raw', 'gone', 'x.json'), roots)?.endsWith(`${path.sep}raw`) === true)
check('paths outside the roots are refused', revealTarget('/etc/passwd', roots) === null && revealTarget(path.join(outside, 'secret.txt'), roots) === null)
check('.. cannot climb out of a root', revealTarget(path.join(home, '..', 'outside', 'secret.txt'), roots) === null)
check('a symlink inside the root that points outside is refused', revealTarget(path.join(home, 'escape', 'secret.txt'), roots) === null)
check('relative paths are refused', revealTarget('jobcrawler.db', roots) === null)
check('a missing root never matches', revealTarget(path.join(tmp, 'resumes', 'applications', 'x'), roots) === null)
check('raw_items.path stays under raw/', rawFile(home, 'run/a/b.json') === path.join(home, 'raw', 'run/a/b.json') && rawFile(home, '../jobcrawler.db') === null && rawFile(home, '/etc/passwd') === null)
check(
  'application_dir: absolute or ~ only',
  applicationDir(JSON.stringify({ application_dir: '~/resumes/applications/x' }), '/Users/u') === '/Users/u/resumes/applications/x' &&
    applicationDir(JSON.stringify({ application_dir: 'applications/x' })) === null &&
    applicationDir('{}') === null &&
    applicationDir('not json') === null,
)
check('JOBCRAWLER_HOME overrides the data folder', jobsHome({ JOBCRAWLER_HOME: '~/jc' }, '/Users/u') === '/Users/u/jc' && jobsHome({}, '/Users/u') === '/Users/u/Library/Application Support/JobCrawler')

// ---- 3. queries ----
const snap = withDb(home, (db) => db.snapshot())
check('runs newest first', snap.runs.map((r) => r.id).join() === [FIXTURE.runs.latest, FIXTURE.runs.earlier, FIXTURE.runs.failed].join())
check('source runs of every listed run', snap.sourceRuns.length === 7 && snap.sourceRuns[0].startedAt >= snap.sourceRuns[6].startedAt)
check('error stage events only', snap.errorEvents.length === 3 && snap.errorEvents.every((e) => e.status === 'error'))
check('raw items listed', snap.rawItems.length === 4)
check(
  'opportunities: dismissed hidden, best fit first, company or person name and company facts joined',
  snap.opportunities.map((o) => o.id).join() === [FIXTURE.opps.northwind, FIXTURE.opps.forge, FIXTURE.opps.founder, FIXTURE.opps.northwindPlatform, FIXTURE.opps.contoso].join() &&
    snap.opportunities[0].companyName === 'Northwind Labs' &&
    snap.opportunities[0].companyStage === 'seed' &&
    snap.opportunities[0].companyHeadcount === 9 &&
    snap.opportunities[2].personName === 'Sam Sample' &&
    snap.opportunities[2].companyStage === null,
  snap.opportunities.map((o) => o.id).join(),
)
// ---- the prompt tables (migration 002) ----
check(
  'prompts: newest version first, the active one flagged, with listed match counts and the last run that used each',
  snap.promptsReady &&
    snap.prompts.map((p) => `${p.version}:${p.active}:${p.matches}:${p.lastRunAt}`).join() === '2:true:5:2026-01-05T08:00:00Z,1:false:3:2026-01-05T04:00:00Z' &&
    activePrompt(snap.prompts)?.id === FIXTURE.prompts.active.id &&
    snap.prompts[0].text === FIXTURE.prompts.active.text,
  snap.prompts.map((p) => `${p.version}:${p.active}:${p.matches}:${p.lastRunAt}`).join(),
)
check('runs carry the prompt they used', snap.runs.map((r) => r.promptId).join() === '2,1,1')
const ranked = promptRoles(snap, FIXTURE.prompts.active.id)
check(
  "a prompt's roles: its matches only, dismissed ones dropped, best score first",
  ranked.map((r) => `${r.opp.id}=${r.match.score}`).join() === 'opp-forge-fe=0.88,opp-founder-idea=0.81,opp-northwind-fe=0.64,opp-northwind-platform=0.42,opp-contoso-be=0.12',
  ranked.map((r) => `${r.opp.id}=${r.match.score}`).join(),
)
const byCompany = groupByCompany(ranked, (r) => r.opp, (r) => r.match.score)
check(
  'results group by company by prompt score, not profile fit',
  byCompany.map((g) => `${g.name}:${g.items.length}:${g.best}`).join() === 'Tiny Forge:1:0.88,Sam Sample:1:0.81,Northwind Labs:2:0.64,Contoso:1:0.12',
  byCompany.map((g) => `${g.name}:${g.items.length}:${g.best}`).join(),
)
check(
  'filters: segment and minimum score',
  filterRoles(ranked, { segment: 'startup', minScore: 0 }).length === 2 && filterRoles(ranked, { segment: 'all', minScore: 0.7 }).length === 2 && filterRoles(ranked, { segment: 'big', minScore: 0.5 }).length === 0,
)
const firstAnswer = answerFor(snap, FIXTURE.prompts.first.id)
check(
  'answers: the latest one per prompt',
  snap.answers.length === 2 && firstAnswer?.runId === FIXTURE.runs.earlier && answerFor(snap, FIXTURE.prompts.active.id)?.answer.includes('(opp:opp-forge-fe)') === true,
  JSON.stringify(snap.answers.map((a) => [a.promptId, a.runId])),
)
const v1Home = path.join(tmp, 'v1')
buildSyntheticHome(v1Home, { prompts: false })
const v1 = withDb(v1Home, (db) => db.snapshot())
check(
  'a database from before migration 002 reads, with no prompts and no prompt tables counted',
  !v1.promptsReady && v1.prompts.length === 0 && v1.matches.length === 0 && v1.runs.every((r) => r.promptId === null) && !v1.storage.counts.some((c) => c.table.startsWith('prompt')),
)
check(
  'applications newest first, with title, company and folder',
  snap.applications.map((a) => a.id).join() === '3,1,2' && snap.applications[1].company === 'Northwind Labs' && snap.applications[1].folder === path.join(home, 'applications', 'northwind') && snap.applications[0].folder === null,
)
const counts = Object.fromEntries(snap.storage.counts.map((c) => [c.table, c.rows]))
check('storage: row counts, sizes and paths, prompt tables included', counts.opportunities === 6 && counts.prompts === 2 && counts.prompt_matches === 9 && counts.prompt_answers === 3 && counts.applications === 3 && counts.intake === 0 && snap.storage.rawFiles === 4 && snap.storage.rawBytes > 0 && snap.storage.dbBytes > 0 && snap.storage.home === home)
const jr = withDb(home, (db) => db.journey(FIXTURE.raw.northwind))
check(
  'journey: the item, its stage events in order, and what it produced',
  jr !== null && jr.events.map((e) => e.stage).join() === 'source,parse,extract,extract,classify,store' && jr.events[2].agent === 'agent-b' && jr.produced.length === 2 && jr.produced[0].startsWith(`opportunity ${FIXTURE.opps.northwind}`),
)
check('journey of an unknown item is null', withDb(home, (db) => db.journey('nope')) === null)
// A run link is resolved by id, also when the run is older than the snapshot's newest 200.
const manyHome = path.join(tmp, 'many')
buildSyntheticHome(manyHome)
const older = addSyntheticRuns(manyHome, 200)
const manySnap = withDb(manyHome, (db) => db.snapshot())
const oldest = older.at(-1)!.id
const oldDetail = withDb(manyHome, (db) => db.runDetail(oldest))
check(
  'run detail: a run outside the snapshot is read directly, with its own sources',
  manySnap.runs.length === 200 &&
    !manySnap.runs.some((r) => r.id === oldest) &&
    oldDetail?.run.id === oldest &&
    oldDetail.sources.map((s) => s.source).join() === 'launch_feed,board_api' &&
    oldDetail.sources.every((s) => s.runId === oldest),
  JSON.stringify(oldDetail?.run.id),
)
check('run detail of an unknown id is null', withDb(home, (db) => db.runDetail('run_20990101T000000Z_zz99')) === null && withDb(home, (db) => db.runDetail("' OR 1=1 --")) === null)
const det = withDb(home, (db) => db.opportunity(FIXTURE.opps.northwind))
check(
  'opportunity detail: company, people, signals, routes',
  det?.company?.name === 'Northwind Labs' && det.people.map((p) => p.name).join() === 'Ada Example' && det.signals.length === 1 && det.routes.map((r) => r.kind).join() === 'ats,email,linkedin_dm',
)
const founder = withDb(home, (db) => db.opportunity(FIXTURE.opps.founder))
check('a founder-only opportunity has no company and finds the person and their signal', founder?.company === null && founder.people[0]?.name === 'Sam Sample' && founder.signals[0]?.kind === 'founder_idea')
const forge = withDb(home, (db) => db.opportunity(FIXTURE.opps.forge))
check('an opportunity with no routes falls back to the posting and company links', forge?.routes.length === 0 && fallbackRoutes('https://tinyforge.example.org/jobs', forge.company).map((r) => r.label).join() === 'posting,email,site')
check('the query parameters are bound, not spliced', withDb(home, (db) => db.opportunity("x' OR '1'='1")) === null && withDb(home, (db) => db.journey("' OR 1=1 --")) === null)
let readOnly = false
const conn = new JobsDb(home)
try {
  ;(conn as unknown as { db: { exec(s: string): void } }).db.exec("DELETE FROM runs")
} catch (e) {
  readOnly = /readonly/i.test(String(e))
} finally {
  conn.close()
}
check('the database is opened read-only', readOnly)
let missing = false
try {
  new JobsDb(path.join(tmp, 'empty'))
} catch (e) {
  missing = e instanceof MissingDatabase
}
check('a missing database raises MissingDatabase', missing)

// ---- helpers over the snapshot ----
const groups = groupProblems(snap.sourceRuns, snap.errorEvents)
check(
  'problems grouped by source, newest group first',
  groups.map((g) => g.source).join() === 'forum_threads,launch_feed,board_api' && groups.find((g) => g.source === 'board_api')?.items.length === 3,
  groups.map((g) => `${g.source}:${g.items.length}`).join(' '),
)
const setup = sourcesNeedingSetup(snap.sourceRuns)
check('needs setup: a login skip is listed, a waiting skip is not', setup.map((s) => s.source).join() === 'social_posts')
check('problem count adds errors, failed sources and setup', problemCount(snap) === 3 + 3 + 1)
check(
  'run counts read the pipeline summary',
  runCounts(snap.runs[0].summaryJson).map(([k, v]) => `${k}=${v}`).join() === 'payloads=4,unchanged=1,opportunities=3,signals=2,agent calls=6,startup=1,tiny=2,big=1',
)
check('run counts fall back to flattened JSON', runCounts(snap.runs[2].summaryJson).map(([k, v]) => `${k}=${v}`).join() === 'stages.source.error=1')
check('next scheduled run is 4 h after the latest scheduled one', nextScheduledRun(snap.runs) === '2026-01-05T12:00:00Z' && nextScheduledRun([]) === null)

// ---- 4. the service ----
const opened: string[] = []
const shown: string[] = []
const service = (jobsDir: string, settings = path.join(tmp, 'settings.json')) =>
  new JobsService({
    send: () => {},
    openExternal: async (l) => {
      opened.push(l)
    },
    showItemInFolder: (f) => shown.push(f),
    settingsFile: () => settings,
    env: { JOBCRAWLER_HOME: jobsDir },
  })
const empty = service(path.join(tmp, 'never-ran'))
const emptySnap = empty.snapshot()
check('a missing database reports "missing", not an error', emptySnap.kind === 'missing')
empty.dispose()
const svc = service(home)
check('snapshot through the service', svc.snapshot().kind === 'ok')
const r1 = svc.reveal({ kind: 'raw', id: FIXTURE.raw.northwind })
const r2 = svc.reveal({ kind: 'application', id: FIXTURE.apps.inside })
const r3 = svc.reveal({ kind: 'application', id: FIXTURE.apps.outside })
const r4 = svc.reveal({ kind: 'application', id: FIXTURE.apps.none })
const r5 = svc.reveal({ kind: 'place', place: 'logs' })
check(
  'reveal: a raw file and an application folder inside the data folder; /etc and nothing refused',
  r1.ok && r2.ok && !r3.ok && !r4.ok && r5.ok && shown.length === 3 && shown[0].endsWith(`${FIXTURE.raw.northwind}.json`) && shown.every((f) => f.startsWith(realpathSync(home))),
  shown.join(' '),
)
const ok1 = await svc.open('javascript:alert(1)')
const ok2 = await svc.open('https://Example.com')
const ok3 = await svc.open('mailto:ada@example.com?body=x')
check('open: only checked links reach the system', !ok1 && ok2 && !ok3 && opened.join() === 'https://example.com/')
check('repo path defaults when settings.json is missing', svc.repoPath() === path.join(os.homedir(), 'projects', 'career', 'job-crawler'))
// The default follows the home folder of whoever runs the app, not the author's.
const realHome = process.env.HOME
process.env.HOME = path.join(tmp, 'someone')
const otherDefault = svc.repoPath()
process.env.HOME = realHome
check('the default repo path is built from the home folder', otherDefault === path.join(tmp, 'someone', 'projects', 'career', 'job-crawler'), otherDefault)
const me = os.homedir()
const leaks = me.length > 6 ? sourceFilesContaining(me, ['src', 'scripts', 'docs', 'README.md']) : []
check('no source, script or doc embeds this machine\'s home folder', leaks.length === 0, leaks.join(', '))
// The repo is public: no individual's mailbox, ours or a third party's copied
// from a source snapshot. Role addresses (security@vendor) and example domains stay.
const PERSONAL_MAIL = /[\w.%+-]+@(gmail|googlemail|qq|aliyun|163|126|outlook|hotmail|live|yahoo|icloud|me|proton|protonmail|yandex|gmx|mail)\.(com|cn|ru|me|net|org)\b/i
const mailboxes = sourceFilesContaining(PERSONAL_MAIL, ['src', 'scripts', 'docs', 'content-src', 'README.md'])
check('no source, script, doc or lesson carries a personal email address', mailboxes.length === 0, mailboxes.join(', '))
writeFileSync(path.join(tmp, 'settings.json'), JSON.stringify({ jobs: { repoPath: '~/somewhere' } }))
check('repo path comes from settings.json jobs.repoPath', svc.repoPath() === path.join(os.homedir(), 'somewhere'))
svc.dispose()

// ---- 5. Run now ----
const repo = path.join(tmp, 'repo')
mkdirSync(path.join(repo, '.venv', 'bin'), { recursive: true })
const fake = path.join(repo, '.venv', 'bin', 'python')
writeFileSync(
  fake,
  [
    '#!/bin/sh',
    'trap \'echo "run cancelled" >&2; exit 143\' TERM',
    'echo "args: $*" >&2',
    'echo "home: $JOBCRAWLER_HOME" >&2',
    'echo run_20260105T090000Z_dd44',
    'i=0; while [ $i -lt 100 ]; do sleep 0.1; i=$((i+1)); done',
    'exit 0',
  ].join('\n'),
)
chmodSync(fake, 0o755)
const updates: RunState[] = []
const runs = new RunManager((s) => updates.push(s))
const until = async (ok: () => boolean, ms: number) => {
  const t = Date.now()
  while (!ok() && Date.now() - t < ms) await new Promise((r) => setTimeout(r, 50))
  return ok()
}
runs.start({ repo, home })
const gotId = await until(() => runs.current.runId === 'run_20260105T090000Z_dd44', 5000)
check('Run now reads the run id from the first stdout line', gotId, runs.current.output)
check('Run now passes the argv and JOBCRAWLER_HOME', runs.current.output.includes('args: -m jobcrawler run --trigger manual') && runs.current.output.includes(`home: ${home}`))
const again = runs.start({ repo, home })
check('a second Run now while one runs starts nothing', again.running && again.runId === 'run_20260105T090000Z_dd44')
runs.cancel()
const stopped = await until(() => !runs.current.running, 5000)
check('Cancel sends SIGTERM and the run exits 143', stopped && runs.current.exitCode === 143 && runs.current.output.includes('run cancelled'), `exit ${runs.current.exitCode}`)
check('progress was streamed as updates', updates.length >= 3)
const none = new RunManager(() => {})
none.start({ repo: path.join(tmp, 'no-repo'), home })
check('a missing Python is reported, not thrown', !none.current.running && /No Python at/.test(none.current.error ?? ''))

// ---- 6. Saving the prompt ----
// A stand-in engine: prints its argv, home and stdin to stderr, then answers like `prompt set`.
const engine = (body: string[]) => {
  const dir = path.join(tmp, `engine-${Math.random().toString(36).slice(2, 8)}`)
  mkdirSync(path.join(dir, '.venv', 'bin'), { recursive: true })
  const py = path.join(dir, '.venv', 'bin', 'python')
  writeFileSync(py, ['#!/bin/sh', ...body].join('\n'))
  chmodSync(py, 0o755)
  return dir
}
const echoRepo = engine([
  'input=$(cat)',
  'echo "args: $*" >&2',
  'echo "home: $JOBCRAWLER_HOME" >&2',
  'printf "%s" "$input" > "$JOBCRAWLER_HOME/stdin.txt"',
  'echo "reading the prompt"',
  'echo \'{"id":7,"version":3,"created":true}\'',
])
const saveHome = path.join(tmp, 'save-home')
mkdirSync(saveHome)
const tricky = "Founding roles; don't \"quote\" me $(rm -rf /) `id`\nSecond line"
const saved = await setPrompt({ repo: echoRepo, home: saveHome }, `  ${tricky}  `)
check('prompt set: argv, JOBCRAWLER_HOME, the reply parsed', saved.ok && saved.version === 3 && saved.id === 7 && saved.created && PROMPT_SET_ARGS.join(' ') === '-m jobcrawler prompt set', JSON.stringify(saved))
check('prompt set: the text goes on stdin as given (trimmed), never through a shell', readFileSync(path.join(saveHome, 'stdin.txt'), 'utf8') === tricky)
const failRepo = engine(['cat > /dev/null', 'echo "agent unavailable; rules fallback failed" >&2', 'exit 2'])
const failedSave = await setPrompt({ repo: failRepo, home: saveHome }, 'x')
check('prompt set: a failing engine returns its exit code and stderr', !failedSave.ok && /exited with code 2/.test(failedSave.error) && /rules fallback failed/.test(failedSave.error), JSON.stringify(failedSave))
const oddRepo = engine(['cat > /dev/null', 'echo "saved"'])
const odd = await setPrompt({ repo: oddRepo, home: saveHome }, 'x')
check('prompt set: a reply that is not the contract is an error, not a version', !odd.ok && /not understood/.test(odd.error))
const slowRepo = engine(['cat > /dev/null', 'sleep 5'])
const t0 = Date.now()
const slow = await setPrompt({ repo: slowRepo, home: saveHome }, 'x', 300)
check('prompt set: a hung engine times out and is stopped', !slow.ok && /did not answer/.test(slow.error) && Date.now() - t0 < 3000, JSON.stringify(slow))
const noPython = await setPrompt({ repo: path.join(tmp, 'nowhere'), home: saveHome }, 'x')
check('prompt set: no Python is reported, not thrown', !noPython.ok && /No Python at/.test(noPython.error))
check(
  'prompt text: blank, too long, control characters and non-text are refused before the engine starts',
  !promptInput('   ').ok && !promptInput('x'.repeat(4001)).ok && !promptInput('a\u0000b').ok && !promptInput(42).ok && promptInput('a\tb\r\nc').ok && (promptInput('a\r\nb') as { text: string }).text === 'a\nb',
)
{
  const sent: string[] = []
  const settings = path.join(tmp, 'save-settings.json')
  writeFileSync(settings, JSON.stringify({ jobs: { repoPath: echoRepo } }))
  const s2 = new JobsService({ send: (c) => sent.push(c), openExternal: async () => {}, showItemInFolder: () => {}, settingsFile: () => settings, env: { JOBCRAWLER_HOME: saveHome } })
  const [a, b] = await Promise.all([s2.savePrompt('first', false), s2.savePrompt('second', false)])
  check('service: one save at a time; a save announces a change', a.ok && !b.ok && /already in progress/.test(b.error) && sent.includes('jobs:changed'), JSON.stringify([a, b]))
  // Save and run: the stand-in answers `prompt set` and then serves as the run (it prints a run id first).
  const both = engine([
    'if [ "$3" = "prompt" ]; then cat > /dev/null; echo \'{"id":8,"version":4,"created":true}\'; exit 0; fi',
    'echo run_20260105T100000Z_ab12',
    'sleep 2',
  ])
  writeFileSync(settings, JSON.stringify({ jobs: { repoPath: both } }))
  const r = await s2.savePrompt('third', true)
  check('service: Save and run saves, then starts a run on the new version', r.ok && r.version === 4 && r.run?.running === true, JSON.stringify(r))
  const unchanged = engine(['cat > /dev/null', 'echo \'{"id":8,"version":4,"created":false}\''])
  s2.cancel()
  await until(() => !s2.runState().running, 5000)
  writeFileSync(settings, JSON.stringify({ jobs: { repoPath: unchanged } }))
  const same = await s2.savePrompt('third', false)
  check('service: the same text keeps its version (created false) and starts nothing', same.ok && !same.created && same.version === 4 && same.run === null)
  s2.dispose()
}

// ---- 7. The phone ----
check(
  'phone: the web may call the snapshot, a run, a role, the run state, save the prompt, Run now and Cancel, and nothing else in Jobs',
  [...WEB_JOBS_CHANNELS].sort().join() === ['jobs:cancel', 'jobs:opportunity', 'jobs:prompt-save', 'jobs:run', 'jobs:run-detail', 'jobs:run-state', 'jobs:snapshot'].join() &&
    !['jobs:reveal', 'jobs:open', 'jobs:journey'].some((c) => WEB_JOBS_CHANNELS.has(c)),
  [...WEB_JOBS_CHANNELS].join(),
)
{
  const phoneSnap = phoneSnapshot({ kind: 'ok', snapshot: snap })
  const p = phoneSnap.kind === 'ok' ? phoneSnap.snapshot : null
  check(
    'phone: the snapshot it gets has every file path blanked and keeps the rows',
    !!p && p.storage.home === '' && p.storage.dbPath === '' && p.storage.rawDir === '' && p.storage.logsDir === '' && p.rawItems.every((r) => r.path === '') && p.applications.every((a) => a.folder === null) &&
      !JSON.stringify(p).includes(home) && p.opportunities.length === snap.opportunities.length && p.prompts.length === snap.prompts.length && snap.storage.home === home,
  )
  check('phone: a missing database does not name its folder', JSON.stringify(phoneSnapshot({ kind: 'missing', home })) === '{"kind":"missing","home":""}')
  check('phone: the phone nav has Discover, Activity and Applications; Journey and Storage stay on the Mac', PHONE_SCREENS.map((s) => s.label).join() === 'Discover,Activity,Applications')
}

rmSync(tmp, { recursive: true, force: true })
for (const [name, ok, detail] of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? ` — ${detail}` : ''}`)
const failed = results.filter((r) => !r[1]).length
console.log(`\n${results.length - failed}/${results.length} jobs checks passed`)
process.exit(failed ? 1 : 0)
