import type { JobsApi } from '../../shared/jobs'
import { isWebClient } from '../platform'
import { createWebJobsApi } from '../webApi'

declare global {
  interface Window {
    /** The Jobs bridge from the preload script. Absent on the phone page. */
    jobs?: JobsApi
  }
}

let web: JobsApi | null = null

/** The Jobs bridge: the preload's on the Mac, the HTTP one on the phone. */
export const jobsBridge = (): JobsApi | null => window.jobs ?? (isWebClient ? (web ??= createWebJobsApi()) : null)

/** True on the phone: Reveal in Finder and the Journey are hidden, links are plain anchors. */
export const onPhone = isWebClient
