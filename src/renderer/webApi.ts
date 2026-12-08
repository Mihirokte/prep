import type { AgentResult, AgentStatus, ApplyResult, PrepApi, TutorQuestionsResult, TutorVerifyResult } from '../shared/api'
import type { JobsApi, PromptSaveResult, RunState } from '../shared/jobs'
import type { MemoryNote } from '../shared/memory'
import type { QuestionSet } from '../shared/tutor'
import { loadLibrary, onFreshLibrary, refreshLibrary } from './library'

// The PrepApi and JobsApi over HTTP: every call goes to Career's server on the
// Mac (src/main/webserver.ts), and its events arrive on one EventSource.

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
  agent: Set<(text: string) => void>
  tutor: Set<(text: string) => void>
}

/** One EventSource for the whole page, opened on first use; the browser reconnects it by itself. */
function listen() {
  const subs: Subs = { content: new Set(), progress: new Set(), jobs: new Set(), run: new Set(), agent: new Set(), tutor: new Set() }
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
    const line = (set: Set<(text: string) => void>) => (e: Event) => {
      const text = (JSON.parse((e as MessageEvent<string>).data) as { text: string }).text
      set.forEach((cb) => cb(text))
    }
    source.addEventListener('agent-progress', line(subs.agent))
    source.addEventListener('tutor-progress', line(subs.tutor))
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
    onAgent: (cb: (text: string) => void) => add(subs.agent, cb),
    onTutor: (cb: (text: string) => void) => add(subs.tutor, cb),
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Run a command. The Mac keeps working when the request drops (a phone that
 *  locks or leaves the tab ends the fetch with "Load failed"), so on a dropped
 *  connection wait for the Mac to finish and collect the result it kept. */
async function runAgent(request: Parameters<PrepApi['agent']['run']>[0]): Promise<AgentResult> {
  try {
    return await call<AgentResult>('agent:run', request)
  } catch (e) {
    if (!(e instanceof TypeError)) throw e // the server answered with an error: show it
    const deadline = Date.now() + 15 * 60_000
    while (Date.now() < deadline) {
      try {
        const status = await call<AgentStatus>('agent:status')
        if (!status.busy) {
          const last = await call<{ command: string; result: AgentResult } | null>('agent:last')
          if (last && last.command === request.message.trim()) return last.result
          throw e
        }
      } catch (again) {
        if (!(again instanceof TypeError)) throw again
      }
      await sleep(document.visibilityState === 'visible' ? 2000 : 5000)
    }
    throw e
  }
}

let shared: ReturnType<typeof listen> | null = null
const events = () => (shared ??= listen())

export function createWebApi(): PrepApi {
  return {
    content: {
      get: () => loadLibrary(),
      onChanged: (cb) => {
        const offFresh = onFreshLibrary(cb)
        const offEvents = events().onContent(() => void refreshLibrary().catch((e: unknown) => console.warn('library check failed:', e)))
        return () => {
          offFresh()
          offEvents()
        }
      },
    },
    progress: {
      get: (key) => call<string | null>('progress:get', key),
      set: (key, value) => call<void>('progress:set', key, value),
      remove: (key) => call<void>('progress:remove', key),
      reset: () => call<string>('progress:reset'),
      onChanged: (cb) => events().onProgress(cb),
    },
    agent: {
      run: (request) => runAgent(request),
      cancel: () => call<void>('agent:cancel'),
      apply: (id) => call<ApplyResult>('agent:apply', id),
      discard: (id) => call<void>('agent:discard', id),
      undo: () => call<ApplyResult>('agent:undo'),
      status: () => call<AgentStatus>('agent:status'),
      last: () => call<{ command: string; result: AgentResult } | null>('agent:last'),
      onProgress: (cb) => events().onAgent(cb),
      memory: () => call<MemoryNote[]>('agent:memory'),
      forget: (id) => call<void>('agent:forget', id),
    },
    tutor: {
      questions: (lessonId) => call<QuestionSet | null>('tutor:questions', lessonId),
      generate: (lessonId) => call<TutorQuestionsResult>('tutor:generate', lessonId),
      clearQuestions: (lessonId) => call<void>('tutor:clear', lessonId),
      verify: (problemId, code) => call<TutorVerifyResult>('tutor:verify', problemId, code),
      cancel: () => call<void>('tutor:cancel'),
      onProgress: (cb) => events().onTutor(cb),
    },
  }
}

/** Jobs over HTTP. The database watch and the run's output arrive on the
 *  page's event stream; links in the pages are plain anchors. */
export function createWebJobsApi(): JobsApi {
  return {
    snapshot: () => call('jobs:snapshot'),
    journey: (rawItemId) => call('jobs:journey', rawItemId),
    runDetail: (id) => call('jobs:run-detail', id),
    opportunity: (id) => call('jobs:opportunity', id),
    runState: () => call('jobs:run-state'),
    runNow: () => call('jobs:run'),
    savePrompt: (text, andRun) => call<PromptSaveResult>('jobs:prompt-save', text, andRun),
    cancel: () => call<void>('jobs:cancel'),
    onChanged: (cb) => events().onJobs(cb),
    onRun: (cb) => events().onRun(cb),
  }
}
