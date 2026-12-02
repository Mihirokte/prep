import { SEGMENTS, type Segment } from '../../shared/jobs'

// The Jobs area's hash routes:
//   #/jobs                                   overview
//   #/jobs/runs[/<run id>]
//   #/jobs/problems
//   #/jobs/journey[/<raw item id>]
//   #/jobs/opportunities[/<segment>[/<opportunity id>]]
//   #/jobs/applications
//   #/jobs/storage

export type JobsScreen = 'overview' | 'runs' | 'problems' | 'journey' | 'opportunities' | 'applications' | 'storage'

export interface JobsRoute {
  screen: JobsScreen
  /** The selected run, raw item or opportunity. */
  id: string | null
  segment: Segment
}

export const DEFAULT_SEGMENT: Segment = 'startup'

/** The Jobs screens in navigation order. */
export const JOBS_SCREENS: { screen: JobsScreen; label: string; href: string }[] = [
  { screen: 'overview', label: 'Overview', href: '#/jobs' },
  { screen: 'opportunities', label: 'Opportunities', href: '#/jobs/opportunities' },
  { screen: 'applications', label: 'Applications', href: '#/jobs/applications' },
  { screen: 'runs', label: 'Runs', href: '#/jobs/runs' },
  { screen: 'problems', label: 'Problems', href: '#/jobs/problems' },
  { screen: 'journey', label: 'Journey', href: '#/jobs/journey' },
  { screen: 'storage', label: 'Storage', href: '#/jobs/storage' },
]

const SCREENS = new Set<string>(JOBS_SCREENS.map((s) => s.screen))
const isSegment = (s: string | undefined): s is Segment => SEGMENTS.some((x) => x.key === s)

const decode = (s: string | undefined): string | null => {
  if (!s) return null
  try {
    return decodeURIComponent(s)
  } catch {
    return null
  }
}

/** The Jobs route for a location hash, or null when the hash is not under #/jobs. */
export function parseJobsHash(hash: string): JobsRoute | null {
  const m = /^#\/jobs(?:\/(.*))?$/.exec(hash)
  if (!m) return null
  const parts = (m[1] ?? '').split('/').filter(Boolean)
  const screen = parts[0] ?? 'overview'
  if (!SCREENS.has(screen) || screen === 'overview') return parts.length ? null : { screen: 'overview', id: null, segment: DEFAULT_SEGMENT }
  if (screen === 'opportunities') {
    if (parts[1] !== undefined && !isSegment(parts[1])) return null
    return { screen, id: decode(parts[2]), segment: isSegment(parts[1]) ? parts[1] : DEFAULT_SEGMENT }
  }
  return { screen: screen as JobsScreen, id: decode(parts[1]), segment: DEFAULT_SEGMENT }
}

const enc = encodeURIComponent

export const hrefs = {
  run: (id: string) => `#/jobs/runs/${enc(id)}`,
  journey: (rawItemId: string) => `#/jobs/journey/${enc(rawItemId)}`,
  segment: (segment: Segment) => `#/jobs/opportunities/${segment}`,
  opportunity: (segment: Segment, id: string) => `#/jobs/opportunities/${segment}/${enc(id)}`,
}
