import type { BrowserWindow } from 'electron'
import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import os from 'node:os'
import path from 'node:path'
import { addSyntheticRuns, buildSyntheticHome, FIXTURE } from './fixture'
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
  // First run on a new Mac: no database and no Python where settings.json points. Run now must say so.
  writeFileSync(path.join(kit.userData, 'settings.json'), JSON.stringify({ jobs: { repoPath: path.join(path.dirname(home), 'no-checkout') } }))
  await js(win, `[...document.querySelectorAll('[data-scroll] button')].find((b) => b.textContent === 'Run now')?.click()`)
  const firstRun = await until(text, (x) => x.includes('No Python at'), 4000)
  check('Jobs: Run now with no database and no Python shows the error on the first-run screen', has(firstRun, "Job Crawler hasn't run yet", 'No Python at'), firstRun.slice(0, 200))
  await shot(win, 'jobs-missing-run')
  writeFileSync(path.join(kit.userData, 'settings.json'), JSON.stringify({ jobs: { repoPath: repo } }))

  // Many runs: 200 older synthetic runs on top of the fixture, so the three
  // oldest fall outside the snapshot's newest 200.
  const many = path.join(path.dirname(home), 'many-runs')
  buildSyntheticHome(many)
  const older = addSyntheticRuns(many, 200)
  process.env.JOBCRAWLER_HOME = many
  win.webContents.send('jobs:changed')
  await visit(win, '#/jobs/runs')
  await until(text, (x) => x.includes(older[150].id), 5000)
  const pick = older[150].id
  // The fixture's three runs are newer than all 200, so the run is row 3 + 150.
  await js(
    win,
    `(() => { const row = document.querySelectorAll('[data-scroll] tr[aria-selected]')[153]
      const box = row?.closest('[data-slot=data-table]'); if (box) box.scrollTop = row.offsetTop - 40; row?.click() })()`,
  )
  await until(text, (x) => x.includes(`synthetic error for ${pick}`), 4000)
  const layout = await js<{ heading: number; pane: number; listScrolls: boolean; stickyGap: number; selectedVisible: boolean }>(
    win,
    `(() => {
      const pane = document.querySelector('[data-scroll]'); const pr = pane.getBoundingClientRect()
      const h = [...pane.querySelectorAll('h2')].find((e) => e.textContent === 'Sources in this run')
      const box = pane.querySelector('[data-slot=data-table]'); const b = box.getBoundingClientRect()
      const sel = box.querySelector('tr[aria-selected=true]'); const s = sel ? sel.getBoundingClientRect() : null
      const head = box.querySelector('thead').getBoundingClientRect()
      const selectedVisible = !!s && s.top >= head.bottom - 1 && s.bottom <= b.bottom + 1
      box.scrollTop = box.scrollHeight
      const th = box.querySelector('th').getBoundingClientRect()
      return { heading: h ? Math.round(h.getBoundingClientRect().top - pr.top) : -1, pane: pane.clientHeight, listScrolls: box.scrollTop > 0, stickyGap: Math.round(th.top - box.getBoundingClientRect().top), selectedVisible }
    })()`,
  )
  check(
    'Jobs: with 200 runs, the selected run stays in view in a bounded run list with sticky headers, and its sources start on screen',
    layout.heading > 0 && layout.heading < layout.pane - 120 && layout.listScrolls && Math.abs(layout.stickyGap) <= 2 && layout.selectedVisible,
    JSON.stringify(layout),
  )
  await shot(win, 'jobs-runs-200')
  // A deep link to a run lower in the list scrolls the list to it.
  await visit(win, `#/jobs/runs/${enc(older[180].id)}`)
  await until(text, (x) => x.includes(`synthetic error for ${older[180].id}`), 4000)
  const deep = await js<boolean>(
    win,
    `(() => { const box = document.querySelector('[data-scroll] [data-slot=data-table]'); const sel = box?.querySelector('tr[aria-selected=true]'); if (!sel) return false; const s = sel.getBoundingClientRect(), b = box.getBoundingClientRect(), h = box.querySelector('thead').getBoundingClientRect(); return s.top >= h.bottom - 1 && s.bottom <= b.bottom + 1 })()`,
  )
  check('Jobs: opening a run link scrolls the run list to the selected run', deep)

  // A run outside the snapshot (the snapshot holds the newest 200) is read directly.
  const oldest = older.at(-1)!.id
  await visit(win, `#/jobs/runs/${enc(oldest)}`)
  const outside = await until(text, (x) => x.includes(`synthetic error for ${oldest}`), 4000)
  check(
    'Jobs: a run link older than the newest 200 shows that run, not the latest',
    has(outside, 'Sources in this run', oldest, `synthetic error for ${oldest}`) && !outside.includes('HTTP 503 from https://feeds.example.com/launches'),
    outside.slice(0, 200),
  )
  await visit(win, `#/jobs/runs/${enc('run_20990101T000000Z_zz99')}`)
  const gone = await until(text, (x) => x.includes('Run unavailable'), 4000)
  check(
    'Jobs: a run id that is not in the database shows "Run unavailable", not the latest run',
    gone.includes('Run unavailable') && !gone.includes('Sources in this run') && !gone.includes('HTTP 503 from https://feeds.example.com/launches'),
    gone.slice(0, 200),
  )

  // A selected failed and cancelled run: their status chips at AA, night and day.
  const failedRun = older.find((r) => r.status === 'failed')!.id
  const cancelledRun = older.find((r) => r.status === 'cancelled')!.id
  for (const theme of ['night', 'day']) {
    await js(
      win,
      theme === 'day'
        ? `localStorage.setItem('prep.theme', 'day'); document.documentElement.classList.remove('dark')`
        : `localStorage.setItem('prep.theme', 'night'); document.documentElement.classList.add('dark')`,
    )
    await sleep(400)
    const audit = kit.audit(`${theme}, selected failed and cancelled runs`)
    for (const id of [failedRun, cancelledRun]) {
      await visit(win, `#/jobs/runs/${enc(id)}`)
      await until(text, (x) => x.includes(`synthetic error for ${id}`), 4000)
      // A hidden window paints only when captured, so the shot also lets the
      // theme's colour transition finish before the audit reads the colours.
      await shot(win, `jobs-run-selected-${id === failedRun ? 'failed' : 'cancelled'}-${theme}`)
      await audit.run(win, `#/jobs/runs/${id}`)
    }
    audit.report()
  }
  await js(win, `localStorage.setItem('prep.theme', 'night'); document.documentElement.classList.add('dark')`)
  process.env.JOBCRAWLER_HOME = home
  win.webContents.send('jobs:changed')
  await visit(win, '#/jobs')
  await until(text, (x) => x.includes('Last run'), 5000)

  // Journey at a 1,050px window: the pane is under 880px, so the list and detail
  // stack. Search and the chooser come first, in view and in focus order.
  win.setSize(1050, 750)
  await sleep(300)
  await visit(win, '#/jobs/journey')
  await until(text, (x) => x.includes('Records produced'), 4000)
  const stack = await js<{ search: number; detail: number; height: number; order: boolean }>(
    win,
    `(() => { const s = document.getElementById('journey-search'); const d = document.querySelector('[data-scroll] article.panel'); if (!s || !d) return { search: -1, detail: -1, height: innerHeight, order: false }
      return { search: Math.round(s.getBoundingClientRect().top), detail: Math.round(d.getBoundingClientRect().top), height: innerHeight, order: !!(s.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING) } })()`,
  )
  check(
    'Jobs: Journey at 1,050px keeps search and the chooser above the detail, on screen and first in focus order',
    stack.search > 0 && stack.search < stack.height - 80 && stack.search < stack.detail && stack.order,
    JSON.stringify(stack),
  )
  await shot(win, 'jobs-journey-1050')
  win.setSize(1280, 900)
  await sleep(300)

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
