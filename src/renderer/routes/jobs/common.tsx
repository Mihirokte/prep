import { useState, type ReactNode } from 'react'
import { prettyJson, words, type RevealRef } from '../../../shared/jobs'
import { checkedLink, linkTarget } from '../../../shared/jobsLinks'
import { jobsBridge, onPhone } from '../../jobs/api'
import { NARROW, useMedia } from '../../useMedia'
import { Button } from '../../ui/button'
import { CodeBlock, StatusChip, type Tone } from '../../ui/layout'

// Small pieces every Jobs screen shares: status words, links that go through
// the link check, Reveal in Finder by record, JSON blocks, and the phone layout switch.

/** A phone-sized pane (under 768px): one column, rows that expand, a full-screen role sheet. */
export const usePhoneLayout = (): boolean => useMedia(NARROW)

/** Code and JSON blocks wrap their lines in the phone layout, so nothing scrolls sideways. */
export const WRAP_CODE = '[&_pre]:whitespace-pre-wrap [&_pre]:[overflow-wrap:anywhere]'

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

/** A 0..1 score as two decimals, with its strength in words for screen readers.
 *  `kind` names what was scored: the prompt match or the profile fit. */
export function Score({ score, kind = 'fit' }: { score: number | null; kind?: 'match' | 'fit' }) {
  if (score === null) return <span className="label num">no {kind} score</span>
  const word = score >= 0.75 ? 'strong' : score >= 0.5 ? 'fair' : 'weak'
  return (
    <span className="num whitespace-nowrap text-ink" title={`${kind} ${word}`}>
      {score.toFixed(2)}
      <span className="sr-only">
        {' '}
        {kind}, {word}
      </span>
    </span>
  )
}

/** The head of a company block in any job listing: name, facts, and a right-hand summary. */
export function CompanyHead({ name, facts, end }: { name: string; facts: string[]; end?: ReactNode }) {
  return (
    <div className="flex items-start gap-3 border-b border-hair bg-sunken px-4 py-2.5">
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-[14px] leading-5 font-semibold text-ink">{name}</h3>
        {facts.length > 0 && <p className="caption mt-0.5 truncate">{facts.join(' · ')}</p>}
      </div>
      {end && <div className="flex shrink-0 items-center gap-3 pt-px">{end}</div>}
    </div>
  )
}

const LINK =
  'cursor-pointer text-left text-brand underline decoration-[color-mix(in_srgb,currentColor_40%,transparent)] underline-offset-[3px] break-all hover:decoration-current'

/** Crawled text as a link when it is one the app may open (http(s) with a
 *  host, or mailto: a valid address); plain selectable text otherwise. On the
 *  Mac the main process opens it; on the phone it is a plain anchor that opens
 *  in the phone's browser, after the same check. */
export function LinkText({ text, link, children }: { text: string; link?: string | null; children?: ReactNode }) {
  const target = linkTarget(text, link)
  if (!target) return <span className="break-all select-text">{children ?? text}</span>
  if (onPhone) {
    // The same check main runs before it opens anything; the href is its normalised result.
    const href = checkedLink(target)
    if (!href) return <span className="break-all select-text">{children ?? text}</span>
    return (
      <a data-link="" className={LINK} href={href} target="_blank" rel="noopener noreferrer" title={href}>
        {children ?? text}
      </a>
    )
  }
  return (
    <button type="button" data-link="" className={LINK} title={target} onClick={() => void jobsBridge()?.open(target)}>
      {children ?? text}
    </button>
  )
}

/** Reveal in Finder for a recorded file. The page names the record; the main
 *  process looks up the path and checks it before Finder sees it. Mac only:
 *  the phone shows nothing. */
export function RevealButton({ target, label = 'Reveal in Finder' }: { target: RevealRef; label?: string }) {
  if (onPhone) return null
  return <Reveal target={target} label={label} />
}

function Reveal({ target, label }: { target: RevealRef; label: string }) {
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
  const phone = usePhoneLayout()
  return <CodeBlock value={prettyJson(json)} label={label} maxHeight={280} className={phone ? WRAP_CODE : undefined} />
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
