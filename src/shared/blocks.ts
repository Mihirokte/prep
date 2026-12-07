import type { Content, Lesson } from './types'

// Lint for the rich fenced blocks a lesson can carry (mermaid sequence
// diagrams, stack, bars, recall, check). Pure, and the same rules the renderer
// parses by, so a malformed block is caught before it is written: by
// scripts/build-content.ts for authored lessons, and by the assistant for
// lessons it writes.
//
// Diagrams are static. The only diagram is a Mermaid sequenceDiagram; the old
// animated `flow` and `steps` blocks are errors (write a sequence diagram, a
// numbered list or a table instead), and so is Mermaid flowchart/graph source
// in a fence of any language.

export interface BlockLint {
  errors: string[]
  warnings: string[]
}

/** Fence languages that are no longer allowed, with what to write instead. */
export const RETIRED_BLOCKS: Record<string, string> = {
  flow: 'flow diagrams are retired: write a mermaid sequenceDiagram if actors exchange messages, otherwise a numbered list or a table',
  steps: 'steps blocks are retired: write a numbered list',
}

/** A Mermaid flowchart header (`flowchart TD`, `graph LR`, or bare
 *  `flowchart` / `graph`) on a line of its own. Flowcharts are retired in
 *  every fence, whatever its language: hiding one in a `text` block still
 *  puts a flowing diagram's source on the page. */
const FLOWCHART_HEADER = /^[ \t]*(?:flowchart|graph)(?:[ \t]+(?:TD|TB|BT|LR|RL))?[ \t]*;?[ \t]*$/m
export const FLOWCHART_SOURCE =
  'Mermaid flowchart/graph source is retired in any fence: write a mermaid sequenceDiagram if actors exchange messages, otherwise a numbered list or a table'

/** True when a fenced block's text carries Mermaid flowchart source. */
export function hasFlowchartSource(text: string): boolean {
  return FLOWCHART_HEADER.test(text)
}

function fences(md: string): { lang: string; text: string }[] {
  return [...md.matchAll(/```(\w*)\n([\s\S]*?)```/g)].map((m) => ({ lang: m[1], text: m[2] }))
}

// Words the Mermaid sequence grammar reserves; a participant id equal to one
// of them breaks the parse.
const MERMAID_KEYWORDS = new Set(
  'sequencediagram participant actor as note over left right of loop alt else opt par and rect critical break end box autonumber activate deactivate title link links create destroy'.split(' '),
)
const SEQ_ID = '[A-Za-z][A-Za-z0-9_]*'
const SEQ_PARTICIPANT = new RegExp(`^participant\\s+(${SEQ_ID})(?:\\s+as\\s+(.+))?$`)
const SEQ_NOTE = new RegExp(`^Note\\s+(?:over|left of|right of)\\s+(${SEQ_ID}(?:\\s*,\\s*${SEQ_ID})?)\\s*:\\s*(.+)$`)
const SEQ_MESSAGE = new RegExp(`^(${SEQ_ID})\\s*(-->>|->>|-->|->)\\s*(${SEQ_ID})\\s*:\\s*(.+)$`)
/** Frames that show control flow, and the divider each one allows. */
const SEQ_FRAMES: Record<string, string | null> = { alt: 'else', opt: null, loop: null, par: 'and' }
const SEQ_FRAME = /^(alt|opt|loop|par)(?:\s+(.*))?$/
const SEQ_DIVIDER = /^(else|and)(?:\s+(.*))?$/

/** A strict line grammar for the Mermaid `sequenceDiagram` subset lessons use:
 *  a `sequenceDiagram` header, then `participant X` / `participant X as Label`,
 *  messages `X->>Y: text` (also `-->>`, `->`, `-->`), `Note over X: text`
 *  (also `Note over X,Y`, `left of`, `right of`), `%%` comments, and the
 *  control-flow frames: `alt cond` / `else cond` / `end` for alternatives,
 *  `opt cond` / `end` for an optional step, `loop cond` / `end` for a
 *  repeat, and `par label` / `and label` / `end` for parallel steps. Frames
 *  nest, every frame needs a label, and every frame must close. Every line
 *  of this subset is valid Mermaid, so a block that passes also parses in
 *  Mermaid. Returns the errors and the distinct participants. */
export function lintSequence(src: string): { errors: string[]; participants: string[] } {
  const errors: string[] = []
  const participants: string[] = []
  const add = (id: string) => {
    if (MERMAID_KEYWORDS.has(id.toLowerCase())) errors.push(`participant id "${id}" is a Mermaid keyword`)
    if (!participants.includes(id)) participants.push(id)
  }
  const text = (t: string, line: string) => {
    // ";" ends a Mermaid statement and "#" starts an entity code: both break a message.
    if (/[;#]/.test(t)) errors.push(`";" or "#" in text breaks Mermaid: "${line}"`)
  }
  const lines = src.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('%%'))
  if (lines[0] !== 'sequenceDiagram') errors.push('the first line must be "sequenceDiagram"')
  let m: RegExpExecArray | null
  // Open frames, innermost last, and whether each has a step inside its
  // current branch yet (an empty branch says nothing).
  const open: { type: string; steps: number }[] = []
  const step = () => {
    const top = open[open.length - 1]
    if (top) top.steps++
  }
  for (const line of lines.slice(1)) {
    if ((m = SEQ_PARTICIPANT.exec(line))) {
      add(m[1])
      if (m[2]) text(m[2], line)
    } else if ((m = SEQ_NOTE.exec(line))) {
      for (const id of m[1].split(',')) add(id.trim())
      text(m[2], line)
      step()
    } else if ((m = SEQ_MESSAGE.exec(line))) {
      add(m[1])
      add(m[3])
      text(m[4], line)
      step()
    } else if ((m = SEQ_FRAME.exec(line))) {
      const label = (m[2] ?? '').trim()
      if (!label) errors.push(`"${m[1]}" needs a label saying when it applies: "${line}"`)
      else text(label, line)
      step()
      open.push({ type: m[1], steps: 0 })
    } else if ((m = SEQ_DIVIDER.exec(line))) {
      const top = open[open.length - 1]
      const label = (m[2] ?? '').trim()
      if (!top || SEQ_FRAMES[top.type] !== m[1]) errors.push(`"${m[1]}" outside ${m[1] === 'else' ? 'an alt' : 'a par'} frame: "${line}"`)
      else {
        if (top.steps === 0) errors.push(`an empty branch before "${line}"`)
        top.steps = 0
      }
      if (!label) errors.push(`"${m[1]}" needs a label saying when it applies: "${line}"`)
      else text(label, line)
    } else if (line === 'end') {
      const top = open.pop()
      if (!top) errors.push('"end" with no open frame')
      else if (top.steps === 0) errors.push(`an empty ${top.type} frame or branch`)
    } else errors.push(`unsupported line "${line}" (allowed: participant, X->>Y: text, X-->>Y: text, Note over X: text, alt/else/opt/loop/par/and ... end)`)
  }
  for (const f of open) errors.push(`"${f.type}" frame is never closed with "end"`)
  if (participants.length < 2) errors.push(`needs at least 2 participants, has ${participants.length}`)
  return { errors, participants }
}

/** Check every rich block in one markdown text. `at` prefixes each message. */
export function lintBlocks(md: string, at: string): BlockLint {
  const errors: string[] = []
  const warnings: string[] = []
  for (const { lang, text } of fences(md)) {
    const where = `${at} (${lang})`
    if (hasFlowchartSource(text)) {
      errors.push(`${where}: ${FLOWCHART_SOURCE}`)
    } else if (lang in RETIRED_BLOCKS) {
      errors.push(`${where}: ${RETIRED_BLOCKS[lang]}`)
    } else if (lang === 'stack' || lang === 'bars') {
      const rows = text.split('\n').filter((l) => l.includes('|') && !/^(title|unit):/i.test(l.trim()))
      if (rows.length < 2 || rows.length > 8) errors.push(`${where}: needs 2 to 8 rows, has ${rows.length}`)
      for (const r of rows)
        if (!Number.isFinite(Number(r.split('|')[1]?.trim().replace(/,/g, ''))))
          errors.push(`${where}: non-numeric value in "${r}"`)
    } else if (lang === 'recall') {
      const q = (text.match(/^Q:/gm) ?? []).length
      const a = (text.match(/^A:/gm) ?? []).length
      if (q !== a || q < 2) errors.push(`${where}: ${q} questions, ${a} answers`)
    } else if (lang === 'mermaid') {
      const seq = lintSequence(text)
      for (const e of seq.errors) errors.push(`${where}: ${e}`)
      if (seq.participants.length > 6) warnings.push(`${where}: ${seq.participants.length} participants (max 6)`)
    } else if (lang === 'check') {
      const c = parseCheck(text)
      if (!c) errors.push(`${where}: needs "Q: ...", 2 to 5 option lines ("- wrong", "* right", exactly one "*") and "Why: ..."`)
      else {
        const lens = c.options.map((o) => o.text.split(/\s+/).length)
        if (Math.max(...lens) - Math.min(...lens) > 4) warnings.push(`${where}: option lengths differ a lot; the longest one gives the answer away`)
      }
    }
  }
  return { errors, warnings }
}

export interface CheckSpec {
  q: string
  options: { text: string; right: boolean }[]
  why: string
}

/** ```check — one question with options and an explanation:
 *  "Q: ...", then "- wrong" / "* right" lines (exactly one right), then "Why: ...". */
export function parseCheck(src: string): CheckSpec | null {
  let q = ''
  let why = ''
  let mode: 'q' | 'why' | 'opt' | null = null
  const options: { text: string; right: boolean }[] = []
  for (const raw of src.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const mq = /^Q\s*:\s*(.*)$/.exec(line)
    const mw = /^Why\s*:\s*(.*)$/i.exec(line)
    const mo = /^([-*])\s+(.+)$/.exec(line)
    if (mq) {
      q = mq[1]
      mode = 'q'
    } else if (mw) {
      why = mw[1]
      mode = 'why'
    } else if (mo && mode !== 'why') {
      options.push({ text: mo[2].trim(), right: mo[1] === '*' })
      mode = 'opt'
    } else if (mode === 'q') q += ` ${line}`
    else if (mode === 'why') why += ` ${line}`
    else if (mode === 'opt') options[options.length - 1].text += ` ${line}`
  }
  const right = options.filter((o) => o.right).length
  if (!q.trim() || !why.trim() || options.length < 2 || options.length > 5 || right !== 1) return null
  return { q: q.trim(), options, why: why.trim() }
}

function lessonsById(c: Content): Map<string, Lesson> {
  const m = new Map<string, Lesson>()
  for (const co of c.courses) for (const ch of co.chapters) for (const l of ch.lessons) m.set(l.id, l)
  return m
}

/** Block errors in lessons that are new or whose text changed between two
 *  stores. Lessons nobody touched are never re-judged. */
export function lintChangedLessons(before: Content, after: Content): string[] {
  const old = lessonsById(before)
  const errors: string[] = []
  for (const [id, l] of lessonsById(after)) {
    const prev = old.get(id)
    if (prev && prev.body === l.body && prev.deeper === l.deeper) continue
    errors.push(...lintBlocks(l.body ?? '', `lesson ${id} body`).errors)
    if (l.deeper) errors.push(...lintBlocks(l.deeper, `lesson ${id} deeper`).errors)
  }
  return errors
}
