import { type ReactNode, useEffect, useMemo, useState } from 'react'
import type { Content } from '../../shared/types'
import { buildModel } from './buildModel'
import { ModelContext } from './context'
import { onLibraryProgress } from '../library'

/** Loads the content store from the main process and swaps in every new
 *  version it broadcasts (after an assistant change or an undo). */
export function DataProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<Content | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [bytes, setBytes] = useState(0)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    setError(null)
    const offProgress = onLibraryProgress((n) => live && setBytes(n))
    window.prep.content.get().then(
      (c) => live && setContent(c),
      (e: unknown) => live && setError(e instanceof Error ? e.message : String(e)),
    )
    const off = window.prep.content.onChanged(setContent)
    return () => {
      live = false
      offProgress()
      off()
    }
  }, [attempt])

  const model = useMemo(() => (content ? buildModel(content) : null), [content])
  if (!model)
    return (
      <main className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center" aria-live="polite">
        {error ? (
          <>
            <p className="label">The study library did not load: {error}</p>
            <button type="button" className="rounded-md border px-4 py-2" onClick={() => setAttempt((a) => a + 1)}>
              Try again
            </button>
          </>
        ) : (
          <p className="label">
            Loading study library{bytes ? ` (${(bytes / 1_000_000).toFixed(1)} MB loaded, first visit only)` : '...'}
          </p>
        )}
      </main>
    )
  return <ModelContext.Provider value={model}>{children}</ModelContext.Provider>
}
