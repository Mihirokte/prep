import { useLayoutEffect, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '../lib/utils'
import { IconBack, IconCheck, IconCopy } from './icons'

// Layout primitives shared by every area (Prep and Jobs). They carry the
// design system's structure; pages supply the content. docs/DESIGN-SYSTEM.md
// describes each one, with an example.

// ---- page header ----------------------------------------------------------

/** The top of a page: an optional parent link, the page's one 32px title, a
 *  description line, and actions on the right. */
export function PageHeader({
  title,
  description,
  back,
  actions,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  back?: { href: string; label: ReactNode }
  actions?: ReactNode
  className?: string
}) {
  return (
    <header data-slot="page-header" className={cn('pt-8 pb-6', className)}>
      {back && (
        <a href={back.href} className="label mb-3 -ml-1 inline-flex h-6 items-center gap-0.5 no-underline hover:text-ink">
          <IconBack className="size-4" />
          {back.label}
        </a>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-balance">{title}</h1>
          {description && <p className="label mt-2 max-w-[70ch]">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}

// ---- section ---------------------------------------------------------------

/** A titled block within a page: a 20px heading, an optional count or note,
 *  and actions aligned to the heading's baseline. */
export function Section({
  title,
  meta,
  actions,
  children,
  className,
  ...rest
}: {
  title?: ReactNode
  meta?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
} & Omit<HTMLAttributes<HTMLElement>, 'title'>) {
  return (
    <section className={cn('mt-10 first:mt-0', className)} {...rest}>
      {(title || meta || actions) && (
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <div className="flex min-w-0 items-baseline gap-3">
            {title && <h2 className="min-w-0">{title}</h2>}
            {meta && <span className="label num">{meta}</span>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

// ---- toolbar ---------------------------------------------------------------

/** A row of controls above a list or table: filters on the left, a count or
 *  secondary actions on the right. Wraps on narrow panes. */
export function PageToolbar({ children, end, className, label = 'Filters' }: { children: ReactNode; end?: ReactNode; className?: string; label?: string }) {
  return (
    <div role="toolbar" aria-label={label} className={cn('flex flex-wrap items-center gap-x-4 gap-y-3 py-3', className)}>
      {children}
      {end && (
        <>
          <span className="flex-1" />
          <div className="flex items-center gap-3">{end}</div>
        </>
      )}
    </div>
  )
}

/** A labelled group of chips or a segmented control inside a toolbar. */
export function ToolbarGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="label">{label}</span>
      {children}
    </div>
  )
}

// ---- status chip -----------------------------------------------------------

export type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info'

// Opaque tints mixed into the raised surface, so a chip reads the same on any
// row: a selected or hovered row's translucent wash never shows through and
// pulls the label below 4.5:1.
const TONE: Record<Tone, string> = {
  neutral: 'text-ink-2 bg-[color-mix(in_srgb,var(--text)_7%,var(--bg-raised))]',
  accent: 'text-ink bg-[color-mix(in_srgb,var(--accent)_14%,var(--bg-raised))]',
  success: 'text-success bg-[color-mix(in_srgb,var(--success)_12%,var(--bg-raised))]',
  warning: 'text-warning bg-[color-mix(in_srgb,var(--warning)_12%,var(--bg-raised))]',
  danger: 'text-danger bg-[color-mix(in_srgb,var(--danger)_12%,var(--bg-raised))]',
  info: 'text-info bg-[color-mix(in_srgb,var(--info)_12%,var(--bg-raised))]',
}
const DOT: Record<Tone, string> = {
  neutral: 'bg-[var(--text-2)]',
  accent: 'bg-[var(--accent)]',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
}

/** A short status word on a tinted pill with a dot. The word carries the
 *  meaning; the colour only repeats it. */
export function StatusChip({ tone = 'neutral', children, className, dot = true }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn('inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] leading-4 font-medium whitespace-nowrap', TONE[tone], className)}>
      {dot && <span aria-hidden="true" className={cn('size-1.5 shrink-0 rounded-full', DOT[tone])} />}
      {children}
    </span>
  )
}

/** A quiet count or label next to a title: no dot, neutral pill. */
export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('num inline-flex h-5 shrink-0 items-center rounded-full bg-wash px-2 text-[12px] leading-4 text-ink-2', className)}>{children}</span>
}

// ---- stat tile -------------------------------------------------------------

/** One figure with its label and an optional note. Use a row of them for a
 *  page's key figures; the page title stays the largest text. */
export function StatTile({
  label,
  value,
  note,
  tone,
  href,
  className,
}: {
  label: ReactNode
  value: ReactNode
  note?: ReactNode
  tone?: Tone
  href?: string
  className?: string
}) {
  const body = (
    <>
      <dt className="label">{label}</dt>
      <dd className="mt-1 flex items-baseline gap-2">
        <span className="num text-[20px] leading-7 font-semibold tracking-[-0.015em] text-ink">{value}</span>
        {tone && <span aria-hidden="true" className={cn('size-1.5 translate-y-[-3px] rounded-full', DOT[tone])} />}
      </dd>
      {note && <dd className="label mt-0.5 truncate">{note}</dd>}
    </>
  )
  const cls = cn('min-w-0 rounded-[var(--r-lg)] border border-hair bg-surface px-4 py-3', className)
  return href ? (
    <a href={href} className={cn(cls, 'block no-underline transition-colors duration-[var(--dur-1)] hover:bg-wash')}>
      <dl>{body}</dl>
    </a>
  ) : (
    <dl className={cls}>{body}</dl>
  )
}

/** A responsive row of StatTiles. */
export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('grid grid-cols-2 gap-3 @min-[640px]:grid-cols-4', className)}>{children}</div>
}

// ---- empty state -------------------------------------------------------------

/** What an empty list or a missing source looks like: a title that names the
 *  state, one sentence on what fills it, and the action that does. */
export function EmptyState({ title, children, action, className }: { title: ReactNode; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div data-slot="empty-state" className={cn('dot-grid rounded-[var(--r-lg)] border border-dashed border-hair-strong px-6 py-12 text-center', className)}>
      <p className="text-[16px] leading-6 font-semibold text-ink">{title}</p>
      {children && <div className="label mx-auto mt-2 max-w-[52ch]">{children}</div>}
      {action && <div className="mt-5 flex justify-center gap-2">{action}</div>}
    </div>
  )
}

// ---- code / JSON block ---------------------------------------------------------

function pretty(value: unknown): string {
  if (typeof value !== 'string') return JSON.stringify(value, null, 2) ?? String(value)
  try {
    return JSON.stringify(JSON.parse(value), null, 2)
  } catch {
    return value // not JSON: show it as given
  }
}

/** Monospaced, scrollable text with a copy button. Objects and JSON strings
 *  are pretty-printed; anything else is shown as given. */
export function CodeBlock({ value, label, maxHeight = 360, className }: { value: unknown; label?: string; maxHeight?: number; className?: string }) {
  const text = useMemo(() => pretty(value), [value])
  const [copied, setCopied] = useState(false)
  const copy = () => {
    void navigator.clipboard.writeText(text).then(
      () => {
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1400)
      },
      () => setCopied(false),
    )
  }
  return (
    <div data-slot="code-block" className={cn('relative overflow-hidden rounded-[var(--r-md)] border border-hair bg-sunken', className)}>
      <div className="flex h-9 items-center justify-between border-b border-hair pr-1 pl-3">
        <span className="caption">{label ?? 'JSON'}</span>
        <button type="button" className="tool !h-7 !min-w-7 !px-1.5" onClick={copy} aria-label={copied ? 'Copied' : `Copy ${label ?? 'text'}`} title="Copy">
          {copied ? <IconCheck /> : <IconCopy />}
        </button>
      </div>
      <pre className="overflow-auto px-3 py-2.5 font-mono text-[12px] leading-5 whitespace-pre text-ink" style={{ maxHeight }}>
        {text}
      </pre>
    </div>
  )
}

// ---- data table ------------------------------------------------------------------

export interface Column<T> {
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  /** Numbers and dates align right. */
  align?: 'left' | 'right'
  /** A CSS width for the column, e.g. '96px' or '20%'. */
  width?: string
  /** Hide below this pane width (container query), for secondary columns. */
  hideBelow?: 'sm' | 'md'
  className?: string
}

/** A real table: hairline rows, tabular numbers. Rows can link (rowHref) or
 *  select (onSelect, for a list/detail split); both are keyboard reachable.
 *  With maxHeight the table scrolls inside its own box under a sticky header,
 *  and keeps the selected row in view, so a long list leaves room below it. */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  rowHref,
  onSelect,
  selectedKey,
  caption,
  empty,
  maxHeight,
  className,
}: {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  rowHref?: (row: T) => string
  onSelect?: (row: T) => void
  selectedKey?: string | null
  /** Names the table for screen readers. */
  caption: string
  empty?: ReactNode
  /** A CSS max-height: the rows scroll inside the table's box. */
  maxHeight?: string
  className?: string
}) {
  const box = useRef<HTMLDivElement>(null)
  // A bounded table scrolls only itself, so the selected row (from a link or a
  // click) is brought into view without moving the page.
  useLayoutEffect(() => {
    const el = box.current
    if (!maxHeight || !el || selectedKey == null) return
    const row = el.querySelector<HTMLElement>('tbody tr[aria-selected="true"]')
    if (!row) return
    const head = el.querySelector('thead')?.getBoundingClientRect().height ?? 0
    const top = row.offsetTop - head
    const bottom = row.offsetTop + row.offsetHeight - el.clientHeight
    if (el.scrollTop > top) el.scrollTop = top
    else if (el.scrollTop < bottom) el.scrollTop = bottom
  }, [maxHeight, selectedKey, rows.length])
  const hide = (c: Column<T>) => (c.hideBelow === 'sm' ? 'hidden @min-[560px]:table-cell' : c.hideBelow === 'md' ? 'hidden @min-[760px]:table-cell' : '')
  const act = (row: T) => {
    if (onSelect) onSelect(row)
    else if (rowHref) window.location.hash = rowHref(row).replace(/^#/, '')
  }
  const interactive = Boolean(onSelect || rowHref)
  const onKey = (e: KeyboardEvent, row: T) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      act(row)
    }
  }
  if (rows.length === 0 && empty) return <>{empty}</>
  return (
    <div
      ref={box}
      data-slot="data-table"
      className={cn('@container rounded-[var(--r-lg)] border border-hair bg-surface', maxHeight ? 'overflow-auto' : 'overflow-x-auto', className)}
      style={maxHeight ? { maxHeight } : undefined}
    >
      <table className="w-full border-collapse text-[14px] leading-5">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                style={c.width ? { width: c.width } : undefined}
                className={cn(
                  'h-9 border-b border-hair bg-sunken px-4 text-[12px] leading-4 font-medium whitespace-nowrap text-ink-2',
                  maxHeight && 'sticky top-0 z-[1]',
                  c.align === 'right' ? 'text-right' : 'text-left',
                  hide(c),
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const k = rowKey(row)
            const selected = selectedKey === k
            return (
              <tr
                key={k}
                tabIndex={interactive ? 0 : undefined}
                aria-selected={onSelect ? selected : undefined}
                onClick={interactive ? () => act(row) : undefined}
                onKeyDown={interactive ? (e) => onKey(e, row) : undefined}
                className={cn(
                  'border-b border-hair last:border-b-0',
                  interactive && 'cursor-pointer transition-colors duration-[var(--dur-1)] hover:bg-wash focus-visible:-outline-offset-2',
                  selected && 'bg-[var(--bg-active)] hover:bg-[var(--bg-active)]',
                )}
              >
                {columns.map((c, i) => (
                  <td key={c.key} className={cn('h-11 px-4 py-2 align-middle', c.align === 'right' && 'num text-right whitespace-nowrap', i === 0 && 'font-medium text-ink', hide(c), c.className)}>
                    {i === 0 && rowHref && !onSelect ? (
                      <a href={rowHref(row)} tabIndex={-1} className="text-ink no-underline">
                        {c.cell(row)}
                      </a>
                    ) : (
                      c.cell(row)
                    )}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ---- list / detail split -----------------------------------------------------------

/** A list on the left and the selected item's detail on the right. The detail
 *  stays in view while the list scrolls. Below 880px of pane width the two
 *  stack in reading and focus order: `listHeader` (a search field, say), then
 *  the list in a box of bounded height that scrolls itself, then the detail. */
export function SplitView({
  list,
  listHeader,
  detail,
  listWidth = 380,
  className,
}: {
  list: ReactNode
  listHeader?: ReactNode
  detail: ReactNode
  listWidth?: number
  className?: string
}) {
  return (
    <div className={cn('@container', className)}>
      <div className="flex flex-col gap-4 @min-[880px]:grid @min-[880px]:items-start" style={{ gridTemplateColumns: `${listWidth}px minmax(0, 1fr)` }}>
        <div className="min-w-0">
          {listHeader}
          <div data-slot="split-list" className="max-h-[min(320px,40vh)] overflow-y-auto rounded-[var(--r-lg)] @min-[880px]:max-h-none @min-[880px]:overflow-visible">
            {list}
          </div>
        </div>
        <div className="min-w-0 @min-[880px]:sticky @min-[880px]:top-[calc(var(--chrome-h)+12px)]">{detail}</div>
      </div>
    </div>
  )
}

/** The detail side of a split: a raised panel with a header and scrolling body. */
export function DetailPanel({ title, meta, actions, children, className }: { title: ReactNode; meta?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <article className={cn('panel min-w-0 overflow-hidden', className)}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-hair px-5 py-4">
        <div className="min-w-0">
          <h2 className="break-words">{title}</h2>
          {meta && <div className="label mt-1">{meta}</div>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </header>
      <div className="px-5 py-4">{children}</div>
    </article>
  )
}

/** Label / value pairs in a detail panel. */
export function KeyValues({ items, className }: { items: [ReactNode, ReactNode][]; className?: string }) {
  return (
    <dl className={cn('grid grid-cols-[minmax(96px,max-content)_minmax(0,1fr)] gap-x-6 gap-y-2', className)}>
      {items.map(([k, v], i) => (
        <div key={i} className="contents">
          <dt className="label">{k}</dt>
          <dd className="min-w-0 break-words text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
