// What the phone (the web door) may call in Jobs, kept apart from the handlers
// so plain-Node checks can read it. Read: the snapshot (which carries the
// prompt list), a run, a role, the run state. Write: save the prompt, Run now,
// Cancel. Reveal in Finder, opening links from main and the Journey (which
// names raw files) stay on the Mac; on the phone links are plain anchors.

export const WEB_JOBS_CHANNELS: ReadonlySet<string> = new Set([
  'jobs:snapshot',
  'jobs:run-detail',
  'jobs:opportunity',
  'jobs:run-state',
  'jobs:prompt-save',
  'jobs:run',
  'jobs:cancel',
])

/** The error a refused call gets; the web server answers it with 403. */
export const NOT_ON_PHONE = 'not available on the phone'
