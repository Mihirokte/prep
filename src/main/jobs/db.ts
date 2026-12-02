import { existsSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import type {
  Application,
  ApplyRoute,
  Company,
  Journey,
  JobsSnapshot,
  Opportunity,
  OpportunityDetail,
  Person,
  RawItem,
  Run,
  RunDetail,
  Signal,
  SourceRun,
  StageEvent,
  TableCount,
} from '../../shared/jobs'
import { applicationDir, dbFile, fileSize, folderSize, logsDir, rawDir } from './paths'

// The queries behind every Jobs screen, ported from the SwiftUI app's
// Core/Database.swift. The database is opened read-only per load (the engine
// writes it in WAL mode meanwhile) and every value is bound as a parameter.

type Row = Record<string, unknown>

const str = (r: Row, k: string): string => (r[k] === null || r[k] === undefined ? '' : String(r[k]))
const opt = (r: Row, k: string): string | null => (r[k] === null || r[k] === undefined ? null : String(r[k]))
const int = (r: Row, k: string): number => {
  const n = Number(r[k] ?? 0)
  return Number.isFinite(n) ? Math.trunc(n) : 0
}
const num = (r: Row, k: string): number | null => {
  if (r[k] === null || r[k] === undefined) return null
  const n = Number(r[k])
  return Number.isFinite(n) ? n : null
}

/** The tables Storage counts. Table names cannot be bound, so they come only from this list. */
export const TABLES = [
  'runs',
  'source_runs',
  'raw_items',
  'stage_events',
  'companies',
  'people',
  'signals',
  'opportunities',
  'apply_routes',
  'intake',
  'applications',
] as const

export class MissingDatabase extends Error {
  readonly path: string
  constructor(path: string) {
    super(`No database at ${path}`)
    this.path = path
  }
}

const runRow = (r: Row): Run => ({
  id: str(r, 'id'),
  trigger: str(r, 'trigger'),
  startedAt: str(r, 'started_at'),
  finishedAt: opt(r, 'finished_at'),
  status: str(r, 'status'),
  summaryJson: str(r, 'summary_json'),
})

const sourceRunRow = (r: Row): SourceRun => ({
  runId: str(r, 'run_id'),
  source: str(r, 'source'),
  group: str(r, 'source_group'),
  startedAt: str(r, 'started_at'),
  finishedAt: opt(r, 'finished_at'),
  status: str(r, 'status'),
  fetched: int(r, 'fetched'),
  errors: int(r, 'errors'),
  errorText: opt(r, 'error_text'),
})

const eventRow = (r: Row): StageEvent => ({
  id: int(r, 'id'),
  runId: str(r, 'run_id'),
  rawItemId: opt(r, 'raw_item_id'),
  source: str(r, 'source'),
  stage: str(r, 'stage'),
  status: str(r, 'status'),
  startedAt: str(r, 'started_at'),
  durationMs: int(r, 'duration_ms'),
  agent: opt(r, 'agent'),
  detailJson: str(r, 'detail_json'),
  errorText: opt(r, 'error_text'),
})

const rawRow = (r: Row): RawItem => ({
  id: str(r, 'id'),
  runId: str(r, 'run_id'),
  source: str(r, 'source'),
  fetchedAt: str(r, 'fetched_at'),
  url: opt(r, 'url'),
  contentType: str(r, 'content_type'),
  path: str(r, 'path'),
  bytes: int(r, 'bytes'),
})

const oppRow = (r: Row): Opportunity => ({
  id: str(r, 'id'),
  title: str(r, 'title'),
  segment: opt(r, 'segment'),
  companyId: opt(r, 'company_id'),
  companyName: opt(r, 'company_name'),
  personId: opt(r, 'person_id'),
  personName: opt(r, 'person_name'),
  location: opt(r, 'location'),
  remote: opt(r, 'remote'),
  url: opt(r, 'url'),
  fitScore: num(r, 'fit_score'),
  fitReason: opt(r, 'fit_reason'),
  status: str(r, 'status'),
  source: str(r, 'source'),
  rawItemId: opt(r, 'raw_item_id'),
  compJson: str(r, 'comp_json'),
  stackJson: str(r, 'stack_json'),
  description: opt(r, 'description'),
})

/** A read-only connection to one Job Crawler home. Close it after use. */
export class JobsDb {
  private readonly db: DatabaseSync
  readonly home: string

  constructor(home: string) {
    this.home = home
    const file = dbFile(home)
    if (!existsSync(file)) throw new MissingDatabase(file)
    this.db = new DatabaseSync(file, { readOnly: true, timeout: 3000 })
  }

  close(): void {
    this.db.close()
  }

  private all(sql: string, ...params: (string | number)[]): Row[] {
    return this.db.prepare(sql).all(...params) as Row[]
  }

  snapshot(now = new Date()): JobsSnapshot {
    const runs = this.all('SELECT * FROM runs ORDER BY started_at DESC LIMIT 200').map(runRow)
    const sourceRuns = this.all(
      `SELECT * FROM source_runs WHERE run_id IN (SELECT id FROM runs ORDER BY started_at DESC LIMIT 200)
       ORDER BY started_at DESC, source`,
    ).map(sourceRunRow)
    const errorEvents = this.all("SELECT * FROM stage_events WHERE status = 'error' ORDER BY started_at DESC LIMIT 1000").map(eventRow)
    const rawItems = this.all('SELECT * FROM raw_items ORDER BY fetched_at DESC, id LIMIT 5000').map(rawRow)
    const opportunities = this.all(
      `SELECT o.*, c.name AS company_name, p.name AS person_name
       FROM opportunities o
       LEFT JOIN companies c ON c.id = o.company_id
       LEFT JOIN people p ON p.id = o.person_id
       WHERE o.status NOT IN ('archived', 'dismissed')
       ORDER BY o.fit_score IS NULL, o.fit_score DESC, o.last_seen DESC`,
    ).map(oppRow)
    const applications = this.all(
      `SELECT a.*, o.title, o.segment, o.url, COALESCE(c.name, p.name, '') AS company
       FROM applications a
       JOIN opportunities o ON o.id = a.opportunity_id
       LEFT JOIN companies c ON c.id = o.company_id
       LEFT JOIN people p ON p.id = o.person_id
       ORDER BY a.updated_at DESC`,
    ).map(
      (r): Application => ({
        id: int(r, 'id'),
        opportunityId: str(r, 'opportunity_id'),
        state: str(r, 'state'),
        via: opt(r, 'via'),
        appliedAt: opt(r, 'applied_at'),
        updatedAt: str(r, 'updated_at'),
        notes: opt(r, 'notes'),
        title: str(r, 'title'),
        company: str(r, 'company'),
        segment: opt(r, 'segment'),
        url: opt(r, 'url'),
        folder: applicationDir(str(r, 'artifacts_json')),
      }),
    )
    const counts: TableCount[] = TABLES.map((table) => ({ table, rows: int(this.all(`SELECT COUNT(*) AS n FROM ${table}`)[0] ?? {}, 'n') }))
    const db = dbFile(this.home)
    const raw = folderSize(rawDir(this.home))
    return {
      runs,
      sourceRuns,
      errorEvents,
      rawItems,
      opportunities,
      applications,
      storage: {
        home: this.home,
        dbPath: db,
        dbBytes: ['', '-wal', '-shm'].reduce((n, s) => n + fileSize(db + s), 0),
        rawDir: rawDir(this.home),
        rawBytes: raw.bytes,
        rawFiles: raw.files,
        logsDir: logsDir(this.home),
        counts,
      },
      loadedAt: now.toISOString(),
    }
  }

  rawItem(id: string): RawItem | null {
    const r = this.all('SELECT * FROM raw_items WHERE id = ?', id)[0]
    return r ? rawRow(r) : null
  }

  events(rawItemId: string): StageEvent[] {
    return this.all('SELECT * FROM stage_events WHERE raw_item_id = ? ORDER BY started_at, id', rawItemId).map(eventRow)
  }

  /** Records the store stage produced from one raw item. */
  produced(rawItemId: string): string[] {
    const opps = this.all('SELECT id, title FROM opportunities WHERE raw_item_id = ?', rawItemId).map((r) => `opportunity ${str(r, 'id')}: ${str(r, 'title')}`)
    const sigs = this.all('SELECT id, kind, summary FROM signals WHERE raw_item_id = ?', rawItemId).map(
      (r) => `signal ${str(r, 'id')} [${str(r, 'kind')}]: ${str(r, 'summary')}`,
    )
    return [...opps, ...sigs]
  }

  journey(rawItemId: string): Journey | null {
    const item = this.rawItem(rawItemId)
    return item ? { item, events: this.events(rawItemId), produced: this.produced(rawItemId) } : null
  }

  /** One run and its source runs, by id, whether or not it is among the snapshot's newest 200. */
  runDetail(id: string): RunDetail | null {
    const r = this.all('SELECT * FROM runs WHERE id = ?', id)[0]
    if (!r) return null
    return { run: runRow(r), sources: this.all('SELECT * FROM source_runs WHERE run_id = ? ORDER BY started_at DESC, source', id).map(sourceRunRow) }
  }

  opportunityRow(id: string): Opportunity | null {
    const r = this.all(
      `SELECT o.*, c.name AS company_name, p.name AS person_name FROM opportunities o
       LEFT JOIN companies c ON c.id = o.company_id LEFT JOIN people p ON p.id = o.person_id WHERE o.id = ?`,
      id,
    )[0]
    return r ? oppRow(r) : null
  }

  company(id: string): Company | null {
    const r = this.all('SELECT * FROM companies WHERE id = ?', id)[0]
    return r
      ? {
          id: str(r, 'id'),
          name: str(r, 'name'),
          domain: opt(r, 'domain'),
          segment: opt(r, 'segment'),
          stage: opt(r, 'stage'),
          headcount: num(r, 'headcount_est'),
          hq: opt(r, 'hq'),
          fundingJson: str(r, 'funding_json'),
          linksJson: str(r, 'links_json'),
        }
      : null
  }

  people(opp: Opportunity): Person[] {
    return this.all(
      'SELECT * FROM people WHERE id = ? OR (company_id IS NOT NULL AND company_id = ?) ORDER BY name',
      opp.personId ?? '',
      opp.companyId ?? '',
    ).map((r) => ({ id: str(r, 'id'), name: str(r, 'name'), headline: opt(r, 'headline'), linksJson: str(r, 'links_json') }))
  }

  signals(opp: Opportunity): Signal[] {
    return this.all(
      `SELECT * FROM signals
       WHERE (company_id IS NOT NULL AND company_id = ?) OR (person_id IS NOT NULL AND person_id = ?)
       ORDER BY observed_at DESC`,
      opp.companyId ?? '',
      opp.personId ?? '',
    ).map((r) => ({ id: str(r, 'id'), kind: str(r, 'kind'), observedAt: str(r, 'observed_at'), url: opt(r, 'url'), summary: str(r, 'summary') }))
  }

  routes(opportunityId: string): ApplyRoute[] {
    return this.all('SELECT * FROM apply_routes WHERE opportunity_id = ? ORDER BY id', opportunityId).map((r) => ({
      id: int(r, 'id'),
      kind: str(r, 'kind'),
      target: str(r, 'target'),
      note: opt(r, 'note'),
    }))
  }

  opportunity(id: string): OpportunityDetail | null {
    const opp = this.opportunityRow(id)
    if (!opp) return null
    return {
      company: opp.companyId ? this.company(opp.companyId) : null,
      people: this.people(opp),
      signals: this.signals(opp),
      routes: this.routes(opp.id),
    }
  }

  /** The raw_items.path of one item, for Reveal in Finder. */
  rawPath(id: string): string | null {
    const r = this.all('SELECT path FROM raw_items WHERE id = ?', id)[0]
    return r ? str(r, 'path') : null
  }

  /** The application folder of one application row, for Show folder. */
  applicationFolder(id: number): string | null {
    const r = this.all('SELECT artifacts_json FROM applications WHERE id = ?', id)[0]
    return r ? applicationDir(str(r, 'artifacts_json')) : null
  }
}

/** Open, run `body`, close. */
export function withDb<T>(home: string, body: (db: JobsDb) => T): T {
  const db = new JobsDb(home)
  try {
    return body(db)
  } finally {
    db.close()
  }
}
