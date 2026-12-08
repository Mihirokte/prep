import type { Handler } from '../handlers'
import type { JobsService } from './service'

// The Jobs calls in the shared handler table: read the snapshot, the Journey of
// a raw item, a run, a role and the run state; save the prompt, Run now, Cancel.
// Links are plain anchors in the page, so nothing here opens anything.

const id = (v: unknown, what: string): string => {
  if (typeof v !== 'string' || v.length === 0 || v.length > 300) throw new Error(`invalid ${what}`)
  return v
}

export function jobsHandlers(jobs: JobsService): Record<string, Handler> {
  return {
    'jobs:snapshot': () => jobs.snapshot(),
    'jobs:journey': ([rawId]) => jobs.journey(id(rawId, 'raw item id')),
    'jobs:run-detail': ([runId]) => jobs.runDetail(id(runId, 'run id')),
    'jobs:opportunity': ([oppId]) => jobs.opportunity(id(oppId, 'opportunity id')),
    'jobs:run-state': () => jobs.runState(),
    'jobs:run': () => jobs.runNow(),
    'jobs:prompt-save': ([text, andRun]) => jobs.savePrompt(text, andRun === true),
    'jobs:cancel': () => jobs.cancel(),
  }
}
