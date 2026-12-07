// Pure merge rules for learner progress, shared by the renderer (imports and
// cross-device sync) and the main process (every write, from the Mac window and
// the phone alike). Nothing is dropped: a record is replaced only by a newer
// one. The one exception is a reset, which drops everything not newer than it.

interface Stamped {
  updatedAt: string
}

export interface ProgressShape {
  lessons: Record<string, Stamped>
  problems: Record<string, Stamped & { seconds?: number; solvedAt?: string }>
  recall: Record<string, { seen: number; updatedAt?: string }>
  /** ISO time progress was last reset. Records not newer than this are gone for good. */
  resetAt?: string
}

const ms = (at: string | undefined) => Date.parse(at ?? '') || 0
const newer = (a: string, b: string) => ms(a) > ms(b)
const later = (a?: string, b?: string) => (ms(a) >= ms(b) ? a : b)

const since = <V extends { updatedAt?: string }>(records: Record<string, V>, resetAt: string | undefined): Record<string, V> =>
  resetAt ? Object.fromEntries(Object.entries(records).filter(([, r]) => ms(r.updatedAt) > ms(resetAt))) : { ...records }

/** Merge incoming progress into current: a record is replaced only by a newer one
 *  (by updatedAt), a card only by one reviewed more often. Records only in
 *  incoming are added. Time spent keeps the larger value whichever record is
 *  newer, and the first solve date is kept. After a reset, records
 *  from either side that are not newer than the reset are dropped, so a stale
 *  copy can never bring them back. */
export function mergeProgress<T extends ProgressShape>(current: T, incoming: T): T {
  const resetAt = later(current.resetAt, incoming.resetAt)
  const lessons = since(current.lessons, resetAt)
  for (const [id, l] of Object.entries(since(incoming.lessons, resetAt))) if (!lessons[id] || newer(l.updatedAt, lessons[id].updatedAt)) lessons[id] = l
  const problems = since(current.problems, resetAt)
  for (const [id, p] of Object.entries(since(incoming.problems, resetAt))) {
    const cur = problems[id]
    if (!cur) {
      problems[id] = p
      continue
    }
    // Status, code and notes come from the newer record. Time spent and the
    // first solve date are merged on their own, so the result is the same
    // whichever record arrives first.
    const [newest, oldest] = newer(p.updatedAt, cur.updatedAt) ? [p, cur] : [cur, p]
    const seconds = Math.max(p.seconds ?? 0, cur.seconds ?? 0)
    const solvedAt = oldest.solvedAt ?? newest.solvedAt
    const next = { ...newest }
    delete next.seconds
    delete next.solvedAt
    problems[id] = { ...next, ...(seconds ? { seconds } : {}), ...(solvedAt ? { solvedAt } : {}) }
  }
  const recall = since(current.recall ?? {}, resetAt)
  for (const [id, c] of Object.entries(since(incoming.recall ?? {}, resetAt))) if (!recall[id] || c.seen > recall[id].seen) recall[id] = c
  return { ...current, lessons, problems, recall, ...(resetAt ? { resetAt } : {}) }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** The key redux-persist stores the progress under, and the shape it writes:
 *  a JSON object whose every field is itself a JSON string. */
export const PROGRESS_KEY = 'persist:prep-v2'

/** The reset time in a persisted blob: redux-persist writes every field as JSON,
 *  so a string arrives quoted. Anything that is not a date is ignored. */
function resetOf(v: unknown): string | undefined {
  let at: unknown = v
  if (typeof v === 'string' && v.startsWith('"')) {
    try {
      at = JSON.parse(v)
    } catch {
      return undefined
    }
  }
  return typeof at === 'string' && !Number.isNaN(Date.parse(at)) ? at : undefined
}

export function parsePersisted(raw: string | null): ProgressShape | null {
  if (!raw) return null
  try {
    const outer: unknown = JSON.parse(raw)
    if (!isObj(outer)) return null
    const field = (name: string): Record<string, never> => {
      const v = outer[name]
      if (v === undefined) return {}
      const inner: unknown = typeof v === 'string' ? JSON.parse(v) : v
      if (!isObj(inner)) throw new Error(`${name} is not an object`)
      return inner as Record<string, never>
    }
    const resetAt = resetOf(outer.resetAt)
    return { lessons: field('lessons'), problems: field('problems'), recall: field('recall'), ...(resetAt ? { resetAt } : {}) }
  } catch {
    return null
  }
}

const PERSIST_MARKER = '{"version":1,"rehydrated":true}'

function serializePersisted(p: ProgressShape, persist: unknown = PERSIST_MARKER): string {
  return JSON.stringify({
    lessons: JSON.stringify(p.lessons),
    problems: JSON.stringify(p.problems),
    recall: JSON.stringify(p.recall),
    ...(p.resetAt ? { resetAt: JSON.stringify(p.resetAt) } : {}),
    _persist: persist,
  })
}

/** The stored blob right after a reset: nothing, and the time of the reset. */
export function resetPersisted(resetAt: string): string {
  return serializePersisted({ lessons: {}, problems: {}, recall: {}, resetAt })
}

/** Merge a write from any device into the stored blob, record by record, newer
 *  wins. Only the stored side's reset time counts: a device can never move the
 *  reset itself, only progress:reset can. Anything unreadable on the incoming
 *  side leaves the stored blob unchanged, so a bad write can never wipe good
 *  progress. */
export function mergePersisted(currentRaw: string | null, incomingRaw: string): string {
  const current = parsePersisted(currentRaw)
  const incoming = parsePersisted(incomingRaw)
  if (!incoming) return currentRaw ?? incomingRaw
  const merged = mergeProgress(current ?? { lessons: {}, problems: {}, recall: {} }, { ...incoming, resetAt: undefined })
  let persist: unknown = PERSIST_MARKER
  try {
    const outer: unknown = JSON.parse(incomingRaw)
    if (isObj(outer) && outer._persist !== undefined) persist = outer._persist
  } catch {
    // keep the default envelope marker
  }
  return serializePersisted(merged, persist)
}
