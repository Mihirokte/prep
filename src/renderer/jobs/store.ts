import { useEffect, useState, useSyncExternalStore } from 'react'
import type { RunState, SnapshotResult } from '../../shared/jobs'
import { jobsBridge } from './api'

// The Jobs data in the page: one shared snapshot, re-read whenever the main
// process says the database changed (it watches the files; the page never
// polls), and the Run now state as main streams it.

interface SnapshotState {
  result: SnapshotResult | null
  /** Bumped on every load, so detail views re-read with it. */
  version: number
}

const listeners = new Set<() => void>()
let snap: SnapshotState = { result: null, version: 0 }
let run: RunState | null = null
let started = false
let loading = false
let reloadAfter = false

const emit = () => listeners.forEach((l) => l())

async function load() {
  const api = jobsBridge()
  if (!api) return
  if (loading) {
    reloadAfter = true
    return
  }
  loading = true
  let result: SnapshotResult
  try {
    result = await api.snapshot()
  } catch (e) {
    result = { kind: 'error', message: e instanceof Error ? e.message : String(e) }
  }
  loading = false
  snap = { result, version: snap.version + 1 }
  emit()
  if (reloadAfter) {
    reloadAfter = false
    void load()
  }
}

function start() {
  const api = jobsBridge()
  if (started || !api) return
  started = true
  api.onChanged(() => void load())
  api.onRun((s) => {
    const finished = run?.running && !s.running
    run = s
    emit()
    if (finished) void load()
  })
  void api.runState().then((s) => {
    run = s
    emit()
  })
  void load()
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  start()
  return () => {
    listeners.delete(l)
  }
}

export const useJobsSnapshot = (): SnapshotState => useSyncExternalStore(subscribe, () => snap)

export const useRunState = (): RunState | null => useSyncExternalStore(subscribe, () => run)

/** Re-read the snapshot now (after Run now starts, for instance). */
export const reloadJobs = () => void load()

/** One per-selection query (an opportunity's detail, a raw item's journey),
 *  re-run when the key changes or the database does. `fetcher` must be stable. */
export function useJobsDetail<T>(key: string | null, fetcher: (key: string) => Promise<T>): { data: T | null; error: string | null; loading: boolean } {
  const { version } = useJobsSnapshot()
  const [state, setState] = useState<{ key: string | null; data: T | null; error: string | null }>({ key: null, data: null, error: null })
  useEffect(() => {
    if (key === null) return
    let live = true
    fetcher(key).then(
      (data) => live && setState({ key, data, error: null }),
      (e: unknown) => live && setState({ key, data: null, error: e instanceof Error ? e.message : String(e) }),
    )
    return () => {
      live = false
    }
  }, [key, version, fetcher])
  if (state.key !== key) return { data: null, error: null, loading: key !== null }
  return { data: state.data, error: state.error, loading: false }
}
