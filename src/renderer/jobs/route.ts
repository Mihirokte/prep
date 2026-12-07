// The Jobs area's hash routes:
//   #/jobs                                   Discover: the prompt and the active version's results
//   #/jobs/prompt/<version>[/<opportunity id>]  one version's results, a role open
//   #/jobs/activity[/<run id>]               runs, problems and sources that need setup
//   #/jobs/applications
//   #/jobs/journey[/<raw item id>]
//   #/jobs/storage

export type JobsScreen = 'discover' | 'activity' | 'applications' | 'journey' | 'storage'

export interface JobsRoute {
  screen: JobsScreen
  /** Discover: the prompt version shown; null means the active one. */
  version: number | null
  /** The selected role, run or raw item. */
  id: string | null
}

/** The Jobs screens in navigation order (the sidebar and ⌘K). */
export const JOBS_SCREENS: { screen: JobsScreen; label: string; href: string }[] = [
  { screen: 'discover', label: 'Discover', href: '#/jobs' },
  { screen: 'activity', label: 'Activity', href: '#/jobs/activity' },
  { screen: 'applications', label: 'Applications', href: '#/jobs/applications' },
  { screen: 'journey', label: 'Journey', href: '#/jobs/journey' },
  { screen: 'storage', label: 'Storage', href: '#/jobs/storage' },
]

/** Journey and Storage show files on the Mac; the phone has the other three. */
export const MAC_ONLY_SCREENS: ReadonlySet<JobsScreen> = new Set(['journey', 'storage'])

export const PHONE_SCREENS = JOBS_SCREENS.filter((s) => !MAC_ONLY_SCREENS.has(s.screen))

const decode = (s: string | undefined): string | null => {
  if (!s) return null
  try {
    return decodeURIComponent(s)
  } catch {
    return null
  }
}

/** The Jobs route for a location hash, or null when it names no Jobs page. */
export function parseJobsHash(hash: string): JobsRoute | null {
  const m = /^#\/jobs(?:\/(.*))?$/.exec(hash)
  if (!m) return null
  const parts = (m[1] ?? '').split('/').filter(Boolean)
  const [screen, a, b] = parts
  if (screen === undefined) return { screen: 'discover', version: null, id: null }
  if (screen === 'prompt') {
    if (!a || !/^[1-9]\d{0,8}$/.test(a) || parts.length > 3) return null
    return { screen: 'discover', version: Number(a), id: decode(b) }
  }
  if (screen === 'activity' || screen === 'journey') return parts.length > 2 ? null : { screen, version: null, id: decode(a) }
  if (screen === 'applications' || screen === 'storage') return parts.length > 1 ? null : { screen, version: null, id: null }
  return null
}

const enc = encodeURIComponent

export const hrefs = {
  prompt: (version: number) => `#/jobs/prompt/${version}`,
  role: (version: number, id: string) => `#/jobs/prompt/${version}/${enc(id)}`,
  run: (id: string) => `#/jobs/activity/${enc(id)}`,
  journey: (rawItemId: string) => `#/jobs/journey/${enc(rawItemId)}`,
}
