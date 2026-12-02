import { type Stats, unwatchFile, watchFile } from 'node:fs'
import { dbFile } from './paths'

// The engine writes the database in WAL mode, so a write shows up as a change
// to jobcrawler.db-wal (it grows, or is reset at a checkpoint) or to
// jobcrawler.db itself. Watch both files' mtime and size in the main process
// and announce a change, so the screens refresh without the page polling.
// watchFile is stat-based, so it also works while the files do not exist yet.

const INTERVAL_MS = 1500
const SETTLE_MS = 300

export function watchDatabase(home: string, onChange: () => void): () => void {
  const db = dbFile(home)
  const files = [db, `${db}-wal`]
  let timer: NodeJS.Timeout | null = null
  const listener = (cur: Stats, prev: Stats) => {
    if (cur.mtimeMs === prev.mtimeMs && cur.size === prev.size) return
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      onChange()
    }, SETTLE_MS)
  }
  for (const f of files) watchFile(f, { interval: INTERVAL_MS, persistent: false }, listener)
  return () => {
    if (timer) clearTimeout(timer)
    for (const f of files) unwatchFile(f, listener)
  }
}
