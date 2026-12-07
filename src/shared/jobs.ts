// The Jobs area: row types that mirror job-crawler's schema.sql, plus pure
// helpers ported from the SwiftUI app (Core/Models.swift). No I/O here, so the
// renderer and the main process share it and it can be tested without a window.

export interface Run {
  id: string
  trigger: string
  startedAt: string
  finishedAt: string | null
  status: string
  summaryJson: string
  /** The prompt the run used (runs.prompt_id, migration 002); null before it. */
  promptId: number | null
}

/** One saved version of the search prompt (the prompts table, migration 002). */
export interface PromptVersion {
  id: number
  version: number
  text: string
  /** The engine's structured reading: include, exclude, roles, locations, company_kinds, seniority. */
  queryJson: string
  createdAt: string
  active: boolean
  /** prompt_matches rows for this prompt. */
  matches: number
  /** started_at of the newest run that used this prompt. */
  lastRunAt: string | null
}

/** One role scored against one prompt (prompt_matches). */
export interface PromptMatch {
  promptId: number
  opportunityId: string
  /** 0..1, what the prompt view ranks by. */
  score: number
  reason: string
  runId: string | null
  matchedAt: string
}

/** The latest prompt_answers row of one prompt: what the crawler found for it. */
export interface PromptAnswer {
  promptId: number
  runId: string
  createdAt: string
  /** Markdown; roles are cited as [title](opp:<opportunity id>). */
  answer: string
  agent: string | null
}

export interface SourceRun {
  runId: string
  source: string
  group: string
  startedAt: string
  finishedAt: string | null
  status: string
  fetched: number
  errors: number
  errorText: string | null
}

export interface StageEvent {
  id: number
  runId: string
  rawItemId: string | null
  source: string
  stage: string
  status: string
  startedAt: string
  durationMs: number
  agent: string | null
  detailJson: string
  errorText: string | null
}

export interface RawItem {
  id: string
  runId: string
  source: string
  fetchedAt: string
  url: string | null
  contentType: string
  /** Relative to <home>/raw/; shown as text only. */
  path: string
  bytes: number
}

export type Segment = 'big' | 'startup' | 'tiny'

export interface Opportunity {
  id: string
  title: string
  segment: string | null
  companyId: string | null
  companyName: string | null
  personId: string | null
  personName: string | null
  location: string | null
  remote: string | null
  url: string | null
  fitScore: number | null
  fitReason: string | null
  status: string
  source: string
  rawItemId: string | null
  compJson: string
  stackJson: string
  description: string | null
  /** Company facts joined from companies, for the company rows. */
  companyStage: string | null
  companyHeadcount: number | null
  companyHq: string | null
}

export interface Company {
  id: string
  name: string
  domain: string | null
  segment: string | null
  stage: string | null
  headcount: number | null
  hq: string | null
  fundingJson: string
  linksJson: string
}

export interface Person {
  id: string
  name: string
  headline: string | null
  linksJson: string
}

export interface Signal {
  id: string
  kind: string
  observedAt: string
  url: string | null
  summary: string
}

export interface ApplyRoute {
  id: number
  kind: string
  target: string
  note: string | null
}

export interface Application {
  id: number
  opportunityId: string
  state: string
  via: string | null
  appliedAt: string | null
  updatedAt: string
  notes: string | null
  title: string
  company: string
  segment: string | null
  url: string | null
  /** The prepared folder from artifacts_json, for display; Show folder goes by id. */
  folder: string | null
}

export interface TableCount {
  table: string
  rows: number
}

export interface StorageInfo {
  home: string
  dbPath: string
  /** Database plus its -wal and -shm files. */
  dbBytes: number
  rawDir: string
  rawBytes: number
  rawFiles: number
  logsDir: string
  counts: TableCount[]
}

/** Everything the screens show except per-selection detail. */
export interface JobsSnapshot {
  runs: Run[]
  sourceRuns: SourceRun[]
  errorEvents: StageEvent[]
  rawItems: RawItem[]
  opportunities: Opportunity[]
  applications: Application[]
  /** False when the database predates migration 002 (no prompts table yet). */
  promptsReady: boolean
  /** Newest version first. */
  prompts: PromptVersion[]
  /** Every prompt's matches, best score first. */
  matches: PromptMatch[]
  /** The latest answer of each prompt that has one. */
  answers: PromptAnswer[]
  storage: StorageInfo
  loadedAt: string
}

/** What saving the prompt returned: the version runs now use, and the run it started, if asked. */
export type PromptSaveResult =
  | { ok: true; id: number; version: number; created: boolean; run: RunState | null }
  | { ok: false; error: string }

export type SnapshotResult =
  | { kind: 'ok'; snapshot: JobsSnapshot }
  /** No database yet: Job Crawler hasn't run. */
  | { kind: 'missing'; home: string }
  | { kind: 'error'; message: string }

export interface Journey {
  item: RawItem
  events: StageEvent[]
  /** Records the store stage produced from this item. */
  produced: string[]
}

export interface OpportunityDetail {
  company: Company | null
  people: Person[]
  signals: Signal[]
  routes: ApplyRoute[]
}

/** One run and the sources it ran, read by id (a run link can name a run older than the snapshot holds). */
export interface RunDetail {
  run: Run
  sources: SourceRun[]
}

export interface RunState {
  running: boolean
  /** From the CLI's first stdout line. */
  runId: string | null
  /** The last 8000 characters of stdout and stderr. */
  output: string
  exitCode: number | null
  error: string | null
}

/** What Reveal in Finder may point at. The renderer names a record, never a path. */
export type RevealRef =
  | { kind: 'raw'; id: string }
  | { kind: 'application'; id: number }
  | { kind: 'place'; place: 'home' | 'db' | 'raw' | 'logs' }

export type RevealResult = { ok: true } | { ok: false; error: string }

/** The snapshot as the phone gets it: the same rows with every file path
 *  blanked (the data folder, raw payload files, application folders). The
 *  phone cannot reveal or open files, so it has no use for them. */
export function phoneSnapshot(result: SnapshotResult): SnapshotResult {
  if (result.kind === 'missing') return { kind: 'missing', home: '' }
  if (result.kind !== 'ok') return result
  const s = result.snapshot
  return {
    kind: 'ok',
    snapshot: {
      ...s,
      rawItems: s.rawItems.map((r) => ({ ...r, path: '' })),
      applications: s.applications.map((a) => ({ ...a, folder: null })),
      storage: { ...s.storage, home: '', dbPath: '', rawDir: '', logsDir: '' },
    },
  }
}

/** The Jobs API a page uses: `window.jobs` from the preload bridge on the Mac,
 *  or the same calls over HTTP on the phone (fewer of them; see WEB_JOBS_CHANNELS). */
export interface JobsApi {
  snapshot(): Promise<SnapshotResult>
  journey(rawItemId: string): Promise<Journey | null>
  runDetail(id: string): Promise<RunDetail | null>
  opportunity(id: string): Promise<OpportunityDetail | null>
  runState(): Promise<RunState>
  runNow(): Promise<RunState>
  /** Save the search prompt through the engine CLI (`prompt set`), then start a run when `andRun`. */
  savePrompt(text: string, andRun: boolean): Promise<PromptSaveResult>
  cancel(): Promise<void>
  /** Opens a link in the default browser or mail app if it passes the link check. */
  open(link: string): Promise<boolean>
  reveal(ref: RevealRef): Promise<RevealResult>
  /** Fires when the database (or its WAL) changed on disk. */
  onChanged(cb: () => void): () => void
  onRun(cb: (state: RunState) => void): () => void
}

// ---------------------------------------------------------------------------
// Pure helpers

export const SEGMENTS: { key: Segment; title: string }[] = [
  { key: 'big', title: 'Big companies' },
  { key: 'startup', title: 'Startups' },
  { key: 'tiny', title: 'Very small' },
]

export const STAGES = ['source', 'parse', 'extract', 'classify', 'store'] as const

/** Display order for the Applications screen, following schema.sql. */
export const APPLICATION_STATES = ['preparing', 'awaiting_confirm', 'applied', 'interview', 'offer', 'rejected', 'withdrawn']

/** The launchd job runs the pipeline every 4 hours. */
export const SCHEDULE_INTERVAL_MS = 4 * 60 * 60 * 1000

export const isProblemSourceRun = (r: SourceRun): boolean => r.status === 'failed' || r.errors > 0

export const displayCompany = (o: Opportunity): string => o.companyName ?? o.personName ?? 'Unknown company'

export interface CompanyGroup<T> {
  key: string
  name: string
  /** The best score among the group's rows (prompt score or fit, as asked). */
  best: number | null
  /** Segment, stage, headcount and HQ, from the first row that has them. */
  facts: string[]
  items: T[]
}

export const segmentTitle = (s: string | null): string | null => SEGMENTS.find((x) => x.key === s)?.title ?? s

/** Short company facts for a group row: segment, stage, headcount, HQ. */
export function companyFacts(o: Opportunity): string[] {
  return [
    segmentTitle(o.segment),
    o.companyStage && o.companyStage !== 'unknown' ? words(o.companyStage) : null,
    o.companyHeadcount !== null ? `~${o.companyHeadcount} ${o.companyHeadcount === 1 ? 'person' : 'people'}` : null,
    o.companyHq,
  ].filter((x): x is string => !!x)
}

const companyKey = (o: Opportunity): string => o.companyId ?? (o.personId ? `person:${o.personId}` : `name:${displayCompany(o).toLowerCase()}`)

/** Rows grouped by company (or founder, when there is no company yet): groups
 *  ordered by their best score, then name; rows inside a group by score. Every
 *  job listing in the app goes through this. */
export function groupByCompany<T>(rows: readonly T[], opp: (row: T) => Opportunity, score: (row: T) => number | null): CompanyGroup<T>[] {
  const groups = new Map<string, CompanyGroup<T>>()
  for (const row of rows) {
    const o = opp(row)
    const key = companyKey(o)
    const g = groups.get(key) ?? { key, name: displayCompany(o), best: null, facts: [], items: [] }
    g.items.push(row)
    const s = score(row)
    if (s !== null && (g.best === null || s > g.best)) g.best = s
    if (g.facts.length === 0) g.facts = companyFacts(o)
    groups.set(key, g)
  }
  const n = (x: number | null) => x ?? -1
  for (const g of groups.values()) g.items.sort((a, b) => n(score(b)) - n(score(a)))
  return [...groups.values()].sort((a, b) => n(b.best) - n(a.best) || a.name.localeCompare(b.name))
}

// ---- the prompt ----

/** A role matched to one prompt version. */
export interface RankedRole {
  opp: Opportunity
  match: PromptMatch
}

export type SegmentFilter = Segment | 'all'

export interface RoleFilter {
  segment: SegmentFilter
  /** 0 shows every match. */
  minScore: number
}

export const MIN_SCORES = [0, 0.5, 0.7, 0.85] as const

/** The prompt's matches joined to the listed opportunities (dismissed and archived ones drop out), best first. */
export function promptRoles(s: Pick<JobsSnapshot, 'matches' | 'opportunities'>, promptId: number): RankedRole[] {
  const byId = new Map(s.opportunities.map((o) => [o.id, o]))
  const out: RankedRole[] = []
  for (const m of s.matches) {
    if (m.promptId !== promptId) continue
    const opp = byId.get(m.opportunityId)
    if (opp) out.push({ opp, match: m })
  }
  return out.sort((a, b) => b.match.score - a.match.score)
}

export const filterRoles = (roles: readonly RankedRole[], f: RoleFilter): RankedRole[] =>
  roles.filter((r) => (f.segment === 'all' || r.opp.segment === f.segment) && r.match.score >= f.minScore)

/** The prompt runs use: the active one, else the newest. */
export const activePrompt = (prompts: readonly PromptVersion[]): PromptVersion | null => prompts.find((p) => p.active) ?? prompts[0] ?? null

export const answerFor = (s: Pick<JobsSnapshot, 'answers'>, promptId: number): PromptAnswer | null => s.answers.find((a) => a.promptId === promptId) ?? null

export const promptTitle = (version: number): string => `Prompt ${version}`

/** Whether Save would make a new version: the text differs from the active one and is not blank. */
export const promptChanged = (draft: string, active: PromptVersion | null): boolean => draft.trim() !== '' && draft.trim() !== (active?.text.trim() ?? '')

/** The longest prompt the app sends to the engine. */
export const PROMPT_LIMIT = 4000

export interface QueryFacet {
  key: string
  label: string
  values: string[]
}

const FACETS: [string, string][] = [
  ['include', 'Include'],
  ['exclude', 'Exclude'],
  ['roles', 'Roles'],
  ['locations', 'Locations'],
  ['company_kinds', 'Company kinds'],
  ['seniority', 'Seniority'],
]

/** The engine's reading of a prompt (query_json) as labelled lists, in a fixed
 *  order, then any other keys it wrote. Empty lists are dropped. */
export function queryFacets(queryJson: string): QueryFacet[] {
  const v = parseJson(queryJson)
  if (!isRecord(v)) return []
  const values = (x: unknown): string[] =>
    (Array.isArray(x) ? x : x === null || x === undefined || x === '' ? [] : [x]).map(show).map((s) => s.trim()).filter(Boolean)
  const known = new Set(FACETS.map(([k]) => k))
  const out = FACETS.map(([key, label]) => ({ key, label, values: values(v[key]) }))
  for (const key of Object.keys(v).sort()) if (!known.has(key)) out.push({ key, label: words(key).replace(/^./, (c) => c.toUpperCase()), values: values(v[key]) })
  return out.filter((f) => f.values.length > 0)
}

/** The `prompt set` reply: the last non-empty stdout line as {"id","version","created"}. */
export function parsePromptSet(stdout: string): { id: number; version: number; created: boolean } | null {
  const line = stdout.split('\n').map((l) => l.trim()).filter(Boolean).at(-1)
  const v = line ? parseJson(line) : undefined
  if (!isRecord(v) || !Number.isSafeInteger(v.id) || !Number.isSafeInteger(v.version) || typeof v.created !== 'boolean') return null
  return { id: v.id as number, version: v.version as number, created: v.created }
}

const OPP_LINK = /^opp:([A-Za-z0-9][A-Za-z0-9._:~-]{0,299})$/

/** The opportunity id an answer cites with [title](opp:<id>), or null. */
export const oppLinkId = (href: string | null | undefined): string | null => (href ? (OPP_LINK.exec(href.trim())?.[1] ?? null) : null)

/** "2 Dec", or "2 Dec 2025" outside the current year. */
export function shortDate(iso: string | null, now: number = Date.now()): string {
  const t = parseTime(iso)
  if (t === null) return '—'
  const d = new Date(t)
  const sameYear = d.getFullYear() === new Date(now).getFullYear()
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) })
}

/** Applications grouped by company, the most recently updated company first. */
export function groupApplications(apps: readonly Application[]): { company: string; items: Application[] }[] {
  const groups = new Map<string, Application[]>()
  for (const a of [...apps].sort((x, y) => (x.updatedAt < y.updatedAt ? 1 : x.updatedAt > y.updatedAt ? -1 : 0))) {
    const name = a.company || 'Unknown company'
    groups.set(name, [...(groups.get(name) ?? []), a])
  }
  return [...groups].map(([company, items]) => ({ company, items }))
}

export function rawItemMatches(item: RawItem, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return [item.id, item.source, item.runId, item.url ?? ''].some((s) => s.toLowerCase().includes(q))
}

/** Sort states in schema order, then any unknown state alphabetically. */
export function applicationStates(apps: Application[]): string[] {
  const present = new Set(apps.map((a) => a.state))
  const known = APPLICATION_STATES.filter((s) => present.has(s))
  const rest = [...present].filter((s) => !APPLICATION_STATES.includes(s)).sort()
  return [...known, ...rest]
}

/** When the next scheduled run is due: 4 h after the latest scheduled run (or
 *  the latest run of any kind when none was scheduled). */
export function nextScheduledRun(runs: Run[]): string | null {
  const last = runs.find((r) => r.trigger === 'schedule') ?? runs[0]
  const t = last ? parseTime(last.startedAt) : null
  return t === null ? null : new Date(t + SCHEDULE_INTERVAL_MS).toISOString().replace(/\.\d{3}Z$/, 'Z')
}

// ---- JSON columns ----

export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown
  } catch {
    return undefined
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const sortKeys = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(sortKeys) : isRecord(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])])) : v

/** Pretty, key-sorted JSON; the original text if it does not parse. */
export function prettyJson(text: string): string {
  const v = parseJson(text)
  return v === undefined ? text : JSON.stringify(sortKeys(v), null, 2)
}

const show = (v: unknown): string => (typeof v === 'string' ? v : JSON.stringify(v))

/** Leaf values of a JSON object as dotted paths, e.g. "stages.parse.ok" -> "6".
 *  summary_json has no fixed shape, so the app shows whatever numbers it holds. */
export function flattenJson(text: string): [string, string][] {
  const out: [string, string][] = []
  const walk = (v: unknown, prefix: string) => {
    if (isRecord(v)) for (const k of Object.keys(v).sort()) walk(v[k], prefix ? `${prefix}.${k}` : k)
    else if (Array.isArray(v)) out.push([prefix, `${v.length} items`])
    else if (v !== null && v !== undefined) out.push([prefix, show(v)])
  }
  walk(parseJson(text), '')
  return out
}

/** The headline numbers of a pipeline run's summary_json (engine/pipeline.py
 *  `_summary`): payloads, unchanged, new opportunities and signals, agent calls,
 *  then segments. Other summaries (an intake run) fall back to flattenJson. */
export function runCounts(text: string): [string, string][] {
  const v = parseJson(text)
  if (!isRecord(v) || !isRecord(v.counts)) return flattenJson(text)
  const counts = v.counts
  const labels: [string, string][] = [
    ['raw', 'payloads'],
    ['unchanged', 'unchanged'],
    ['opportunities', 'opportunities'],
    ['signals', 'signals'],
    ['agent_calls', 'agent calls'],
  ]
  const out: [string, string][] = labels.filter(([k]) => counts[k] !== undefined).map(([k, label]) => [label, show(counts[k])])
  if (isRecord(v.segments)) {
    const seg = v.segments
    for (const k of ['startup', 'tiny', 'big']) if (seg[k] !== undefined) out.push([k, show(seg[k])])
  }
  return out
}

export function jsonStrings(text: string): string[] {
  const v = parseJson(text)
  return Array.isArray(v) ? v.map(show) : []
}

/** Key-sorted entries of a JSON object, nulls dropped. */
export function jsonDict(text: string): [string, string][] {
  const v = parseJson(text)
  if (!isRecord(v)) return []
  return Object.keys(v)
    .sort()
    .filter((k) => v[k] !== null && v[k] !== undefined)
    .map((k) => [k, show(v[k])])
}

export const isEmptyJson = (text: string): boolean => text === '' || text === '{}' || text === '[]'

// ---- problems ----

/** One problem row: a failed source run or an error stage event. */
export interface Problem {
  id: string
  source: string
  at: string
  runId: string
  /** "source run failed", or the stage name with its agent. */
  kind: string
  message: string
  rawItemId: string | null
}

/** Failed source runs and error stage events, newest first, grouped by source.
 *  Groups are ordered by their newest problem. */
export function groupProblems(sourceRuns: SourceRun[], events: StageEvent[]): { source: string; items: Problem[] }[] {
  const all: Problem[] = [
    ...sourceRuns.filter(isProblemSourceRun).map((r) => ({
      id: `sr:${r.runId}/${r.source}`,
      source: r.source,
      at: r.finishedAt ?? r.startedAt,
      runId: r.runId,
      kind: `source run ${r.status}`,
      message: r.errorText ?? `${r.errors} errors`,
      rawItemId: null,
    })),
    ...events
      .filter((e) => e.status === 'error')
      .map((e) => ({
        id: `se:${e.id}`,
        source: e.source,
        at: e.startedAt,
        runId: e.runId,
        kind: e.stage + (e.agent ? ` (${e.agent})` : ''),
        message: e.errorText ?? 'error',
        rawItemId: e.rawItemId,
      })),
  ]
  all.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
  const groups = new Map<string, Problem[]>()
  for (const p of all) groups.set(p.source, [...(groups.get(p.source) ?? []), p])
  return [...groups].map(([source, items]) => ({ source, items }))
}

/** Skip reasons that only mean "not this run" rather than "needs you":
 *  browser/_base.py's min_interval_h and browser/_session.py's PROFILE_BUSY. */
export const isWaitingSkip = (reason: string | null): boolean =>
  reason !== null && (reason.includes('min_interval_h') || reason.startsWith('browser profile is in use'))

/** Sources whose latest real attempt was skipped (login needed, not installed,
 *  no queries...), newest first. A later ok or failed run clears the source;
 *  waiting skips are ignored. */
export function sourcesNeedingSetup(sourceRuns: SourceRun[]): SourceRun[] {
  const seen = new Set<string>()
  const out: SourceRun[] = []
  for (const r of [...sourceRuns].sort((a, b) => (a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : 0))) {
    if (r.status === 'running' || (r.status === 'skipped' && isWaitingSkip(r.errorText))) continue
    if (seen.has(r.source)) continue
    seen.add(r.source)
    if (r.status === 'skipped') out.push(r)
  }
  return out
}

/** The number the Problems screen leads with: errors, failed sources and sources needing setup. */
export const problemCount = (s: Pick<JobsSnapshot, 'sourceRuns' | 'errorEvents'>): number =>
  s.errorEvents.length + s.sourceRuns.filter(isProblemSourceRun).length + sourcesNeedingSetup(s.sourceRuns).length

// ---- time and size text ----

/** Milliseconds since the epoch for an ISO-8601 time, or null. */
export function parseTime(iso: string | null | undefined): number | null {
  if (!iso) return null
  const t = Date.parse(iso)
  return Number.isNaN(t) ? null : t
}

export function durationText(ms: number): string {
  if (ms < 1000) return `${ms} ms`
  const secs = Math.floor(ms / 1000)
  if (secs < 60) return `${(ms / 1000).toFixed(1)} s`
  return `${Math.floor(secs / 60)}m ${secs % 60}s`
}

export function spanText(start: string, end: string | null): string {
  const s = parseTime(start)
  const e = parseTime(end)
  if (s === null || e === null) return end === null ? 'running' : '?'
  return durationText(e - s)
}

const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 86400],
  ['month', 30 * 86400],
  ['week', 7 * 86400],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
]

export function relativeText(iso: string | null, now: number = Date.now()): string {
  const t = parseTime(iso)
  if (t === null) return 'never'
  const secs = Math.round((t - now) / 1000)
  const fmt = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  for (const [unit, size] of STEPS) if (Math.abs(secs) >= size || unit === 'second') return fmt.format(Math.trunc(secs / size), unit)
  return fmt.format(0, 'second')
}

export function localText(iso: string | null): string {
  const t = parseTime(iso)
  if (t === null) return iso ?? '—'
  return new Date(t).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })
}

export function bytesText(n: number): string {
  if (n < 1000) return `${n} bytes`
  const units = ['KB', 'MB', 'GB', 'TB']
  let v = n / 1000
  let i = 0
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000
    i++
  }
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${units[i]}`
}

export const words = (s: string): string => s.replace(/_/g, ' ')
