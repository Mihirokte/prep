import type { BrowserWindow } from 'electron'
import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import os from 'node:os'
import path from 'node:path'
import { buildSyntheticHome, FIXTURE } from './fixture'
import { dbFile } from './paths'

// The Jobs area in verify:app: every screen against a synthetic JOBCRAWLER_HOME
// (invented rows only), live refresh when the database changes, Run now and
// Cancel against a stand-in engine, the link and reveal boundary from the page,
// the missing-database state, and the design audit over every Jobs route.
// Nothing here touches the real Job Crawler data or opens Finder or a browser.

export interface JobsVerifyKit {
  win: BrowserWindow
  userData: string
  visit(win: BrowserWindow, route: string): Promise<{ text: string }>
  shot(win: BrowserWindow, name: string): Promise<void>
  check(name: string, ok: boolean, detail?: string): boolean
  js<T>(win: BrowserWindow, code: string): Promise<T>
  audit(theme: string): { run(win: BrowserWindow, route: string): Promise<void>; report(): void }
}

let home = ''

/** Build the synthetic Job Crawler home and point the app at it. Call before startApp. */
export function prepareJobsHome(): string {
  home = path.join(mkdtempSync(path.join(os.tmpdir(), 'prep-verify-jobs-')), 'JobCrawler')
  buildSyntheticHome(home)
  process.env.JOBCRAWLER_HOME = home
  return home
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function until(read: () => Promise<string>, ok: (t: string) => boolean, ms: number): Promise<string> {
  const start = Date.now()
  let t = await read()
  while (!ok(t) && Date.now() - start < ms) {
    await sleep(150)
    t = await read()
  }
  return t
}

const enc = encodeURIComponent

export async function verifyJobs(kit: JobsVerifyKit): Promise<void> {
  const { win, visit, shot, check, js } = kit
  if (!home) {
    check('Jobs: synthetic JOBCRAWLER_HOME prepared', false, 'prepareJobsHome was not called')
    return
  }
  const text = () => js<string>(win, `document.querySelector('[data-scroll]')?.innerText ?? ''`)
  const has = (t: string, ...parts: string[]) => parts.every((p) => t.includes(p))

  const routes: [string, string, string[]][] = [
    ['jobs-overview', '#/jobs', ['Last run', 'Next scheduled run', 'Problems', FIXTURE.runs.latest, 'payloads']],
    ['jobs-runs', `#/jobs/runs/${enc(FIXTURE.runs.latest)}`, ['Sources in this run', 'launch_feed', 'HTTP 503 from https://feeds.example.com/launches', 'manual']],
    ['jobs-problems', '#/jobs/problems', ['Needs setup', 'browser profile not logged in', 'social_posts', 'agent-b timed out after 30s']],
    ['jobs-journey', `#/jobs/journey/${enc(FIXTURE.raw.northwind)}`, ['agent: agent-b', 'agent: agent-a', 'recovered', 'detail_json', 'Records produced', 'Reveal in Finder']],
    ['jobs-opportunity', `#/jobs/opportunities/startup/${enc(FIXTURE.opps.northwind)}`, ['Why it fits', 'Ways to apply', 'ada@northwind.example.com', 'Ada Example', 'Northwind Labs raised a seed round', 'Journey']],
    ['jobs-fallback', `#/jobs/opportunities/tiny/${enc(FIXTURE.opps.forge)}`, ['No apply route recorded', 'posting', 'hello@tinyforge.example.org']],
    ['jobs-applications', '#/jobs/applications', ['awaiting confirm', 'interview', 'preparing', 'Show folder', 'Tailored resume ready']],
    ['jobs-storage', '#/jobs/storage', ['Rows per table', 'opportunities', 'Raw payloads', home]],
  ]
  const missing: string[] = []
  for (const [name, route, parts] of routes) {
    await visit(win, route)
    const t = await until(text, (x) => has(x, ...parts), 5000)
    const absent = parts.filter((p) => !t.includes(p))
    if (absent.length) missing.push(`${route}: ${absent.join(', ')}`)
    await shot(win, name)
  }
  check(`Jobs: every screen shows its synthetic data (${routes.length} screens)`, missing.length === 0, missing.slice(0, 3).join(' | '))

  // Order and filters the SwiftUI app had.
  await visit(win, '#/jobs/problems')
  const problems = await text()
  check('Jobs: a waiting skip (min_interval_h) is not listed as needing setup', !problems.includes('min_interval_h'))
  await visit(win, '#/jobs/opportunities/big')
  const big = await text()
  check('Jobs: dismissed opportunities are hidden', big.includes('Backend Engineer, Platform') && !big.includes('Dismissed role'))
  await visit(win, `#/jobs/opportunities/startup/${enc(FIXTURE.opps.northwind)}`)
  await until(text, (x) => x.includes('Ways to apply'), 4000)
  const unsafe = await js<{ links: number; buttons: number; plain: boolean }>(
    win,
    `({ links: document.querySelectorAll('[data-scroll] button[data-link]').length, buttons: [...document.querySelectorAll('[data-scroll] button[data-link]')].filter((b) => !/^(https?:|mailto:)/.test(b.title)).length, plain: [...document.querySelectorAll('[data-scroll] span')].some((s) => s.textContent === 'javascript:alert(1)') })`,
  )
  check('Jobs: a javascript: link in crawled data is plain text, and every link button is http(s) or mailto:', unsafe.links > 3 && unsafe.buttons === 0 && unsafe.plain, JSON.stringify(unsafe))

  // The boundary, called the way the page calls it.
  const boundary = await js<{ js: boolean; mail: boolean; badRef: string }>(
    win,
    `(async () => ({
      js: await window.jobs.open('javascript:alert(1)'),
      mail: await window.jobs.open('mailto:a@example.com?attach=/etc/passwd'),
      badRef: await window.jobs.reveal({ kind: 'place', place: '../../etc' }).then(() => 'accepted', (e) => String(e.message || e)),
    }))()`,
  )
  check('Jobs: the main process refuses javascript: and mailto: with a query, and unknown reveal targets', !boundary.js && !boundary.mail && /invalid reveal target/.test(boundary.badRef), JSON.stringify(boundary))
  await visit(win, '#/jobs/applications')
  const refused = await js<string>(
    win,
    `(async () => { const li = [...document.querySelectorAll('[data-scroll] li')].find((l) => l.textContent.includes('Phone screen booked')); li?.querySelector('button')?.click(); await new Promise((r) => setTimeout(r, 400)); return li?.querySelector('[role=status]')?.textContent ?? '' })()`,
  )
  check('Jobs: Show folder for a folder outside the allowed roots is refused (no Finder)', /outside/.test(refused), refused)

  // Live refresh: a new run written by "the engine" appears without a reload.
  await visit(win, '#/jobs/runs')
  const newRun = 'run_20260105T120000Z_ee55'
  const db = new DatabaseSync(dbFile(home))
  try {
    db.prepare("INSERT INTO runs VALUES (?, 'schedule', '2026-01-05T12:00:00Z', '2026-01-05T12:01:00Z', 'ok', '{}')").run(newRun)
  } finally {
    db.close()
  }
  const t0 = Date.now()
  const live = await until(text, (x) => x.includes(newRun), 8000)
  check('Jobs: a database write shows on screen without a reload', live.includes(newRun), `${Date.now() - t0} ms`)

  // Run now and Cancel against a stand-in engine that behaves like the CLI.
  const repo = path.join(path.dirname(home), 'repo')
  mkdirSync(path.join(repo, '.venv', 'bin'), { recursive: true })
  const python = path.join(repo, '.venv', 'bin', 'python')
  writeFileSync(
    python,
    ['#!/bin/sh', "trap 'echo \"run cancelled\" >&2; exit 143' TERM", 'echo run_20260105T130000Z_ff66', 'echo "collecting board_api" >&2', 'i=0; while [ $i -lt 300 ]; do sleep 0.1; i=$((i+1)); done'].join('\n'),
  )
  chmodSync(python, 0o755)
  writeFileSync(path.join(kit.userData, 'settings.json'), JSON.stringify({ jobs: { repoPath: repo } }))
  await visit(win, '#/jobs')
  await js(win, `[...document.querySelectorAll('[data-scroll] button')].find((b) => b.textContent === 'Run now')?.click()`)
  const running = await until(text, (x) => x.includes('Running run_20260105T130000Z_ff66') && x.includes('collecting board_api'), 6000)
  check('Jobs: Run now starts the engine, shows the run id and streams its output', has(running, 'Running run_20260105T130000Z_ff66', 'Cancel run', 'collecting board_api'))
  await shot(win, 'jobs-run-now')
  await js(win, `[...document.querySelectorAll('[data-scroll] button')].find((b) => b.textContent === 'Cancel run')?.click()`)
  const cancelled = await until(text, (x) => x.includes('The manual run was cancelled.'), 6000)
  check('Jobs: Cancel stops the run (exit 143) and Run now is offered again', has(cancelled, 'The manual run was cancelled.', 'run cancelled', 'Run now'))

  // No database yet.
  process.env.JOBCRAWLER_HOME = path.join(path.dirname(home), 'never-ran')
  win.webContents.send('jobs:changed')
  const none = await until(text, (x) => x.includes("Job Crawler hasn't run yet"), 5000)
  check('Jobs: a missing database says "Job Crawler hasn\'t run yet"', none.includes("Job Crawler hasn't run yet"))
  await shot(win, 'jobs-missing')
  process.env.JOBCRAWLER_HOME = home
  win.webContents.send('jobs:changed')
  await until(text, (x) => x.includes('Last run'), 5000)

  // The design audit over every Jobs route, night then day.
  for (const theme of ['night', 'day']) {
    if (theme === 'day') {
      await js(win, `localStorage.setItem('prep.theme', 'day'); document.documentElement.classList.remove('dark')`)
      await sleep(400)
    }
    const audit = kit.audit(`${theme}, Jobs`)
    for (const [, route, parts] of routes) {
      await visit(win, route)
      await until(text, (x) => has(x, ...parts.slice(0, 1)), 3000)
      await audit.run(win, route)
    }
    audit.report()
  }
  await js(win, `localStorage.setItem('prep.theme', 'night'); document.documentElement.classList.add('dark')`)
}
