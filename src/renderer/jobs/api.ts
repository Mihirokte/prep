import type { JobsApi } from '../../shared/jobs'
import { createWebJobsApi } from '../webApi'

let web: JobsApi | null = null

/** The Jobs API, over HTTP. */
export const jobsBridge = (): JobsApi => (web ??= createWebJobsApi())
