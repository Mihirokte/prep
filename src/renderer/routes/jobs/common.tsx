import { useState, type ReactNode } from 'react'
import { prettyJson, words, type RevealRef } from '../../../shared/jobs'
import { linkTarget } from '../../../shared/jobsLinks'
import { jobsBridge } from '../../jobs/api'
import { Button } from '../../ui/button'
import { CodeBlock, StatusChip, type Tone } from '../../ui/layout'

// Small pieces every Jobs screen shares: status words, links that go through
// the main process's link check, Reveal in Finder by record, JSON blocks.

const TONES: Record<string, Tone> = {
  ok: 'success',
  applied: 'success',
  offer: 'success',
  processed: 'success',
  partial: 'warning',
  skipped: 'warning',
  awaiting_confirm: 'warning',
  preparing: 'warning',
  interview: 'warning',
  failed: 'danger',
  error: 'danger',
  rejected: 'danger',
  running: 'info',
  processing: 'info',
}

export const statusTone = (status: string): Tone => TONES[status] ?? 'neutral'

export function Status({ status }: { status: string }) {
  return <StatusChip tone={statusTone(status)}>{words(status)}</StatusChip>
}

export function FitScore({ score }: { score: number | null }) {
  if (score === null) return <span className="label num">no fit score</span>
  const word = score >= 0.75 ? 'strong' : score >= 0.5 ? 'fair' : 'weak'
  return (
    <span className="num whitespace-nowrap text-ink" title={`fit ${word}`}>
      {score.toFixed(2)}
      <span className="sr-only"> fit, {word}</span>
    </span>
  )
}

const LINK =
  'cursor-pointer text-left text-brand underline decoration-[color-mix(in_srgb,currentColor_40%,transparent)] underline-offset-[3px] break-all hover:decoration-current'

/** Crawled text as a link when it is one the app may open (http(s) with a
 *  host, or mailto: a valid address); plain selectable text otherwise. */
export function LinkText({ text, link, children }: { text: string; link?: string | null; children?: ReactNode }) {
  const target = linkTarget(text, link)
  if (!target) return <span className="break-all select-text">{children ?? text}</span>
  return (
    <button type="button" data-link="" className={LINK} title={target} onClick={() => void jobsBridge()?.open(target)}>
      {children ?? text}
    </button>
  )
}

/** Reveal in Finder for a recorded file. The page names the record; the main
 *  process looks up the path and checks it before Finder sees it. */
export function RevealButton({ target, label = 'Reveal in Finder' }: { target: RevealRef; label?: string }) {
  const [error, setError] = useState<string | null>(null)
  const reveal = async () => {
    const r = await jobsBridge()?.reveal(target)
    setError(r && !r.ok ? r.error : null)
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button variant="secondary" size="sm" onClick={() => void reveal()}>
        {label}
      </Button>
      {error && (
        <span role="status" className="label text-danger">
          {error}
        </span>
      )}
    </span>
  )
}

export function JsonBlock({ json, label }: { json: string; label?: string }) {
  return <CodeBlock value={prettyJson(json)} label={label} maxHeight={280} />
}

/** A panel-like card for one block of detail. */
export function Card({ title, meta, children }: { title: ReactNode; meta?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-[var(--r-lg)] border border-hair bg-surface px-4 py-3">
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="text-[16px] leading-6 font-semibold text-ink">{title}</h3>
        {meta}
      </div>
      {children}
    </section>
  )
}

export function Mono({ children }: { children: ReactNode }) {
  return <span className="font-mono text-[12px] leading-5 break-all select-text">{children}</span>
}
