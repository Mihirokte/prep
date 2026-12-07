import { useMemo } from 'react'
import { useFontsReady, useWidth, wrapText } from './hooks'

// ```mermaid sequenceDiagram, drawn once and in full. Nothing animates: every
// participant, message, note and frame is on the page from the first paint, in
// the theme's colours. The subset covers what the lessons use: participant and
// actor (with "as" labels), the solid, dotted, cross and async arrows with
// optional activation marks, notes over, left of or right of a participant,
// the loop / alt / else / opt / par / and / critical / option / break / rect
// frames, autonumber, and %% comments. Anything else is skipped, so a newer
// line never breaks the diagram.

type Arrow = 'solid' | 'dotted'

export type SeqItem =
  | { kind: 'msg'; from: string; to: string; text: string; line: Arrow; head: 'arrow' | 'open' | 'cross'; n?: number }
  | { kind: 'note'; over: string[]; side: 'over' | 'left' | 'right'; text: string }
  | { kind: 'start'; type: string; text: string }
  | { kind: 'else'; type: string; text: string }
  | { kind: 'end' }

export interface Sequence {
  actors: string[]
  items: SeqItem[]
  title?: string
}

const BLOCKS = new Set(['loop', 'alt', 'opt', 'par', 'critical', 'break', 'rect'])
const DIVIDERS = new Set(['else', 'and', 'option'])

export function parseSequence(src: string): Sequence {
  const actors: string[] = []
  const alias: Record<string, string> = {}
  const items: SeqItem[] = []
  let numbered = false
  let n = 0
  let title: string | undefined
  const name = (id: string) => alias[id] ?? id
  const add = (label: string) => {
    if (!actors.includes(label)) actors.push(label)
  }
  for (const raw of src.split('\n')) {
    const line = raw.trim()
    if (!line || line.startsWith('%%') || line === 'sequenceDiagram') continue
    let m: RegExpExecArray | null
    if (/^autonumber\b/.test(line)) numbered = true
    else if ((m = /^title\s*:?\s*(.+)$/.exec(line))) title = m[1].trim()
    else if ((m = /^(?:participant|actor)\s+(.+?)(?:\s+as\s+(.+))?$/.exec(line))) {
      const label = (m[2] ?? m[1]).trim()
      alias[m[1].trim()] = label
      add(label)
    } else if ((m = /^Note\s+(over|left of|right of)\s+([^:]+):\s*(.*)$/i.exec(line))) {
      const over = m[2].split(',').map((s) => name(s.trim())).filter(Boolean)
      over.forEach(add)
      const side = m[1].toLowerCase().startsWith('left') ? 'left' : m[1].toLowerCase().startsWith('right') ? 'right' : 'over'
      items.push({ kind: 'note', over, side, text: m[3].trim() })
    } else if ((m = /^(\w+)\b\s*(.*)$/.exec(line)) && BLOCKS.has(m[1])) {
      items.push({ kind: 'start', type: m[1], text: m[1] === 'rect' ? '' : m[2].trim() })
    } else if ((m = /^(\w+)\b\s*(.*)$/.exec(line)) && DIVIDERS.has(m[1])) {
      items.push({ kind: 'else', type: m[1], text: m[2].trim() })
    } else if (line === 'end') items.push({ kind: 'end' })
    else if (/^(activate|deactivate|create|destroy|box|link|links|properties|details)\b/.test(line)) continue
    else if ((m = /^(.+?)\s*(-->>|->>|-->|->|--x|-x|--\)|-\))\s*[+-]?\s*(.+?)\s*:\s*(.*)$/.exec(line))) {
      const from = name(m[1].trim())
      const to = name(m[3].trim())
      add(from)
      add(to)
      const arrow = m[2]
      items.push({
        kind: 'msg',
        from,
        to,
        text: m[4].trim(),
        line: arrow.startsWith('--') ? 'dotted' : 'solid',
        head: arrow.endsWith('x') ? 'cross' : arrow.endsWith(')') || !arrow.endsWith('>>') ? 'open' : 'arrow',
        n: numbered ? ++n : undefined,
      })
    }
  }
  // A stray `end` is dropped and an unclosed frame is closed at the bottom,
  // so a typo never hides the rest of the diagram.
  const out: SeqItem[] = []
  let open = 0
  for (const it of items) {
    if (it.kind === 'start') open++
    else if (it.kind === 'end') {
      if (open === 0) continue
      open--
    } else if (it.kind === 'else' && open === 0) continue
    out.push(it)
  }
  for (; open > 0; open--) out.push({ kind: 'end' })
  return { actors, items: out, title }
}

const PAD = 16
const HEAD_H = 36
const LH = 20
const FONT = '14px Inter, system-ui, sans-serif'
const SMALL = '12px Inter, system-ui, sans-serif'

interface Row {
  it: SeqItem
  y: number
  h: number
  lines: string[]
  depth: number
}

export default function SequenceDiagram({ chart }: { chart: string }) {
  const fonts = useFontsReady()
  const seq = useMemo(() => parseSequence(chart), [chart])
  const [wrapRef, W] = useWidth<HTMLDivElement>()
  const { actors, items } = seq

  const lay = useMemo(() => {
    if (!W || !fonts || actors.length === 0) return null
    // Columns share the width up to 240px each; a two-party diagram stays
    // compact and centred instead of stretching across the column.
    const colW = Math.max(132, Math.min(240, Math.floor((W - PAD * 2) / actors.length)))
    const width = Math.max(W, colW * actors.length + PAD * 2)
    const left = Math.max(PAD, Math.floor((width - colW * actors.length) / 2))
    const x = (a: string) => left + colW * actors.indexOf(a) + colW / 2
    let y = HEAD_H + 20
    let depth = 0
    const rows: Row[] = []
    const span = colW * actors.length
    // A frame's condition wraps inside the frame, beside its tag.
    const frameLabel = (type: string, text: string, d: number) =>
      text ? wrapText(`[${text}]`, Math.max(80, span - (4 + d * 8) * 2 - tagWidth(type) - 32), SMALL) : []
    for (const it of items) {
      if (it.kind === 'start') {
        const lines = frameLabel(it.type, it.text, depth)
        const h = Math.max(28, lines.length * 16 + 12)
        rows.push({ it, y, h, lines, depth })
        depth++
        y += h + 4
      } else if (it.kind === 'else') {
        const lines = frameLabel(it.type, it.text || it.type, depth - 1)
        const h = Math.max(24, lines.length * 16 + 8)
        rows.push({ it, y, h, lines, depth: depth - 1 })
        y += h + 4
      } else if (it.kind === 'end') {
        depth = Math.max(0, depth - 1)
        rows.push({ it, y, h: 8, lines: [], depth })
        y += 14
      } else if (it.kind === 'note') {
        const xs = it.over.map(x)
        const span = Math.max(...xs) - Math.min(...xs)
        const w = Math.min(width - PAD * 2, Math.max(colW - 24, span + colW - 24))
        const lines = wrapText(it.text, w - 24, SMALL)
        const h = lines.length * 16 + 16
        rows.push({ it, y, h, lines, depth })
        y += h + 12
      } else {
        const span = Math.max(1, Math.abs(actors.indexOf(it.to) - actors.indexOf(it.from)))
        const self = it.from === it.to
        const label = it.n ? `${it.n}. ${it.text}` : it.text
        const lines = wrapText(label, Math.max(80, self ? colW - 52 : span * colW - 28), FONT)
        const h = lines.length * LH + (self ? 28 : 14)
        rows.push({ it, y, h, lines, depth })
        y += h + 12
      }
    }
    return { colW, width, height: y + 8, x, rows, left, span }
  }, [W, fonts, actors, items])

  if (actors.length < 1) return <pre className="diagram my-8 p-4">{chart}</pre>

  const summary = `Sequence diagram between ${actors.join(', ')}`

  return (
    <figure className="diagram my-8" data-diagram="sequence">
      {seq.title && <figcaption className="label border-b border-hair px-4 py-2 text-ink">{seq.title}</figcaption>}
      <div ref={wrapRef} className="w-full overflow-x-auto">
        {lay && (
          <svg width={lay.width} height={lay.height} viewBox={`0 0 ${lay.width} ${lay.height}`} role="img" aria-label={summary} className="block">
            <defs>
              <marker id="sq-head" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto" markerUnits="userSpaceOnUse">
                <path d="M0 0L9 4.5L0 9z" fill="var(--text)" />
              </marker>
              <marker id="sq-open" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto" markerUnits="userSpaceOnUse">
                <path d="M0 0L9 4.5L0 9" fill="none" stroke="var(--text)" strokeWidth="1.25" />
              </marker>
              <marker id="sq-cross" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto" markerUnits="userSpaceOnUse">
                <path d="M1 1L9 9M9 1L1 9" stroke="var(--text)" strokeWidth="1.5" />
              </marker>
            </defs>
            {actors.map((a) => {
              const cx = lay.x(a)
              return (
                <g key={a}>
                  <line x1={cx} y1={HEAD_H + 4} x2={cx} y2={lay.height - 4} stroke="var(--line-strong)" strokeDasharray="3 4" />
                  <rect x={cx - lay.colW / 2 + 8} y={4} width={lay.colW - 16} height={HEAD_H - 4} rx={8} fill="var(--bg-sunken)" stroke="var(--edge)" />
                  <text x={cx} y={4 + (HEAD_H - 4) / 2 + 5} textAnchor="middle" fontSize={14} fontWeight={600}>
                    {wrapText(a, lay.colW - 32, FONT)[0]}
                  </text>
                </g>
              )
            })}
            {frames(lay.rows, lay.left, lay.span)}
            {lay.rows.map((r, i) => {
              const it = r.it
              if (it.kind === 'note') {
                const xs = it.over.map(lay.x)
                const lo = Math.min(...xs)
                const hi = Math.max(...xs)
                const w = Math.min(lay.width - PAD * 2, Math.max(lay.colW - 24, hi - lo + lay.colW - 24))
                const cx = it.side === 'left' ? lo - lay.colW / 4 : it.side === 'right' ? hi + lay.colW / 4 : (lo + hi) / 2
                const left = Math.max(PAD, Math.min(lay.width - PAD - w, cx - w / 2))
                return (
                  <g key={i}>
                    <rect x={left} y={r.y} width={w} height={r.h} rx={6} fill="var(--bg-raised)" stroke="var(--edge)" />
                    {r.lines.map((ln, k) => (
                      <text key={k} x={left + w / 2} y={r.y + 20 + k * 16} textAnchor="middle" fontSize={12}>
                        {ln}
                      </text>
                    ))}
                  </g>
                )
              }
              if (it.kind !== 'msg') return null
              const x1 = lay.x(it.from)
              const x2 = lay.x(it.to)
              const self = x1 === x2
              const ay = r.y + r.lines.length * LH + 6
              const marker = it.head === 'cross' ? 'url(#sq-cross)' : it.head === 'open' ? 'url(#sq-open)' : 'url(#sq-head)'
              const dir = x2 > x1 ? 1 : -1
              return (
                <g key={i}>
                  {r.lines.map((ln, k) => (
                    <text key={k} x={self ? x1 + 12 : (x1 + x2) / 2} y={r.y + 14 + k * LH} textAnchor={self ? 'start' : 'middle'} fontSize={14}>
                      {ln}
                    </text>
                  ))}
                  {self ? (
                    <path d={`M${x1} ${ay}H${x1 + 36}V${ay + 14}H${x1 + 4}`} fill="none" stroke="var(--text)" strokeWidth={1.25} strokeDasharray={it.line === 'dotted' ? '5 4' : undefined} markerEnd={marker} />
                  ) : (
                    <line x1={x1 + dir * 2} y1={ay} x2={x2 - dir * 3} y2={ay} stroke="var(--text)" strokeWidth={1.25} strokeDasharray={it.line === 'dotted' ? '5 4' : undefined} markerEnd={marker} />
                  )}
                </g>
              )
            })}
          </svg>
        )}
      </div>
      {/* The same diagram as text, for screen readers and text search. */}
      <ol className="sr-only">
        {items.map((it, i) =>
          it.kind === 'msg' ? (
            <li key={i}>
              {it.from} to {it.to}: {it.text}
            </li>
          ) : it.kind === 'note' ? (
            <li key={i}>
              Note on {it.over.join(' and ')}: {it.text}
            </li>
          ) : it.kind === 'start' || it.kind === 'else' ? (
            <li key={i}>
              {it.type} {it.text}
            </li>
          ) : null,
        )}
      </ol>
    </figure>
  )
}

/** Width of a frame's corner tag ("alt", "loop"), at the 12px label size. */
const tagWidth = (type: string) => type.length * 8 + 16

/** The loop / alt / opt ... frames: a labelled box from each start row to its
 *  end row, inset by nesting depth, with dashed dividers at else / and. The
 *  frame and its tag use the control-edge colour, so a frame reads as a
 *  boundary and never as one more lifeline. */
function frames(rows: Row[], left: number, span: number) {
  const out: React.ReactNode[] = []
  const stack: { row: Row; dividers: Row[] }[] = []
  rows.forEach((r, i) => {
    if (r.it.kind === 'start') stack.push({ row: r, dividers: [] })
    else if (r.it.kind === 'else') stack[stack.length - 1]?.dividers.push(r)
    else if (r.it.kind === 'end') {
      const open = stack.pop()
      if (!open || open.row.it.kind !== 'start') return
      const inset = 4 + open.row.depth * 8
      const x = left + inset
      const w = span - inset * 2
      const y = open.row.y
      const h = r.y + r.h - y
      const tag = open.row.it.type
      const tagW = tagWidth(tag)
      out.push(
        <g key={`f${i}`} data-frame={tag}>
          <rect x={x} y={y} width={w} height={h} rx={6} fill="none" stroke="var(--edge)" />
          <path d={`M${x} ${y + 22}H${x + tagW}L${x + tagW + 8} ${y + 14}V${y}`} fill="none" stroke="var(--edge)" />
          <text x={x + 8} y={y + 16} fontSize={12} fontWeight={600}>
            {tag}
          </text>
          {open.row.lines.map((ln, k) => (
            <text key={k} x={x + tagW + 16} y={y + 16 + k * 16} fontSize={12} className="lbl">
              {ln}
            </text>
          ))}
          {open.dividers.map((d, k) => (
            <g key={k}>
              <line x1={x} y1={d.y + 4} x2={x + w} y2={d.y + 4} stroke="var(--edge)" strokeDasharray="5 4" />
              {d.lines.map((ln, j) => (
                <text key={j} x={x + 8} y={d.y + 20 + j * 16} fontSize={12} className="lbl">
                  {ln}
                </text>
              ))}
            </g>
          ))}
        </g>,
      )
    }
  })
  return out
}
