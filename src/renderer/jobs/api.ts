import type { JobsApi } from '../../shared/jobs'

declare global {
  interface Window {
    /** The Jobs bridge from the preload script. Absent on the phone page. */
    jobs?: JobsApi
  }
}

/** The Jobs bridge, or null where there is none (the phone's browser). */
export const jobsBridge = (): JobsApi | null => window.jobs ?? null
