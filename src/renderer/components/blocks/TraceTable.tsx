import type { Trace } from '../../../shared/trace'
import { cn } from '../../lib/utils'

// A pattern walk-through as a static trace table: the code with numbered lines,
// then one row per step with the value of every variable after it. A value that
// changed on that step is set in ink and semibold; one that stayed the same is
// secondary ink, so the eye follows what moved without any animation.

export default function TraceTable({ trace }: { trace: Trace }) {
  const cols = trace.columns
  return (
    <figure className="panel my-8 overflow-hidden" aria-label={`Trace: ${trace.title}`} data-trace={trace.pattern}>
      <div className="border-b border-hair px-5 py-4">
        <p className="font-semibold text-ink">{trace.title}</p>
        <p className="mt-1 text-ink-2">{trace.setup}</p>
        {trace.input && trace.input.length > 0 && (
          <ul className="mt-2 flex flex-col gap-0.5">
            {trace.input.map((line) => (
              <li key={line} className="font-mono text-[14px] leading-5 text-ink">
                {line}
              </li>
            ))}
          </ul>
        )}
      </div>

      <pre className="overflow-x-auto border-b border-hair bg-sunken px-0 py-3 text-[14px] leading-6" aria-label="Code">
        {trace.code.map((line, i) => (
          <span key={i} className="grid grid-cols-[40px_minmax(0,1fr)]">
            <span className="select-none pr-3 text-right text-ink-2" aria-hidden="true">
              {i + 1}
            </span>
            <code className="whitespace-pre pr-5 text-ink">{line || ' '}</code>
          </span>
        ))}
      </pre>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[14px] leading-5">
          <caption className="sr-only">
            {trace.title}: the value of each variable after every step
          </caption>
          <thead>
            <tr className="border-b border-hair-strong bg-sunken text-left">
              <th scope="col" className="w-12 px-3 py-2 font-semibold">
                Step
              </th>
              <th scope="col" className="w-12 px-3 py-2 font-semibold">
                Line
              </th>
              {cols.map((c) => (
                <th key={c.key} scope="col" className="whitespace-nowrap px-3 py-2 font-mono font-semibold">
                  {c.label}
                </th>
              ))}
              <th scope="col" className="min-w-[240px] px-3 py-2 font-semibold">
                What happens
              </th>
            </tr>
          </thead>
          <tbody>
            {trace.rows.map((r, i) => {
              const prev = trace.rows[i - 1]
              return (
                <tr key={r.step} className={cn('border-b border-hair align-top last:border-b-0', r.hit && 'bg-[var(--accent-tint)]')}>
                  <td className="num px-3 py-2 text-ink-2">{r.step}</td>
                  <td className="num px-3 py-2 text-ink-2">{r.line !== undefined ? r.line + 1 : ''}</td>
                  {cols.map((c) => {
                    const v = r.values[c.key] ?? ''
                    const changed = !prev || prev.values[c.key] !== v
                    return (
                      <td key={c.key} className={cn('whitespace-nowrap px-3 py-2 font-mono', changed ? 'font-semibold text-ink' : 'text-ink-2')}>
                        {v}
                      </td>
                    )
                  })}
                  <td className="px-3 py-2 text-ink">
                    {r.hit && <span className="font-semibold">Key step. </span>}
                    {r.note}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <p className="border-t border-hair px-5 py-3 text-ink">
        <span className="font-semibold">Result. </span>
        {trace.result}
      </p>
    </figure>
  )
}
