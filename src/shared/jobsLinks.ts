import { jsonDict, type Company } from './jobs'

// The only links the Jobs area hands to the system, ported from the SwiftUI
// app's SafeLink / RouteLink / FallbackRoutes. Crawled text is untrusted, so a
// link is http(s) with a host, or mailto: for an address that validates, and
// nothing else. The renderer uses these to decide what to draw as a link; the
// main process runs isAllowedLink again before shell.openExternal.

const LABEL = '[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?'
const EMAIL = new RegExp(`^[A-Za-z0-9._%+-]+@${LABEL}(?:\\.${LABEL})+$`)
/** Scheme, "//", then a non-empty authority. Rules out "http:foo" and "http:///x",
 *  which the URL parser would otherwise accept and give a host. */
const WEB_PREFIX = /^https?:\/\/[^/?#\s\\]+/i

/** A plain address: no display name, query (?body=, ?attach=) or second recipient. */
export const isEmailAddress = (text: string): boolean => EMAIL.test(text)

/** The http(s) URL in `text`, normalised, or null. */
export function webLink(text: string): string | null {
  const t = text.trim()
  if (!WEB_PREFIX.test(t) || /[\s\p{Cc}]/u.test(t)) return null
  let url: URL
  try {
    url = new URL(t)
  } catch {
    return null
  }
  if ((url.protocol !== 'http:' && url.protocol !== 'https:') || url.hostname === '') return null
  return url.href
}

export function mailtoLink(address: string): string | null {
  let a = address.trim()
  if (a.toLowerCase().startsWith('mailto:')) a = a.slice('mailto:'.length)
  return isEmailAddress(a) ? `mailto:${a}` : null
}

/** The open boundary: what shell.openExternal may receive for `link` (the
 *  normalised http(s) URL, or mailto: a valid address), or null. */
export function checkedLink(link: unknown): string | null {
  if (typeof link !== 'string' || link.length > 4096) return null
  if (link.toLowerCase().startsWith('mailto:')) {
    const address = link.slice('mailto:'.length)
    return isEmailAddress(address) ? `mailto:${address}` : null
  }
  return webLink(link)
}

export const isAllowedLink = (link: unknown): boolean => checkedLink(link) !== null

/** What a link label opens: the given link if allowed, else its text as a web link, else nothing. */
export function linkTarget(text: string, link?: string | null): string | null {
  if (link) return isAllowedLink(link) ? link : null
  return webLink(text)
}

const encodeHandle = (h: string) => encodeURI(h).replace(/[?#]/g, (c) => encodeURIComponent(c))

/** Turns an apply_routes row into something the system can open: http(s) URLs
 *  as-is, `email` routes as mailto: when the address validates, bare handles as
 *  LinkedIn/X profiles, bare domains as https. Anything else stays plain text. */
export function routeLink(kind: string, target: string): string | null {
  const t = target.trim()
  if (!t) return null
  if (kind === 'email') return mailtoLink(t)
  const lower = t.toLowerCase()
  if (lower.startsWith('http://') || lower.startsWith('https://')) return webLink(t)
  if (t.includes(':') || t.includes(' ')) return null
  const handle = encodeHandle(t.startsWith('@') ? t.slice(1) : t)
  if (kind === 'linkedin_dm') return webLink(`https://www.linkedin.com/in/${handle}`)
  if (kind === 'x_dm') return webLink(`https://x.com/${handle}`)
  if (t.includes('.') && !t.includes('@')) return webLink(`https://${t}`)
  return null
}

/** A links_json entry: an "email" key is an address, anything else a link. */
export const profileLink = (key: string, value: string): string | null => routeLink(key === 'email' ? 'email' : 'link', value)

/** A way to reach an opportunity that has no apply_routes row. */
export interface FallbackRoute {
  label: string
  target: string
  link: string
}

/** The posting URL first, then the company's links_json entries and website,
 *  deduped, keeping only links isAllowedLink accepts. */
export function fallbackRoutes(postingUrl: string | null, company: Company | null): FallbackRoute[] {
  const out: FallbackRoute[] = []
  const add = (label: string, target: string, link: string | null) => {
    if (link && !out.some((r) => r.link === link)) out.push({ label, target, link })
  }
  if (postingUrl) add('posting', postingUrl, webLink(postingUrl))
  if (company) {
    for (const [key, value] of jsonDict(company.linksJson)) add(key, value, profileLink(key, value))
    if (company.domain) add('website', company.domain, routeLink('link', company.domain))
  }
  return out
}
