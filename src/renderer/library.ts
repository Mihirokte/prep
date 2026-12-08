import type { Content } from '../shared/types'

// The study library is about 8.6 MB of JSON (2.4 MB compressed). A phone keeps
// its last copy in the Cache API, so a visit opens from that copy at once and
// checks the server in the background; only a changed library is downloaded
// again. Without the Cache API (an insecure origin) every visit downloads it.

const URL_ = './api/content'
const CACHE = 'career-library-v1'

type Listener = (content: Content) => void
const fresh = new Set<Listener>()
const loading = new Set<(bytes: number) => void>()

/** Subscribe to a newer library than the one already shown. */
export function onFreshLibrary(cb: Listener): () => void {
  fresh.add(cb)
  return () => void fresh.delete(cb)
}

/** Subscribe to download progress (bytes of JSON read so far) while no cached copy exists. */
export function onLibraryProgress(cb: (bytes: number) => void): () => void {
  loading.add(cb)
  return () => void loading.delete(cb)
}

const openCache = async (): Promise<Cache | null> => {
  try {
    return typeof caches === 'undefined' ? null : await caches.open(CACHE)
  } catch {
    return null // private browsing or storage switched off: download every time
  }
}

/** Read the body while reporting progress, and keep the text for the cache. */
async function readText(res: Response, report: boolean): Promise<string> {
  if (!res.body || !report) return res.text()
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let bytes = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    bytes += value.byteLength
    text += decoder.decode(value, { stream: true })
    loading.forEach((cb) => cb(bytes))
  }
  return text + decoder.decode()
}

async function download(cache: Cache | null, etag: string | null, report: boolean): Promise<{ text: string; etag: string | null } | null> {
  const res = await fetch(URL_, { cache: 'no-store', headers: etag ? { 'if-none-match': etag } : {} })
  if (res.status === 304) return null
  if (!res.ok) throw new Error(`could not load the library (${res.status})`)
  const text = await readText(res, report)
  const tag = res.headers.get('etag')
  if (cache) {
    const headers: Record<string, string> = { 'content-type': 'application/json' }
    if (tag) headers.etag = tag
    await cache.put(URL_, new Response(text, { headers })).catch((e: unknown) => console.warn('library not cached:', e))
  }
  return { text, etag: tag }
}

/** Check the server for a newer library; tell subscribers when there is one. */
export async function refreshLibrary(): Promise<void> {
  const cache = await openCache()
  const etag = (await cache?.match(URL_))?.headers.get('etag') ?? null
  const got = await download(cache, etag, false)
  if (got) {
    const content = JSON.parse(got.text) as Content
    fresh.forEach((cb) => cb(content))
  }
}

/** The library: the cached copy when there is one (then a background check), else a download. */
export async function loadLibrary(): Promise<Content> {
  const cache = await openCache()
  const hit = await cache?.match(URL_)
  if (hit) {
    try {
      const content = JSON.parse(await hit.text()) as Content
      void refreshLibrary().catch((e: unknown) => console.warn('library check failed:', e))
      return content
    } catch (e) {
      console.warn('cached library unreadable; downloading again:', e)
    }
  }
  const got = await download(cache, null, true)
  if (!got) throw new Error('could not load the library (empty answer)')
  return JSON.parse(got.text) as Content
}
