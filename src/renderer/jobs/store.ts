import { useEffect, useState, useSyncExternalStore } from 'react'
import { activePrompt, type PromptSaveResult, type RunState, type SnapshotResult } from '../../shared/jobs'
import { jobsBridge, onPhone } from './api'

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
  settleDraft(result)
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
  const readRun = () =>
    void api.runState().then(
      (s) => {
        run = s
        emit()
      },
      (e: unknown) => console.warn('could not read the run state:', e),
    )
  api.onChanged(() => {
    void load()
    // The phone may have slept through the run's events; ask for where it stands.
    if (onPhone) readRun()
  })
  api.onRun((s) => {
    const finished = run?.running && !s.running
    run = s
    emit()
    if (finished) void load()
  })
  readRun()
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

// ---- the prompt draft and its save ----
// Module state, so the draft and a save in flight survive leaving Discover.

export interface PromptSaveState {
  saving: boolean
  andRun: boolean
  /** The last save's outcome, until the draft changes again. */
  result: PromptSaveResult | null
}

const draftListeners = new Set<() => void>()
/** null follows the active prompt's text. */
let draft: string | null = null
let save: PromptSaveState = { saving: false, andRun: false, result: null }
const emitDraft = () => draftListeners.forEach((l) => l())
const subscribeDraft = (l: () => void) => {
  draftListeners.add(l)
  return () => {
    draftListeners.delete(l)
  }
}

export const usePromptDraft = (): string | null => useSyncExternalStore(subscribeDraft, () => draft)
export const usePromptSave = (): PromptSaveState => useSyncExternalStore(subscribeDraft, () => save)

/** Once the active prompt says what the draft says, follow the active prompt again. */
function settleDraft(result: SnapshotResult) {
  if (draft === null || result.kind !== 'ok') return
  const active = activePrompt(result.snapshot.prompts)
  if (active && active.text.trim() === draft.trim()) {
    draft = null
    emitDraft()
  }
}

export function setPromptDraft(text: string | null) {
  draft = text
  if (save.result) save = { ...save, result: null }
  emitDraft()
}

/** Save through the engine CLI (and start a run when asked). On success the
 *  draft follows the active prompt again, which is now the saved text. */
export async function savePromptDraft(text: string, andRun: boolean): Promise<PromptSaveResult | null> {
  const api = jobsBridge()
  if (!api || save.saving) return null
  save = { saving: true, andRun, result: null }
  emitDraft()
  let result: PromptSaveResult
  try {
    result = await api.savePrompt(text, andRun)
  } catch (e) {
    result = { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
  // Keep showing the saved text until the reload brings it back as the active prompt.
  if (result.ok) draft = text.trim()
  save = { saving: false, andRun, result }
  emitDraft()
  void load()
  return result
}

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
