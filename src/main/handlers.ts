import type { AskContext, TranscriptEntry } from '../shared/api'
import { PROGRESS_KEY } from '../shared/progressMerge'
import { TODOS_KEY } from '../shared/todos'
import type { Agent } from './agent'
import type { ProgressStore } from './progress'
import type { ContentStore } from './store'
import type { Tutor } from './tutor'
import { jobsHandlers } from './jobs/handlers'
import type { JobsService } from './jobs/service'

// The table of calls the web server exposes at /api/call/<channel>. Only the
// owner's tailnet login reaches it (src/main/webserver.ts), and every argument
// is validated here.

export type Handler = (args: unknown[]) => unknown

export interface HandlerContext {
  store: ContentStore
  progress: ProgressStore
  agent: Agent
  tutor: Tutor
  jobs: JobsService
}

/** The progress keys a page may read and write: the progress itself and the to-do list. */
const PROGRESS_KEYS: ReadonlySet<string> = new Set([PROGRESS_KEY, TODOS_KEY])

const str = (v: unknown, max: number, what: string): string => {
  if (typeof v !== 'string' || v.length > max) throw new Error(`invalid ${what}`)
  return v
}

export function createHandlers(ctx: HandlerContext): Record<string, Handler> {
  const { store, progress, agent, tutor, jobs } = ctx
  const key = (v: unknown) => {
    const k = str(v, 200, 'key')
    if (!PROGRESS_KEYS.has(k)) throw new Error('that key is not available here')
    return k
  }
  return {
    'content:get': () => store.get(),
    'progress:get': ([k]) => progress.get(key(k)),
    // Every write merges, whichever device sent it; only progress:reset empties.
    'progress:set': ([k, value]) => progress.set(key(k), str(value, 8_000_000, 'value')),
    'progress:reset': () => progress.reset(),
    'progress:remove': ([k]) => progress.remove(key(k)),
    'agent:run': ([req]) => {
      const r = (req ?? {}) as { message?: unknown; transcript?: unknown; context?: unknown }
      const message = str(r.message, 20_000, 'message').trim()
      if (!message) throw new Error('empty command')
      const transcript: TranscriptEntry[] = (Array.isArray(r.transcript) ? r.transcript : [])
        .filter((t): t is TranscriptEntry => {
          const x = t as TranscriptEntry
          return Boolean(x) && ['user', 'assistant', 'applied'].includes(x.role) && typeof x.text === 'string'
        })
        .slice(-20)
        .map((t) => ({ role: t.role, text: t.text.slice(0, 4000) }))
      const c = (r.context ?? null) as Record<string, unknown> | null
      const context: AskContext | undefined =
        c?.kind === 'lesson'
          ? {
              kind: 'lesson',
              courseKey: str(c.courseKey, 200, 'course key'),
              lessonId: str(c.lessonId, 300, 'lesson id'),
              quote: str(c.quote, 20_000, 'quote').trim(),
            }
          : c?.kind === 'page'
            ? { kind: 'page', route: str(c.route, 500, 'route'), quote: str(c.quote, 20_000, 'quote').trim() }
            : undefined
      return agent.run(message, transcript, context)
    },
    'agent:memory': () => agent.memory.list(),
    'agent:forget': async ([id]) => {
      await agent.memory.forget([str(id, 40, 'memory id')])
    },
    'agent:cancel': () => agent.cancel(),
    'agent:apply': ([id]) => agent.apply(str(id, 100, 'plan id')),
    'agent:discard': ([id]) => agent.discard(str(id, 100, 'plan id')),
    'agent:undo': () => agent.undo(),
    'agent:status': () => agent.status(),
    'agent:last': () => agent.last(),
    'tutor:questions': ([id]) => tutor.questions(str(id, 300, 'lesson id')),
    'tutor:generate': ([id]) => tutor.generateQuestions(str(id, 300, 'lesson id')),
    'tutor:clear': ([id]) => tutor.clearQuestions(str(id, 300, 'lesson id')),
    'tutor:verify': ([id, code]) => tutor.verify(str(id, 300, 'problem id'), str(code, 100_000, 'code')),
    'tutor:cancel': () => tutor.cancel(),
    // Jobs: src/main/jobs/handlers.ts.
    ...jobsHandlers(jobs),
  }
}
