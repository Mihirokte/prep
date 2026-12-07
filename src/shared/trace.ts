// Static trace tables for the DSA pattern walk-throughs.
//
// A trace is what you would write on a whiteboard while running an algorithm
// by hand: one row per step, one column per variable, and a short note saying
// what happened. Every row is produced by actually running the algorithm in
// ./traces, so every state shown is one the algorithm really reaches. Nothing
// animates: the table is the whole explanation.

/** One column of a trace: a variable (or a derived view such as "window"). */
export interface TraceColumn {
  key: string
  /** Header text, usually the variable name as it appears in the code. */
  label: string
}

export interface TraceRow {
  /** 1-based step number. */
  step: number
  /** The pseudocode line this step executes (0-based index into `code`), if any. */
  line?: number
  /** The value of every column after this step, already formatted for display. */
  values: Record<string, string>
  /** One plain sentence: what happened and why. */
  note: string
  /** True on the row where the answer is found or the key event happens. */
  hit?: boolean
}

export interface Trace {
  /** The pattern key this trace teaches (matches Pattern.key in the content). */
  pattern: string
  title: string
  /** One line: the input and the question. */
  setup: string
  /** Inputs the table refers to that do not fit in setup (a graph's edges, a grid). */
  input?: string[]
  /** Short pseudocode; rows point into it by `line`. */
  code: string[]
  columns: TraceColumn[]
  rows: TraceRow[]
  /** The final answer, in one sentence. */
  result: string
}

/** Problems with a trace's shape: every row fills every column, steps count
 *  1..n, lines point into the code, and the table stays a readable size. */
export function validateTrace(t: Trace): string[] {
  const errs: string[] = []
  const at = `trace ${t.pattern}`
  if (!t.title.trim() || !t.setup.trim() || !t.result.trim()) errs.push(`${at}: title, setup and result are required`)
  if (t.code.length === 0) errs.push(`${at}: no code`)
  if (t.columns.length === 0 || t.columns.length > 6) errs.push(`${at}: needs 1 to 6 columns, has ${t.columns.length}`)
  const keys = new Set(t.columns.map((c) => c.key))
  if (keys.size !== t.columns.length) errs.push(`${at}: duplicate column keys`)
  if (t.rows.length < 2 || t.rows.length > 40) errs.push(`${at}: needs 2 to 40 rows, has ${t.rows.length}`)
  t.rows.forEach((r, i) => {
    if (r.step !== i + 1) errs.push(`${at}: row ${i + 1} has step ${r.step}`)
    if (r.line !== undefined && (r.line < 0 || r.line >= t.code.length)) errs.push(`${at}: row ${r.step} points at code line ${r.line}`)
    if (!r.note.trim()) errs.push(`${at}: row ${r.step} has no note`)
    for (const k of keys) {
      const v = r.values[k]
      if (typeof v !== 'string') errs.push(`${at}: row ${r.step} has no value for ${k}`)
      else if (v.length > 48) errs.push(`${at}: row ${r.step} value for ${k} is over 48 characters`)
    }
    for (const k of Object.keys(r.values)) if (!keys.has(k)) errs.push(`${at}: row ${r.step} has unknown column ${k}`)
  })
  return errs
}
