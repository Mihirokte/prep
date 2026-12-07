import type { BrowserWindow } from 'electron'
import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import http from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import os from 'node:os'
import path from 'node:path'
import { addSyntheticRuns, buildSyntheticHome, FIXTURE } from './fixture'
import { dbFile } from './paths'

// The Jobs area in verify:app: every screen against a synthetic JOBCRAWLER_HOME
// (invented rows only); the prompt saved, saved and run, and switched between
// versions against a stand-in engine that answers `prompt set` the way the
// contract says; results grouped by company with their filters; the answer's
// role links; live refresh; Run now and Cancel; the link and reveal boundary
// from the page; the missing and pre-prompt databases; and the design audit
// over every Jobs route. Nothing here touches the real Job Crawler data or
// opens Finder or a browser.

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

async function until<T = string>(read: () => Promise<T>, ok: (t: T) => boolean, ms: number): Promise<T> {
  const start = Date.now()
  let t = await read()
  while (!ok(t) && Date.now() - start < ms) {
    await sleep(150)
    t = await read()
  }
  return t
}

const enc = encodeURIComponent

const NEW_RUN_ID = 'run_20260105T130000Z_ff66'

/** A stand-in for <repo>/.venv/bin/python. `-m jobcrawler prompt set` reads
 *  stdin and, for new text, adds an active version with a synthetic reading,
 *  through the sqlite3 CLI, then prints the contract's reply. Anything else
 *  behaves like `run`: the run id first, some output, then wait for SIGTERM. */
const STAND_IN = [
  '#!/bin/sh',
  'db="$JOBCRAWLER_HOME/jobcrawler.db"',
  'if [ "$3" = "prompt" ] && [ "$4" = "set" ]; then',
  '  text=$(cat)',
  `  esc=$(printf '%s' "$text" | sed "s/'/''/g")`,
  `  same=$(/usr/bin/sqlite3 "$db" "SELECT id || ',' || version FROM prompts WHERE active = 1 AND text = '$esc'")`,
  '  if [ -n "$same" ]; then echo "{\\"id\\":${same%,*},\\"version\\":${same#*,},\\"created\\":false}"; exit 0; fi',
  '  sleep 0.4',
  `  /usr/bin/sqlite3 "$db" "UPDATE prompts SET active = 0; INSERT INTO prompts (version, text, query_json, created_at, active) VALUES ((SELECT COALESCE(MAX(version), 0) + 1 FROM prompts), '$esc', '{\\"include\\":[\\"synthetic reading\\"],\\"locations\\":[\\"Remote\\"]}', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), 1);"`,
  `  row=$(/usr/bin/sqlite3 "$db" "SELECT id || ',' || version FROM prompts WHERE active = 1")`,
  '  echo "reading the prompt" >&2',
  '  echo "{\\"id\\":${row%,*},\\"version\\":${row#*,},\\"created\\":true}"',
  '  exit 0',
  'fi',
  `trap 'echo "run cancelled" >&2; exit 143' TERM`,
  `echo ${NEW_RUN_ID}`,
  'echo "collecting board_api" >&2',
  'i=0; while [ $i -lt 300 ]; do sleep 0.1; i=$((i+1)); done',
].join('\n')

/** Put the stand-in engine where settings.json's jobs.repoPath points; returns the repo folder. */
export function installStandIn(userData: string): string {
  const repo = path.join(path.dirname(home), 'repo')
  mkdirSync(path.join(repo, '.venv', 'bin'), { recursive: true })
  const python = path.join(repo, '.venv', 'bin', 'python')
  writeFileSync(python, STAND_IN)
  chmodSync(python, 0o755)
  writeFileSync(path.join(userData, 'settings.json'), JSON.stringify({ jobs: { repoPath: repo } }))
  return repo
}

export async function verifyJobs(kit: JobsVerifyKit): Promise<void> {
  const { win, visit, shot, check, js } = kit
  if (!home) {
    check('Jobs: synthetic JOBCRAWLER_HOME prepared', false, 'prepareJobsHome was not called')
    return
  }
  const text = () => js<string>(win, `document.querySelector('[data-scroll]')?.innerText ?? ''`)
  const has = (t: string, ...parts: string[]) => parts.every((p) => t.includes(p))
  const click = (label: string) => js(win, `[...document.querySelectorAll('[data-scroll] button')].find((b) => b.textContent.trim() === ${JSON.stringify(label)})?.click()`)
  const buttonState = (label: string) =>
    js<'missing' | 'enabled' | 'disabled'>(
      win,
      `(() => { const b = [...document.querySelectorAll('[data-scroll] button')].find((x) => x.textContent.trim() === ${JSON.stringify(label)}); return b ? (b.disabled ? 'disabled' : 'enabled') : 'missing' })()`,
    )
  const typePrompt = (value: string) =>
    js(
      win,
      `(() => { const t = document.getElementById('jobs-prompt'); const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(t, ${JSON.stringify(value)}); t.dispatchEvent(new Event('input', { bubbles: true })) })()`,
    )
  const promptValue = () => js<string>(win, `document.getElementById('jobs-prompt')?.value ?? ''`)
  /** The company blocks of the shown results, with their roles in order. */
  const companies = () =>
    js<string[]>(win, `[...document.querySelectorAll('[data-scroll] section[aria-label]')].filter((s) => s.querySelector('h3')).map((s) => s.getAttribute('aria-label') + ':' + s.querySelectorAll('li').length)`)
  const P = FIXTURE.prompts
  // Earlier checks may leave the Assistant open; the Jobs checks start from the plain window and open it themselves.
  const assistantOpen = () => js<boolean>(win, `(() => { const a = document.getElementById('assistant'); return !!a && getComputedStyle(a).display !== 'none' && !a.hidden })()`)
  const toggleAssistant = () => js(win, `window.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', metaKey: true, bubbles: true }))`)
  if (await assistantOpen()) {
    await toggleAssistant()
    await sleep(300)
  }

  const routes: [string, string, string[]][] = [
    ['jobs-discover', '#/jobs', ['Search prompt', 'How the engine reads Prompt 2', 'robot tooling', 'big companies', 'What the crawler found for Prompt 2', 'Small teams stand out for this prompt', 'Tiny Forge', 'Three-person team building developer tools that asks for a first engineer.']],
    ['jobs-prompt-1', '#/jobs/prompt/1', ['Prompt 1', 'Northwind Labs leads for this prompt', 'Platform Engineer', 'Founding engineer at a seed startup, remote.']],
    ['jobs-role', `#/jobs/prompt/2/${enc(FIXTURE.opps.northwind)}`, ['Why it matches Prompt 2', 'Seed team hiring a founding engineer, but it does not build tooling.', 'Ways to apply', 'ada@northwind.example.com', 'Ada Example', 'Northwind Labs raised a seed round', 'Fit with your profile', 'Journey']],
    ['jobs-fallback', `#/jobs/prompt/2/${enc(FIXTURE.opps.forge)}`, ['No apply route recorded', 'posting', 'hello@tinyforge.example.org']],
    ['jobs-activity', `#/jobs/activity/${enc(FIXTURE.runs.latest)}`, ['Sources in this run', 'launch_feed', 'HTTP 503 from https://feeds.example.com/launches', 'Prompt 2', 'Needs setup', 'browser profile not logged in', 'agent-b timed out after 30s']],
    ['jobs-journey', `#/jobs/journey/${enc(FIXTURE.raw.northwind)}`, ['agent: agent-b', 'agent: agent-a', 'recovered', 'detail_json', 'Records produced', 'Reveal in Finder']],
    ['jobs-applications', '#/jobs/applications', ['Northwind Labs', 'Contoso', 'Tiny Forge', 'awaiting confirm', 'interview', 'preparing', 'Show folder', 'Tailored resume ready']],
    ['jobs-storage', '#/jobs/storage', ['Rows per table', 'prompt_matches', 'Raw payloads', home]],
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

  // Discover: grouped by company by prompt score; dismissed roles hidden.
  await visit(win, '#/jobs')
  await until(text, (x) => x.includes('Tiny Forge'), 4000)
  const groups = await companies()
  const discover = await text()
  check(
    'Jobs: results are grouped by company, best prompt score first, and a dismissed role is hidden',
    groups.join() === 'Tiny Forge:1,Sam Sample:1,Northwind Labs:2,Contoso:1' && !discover.includes('Dismissed role') && has(discover, '2 roles', '4 companies · 5 roles'),
    groups.join(),
  )
  await js(win, `document.getElementById('results-title')?.scrollIntoView({ block: 'start' }); document.querySelector('[data-scroll]').scrollTop -= 120`)
  await shot(win, 'jobs-discover-results')
  await js(win, `document.querySelector('[data-scroll]').scrollTop = 0`)
  const quote = discover.indexOf('Small teams stand out')
  check('Jobs: the answer is quoted above the results', quote >= 0 && quote < discover.indexOf('Three-person team building'))
  const pick = (attr: string, value: string) => js(win, `document.querySelector('[data-scroll] [${attr}="${value}"]')?.click()`)
  await pick('data-segment', 'tiny')
  const tiny = await companies()
  await pick('data-min', '0.85')
  const strong = await companies()
  await pick('data-segment', 'all')
  await pick('data-min', '0')
  const reset = await companies()
  check(
    'Jobs: the segment and minimum-score filters narrow the companies, and clear again',
    tiny.join() === 'Tiny Forge:1,Sam Sample:1' && strong.join() === 'Tiny Forge:1' && reset.length === 4,
    JSON.stringify({ tiny, strong, reset }),
  )

  // The answer's links: opp: citations open that role here; the rest stay safe.
  const answer = await js<{ opp: string[]; plain: boolean; web: string[]; js: boolean }>(
    win,
    `(() => { const q = document.querySelector('[data-answer]'); return {
      opp: [...q.querySelectorAll('a[data-opp]')].map((a) => a.getAttribute('href')),
      plain: [...q.querySelectorAll('span')].some((s) => s.textContent === 'A role that was removed') && ![...q.querySelectorAll('a')].some((a) => a.textContent === 'A role that was removed'),
      web: [...q.querySelectorAll('button[data-link]')].map((b) => b.title),
      js: [...q.querySelectorAll('a, button')].some((e) => (e.getAttribute('href') || e.title || '').startsWith('javascript')) } })()`,
  )
  check(
    'Jobs: answer citations link to their roles, an unknown id is plain text, web links pass the link check, javascript: is inert',
    answer.opp.join() === ['#/jobs/prompt/2/opp-forge-fe', '#/jobs/prompt/2/opp-founder-idea', '#/jobs/prompt/2/opp-northwind-fe'].join() &&
      answer.plain &&
      answer.web.join() === 'https://notes.example.com/robot-tooling' &&
      !answer.js,
    JSON.stringify(answer),
  )
  await js(win, `document.querySelector('[data-answer] a[data-opp="opp-founder-idea"]')?.click()`)
  const cited = await until(text, (x) => has(x, 'Founder exploring robot tooling, looking for a co-builder.', 'Why it matches Prompt 2', 'DMs open'), 4000)
  const citedHash = await js<string>(win, 'location.hash')
  check('Jobs: clicking a cited role opens it', citedHash === '#/jobs/prompt/2/opp-founder-idea' && cited.includes('DMs open'), citedHash)

  // Role links in crawled data.
  await visit(win, `#/jobs/prompt/2/${enc(FIXTURE.opps.northwind)}`)
  await until(text, (x) => x.includes('Ways to apply'), 4000)
  const unsafe = await js<{ links: number; buttons: number; plain: boolean }>(
    win,
    `({ links: document.querySelectorAll('[data-scroll] button[data-link]').length, buttons: [...document.querySelectorAll('[data-scroll] button[data-link]')].filter((b) => !/^(https?:|mailto:)/.test(b.title)).length, plain: [...document.querySelectorAll('[data-scroll] span')].some((s) => s.textContent === 'javascript:alert(1)') })`,
  )
  check('Jobs: a javascript: link in crawled data is plain text, and every link button is http(s) or mailto:', unsafe.links > 3 && unsafe.buttons === 0 && unsafe.plain, JSON.stringify(unsafe))

  // The boundary, called the way the page calls it.
  const boundary = await js<{ js: boolean; mail: boolean; badRef: string; empty: unknown }>(
    win,
    `(async () => ({
      js: await window.jobs.open('javascript:alert(1)'),
      mail: await window.jobs.open('mailto:a@example.com?attach=/etc/passwd'),
      badRef: await window.jobs.reveal({ kind: 'place', place: '../../etc' }).then(() => 'accepted', (e) => String(e.message || e)),
      empty: await window.jobs.savePrompt('   ', false),
    }))()`,
  )
  check(
    'Jobs: the main process refuses javascript:, mailto: with a query, unknown reveal targets and a blank prompt',
    !boundary.js && !boundary.mail && /invalid reveal target/.test(boundary.badRef) && (boundary.empty as { ok: boolean }).ok === false,
    JSON.stringify(boundary),
  )
  await visit(win, '#/jobs/applications')
  const refused = await js<string>(
    win,
    `(async () => { const li = [...document.querySelectorAll('[data-scroll] li')].find((l) => l.textContent.includes('Phone screen booked')); li?.querySelector('button')?.click(); await new Promise((r) => setTimeout(r, 400)); return li?.querySelector('[role=status]')?.textContent ?? '' })()`,
  )
  check('Jobs: Show folder for a folder outside the allowed roots is refused (no Finder)', /outside/.test(refused), refused)
  const appGroups = await js<string[]>(win, `[...document.querySelectorAll('[data-scroll] section[aria-label]')].map((s) => s.getAttribute('aria-label'))`)
  check('Jobs: Applications are grouped by company, most recently updated first', appGroups.join() === 'Tiny Forge,Northwind Labs,Contoso', appGroups.join())

  // Activity: a waiting skip is not "needs setup"; a database write shows without a reload.
  await visit(win, '#/jobs/activity')
  const activity = await until(text, (x) => x.includes('Needs setup'), 3000)
  const setupPart = activity.slice(activity.lastIndexOf('Needs setup'), activity.lastIndexOf('Problems'))
  check(
    'Jobs: a waiting skip (min_interval_h) is not listed as needing setup',
    setupPart.includes('browser profile not logged in') && !setupPart.includes('min_interval_h') && activity.includes('1 source needs setup'),
    setupPart.slice(0, 200),
  )
  const newRun = 'run_20260105T120000Z_ee55'
  const db = new DatabaseSync(dbFile(home))
  try {
    db.prepare(`INSERT INTO runs (id, "trigger", started_at, finished_at, status, summary_json, prompt_id) VALUES (?, 'schedule', '2026-01-05T12:00:00Z', '2026-01-05T12:01:00Z', 'ok', '{}', ?)`).run(newRun, P.active.id)
  } finally {
    db.close()
  }
  const t0 = Date.now()
  const live = await until(text, (x) => x.includes(newRun), 8000)
  check('Jobs: a database write shows on screen without a reload', live.includes(newRun), `${Date.now() - t0} ms`)

  // The prompt: save, no-op, save and run, switch versions, edit from an old one.
  const repo = installStandIn(kit.userData)
  await visit(win, '#/jobs')
  await until(text, (x) => x.includes('Runs use Prompt 2.'), 4000)
  const idle = { save: await buttonState('Save'), run: await buttonState('Run now'), saveRun: await buttonState('Save and run') }
  const third = 'Robot tooling startups in Bengaluru or remote. Founding or first engineer.'
  await typePrompt(third)
  const dirty = await until(text, (x) => x.includes('Unsaved changes. Saving keeps them as Prompt 3.'), 2000)
  const edited = { save: await buttonState('Save'), saveRun: await buttonState('Save and run'), run: await buttonState('Run now') }
  check(
    'Jobs: Save is enabled only when the text changed; Save and run replaces Run now while it is changed',
    idle.save === 'disabled' && idle.run === 'enabled' && idle.saveRun === 'missing' && edited.save === 'enabled' && edited.saveRun === 'enabled' && edited.run === 'missing' && dirty.includes('Unsaved changes'),
    JSON.stringify({ idle, edited }),
  )
  await shot(win, 'jobs-prompt-edited')
  await click('Save')
  const saved = await until(text, (x) => has(x, 'Saved as Prompt 3.', 'How the engine reads Prompt 3', 'synthetic reading', 'No matches for Prompt 3 yet') || x.includes('Not saved'), 8000)
  const tabs = await js<string[]>(win, `[...document.querySelectorAll('nav[aria-label="Prompt versions"] a')].map((a) => a.innerText.replace(/\\s+/g, ' ').trim())`)
  check(
    'Jobs: Save runs prompt set, and the new version becomes active with its reading and an empty result',
    has(saved, 'Saved as Prompt 3.', 'How the engine reads Prompt 3', 'synthetic reading', 'No matches for Prompt 3 yet', 'No answer for Prompt 3 yet') && tabs[0]?.startsWith('Prompt 3 active') && tabs.length === 3 && (await promptValue()) === third,
    `${tabs.join(' | ')} :: ${saved.slice(0, 300)}`,
  )
  await shot(win, 'jobs-prompt-saved')
  // Saving the same text again changes nothing; the field follows the active prompt.
  check('Jobs: after saving, Save is disabled again', (await buttonState('Save')) === 'disabled')
  const fourth = `${third} Not big companies.`
  await typePrompt(fourth)
  await until(text, (x) => x.includes('Saving keeps them as Prompt 4.'), 2000)
  await click('Save and run')
  const running = await until(text, (x) => has(x, `Running ${NEW_RUN_ID}`, 'collecting board_api', 'Saved as Prompt 4.'), 8000)
  check(
    'Jobs: Save and run saves Prompt 4, then starts a run that streams its output, with Cancel run offered',
    has(running, `Running ${NEW_RUN_ID}`, 'collecting board_api', 'Saved as Prompt 4.', 'The run has started.') && (await buttonState('Cancel run')) === 'enabled',
    running.slice(0, 300),
  )
  await shot(win, 'jobs-save-and-run')
  await click('Cancel run')
  const cancelled = await until(text, (x) => x.includes('The manual run was cancelled.'), 6000)
  // A finished run's output folds away; its text is still there behind "Engine output".
  const folded = await js<string>(win, `[...document.querySelectorAll('[data-scroll] details')].find((d) => d.querySelector('summary')?.textContent === 'Engine output')?.textContent ?? ''`)
  check(
    'Jobs: Cancel stops the run (exit 143), folds its output away, and Run now is offered again',
    cancelled.includes('The manual run was cancelled.') && folded.includes('run cancelled') && !cancelled.includes('collecting board_api') && (await buttonState('Run now')) === 'enabled',
  )
  // Switch versions with the tabs.
  await js(win, `[...document.querySelectorAll('nav[aria-label="Prompt versions"] a')].find((a) => a.innerText.startsWith('Prompt 1'))?.click()`)
  const v1 = await until(text, (x) => x.includes('Northwind Labs leads for this prompt'), 4000)
  const v1Groups = await companies()
  check(
    'Jobs: the version tabs switch to Prompt 1, with its own answer and matches, still grouped by company',
    (await js<string>(win, 'location.hash')) === '#/jobs/prompt/1' && v1.includes('Northwind Labs leads for this prompt') && v1Groups.join() === 'Northwind Labs:2,Contoso:1' && !v1.includes('Small teams stand out'),
    v1Groups.join(),
  )
  await js(win, `document.querySelector('[data-scroll] details summary')?.click()`)
  await click('Edit from this version')
  const reused = await until(text, (x) => x.includes('Saving keeps them as Prompt 5.'), 2000)
  check('Jobs: Edit from this version puts that text in the editor as unsaved changes', (await promptValue()) === P.first.text && reused.includes('Unsaved changes'))
  await shot(win, 'jobs-prompt-1')
  await typePrompt(fourth)
  await visit(win, '#/jobs')
  await until(text, (x) => x.includes('Runs use Prompt 4.'), 3000)

  // A database from before migration 002: the editor explains the update.
  const old = path.join(path.dirname(home), 'before-prompts')
  buildSyntheticHome(old, { prompts: false })
  process.env.JOBCRAWLER_HOME = old
  win.webContents.send('jobs:changed')
  const pre = await until(text, (x) => x.includes('This database is from before prompts'), 5000)
  check('Jobs: a database from before prompts shows the editor and how to update the engine', has(pre, 'Search prompt', 'python -m jobcrawler migrate') && !pre.includes('What the crawler found'))
  await shot(win, 'jobs-before-prompts')

  // No database yet.
  process.env.JOBCRAWLER_HOME = path.join(path.dirname(home), 'never-ran')
  win.webContents.send('jobs:changed')
  const none = await until(text, (x) => x.includes("Job Crawler hasn't run yet"), 5000)
  check('Jobs: a missing database says "Job Crawler hasn\'t run yet"', none.includes("Job Crawler hasn't run yet"))
  await shot(win, 'jobs-missing')
  // First run on a new Mac: no database and no Python where settings.json points. Run now must say so.
  writeFileSync(path.join(kit.userData, 'settings.json'), JSON.stringify({ jobs: { repoPath: path.join(path.dirname(home), 'no-checkout') } }))
  await click('Run now')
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
  await visit(win, '#/jobs/activity')
  await until(text, (x) => x.includes(older[150].id), 5000)
  const chosen = older[150].id
  // The fixture's three runs are newer than all 200, so the run is row 3 + 150.
  await js(
    win,
    `(() => { const row = document.querySelectorAll('[data-scroll] tr[aria-selected]')[153]
      const box = row?.closest('[data-slot=data-table]'); if (box) box.scrollTop = row.offsetTop - 40; row?.click() })()`,
  )
  await until(text, (x) => x.includes(`synthetic error for ${chosen}`), 4000)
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
  await shot(win, 'jobs-activity-200')
  // A deep link to a run lower in the list scrolls the list to it.
  await visit(win, `#/jobs/activity/${enc(older[180].id)}`)
  await until(text, (x) => x.includes(`synthetic error for ${older[180].id}`), 4000)
  const deep = await js<boolean>(
    win,
    `(() => { const box = document.querySelector('[data-scroll] [data-slot=data-table]'); const sel = box?.querySelector('tr[aria-selected=true]'); if (!sel) return false; const s = sel.getBoundingClientRect(), b = box.getBoundingClientRect(), h = box.querySelector('thead').getBoundingClientRect(); return s.top >= h.bottom - 1 && s.bottom <= b.bottom + 1 })()`,
  )
  check('Jobs: opening a run link scrolls the run list to the selected run', deep)

  // A run outside the snapshot (the snapshot holds the newest 200) is read directly.
  const oldest = older.at(-1)!.id
  await visit(win, `#/jobs/activity/${enc(oldest)}`)
  const outside = await until(text, (x) => x.includes(`synthetic error for ${oldest}`), 4000)
  const outsideSources = outside.slice(outside.indexOf('Sources in this run'), outside.indexOf('Needs setup'))
  check(
    'Jobs: a run link older than the newest 200 shows that run, not the latest',
    has(outside, 'Sources in this run', oldest, `synthetic error for ${oldest}`) && !outsideSources.includes('HTTP 503 from https://feeds.example.com/launches'),
    outside.slice(0, 200),
  )
  await visit(win, `#/jobs/activity/${enc('run_20990101T000000Z_zz99')}`)
  const gone = await until(text, (x) => x.includes('Run unavailable'), 4000)
  check(
    'Jobs: a run id that is not in the database shows "Run unavailable", not the latest run',
    gone.includes('Run unavailable') && !gone.includes('Sources in this run'),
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
      await visit(win, `#/jobs/activity/${enc(id)}`)
      await until(text, (x) => x.includes(`synthetic error for ${id}`), 4000)
      // A hidden window paints only when captured, so the shot also lets the
      // theme's colour transition finish before the audit reads the colours.
      await shot(win, `jobs-run-selected-${id === failedRun ? 'failed' : 'cancelled'}-${theme}`)
      await audit.run(win, `#/jobs/activity/${id}`)
    }
    audit.report()
  }
  await js(win, `localStorage.setItem('prep.theme', 'night'); document.documentElement.classList.add('dark')`)
  process.env.JOBCRAWLER_HOME = home
  win.webContents.send('jobs:changed')
  await visit(win, '#/jobs')
  await until(text, (x) => x.includes('Search prompt') && x.includes('Prompt 4'), 5000)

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
  // Discover at 1,050px: the company list stacks above the role, and nothing overflows sideways.
  await visit(win, `#/jobs/prompt/2/${enc(FIXTURE.opps.northwind)}`)
  await until(text, (x) => x.includes('Why it matches Prompt 2'), 4000)
  // The narrowest pane the app makes: a 1,050px window with the Assistant panel open.
  if (!(await assistantOpen())) await toggleAssistant()
  await sleep(400)
  const narrow = await js<{ overflow: number; listAbove: boolean; pane: number; wide: string[] }>(
    win,
    `(() => { const pane = document.querySelector('[data-scroll]'); const list = pane.querySelector('[data-slot=split-list]'); const d = pane.querySelector('article.panel'); const right = pane.getBoundingClientRect().right
      const wide = [...pane.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > right + 1 && e.getBoundingClientRect().width > 0).slice(-3).map((e) => e.tagName + '.' + String(e.className).slice(0, 80) + ' ' + Math.round(e.getBoundingClientRect().right - right) + 'px')
      return { overflow: pane.scrollWidth - pane.clientWidth, pane: pane.clientWidth, listAbove: !!list && !!d && list.getBoundingClientRect().bottom <= d.getBoundingClientRect().top + 1, wide } })()`,
  )
  check('Jobs: Discover at 1,050px with the Assistant open stacks companies above the open role without sideways scrolling', narrow.overflow <= 0 && narrow.listAbove, JSON.stringify(narrow))
  await shot(win, 'jobs-discover-1050')
  if (await assistantOpen()) await toggleAssistant()
  await sleep(300)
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

// ---------------------------------------------------------------------------
// The phone: Jobs over the web server and at 390px.

export interface JobsPhoneKit {
  /** A 390px window on the web server, with the owner's Tailscale login on every request. */
  phone: BrowserWindow
  userData: string
  port: number
  login: string
  visit(win: BrowserWindow, route: string): Promise<{ text: string }>
  shot(win: BrowserWindow, name: string): Promise<void>
  check(name: string, ok: boolean, detail?: string): boolean
  js<T>(win: BrowserWindow, code: string): Promise<T>
}

interface WebReply {
  status: number
  json: { ok: boolean; result?: unknown; error?: string } | null
}

function webCall(port: number, login: string | null, channel: string, ...args: unknown[]): Promise<WebReply> {
  const body = JSON.stringify({ args })
  const headers: Record<string, string> = { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(body)) }
  if (login) headers['tailscale-user-login'] = login
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method: 'POST', path: `/api/call/${channel}`, headers }, (res) => {
      const chunks: Buffer[] = []
      res.on('data', (c: Buffer) => chunks.push(c))
      res.on('end', () => {
        let json: WebReply['json'] = null
        try {
          json = JSON.parse(Buffer.concat(chunks).toString() || 'null') as WebReply['json']
        } catch {
          json = { ok: false, error: 'not JSON' }
        }
        resolve({ status: res.statusCode ?? 0, json })
      })
    })
    req.on('error', reject)
    req.end(body)
  })
}

/** The phone's event stream, read from Node: everything heard so far. */
function listenEvents(port: number, login: string): { heard: () => string; close: () => void } {
  const chunks: string[] = []
  const req = http.request({ host: '127.0.0.1', port, path: '/api/events', headers: { 'tailscale-user-login': login } }, (res) => {
    res.setEncoding('utf8')
    res.on('data', (c: string) => chunks.push(c))
  })
  req.on('error', () => chunks.push('[stream closed]'))
  req.end()
  return { heard: () => chunks.join(''), close: () => req.destroy() }
}

export async function verifyJobsPhone(kit: JobsPhoneKit): Promise<void> {
  const { phone, port, login, visit, shot, check, js } = kit
  if (!home) {
    check('Jobs phone: synthetic JOBCRAWLER_HOME prepared', false, 'prepareJobsHome was not called')
    return
  }
  process.env.JOBCRAWLER_HOME = home
  installStandIn(kit.userData)
  const call = (channel: string, ...args: unknown[]) => webCall(port, login, channel, ...args)

  // -- the allowlist, over the web server --
  const snap = await call('jobs:snapshot')
  const s = (snap.json?.result ?? null) as { kind: string; snapshot?: { prompts: { version: number; active: boolean; text: string }[]; storage: { home: string; dbPath: string }; rawItems: { path: string }[]; applications: { folder: string | null }[] } } | null
  const shape = s?.kind === 'ok' && s.snapshot ? s.snapshot : null
  const reads = await Promise.all([call('jobs:opportunity', FIXTURE.opps.northwind), call('jobs:run-detail', FIXTURE.runs.latest), call('jobs:run-state')])
  check(
    'Jobs phone: the snapshot (with the prompt list), a role, a run and the run state are readable over the web',
    snap.status === 200 && !!shape && shape.prompts.length >= 2 && reads.every((r) => r.status === 200 && r.json?.ok === true) && (reads[0].json?.result as { company?: { name?: string } } | null)?.company?.name === 'Northwind Labs',
    [snap, ...reads].map((r) => r.status).join(','),
  )
  check(
    'Jobs phone: the web snapshot carries no file paths (data folder, raw files, application folders)',
    !!shape && shape.storage.home === '' && shape.storage.dbPath === '' && shape.rawItems.every((r) => r.path === '') && shape.applications.every((a) => a.folder === null) && !JSON.stringify(shape).includes(home),
  )
  const refused = await Promise.all([
    call('jobs:reveal', { kind: 'place', place: 'home' }),
    call('jobs:open', 'https://example.com/'),
    call('jobs:journey', FIXTURE.raw.northwind),
  ])
  const unknown = await call('jobs:nope')
  const anonymous = await webCall(port, null, 'jobs:snapshot')
  const stranger = await webCall(port, 'someone@else.com', 'jobs:prompt-save', 'x', false)
  check(
    'Jobs phone: Reveal, open-from-main and the Journey are refused with 403 "not available on the phone"; an unknown call is 404',
    refused.every((r) => r.status === 403 && r.json?.error === 'not available on the phone') && unknown.status === 404,
    `${refused.map((r) => `${r.status} ${r.json?.error}`).join(' | ')}; unknown ${unknown.status}`,
  )
  check('Jobs phone: every Jobs call still needs the owner login', anonymous.status === 403 && stranger.status === 403, `${anonymous.status}/${stranger.status}`)

  // -- live refresh and the run's progress, on the event stream --
  const stream = listenEvents(port, login)
  await until(async () => stream.heard(), (t) => t.includes('event: hello'), 4000)
  const db = new DatabaseSync(dbFile(home))
  try {
    db.prepare(`INSERT OR IGNORE INTO runs (id, "trigger", started_at, finished_at, status, summary_json, prompt_id) VALUES ('run_20260106T090000Z_ph01', 'schedule', '2026-01-06T09:00:00Z', '2026-01-06T09:01:00Z', 'ok', '{}', 2)`).run()
  } finally {
    db.close()
  }
  const changed = await until(async () => stream.heard(), (t) => t.includes('event: jobs\n'), 8000)
  check('Jobs phone: a database write reaches the phone as a "jobs" event', changed.includes('event: jobs\n'))
  const started = await call('jobs:run')
  const streaming = await until(async () => stream.heard(), (t) => t.includes('event: jobs-run') && t.includes(NEW_RUN_ID) && t.includes('collecting board_api'), 6000)
  const cancel = await call('jobs:cancel')
  const ended = await until(async () => stream.heard(), (t) => t.includes('"exitCode":143'), 6000)
  stream.close()
  check(
    'Jobs phone: Run now and Cancel work from the web, and the run streams its id, output and end over the event stream',
    started.status === 200 && cancel.status === 200 && streaming.includes(NEW_RUN_ID) && streaming.includes('collecting board_api') && ended.includes('"running":false'),
    `run ${started.status}, cancel ${cancel.status}`,
  )

  // -- the pages at 390px --
  // Earlier phone checks leave the to-do sheet open; the Jobs pages start from the plain page.
  await js(phone, `document.querySelector('#todos button[aria-label="Close"]')?.click()`)
  await sleep(150)
  const text = () => js<string>(phone, `document.querySelector('[data-scroll]')?.innerText ?? ''`)
  const sheetText = () => js<string>(phone, `document.querySelector('[data-slot=role-sheet]')?.innerText ?? ''`)
  const has = (t: string, ...parts: string[]) => parts.every((p) => t.includes(p))
  /** Sideways overflow on the page, its pane, or inside any scroller other than the version strip. */
  const sideways = () =>
    js<string[]>(
      phone,
      `(() => { const out = []; const de = document.documentElement; if (de.scrollWidth > de.clientWidth + 1) out.push('document +' + (de.scrollWidth - de.clientWidth))
        for (const el of document.querySelectorAll('#root *, [data-slot=role-sheet], [data-slot=role-sheet] *')) {
          if (el.closest('[data-slot=version-strip]')) continue
          const ox = getComputedStyle(el).overflowX
          const scrolls = el.scrollWidth > el.clientWidth + 1 && (ox === 'auto' || ox === 'scroll' || el.hasAttribute('data-scroll'))
          const pokes = el.getBoundingClientRect().right > innerWidth + 1 && el.getBoundingClientRect().width > 0 && !el.closest('[data-slot=version-strip]')
          if (scrolls || pokes) out.push(el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 50) + (scrolls ? ' scrolls +' + (el.scrollWidth - el.clientWidth) : ' right ' + Math.round(el.getBoundingClientRect().right)))
          if (out.length > 4) break
        }
        return out })()`,
    )
  const wide: string[] = []
  const P2 = FIXTURE.prompts.active.version

  await visit(phone, `#/jobs/prompt/${P2}`)
  const discover = await until(text, (t) => has(t, 'Search prompt', 'What the crawler found for Prompt 2', 'Tiny Forge'), 6000)
  const nav = await js<{ area: string[]; current: string; entries: string[] }>(
    phone,
    `(() => { const n = document.querySelector('nav[aria-label="Sidebar"]'); return { area: [...n.querySelectorAll('[aria-label=Area] a')].map((a) => a.textContent), current: n.querySelector('[aria-label=Area] a[aria-current=page]')?.textContent ?? '', entries: [...n.querySelectorAll('a.side-item')].map((a) => a.textContent.trim()).filter((t) => t !== 'mihirokte.info') } })()`,
  )
  check(
    'Jobs phone: the phone nav has the Prep / Jobs switch, and Jobs lists Discover, Activity and Applications',
    nav.area.join() === 'Prep,Jobs' && nav.current === 'Jobs' && nav.entries.join() === 'Discover,Activity,Applications',
    JSON.stringify(nav),
  )
  const layout = await js<{ order: number[]; strip: { oneLine: boolean; overflowX: string; tabH: number }; rows: string[]; rolesShown: number; saveH: number; rowH: number }>(
    phone,
    `(() => { const sc = document.querySelector('[data-scroll]'); const top = (sel) => { const e = sc.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().top + sc.scrollTop) : -1 }
      const strip = sc.querySelector('[data-slot=version-strip]'); const lis = [...strip.children]
      const save = [...sc.querySelectorAll('[data-slot=prompt-summary] button')].find((b) => b.textContent.trim() === 'Edit prompt')
      const row = sc.querySelector('[data-slot=company-rows] button[aria-expanded]')
      return { order: [top('[data-slot=prompt-summary]'), top('nav[aria-label="Prompt versions"]'), top('[data-answer]'), top('[data-slot=company-rows]')],
        strip: { oneLine: lis.every((l) => l.offsetTop === lis[0].offsetTop), overflowX: getComputedStyle(strip).overflowX, tabH: Math.min(...lis.map((l) => l.firstElementChild.getBoundingClientRect().height)) },
        rows: [...sc.querySelectorAll('[data-slot=company-rows] > li')].map((l) => l.dataset.company), rolesShown: sc.querySelectorAll('[data-slot=company-rows] a[data-role]').length,
        saveH: save ? Math.round(save.getBoundingClientRect().height) : 0, rowH: row ? Math.round(row.getBoundingClientRect().height) : 0 } })()`,
  )
  const ordered = layout.order.every((y, i) => y >= 0 && (i === 0 || y > layout.order[i - 1]))
  check(
    'Jobs phone: Discover reads top to bottom as prompt box, version tabs, the answer, then companies',
    ordered && discover.indexOf('Small teams stand out') < discover.indexOf('Tiny Forge', discover.indexOf('Small teams stand out') + 40),
    JSON.stringify(layout.order),
  )
  check('Jobs phone: the version tabs stay on one line in a strip that scrolls sideways by itself', layout.strip.oneLine && layout.strip.overflowX === 'auto', JSON.stringify(layout.strip))
  check(
    'Jobs phone: matches are one row per company, collapsed, best first',
    layout.rows.join() === 'Tiny Forge,Sam Sample,Northwind Labs,Contoso' && layout.rolesShown === 0,
    `${layout.rows.join()} · ${layout.rolesShown} roles shown`,
  )
  check('Jobs phone: Edit prompt, the version tabs and the company rows are at least 44px tall', layout.saveH >= 44 && layout.strip.tabH >= 44 && layout.rowH >= 44, JSON.stringify({ edit: layout.saveH, tab: layout.strip.tabH, row: layout.rowH }))
  // The results are reachable from the first screen: the unchanged prompt is
  // folded to its text, and View results sits beside the active-prompt status.
  await js(phone, `document.querySelector('[data-scroll]').scrollTo({ top: 0 })`)
  const first = await js<{ field: boolean; summary: boolean; stripTop: number; answerTop: number; screen: number; jump: { beside: boolean; h: number } | null }>(
    phone,
    `(() => { const sc = document.querySelector('[data-scroll]'); const y = (sel) => { const e = sc.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().top) : -1 }
      const jump = sc.querySelector('[data-slot=view-results]'); const status = sc.querySelector('#prompt-status')
      return { field: !!document.getElementById('jobs-prompt'), summary: !!sc.querySelector('[data-slot=prompt-summary]'), stripTop: y('nav[aria-label="Prompt versions"]'), answerTop: y('[data-answer]'), screen: innerHeight,
        jump: jump ? { beside: jump.parentElement === status?.parentElement, h: Math.round(jump.getBoundingClientRect().height) } : null } })()`,
  )
  check(
    'Jobs phone: with the prompt unchanged the editor is folded and the version tabs start on the first screen',
    !first.field && first.summary && first.stripTop > 0 && first.stripTop < first.screen,
    JSON.stringify(first),
  )
  check('Jobs phone: View results sits beside the active-prompt status, 44px tall', !!first.jump && first.jump.beside && first.jump.h >= 44, JSON.stringify(first.jump))
  await shot(phone, 'phone-jobs-discover')
  await js(phone, `document.querySelector('[data-slot=view-results]')?.click()`)
  await sleep(100)
  // The pane keeps room for the sticky top bar (its scroll-padding), so "the top" is just under that bar.
  const jumped = await js<{ top: number; pad: number; focused: boolean; answer: number; screen: number }>(
    phone,
    `(() => { const sc = document.querySelector('[data-scroll]'); const r = document.getElementById('jobs-results'); const base = sc.getBoundingClientRect().top
      return { top: r ? Math.round(r.getBoundingClientRect().top - base) : -1, pad: Math.round(parseFloat(getComputedStyle(sc).scrollPaddingTop) || 0), focused: document.activeElement === r,
        answer: Math.round((sc.querySelector('[data-answer]')?.getBoundingClientRect().top ?? -1) - base), screen: sc.clientHeight } })()`,
  )
  check(
    'Jobs phone: View results brings the version tabs and the answer to the top and moves focus there',
    Math.abs(jumped.top - jumped.pad) <= 4 && jumped.answer > jumped.top && jumped.answer < jumped.screen && jumped.focused,
    JSON.stringify(jumped),
  )
  await js(phone, `document.querySelector('[data-scroll]').scrollTo({ top: 0 })`)
  await js(phone, `[...document.querySelectorAll('[data-slot=prompt-summary] button')].find((b) => b.textContent.trim() === 'Edit prompt')?.click()`)
  const opened = await until(
    () => js<{ field: boolean; focused: boolean; saveH: number; done: boolean }>(
      phone,
      `(() => { const f = document.getElementById('jobs-prompt'); const b = [...document.querySelectorAll('[data-scroll] button')]; const save = b.find((x) => x.textContent.trim() === 'Done')
        return { field: !!f, focused: !!f && document.activeElement === f, saveH: save ? Math.round(save.getBoundingClientRect().height) : 0, done: !!save } })()`,
    ),
    (v) => v.field,
    3000,
  )
  check('Jobs phone: Edit prompt unfolds the editor with the cursor in the prompt, and Done folds it again', opened.field && opened.focused && opened.done && opened.saveH >= 44, JSON.stringify(opened))
  await js(phone, `[...document.querySelectorAll('[data-scroll] button')].find((b) => b.textContent.trim() === 'Done')?.click()`)
  await sleep(100)
  check('Jobs phone: Done folds the unchanged editor back to its summary', await js<boolean>(phone, `!document.getElementById('jobs-prompt') && !!document.querySelector('[data-slot=prompt-summary]')`))
  wide.push(...(await sideways()).map((w) => `discover: ${w}`))

  // Expand a company, open a role in the full-screen sheet, close it.
  await js(phone, `[...document.querySelectorAll('[data-slot=company-rows] > li')].find((l) => l.dataset.company === 'Northwind Labs')?.querySelector('button')?.click()`)
  await sleep(150)
  const expanded = await js<{ open: boolean; roles: string[] }>(
    phone,
    `(() => { const li = [...document.querySelectorAll('[data-slot=company-rows] > li')].find((l) => l.dataset.company === 'Northwind Labs'); return { open: li?.querySelector('button')?.getAttribute('aria-expanded') === 'true', roles: [...(li?.querySelectorAll('a[data-role]') ?? [])].map((a) => a.dataset.role) } })()`,
  )
  check('Jobs phone: a company row expands to its roles', expanded.open && expanded.roles.length === 2 && expanded.roles.includes(FIXTURE.opps.northwind), JSON.stringify(expanded))
  await js(phone, `document.querySelector('[data-scroll] a[data-role="${FIXTURE.opps.northwind}"]')?.scrollIntoView({ block: 'center' })`)
  await shot(phone, 'phone-jobs-company-open')
  const scrolledTo = await js<number>(phone, `document.querySelector('[data-scroll]').scrollTop`)
  await js(phone, `document.querySelector('[data-scroll] a[data-role="${FIXTURE.opps.northwind}"]')?.click()`)
  const sheet = await until(sheetText, (t) => has(t, 'Why it matches Prompt 2', 'Ways to apply', 'ada@northwind.example.com'), 6000)
  const sheetBox = await js<{ x: number; y: number; /** width and height minus the viewport's */ w: number; h: number; journey: boolean; buttons: number; anchors: number; blank: boolean; closeH: number; modal: string | null }>(
    phone,
    `(() => { const el = document.querySelector('[data-slot=role-sheet]'); const r = el.getBoundingClientRect(); const a = [...el.querySelectorAll('a[data-link]')]
      return { x: r.left, y: r.top, w: Math.round(r.width) - innerWidth, h: Math.round(r.height) - innerHeight, journey: [...el.querySelectorAll('a')].some((x) => x.textContent.trim() === 'Journey'), buttons: el.querySelectorAll('button[data-link]').length, anchors: a.length,
        blank: a.every((x) => x.target === '_blank' && x.rel.includes('noopener') && /^(https?:|mailto:)/.test(x.getAttribute('href'))), closeH: Math.round(el.querySelector('header button').getBoundingClientRect().height), modal: el.getAttribute('role') } })()`,
  )
  check(
    'Jobs phone: a role opens as a full-screen sheet with its reason and ways to apply',
    has(sheet, 'Why it matches Prompt 2', 'Ways to apply') && sheetBox.x === 0 && sheetBox.y === 0 && sheetBox.w === 0 && sheetBox.h === 0 && sheetBox.modal === 'dialog' && sheetBox.closeH >= 44,
    JSON.stringify(sheetBox),
  )
  check('Jobs phone: in the sheet, links are plain anchors that open in the browser after the link check, and there is no Journey', sheetBox.anchors > 2 && sheetBox.buttons === 0 && sheetBox.blank && !sheetBox.journey, JSON.stringify(sheetBox))
  await shot(phone, 'phone-jobs-role')
  wide.push(...(await sideways()).map((w) => `role sheet: ${w}`))
  await js(phone, `document.querySelector('[data-slot=role-sheet] header button')?.click()`)
  const back = await until(
    async () => `${await js<string>(phone, 'location.hash')} ${await js<boolean>(phone, `!!document.querySelector('[data-slot=role-sheet]')`)}`,
    (v) => v === `#/jobs/prompt/${P2} false`,
    4000,
  )
  await sleep(150)
  const after = await js<{ open: boolean; top: number }>(
    phone,
    `(() => { const li = [...document.querySelectorAll('[data-slot=company-rows] > li')].find((l) => l.dataset.company === 'Northwind Labs'); return { open: li?.querySelector('button')?.getAttribute('aria-expanded') === 'true', top: document.querySelector('[data-scroll]').scrollTop } })()`,
  )
  check(
    'Jobs phone: closing the sheet returns to the list where it was, the company still open',
    back === `#/jobs/prompt/${P2} false` && after.open && Math.abs(after.top - scrolledTo) <= 2,
    `${back}; ${JSON.stringify(after)} (was ${scrolledTo})`,
  )

  // Switch versions with the tabs.
  await js(phone, `[...document.querySelectorAll('nav[aria-label="Prompt versions"] a')].find((a) => a.innerText.startsWith('Prompt 1'))?.click()`)
  const v1 = await until(text, (t) => t.includes('Northwind Labs leads for this prompt'), 4000)
  const v1Rows = await js<string[]>(phone, `[...document.querySelectorAll('[data-slot=company-rows] > li')].map((l) => l.dataset.company)`)
  check(
    'Jobs phone: the version tabs switch to Prompt 1, its answer and its companies',
    (await js<string>(phone, 'location.hash')) === '#/jobs/prompt/1' && v1.includes('Northwind Labs leads for this prompt') && v1Rows.join() === 'Northwind Labs,Contoso',
    v1Rows.join(),
  )
  wide.push(...(await sideways()).map((w) => `prompt 1: ${w}`))

  // Activity and Applications.
  await visit(phone, `#/jobs/activity/${enc(FIXTURE.runs.latest)}`)
  const activity = await until(text, (t) => has(t, 'Sources in this run', 'launch_feed', 'Needs setup'), 5000)
  const act = await js<{ tables: number; runs: number; journey: boolean }>(
    phone,
    `(() => { const sc = document.querySelector('[data-scroll]'); return { tables: sc.querySelectorAll('table').length, runs: sc.querySelectorAll('[data-slot=run-list] li').length, journey: [...sc.querySelectorAll('a')].some((a) => a.textContent.trim() === 'Journey') } })()`,
  )
  check(
    'Jobs phone: Activity lists runs and sources as rows, with no tables and no Journey',
    has(activity, 'Sources in this run', 'HTTP 503 from https://feeds.example.com/launches') && act.tables === 0 && act.runs > 0 && !act.journey,
    JSON.stringify(act),
  )
  await shot(phone, 'phone-jobs-activity')
  wide.push(...(await sideways()).map((w) => `activity: ${w}`))
  await visit(phone, '#/jobs/applications')
  const apps = await until(text, (t) => has(t, 'Northwind Labs', 'Contoso', 'Tiny Forge'), 5000)
  const appsUi = await js<{ folder: boolean; reveal: boolean; postings: boolean }>(
    phone,
    `(() => { const sc = document.querySelector('[data-scroll]'); const b = [...sc.querySelectorAll('button, a')]; const post = b.filter((x) => x.textContent.trim() === 'Open posting')
      return { folder: b.some((x) => x.textContent.trim() === 'Show folder'), reveal: b.some((x) => x.textContent.includes('Reveal in Finder')), postings: post.length > 0 && post.every((x) => x.tagName === 'A' && x.target === '_blank') } })()`,
  )
  check('Jobs phone: Applications has no Show folder or paths, and Open posting is a plain link', !appsUi.folder && !appsUi.reveal && appsUi.postings && !apps.includes('/resumes/'), JSON.stringify(appsUi))
  await shot(phone, 'phone-jobs-applications')
  wide.push(...(await sideways()).map((w) => `applications: ${w}`))
  await visit(phone, '#/jobs/journey')
  const journey = await until(text, (t) => t.includes('Journey is on the Mac'), 4000)
  await visit(phone, '#/jobs/storage')
  const storage = await until(text, (t) => t.includes('Storage is on the Mac'), 4000)
  check('Jobs phone: Journey and Storage say they are on the Mac', journey.includes('Journey is on the Mac') && storage.includes('Storage is on the Mac') && !storage.includes(home))
  check('Jobs phone: no Jobs page scrolls sideways at 390px (only the version strip may)', wide.length === 0, wide.slice(0, 5).join(' | '))

  // Save and Save and run from the phone.
  const prompts = async () => ((await call('jobs:snapshot')).json?.result as { snapshot: { prompts: { version: number; active: boolean; text: string }[] } }).snapshot.prompts
  const before = await prompts()
  const active = before.find((p) => p.active)!
  const buttonState = (label: string) =>
    js<'missing' | 'enabled' | 'disabled'>(
      phone,
      `(() => { const b = [...document.querySelectorAll('[data-scroll] button')].find((x) => x.textContent.trim() === ${JSON.stringify(label)}); return b ? (b.disabled ? 'disabled' : 'enabled') : 'missing' })()`,
    )
  await visit(phone, '#/jobs')
  await until(text, (t) => t.includes(`Runs use Prompt ${active.version}.`), 5000)
  // Unchanged, the prompt is folded: Edit prompt opens the field, which then offers Done instead of Save.
  const unchanged = { save: await buttonState('Save'), edit: await buttonState('Edit prompt') }
  await js(phone, `[...document.querySelectorAll('[data-scroll] button')].find((b) => b.textContent.trim() === 'Edit prompt')?.click()`)
  await until(() => js<boolean>(phone, `!!document.getElementById('jobs-prompt')`), (v) => v, 3000)
  const phoneText = `${active.text} Phone`
  await js(
    phone,
    `(() => { const t = document.getElementById('jobs-prompt'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(t, ${JSON.stringify(phoneText)}); t.dispatchEvent(new Event('input', { bubbles: true })) })()`,
  )
  await until(text, (t) => t.includes(`Saving keeps them as Prompt ${active.version + 1}.`), 3000)
  const edited = { save: await buttonState('Save'), saveRun: await buttonState('Save and run') }
  check(
    'Jobs phone: the unchanged prompt offers Edit prompt and no Save; once the text changes, Save and Save and run are enabled',
    unchanged.save === 'missing' && unchanged.edit === 'enabled' && edited.save === 'enabled' && edited.saveRun === 'enabled',
    JSON.stringify({ unchanged, ...edited }),
  )
  await shot(phone, 'phone-jobs-prompt-edited')
  await js(phone, `[...document.querySelectorAll('[data-scroll] button')].find((b) => b.textContent.trim() === 'Save and run')?.click()`)
  const running = await until(text, (t) => has(t, `Saved as Prompt ${active.version + 1}.`, `Running ${NEW_RUN_ID}`, 'collecting board_api'), 10000)
  const afterSave = await prompts()
  check(
    'Jobs phone: Save and run from the phone saves a new version, makes it active, and streams the run on the phone',
    has(running, `Saved as Prompt ${active.version + 1}.`, `Running ${NEW_RUN_ID}`, 'collecting board_api') && afterSave.find((p) => p.active)?.version === active.version + 1 && afterSave.find((p) => p.active)?.text === phoneText,
    running.slice(0, 240),
  )
  await shot(phone, 'phone-jobs-save-and-run')
  wide.length = 0
  wide.push(...(await sideways()))
  await js(phone, `[...document.querySelectorAll('[data-scroll] button')].find((b) => b.textContent.trim() === 'Cancel run')?.click()`)
  const cancelled = await until(text, (t) => t.includes('The manual run was cancelled.'), 6000)
  check('Jobs phone: Cancel run from the phone stops the run, and the running page does not scroll sideways', cancelled.includes('The manual run was cancelled.') && wide.length === 0, wide.join(' | '))
}
