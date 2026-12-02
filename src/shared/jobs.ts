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
  storage: StorageInfo
  loadedAt: string
}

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

/** `window.jobs`, from the preload bridge. Mac only: the phone page has none. */
export interface JobsApi {
  snapshot(): Promise<SnapshotResult>
  journey(rawItemId: string): Promise<Journey | null>
  runDetail(id: string): Promise<RunDetail | null>
  opportunity(id: string): Promise<OpportunityDetail | null>
  runState(): Promise<RunState>
  runNow(): Promise<RunState>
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

export interface CompanyGroup {
  key: string
  name: string
  bestFit: number | null
  opportunities: Opportunity[]
}

/** Opportunities grouped by company (or founder, when there is no company yet):
 *  groups ordered by their best fit, then name; roles inside a group by fit. */
export function groupByCompany(rows: readonly Opportunity[]): CompanyGroup[] {
  const groups = new Map<string, CompanyGroup>()
  for (const o of rows) {
    const name = displayCompany(o)
    const key = o.companyId ?? (o.personId ? `person:${o.personId}` : `name:${name.toLowerCase()}`)
    const g = groups.get(key) ?? { key, name, bestFit: null, opportunities: [] }
    g.opportunities.push(o)
    if (o.fitScore !== null && (g.bestFit === null || o.fitScore > g.bestFit)) g.bestFit = o.fitScore
    groups.set(key, g)
  }
  const fit = (x: number | null) => x ?? -1
  for (const g of groups.values()) g.opportunities.sort((a, b) => fit(b.fitScore) - fit(a.fitScore))
  return [...groups.values()].sort((a, b) => fit(b.bestFit) - fit(a.bestFit) || a.name.localeCompare(b.name))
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
