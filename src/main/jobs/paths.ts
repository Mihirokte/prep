import { existsSync, readdirSync, realpathSync, statSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { parseJson } from '../../shared/jobs'

// Where Job Crawler keeps its data, mirroring jobcrawler/db.py: JOBCRAWLER_HOME
// overrides ~/Library/Application Support/JobCrawler.

/** The job-crawler checkout Run now uses when settings.json names none: ~/projects/career/job-crawler. */
export const defaultRepo = (home = os.homedir()): string => path.join(home, 'projects', 'career', 'job-crawler')

export const expandTilde = (p: string, home = os.homedir()): string =>
  p === '~' ? home : p.startsWith('~/') ? path.join(home, p.slice(2)) : p

export function jobsHome(env: NodeJS.ProcessEnv = process.env, home = os.homedir()): string {
  const override = env.JOBCRAWLER_HOME
  if (override) return path.resolve(expandTilde(override, home))
  return path.join(home, 'Library', 'Application Support', 'JobCrawler')
}

export const dbFile = (home: string) => path.join(home, 'jobcrawler.db')
export const rawDir = (home: string) => path.join(home, 'raw')
export const logsDir = (home: string) => path.join(home, 'logs')

/** The folders Reveal in Finder may show: the data folder and the tailored applications. */
export const revealRoots = (jobs: string, home = os.homedir()): string[] => [jobs, path.join(home, 'resumes', 'applications')]

/** The prepared application folder recorded in artifacts_json.application_dir,
 *  absolute after ~ expansion, or null. */
export function applicationDir(artifactsJson: string, home = os.homedir()): string | null {
  const v = parseJson(artifactsJson) as { application_dir?: unknown } | undefined
  const p = v && typeof v === 'object' ? v.application_dir : undefined
  if (typeof p !== 'string' || !p) return null
  const full = expandTilde(p, home)
  return path.isAbsolute(full) ? path.normalize(full) : null
}

const within = (p: string, root: string) => p === root || p.startsWith(root + path.sep)

/** What Finder may select for `target`: the file, or its nearest existing parent
 *  folder, but only when that real path (symlinks resolved) is inside one of
 *  `roots`. Null otherwise. */
export function revealTarget(target: string, roots: string[]): string | null {
  if (!path.isAbsolute(target)) return null
  let p = path.resolve(target)
  while (!existsSync(p) && path.dirname(p) !== p) p = path.dirname(p)
  let real: string
  try {
    real = realpathSync(p)
  } catch {
    return null
  }
  for (const root of roots) {
    let r: string
    try {
      r = realpathSync(root)
    } catch {
      continue
    }
    if (within(real, r)) return real
  }
  return null
}

/** The raw file for a raw_items.path, kept inside <home>/raw. */
export function rawFile(home: string, rel: string): string | null {
  const dir = rawDir(home)
  const full = path.resolve(dir, rel)
  return within(full, dir) ? full : null
}

export function fileSize(p: string): number {
  try {
    return statSync(p).size
  } catch {
    return 0
  }
}

export function folderSize(dir: string): { bytes: number; files: number } {
  let bytes = 0
  let files = 0
  let entries
  try {
    entries = readdirSync(dir, { recursive: true, withFileTypes: true })
  } catch {
    return { bytes, files }
  }
  for (const e of entries) {
    if (!e.isFile()) continue
    files++
    bytes += fileSize(path.join(e.parentPath, e.name))
  }
  return { bytes, files }
}
