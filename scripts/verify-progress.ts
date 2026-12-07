// Progress import and seed migration checks. Run with `npm run verify:progress`.
// 1. Progress files: valid files parse, bad files fail with a clear error,
//    invalid records are skipped and reported, and merge never drops learner state.
// 2. Cross-device writes: the Mac window and the phone both merge, so a stale
//    Mac state written before it syncs cannot undo a phone's read lesson, and
//    Reset empties progress from both devices for good.
// 3. Seed migration: a store at every committed older seed revision, with
//    learner edits, deletions and created records, migrates to the current seed
//    without losing that work, and the result is valid.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { ProgressStore } from '../src/main/progress'
import { PROGRESS_KEY, mergePersisted, parsePersisted } from '../src/shared/progressMerge'
import reducer, { importAll, rateRecall, resetAll, syncFrom } from '../src/renderer/store/progressSlice'
import type { Content } from '../src/shared/types'
import { validateContent } from '../src/shared/validate'
import { entityHashes, mergeSeed } from '../src/shared/seedMerge'
import { mergeProgress, parseProgress } from '../src/renderer/progressFile'
import type { ProgressState } from '../src/renderer/store/progressSlice'

const results: [string, boolean][] = []
const check = (name: string, ok: boolean) => results.push([name, ok])

// ---- 1. progress files ----
const good: ProgressState = {
  lessons: { 'l-1': { status: 'read', updatedAt: '2026-11-01T00:00:00Z', notes: 'mine' } },
  problems: { 'p-1': { status: 'solved', updatedAt: '2026-11-01T00:00:00Z', code: 'x = 1', seconds: 60, solvedAt: '2026-11-01T00:00:00Z' } },
  recall: { 'c-1': { box: 2, due: '2026-11-05T00:00:00Z', seen: 3 } },
}
const g = parseProgress(JSON.stringify(good))
check('an Export file parses with every record', g.ok && g.report.lessons === 1 && g.report.problems === 1 && g.report.cards === 1 && g.report.skipped.length === 0)

const persisted = { 'persist:prep-v2': JSON.stringify({ lessons: JSON.stringify(good.lessons), problems: JSON.stringify(good.problems), recall: JSON.stringify(good.recall), _persist: '{}' }) }
const pp = parseProgress(JSON.stringify(persisted))
check('the app progress.json format parses', pp.ok && pp.report.problems === 1 && pp.report.cards === 1)

const legacy = parseProgress(JSON.stringify({ lessons: good.lessons, problems: good.problems }))
check('an old file without recall parses', legacy.ok && legacy.report.cards === 0)

const notJson = parseProgress('{ not json')
check('invalid JSON fails with a clear error', !notJson.ok && notJson.error.includes('not valid JSON'))
const wrongShape = parseProgress(JSON.stringify({ hello: 1 }))
check('a non-progress file fails with a clear error', !wrongShape.ok && wrongShape.error.includes('not a Prep progress file'))
const damaged = parseProgress(JSON.stringify({ 'persist:prep-v2': '{broken' }))
check('a damaged app data file fails with a clear error', !damaged.ok && damaged.error.includes('damaged'))

const mixed = parseProgress(
  JSON.stringify({
    lessons: { ok: { status: 'read', updatedAt: '' }, bad: { status: 'done' } },
    problems: { ok: { status: 'attempted', updatedAt: '' }, bad: { status: 'solved', seconds: -4 } },
    recall: { ok: { box: 1, due: '2026-11-01T00:00:00Z', seen: 1 }, bad: { box: 9, due: 'x', seen: 1 } },
  }),
)
check('invalid records are skipped and reported', mixed.ok && mixed.report.lessons === 1 && mixed.report.problems === 1 && mixed.report.cards === 1 && mixed.report.skipped.length === 3)

const current: ProgressState = {
  lessons: { 'l-1': { status: 'read', updatedAt: '2026-11-03T00:00:00Z' }, 'l-2': { status: 'read', updatedAt: '2026-11-02T00:00:00Z' } },
  problems: { 'p-1': { status: 'revisit', updatedAt: '2026-10-01T00:00:00Z', seconds: 300, solvedAt: '2026-09-01T00:00:00Z' } },
  recall: { 'c-1': { box: 4, due: '2026-12-01T00:00:00Z', seen: 6 } },
}
const merged = mergeProgress(current, good)
check('merge keeps records only in current progress', merged.lessons['l-2']?.status === 'read')
check('merge keeps the newer lesson record', merged.lessons['l-1'].updatedAt === '2026-11-03T00:00:00Z')
check('merge takes a newer problem record', merged.problems['p-1'].status === 'solved' && merged.problems['p-1'].code === 'x = 1')
check('merge keeps the larger time and the first solve date', merged.problems['p-1'].seconds === 300 && merged.problems['p-1'].solvedAt === '2026-09-01T00:00:00Z')
check('merge keeps the more-reviewed card', merged.recall['c-1'].seen === 6)
check('merge into empty progress equals the file', JSON.stringify(mergeProgress({ lessons: {}, problems: {}, recall: {} }, good)) === JSON.stringify(good))

// The reviewer's case: a newer solved record with 60 seconds and an older
// attempted record with 300 seconds. Either arrival order gives the newer
// status and notes with the larger time.
const newerSolved: ProgressState = {
  lessons: {},
  problems: { 'p-t': { status: 'solved', updatedAt: '2026-11-10T00:00:00Z', notes: 'newer', seconds: 60, solvedAt: '2026-11-10T00:00:00Z' } },
  recall: {},
}
const olderAttempted: ProgressState = {
  lessons: {},
  problems: { 'p-t': { status: 'attempted', updatedAt: '2026-11-01T00:00:00Z', notes: 'older', seconds: 300 } },
  recall: {},
}
const timeOk = (s: ProgressState) => {
  const p = s.problems['p-t']
  return p.status === 'solved' && p.notes === 'newer' && p.seconds === 300 && p.solvedAt === '2026-11-10T00:00:00Z'
}
check('merge time: an older record arriving after a newer one keeps the larger time', timeOk(mergeProgress(newerSolved, olderAttempted)))
check('merge time: a newer record arriving after an older one keeps the larger time', timeOk(mergeProgress(olderAttempted, newerSolved)))
check(
  'merge time: both arrival orders give the same record',
  JSON.stringify(mergeProgress(newerSolved, olderAttempted).problems) === JSON.stringify(mergeProgress(olderAttempted, newerSolved).problems),
)
const cutoff = '2026-11-05T00:00:00Z'
check(
  'merge time: a record from before the reset never adds its time',
  mergeProgress({ ...newerSolved, resetAt: cutoff }, olderAttempted).problems['p-t'].seconds === 60 &&
    mergeProgress(olderAttempted, { ...newerSolved, resetAt: cutoff }).problems['p-t'].seconds === 60,
)

// ---- 2. cross-device writes through the main-process store ----
const lessonsIn = (raw: string | null) => (parsePersisted(raw)?.lessons ?? {}) as ProgressState['lessons']
// The same blob redux-persist writes from either device.
const blob = (p: Partial<ProgressState> & { resetAt?: string }) =>
  JSON.stringify({
    lessons: JSON.stringify(p.lessons ?? {}),
    problems: JSON.stringify(p.problems ?? {}),
    recall: JSON.stringify(p.recall ?? {}),
    ...(p.resetAt ? { resetAt: JSON.stringify(p.resetAt) } : {}),
    _persist: '{"version":1,"rehydrated":true}',
  })
const ago = (s: number) => new Date(Date.now() - s * 1000).toISOString()
const dir = mkdtempSync(path.join(tmpdir(), 'prep-progress-'))
try {
  const file = path.join(dir, 'progress.json')
  const disk = new ProgressStore(file)
  await disk.init()

  // The race: the phone reads a lesson; the Mac window, still holding its older
  // state, writes before useSync has merged the phone's change in.
  await disk.set(PROGRESS_KEY, blob({ lessons: { 'l-mac': { status: 'read', updatedAt: ago(300) } } })) // Mac, earlier
  await disk.set(PROGRESS_KEY, blob({ lessons: { 'l-mac': { status: 'read', updatedAt: ago(300) }, 'l-phone': { status: 'read', updatedAt: ago(60) } } })) // phone
  await disk.set(PROGRESS_KEY, blob({ lessons: { 'l-mac': { status: 'read', updatedAt: ago(300) }, 'l-new': { status: 'read', updatedAt: ago(30) } } })) // stale Mac
  const raced = lessonsIn(disk.get(PROGRESS_KEY))
  check('race: a stale Mac write before syncing keeps the lesson the phone read', raced['l-phone']?.status === 'read')
  check('race: the stale Mac write still adds its own newer lesson', raced['l-new']?.status === 'read' && raced['l-mac']?.status === 'read')
  await disk.set(PROGRESS_KEY, blob({ lessons: { 'l-phone': { status: 'unread', updatedAt: ago(600) } } }))
  check('race: an older Mac record never replaces the newer phone record', lessonsIn(disk.get(PROGRESS_KEY))['l-phone']?.status === 'read')
  await disk.set(PROGRESS_KEY, 'not json at all')
  check('race: a corrupt write from the Mac changes nothing', Object.keys(lessonsIn(disk.get(PROGRESS_KEY))).length === 3)
  const reread = new ProgressStore(file)
  await reread.init()
  check('race: the merged progress is what is saved on disk', lessonsIn(reread.get(PROGRESS_KEY))['l-phone']?.status === 'read')

  // Reset: empties what both devices wrote, then a stale copy adds only what is newer.
  const phoneBefore: ProgressState = {
    lessons: { 'l-phone': { status: 'read', updatedAt: ago(60) } },
    problems: { 'p-phone': { status: 'solved', updatedAt: ago(60), solvedAt: ago(60) } },
    recall: { 'c-old': { box: 2, due: ago(0), seen: 3 } },
  }
  await disk.set(PROGRESS_KEY, blob(phoneBefore))
  const resetAt = await disk.reset()
  const emptied = parsePersisted(disk.get(PROGRESS_KEY))
  check(
    'reset: empties progress written by both the Mac and the phone',
    !!emptied && Object.keys(emptied.lessons).length + Object.keys(emptied.problems).length + Object.keys(emptied.recall).length === 0 && emptied.resetAt === resetAt,
  )
  const after = new Date(Date.parse(resetAt) + 5).toISOString()
  // The phone, still holding its pre-reset state, writes it back with one new read lesson.
  await disk.set(PROGRESS_KEY, blob({ ...phoneBefore, lessons: { ...phoneBefore.lessons, 'l-later': { status: 'read', updatedAt: after } } }))
  // The Mac window, holding the state from before the reset, writes too.
  await disk.set(PROGRESS_KEY, blob({ lessons: { 'l-mac': { status: 'read', updatedAt: ago(300) } } }))
  const later = parsePersisted(disk.get(PROGRESS_KEY))
  check(
    'reset: a later stale phone write adds only what is newer than the reset',
    !!later && Object.keys(later.lessons).join() === 'l-later' && Object.keys(later.problems).length === 0 && Object.keys(later.recall).length === 0,
  )
  await disk.set(PROGRESS_KEY, blob({ lessons: {}, resetAt: new Date(Date.now() + 86400000).toISOString() }))
  check('reset: a device cannot move the reset time by writing one', parsePersisted(disk.get(PROGRESS_KEY))?.resetAt === resetAt && 'l-later' in lessonsIn(disk.get(PROGRESS_KEY)))
  const afterRestart = new ProgressStore(file)
  await afterRestart.init()
  await afterRestart.set(PROGRESS_KEY, blob(phoneBefore))
  check('reset: the reset time survives a restart', Object.keys(lessonsIn(afterRestart.get(PROGRESS_KEY))).join() === 'l-later')

  // The renderer side of a reset: the Mac window empties itself, a stale phone
  // empties when it syncs, and a file import after a reset is still a restore.
  const stored = parsePersisted(disk.get(PROGRESS_KEY)) as ProgressState
  const macState = reducer(reducer(phoneBefore, resetAll(resetAt)), syncFrom(stored))
  check('reset: the Mac window is empty after Reset, apart from what came after it', Object.keys(macState.lessons).join() === 'l-later' && macState.resetAt === resetAt)
  const phoneState = reducer({ ...phoneBefore, lessons: { ...phoneBefore.lessons, 'l-mine': { status: 'read', updatedAt: ago(90) } } }, syncFrom(stored))
  check(
    'reset: a phone that syncs after the reset drops its old progress and keeps newer progress',
    Object.keys(phoneState.lessons).join() === 'l-later' && Object.keys(phoneState.problems).length === 0 && Object.keys(phoneState.recall).length === 0,
  )
  const rated = reducer(macState, rateRecall({ id: 'c-new', good: true }))
  check('reset: a card reviewed after the reset is kept', 'c-new' in reducer(rated, syncFrom(stored)).recall)
  const restored = reducer(macState, importAll(good))
  check('reset: importing an older Export file after a reset restores it', restored.lessons['l-1']?.status === 'read' && restored.problems['p-1']?.status === 'solved' && 'c-1' in restored.recall)
  check('reset: the restored records survive the next merged write', Object.keys(parsePersisted(mergePersisted(disk.get(PROGRESS_KEY), blob(restored)))?.lessons ?? {}).sort().join() === 'l-1,l-later')
} finally {
  rmSync(dir, { recursive: true, force: true })
}

// ---- 3. seed migration from every committed older revision ----
const root = process.cwd()
const seed = JSON.parse(readFileSync(path.join(root, 'seed', 'content.json'), 'utf8')) as Content
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
const commits = git('log', '--format=%h', '--', 'seed/content.json').trim().split('\n').filter(Boolean)
const lessonsOf = (c: Content) => c.courses.flatMap((co) => co.chapters.flatMap((ch) => ch.lessons))

for (const sha of commits) {
  const old = JSON.parse(git('show', `${sha}:seed/content.json`)) as Content
  const base = entityHashes(old)
  const store = structuredClone(old)
  // Learner work on the old revision: an edited lesson, a deleted drill, a created company.
  const edited = lessonsOf(store).find((l) => lessonsOf(seed).some((s) => s.id === l.id))
  if (edited) edited.body += '\nlearner note'
  const dropped = store.areas.find((a) => a.drills.length)?.drills.shift()
  if (dropped) {
    delete store.packs[dropped.id]
    for (const pat of store.patterns) pat.problemIds = pat.problemIds.filter((id) => id !== dropped.id)
    for (const co of store.courses) for (const ch of co.chapters) ch.problemIds = (ch.problemIds ?? []).filter((id) => id !== dropped.id)
  }
  if (store.companies[0]) {
    const mine = structuredClone(store.companies[0])
    mine.key = 'learner-co'
    mine.name = 'Learner Co'
    for (const grp of mine.questions) {
      grp.id = `learner-${grp.id}`
      for (const q of grp.questions) q.id = `learner-${q.id}`
    }
    store.companies.push(mine)
  }
  const out = mergeSeed(store, seed, base)
  const issues = validateContent(out)
  const outLessons = lessonsOf(out)
  const tag = `migrate from ${sha}`
  check(`${tag}: edited lesson keeps the learner version`, !edited || outLessons.find((l) => l.id === edited.id)?.body.endsWith('learner note') === true)
  check(`${tag}: deleted drill stays deleted`, !dropped || !out.areas.some((a) => a.drills.some((d) => d.id === dropped.id)))
  check(`${tag}: created company is kept`, out.companies.some((c) => c.key === 'learner-co'))
  check(`${tag}: every current lesson is present`, lessonsOf(seed).every((l) => outLessons.some((o) => o.id === l.id)))
  check(`${tag}: merged store is valid`, issues.length === 0)
  if (issues.length) console.log(`    - ${issues.slice(0, 5).join('\n    - ')}`)
}

for (const [name, ok] of results) console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}`)
const failed = results.filter(([, ok]) => !ok).length
console.log(`${results.length - failed}/${results.length} passed`)
process.exit(failed ? 1 : 0)
