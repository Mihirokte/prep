import type { PrepApi, TutorQuestionsResult, TutorVerifyResult } from '../shared/api'
import type { JobsApi, PromptSaveResult, RunState } from '../shared/jobs'
import type { Content } from '../shared/types'

// The PrepApi and JobsApi for a browser: the same calls the Mac window makes
// over IPC, sent to the Mac over HTTP. The assistant, the tutor's generate and
// verify, and the Jobs calls that touch files (Reveal, the Journey) or open
// links from the Mac are not offered; the pages never show them in a browser.

const MAC_ONLY = 'This runs on the Mac, not on the phone.'

async function call<T>(channel: string, ...args: unknown[]): Promise<T> {
  const res = await fetch(`./api/call/${channel}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ args }),
  })
  const body = (await res.json().catch(() => null)) as { ok: boolean; result?: T; error?: string } | null
  if (!res.ok || !body?.ok) throw new Error(body?.error ?? `request failed (${res.status})`)
  return body.result as T
}

type Subs = {
  content: Set<() => void>
  progress: Set<(key: string) => void>
  jobs: Set<() => void>
  run: Set<(state: RunState) => void>
}

/** One EventSource for the whole page, opened on first use; the browser reconnects it by itself. */
function listen() {
  const subs: Subs = { content: new Set(), progress: new Set(), jobs: new Set(), run: new Set() }
  let source: EventSource | null = null
  let opened = false
  const ensure = () => {
    if (source) return
    source = new EventSource('./api/events')
    source.addEventListener('hello', () => {
      // A reconnect may have missed writes: ask everyone to re-read.
      if (opened) {
        subs.progress.forEach((cb) => cb('*'))
        subs.jobs.forEach((cb) => cb())
      }
      opened = true
    })
    source.addEventListener('content', () => subs.content.forEach((cb) => cb()))
    source.addEventListener('progress', (e) => {
      const key = (JSON.parse((e as MessageEvent<string>).data) as { key: string }).key
      subs.progress.forEach((cb) => cb(key))
    })
    source.addEventListener('jobs', () => subs.jobs.forEach((cb) => cb()))
    source.addEventListener('jobs-run', (e) => {
      const state = JSON.parse((e as MessageEvent<string>).data) as RunState
      subs.run.forEach((cb) => cb(state))
    })
  }
  const add = <T>(set: Set<T>, cb: T) => {
    ensure()
    set.add(cb)
    return () => void set.delete(cb)
  }
  /** Run `cb` when the page comes back to the screen: a phone asleep hears no events. */
  const onVisible = (cb: () => void) => {
    const visible = () => document.visibilityState === 'visible' && cb()
    document.addEventListener('visibilitychange', visible)
    return () => document.removeEventListener('visibilitychange', visible)
  }
  return {
    onContent: (cb: () => void) => add(subs.content, cb),
    onProgress(cb: (key: string) => void) {
      const off = add(subs.progress, cb)
      const offVisible = onVisible(() => cb('*'))
      return () => {
        off()
        offVisible()
      }
    },
    onJobs(cb: () => void) {
      const off = add(subs.jobs, cb)
      const offVisible = onVisible(cb)
      return () => {
        off()
        offVisible()
      }
    },
    onRun: (cb: (state: RunState) => void) => add(subs.run, cb),
  }
}

let shared: ReturnType<typeof listen> | null = null
const events = () => (shared ??= listen())

export function createWebApi(): PrepApi {
  const macOnly = () => Promise.reject(new Error(MAC_ONLY))
  const none = () => () => {}
  return {
    content: {
      get: async () => {
        const res = await fetch('./api/content')
        if (!res.ok) throw new Error(`could not load the library (${res.status})`)
        return (await res.json()) as Content
      },
      onChanged: (cb) =>
        events().onContent(() => {
          void fetch('./api/content')
            .then((r) => r.json() as Promise<Content>)
            .then(cb)
        }),
    },
    progress: {
      get: (key) => call<string | null>('progress:get', key),
      set: (key, value) => call<void>('progress:set', key, value),
      remove: () => Promise.resolve(),
      onChanged: (cb) => events().onProgress(cb),
    },
    agent: {
      run: macOnly,
      cancel: () => Promise.resolve(),
      apply: macOnly,
      discard: () => Promise.resolve(),
      undo: macOnly,
      status: () => Promise.resolve({ agyPath: null, undoable: 0, busy: false }),
      onProgress: none,
      memory: () => Promise.resolve([]),
      forget: () => Promise.resolve(),
    },
    tutor: {
      questions: (lessonId) => call('tutor:questions', lessonId),
      generate: () => Promise.resolve<TutorQuestionsResult>({ ok: false, error: 'Questions are generated on the Mac.' }),
      clearQuestions: () => Promise.resolve(),
      verify: () => Promise.resolve<TutorVerifyResult>({ ok: false, error: MAC_ONLY }),
      cancel: () => Promise.resolve(),
      onProgress: none,
    },
    onMenu: none,
  }
}

/** Jobs over HTTP: read the snapshot, a run and a role; save the prompt, Run
 *  now and Cancel. The database watch and the run's output arrive on the
 *  page's event stream. Journey, Reveal and open-from-main stay on the Mac;
 *  the phone's pages open links as plain anchors instead. */
export function createWebJobsApi(): JobsApi {
  return {
    snapshot: () => call('jobs:snapshot'),
    journey: () => Promise.reject(new Error('The Journey is on the Mac.')),
    runDetail: (id) => call('jobs:run-detail', id),
    opportunity: (id) => call('jobs:opportunity', id),
    runState: () => call('jobs:run-state'),
    runNow: () => call('jobs:run'),
    savePrompt: (text, andRun) => call<PromptSaveResult>('jobs:prompt-save', text, andRun),
    cancel: () => call<void>('jobs:cancel'),
    open: () => Promise.resolve(false),
    reveal: () => Promise.resolve({ ok: false, error: 'Reveal in Finder is on the Mac.' }),
    onChanged: (cb) => events().onJobs(cb),
    onRun: (cb) => events().onRun(cb),
  }
}
