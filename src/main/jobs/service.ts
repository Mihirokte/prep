import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Journey, OpportunityDetail, PromptSaveResult, RunDetail, RunState, SnapshotResult } from '../../shared/jobs'
import { isMissing } from '../fsutil'
import { type JobsDb, MissingDatabase, withDb } from './db'
import { defaultRepo, expandTilde, jobsHome } from './paths'
import { setPrompt } from './prompt'
import { RunManager } from './runner'
import { watchDatabase } from './watch'

// The Jobs area's server side: reads the Job Crawler database, starts and
// cancels manual runs, and saves the search prompt. Plain Node; the page opens
// links itself, as anchors.

export interface JobsDeps {
  send(channel: 'jobs:changed' | 'jobs:run', payload?: RunState): void
  /** Career's settings.json, read for jobs.repoPath on every Run now and save. */
  settingsFile(): string
  env?: NodeJS.ProcessEnv
}

export class JobsService {
  private readonly deps: JobsDeps
  private readonly runs: RunManager
  private watched: { home: string; stop: () => void } | null = null
  private saving = false

  constructor(deps: JobsDeps) {
    this.deps = deps
    this.runs = new RunManager((s) => deps.send('jobs:run', s))
  }

  home(): string {
    return jobsHome(this.deps.env ?? process.env)
  }

  /** Start watching once a page asks for data, and follow a changed JOBCRAWLER_HOME. */
  private watch(home: string) {
    if (this.watched?.home === home) return
    this.watched?.stop()
    this.watched = { home, stop: watchDatabase(home, () => this.deps.send('jobs:changed')) }
  }

  dispose(): void {
    this.watched?.stop()
    this.watched = null
  }

  snapshot(): SnapshotResult {
    const home = this.home()
    this.watch(home)
    try {
      return { kind: 'ok', snapshot: withDb(home, (db) => db.snapshot()) }
    } catch (e) {
      if (e instanceof MissingDatabase) return { kind: 'missing', home }
      return { kind: 'error', message: e instanceof Error ? e.message : String(e) }
    }
  }

  journey(rawItemId: string): Journey | null {
    return this.read((db) => db.journey(rawItemId))
  }

  runDetail(id: string): RunDetail | null {
    return this.read((db) => db.runDetail(id))
  }

  opportunity(id: string): OpportunityDetail | null {
    return this.read((db) => db.opportunity(id))
  }

  private read<T>(body: (db: JobsDb) => T): T | null {
    try {
      return withDb(this.home(), body)
    } catch (e) {
      if (e instanceof MissingDatabase) return null
      throw e
    }
  }

  // ---- Run now ----

  runState(): RunState {
    return this.runs.current
  }

  runNow(): RunState {
    return this.runs.start({ repo: this.repoPath(), home: this.home() })
  }

  cancel(): void {
    this.runs.cancel()
  }

  // ---- the prompt ----

  /** Save the prompt through the engine CLI; then, when asked, start a run on it.
   *  One save at a time. */
  async savePrompt(text: unknown, andRun: boolean): Promise<PromptSaveResult> {
    if (this.saving) return { ok: false, error: 'A save is already in progress.' }
    this.saving = true
    try {
      const saved = await setPrompt({ repo: this.repoPath(), home: this.home() }, text)
      if (!saved.ok) return saved
      this.deps.send('jobs:changed')
      return { ...saved, run: andRun ? this.runNow() : null }
    } finally {
      this.saving = false
    }
  }

  /** settings.json `jobs.repoPath`, else the default checkout. */
  repoPath(): string {
    let configured: unknown
    try {
      const v = JSON.parse(readFileSync(this.deps.settingsFile(), 'utf8')) as { jobs?: { repoPath?: unknown } } | null
      configured = v?.jobs?.repoPath
    } catch (e) {
      if (!isMissing(e)) console.error('settings.json is unreadable; using the default Job Crawler path:', e)
    }
    if (typeof configured !== 'string' || !configured.trim()) return defaultRepo()
    const p = expandTilde(configured.trim())
    return path.isAbsolute(p) ? path.normalize(p) : defaultRepo()
  }
}
