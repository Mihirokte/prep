import type { ReactNode } from 'react'
import { prettyJson, words } from '../../../shared/jobs'
import { checkedLink, linkTarget } from '../../../shared/jobsLinks'
import { NARROW, useMedia } from '../../useMedia'
import { CodeBlock, StatusChip, type Tone } from '../../ui/layout'

// Small pieces every Jobs screen shares: status words, links that go through
// the link check, JSON blocks, and the phone layout switch.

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
 *  host, or mailto: a valid address); plain selectable text otherwise. The
 *  href is checkedLink's normalised result, and it opens in a new tab. */
export function LinkText({ text, link, children }: { text: string; link?: string | null; children?: ReactNode }) {
  const target = linkTarget(text, link)
  const href = target ? checkedLink(target) : null
  if (!href) return <span className="break-all select-text">{children ?? text}</span>
  return (
    <a data-link="" className={LINK} href={href} target="_blank" rel="noopener noreferrer" title={href}>
      {children ?? text}
    </a>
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
