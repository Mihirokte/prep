import { useState } from 'react'
import type { CheckSpec } from '../../../shared/blocks'
import { cn } from '../../lib/utils'
import { Button } from '../../ui/button'
import { pixelText } from '../pixelText'
import { useInView } from './hooks'

// ```check — a question placed mid-lesson, answered before the reader moves
// on. Picking an option gives immediate feedback and the reason, so a wrong
// mental model surfaces at the paragraph that built it.

export default function CheckBlock({ spec }: { spec: CheckSpec }) {
  const [picked, setPicked] = useState<number | null>(null)
  const [ref, seen] = useInView<HTMLDivElement>(true)
  const done = picked !== null
  const right = done && spec.options[picked].right

  return (
    <section ref={ref} aria-label="Quick check" className={cn('check my-10', seen ? 'rise' : 'opacity-0')}>
      <p className="label mb-2 text-ink">Quick check</p>
      <div>
        <div className="panel px-6 py-5 sm:px-8 sm:py-6">
          <p className="text-[20px] leading-7 font-semibold tracking-[-0.015em]">{pixelText(spec.q)}</p>
          <ul className="m-0 mt-6 flex list-none flex-col gap-2 p-0" role="list">
            {spec.options.map((o, i) => {
              const mine = picked === i
              return (
                <li key={i}>
                  <button
                    type="button"
                    disabled={done}
                    aria-pressed={mine}
                    onClick={() => setPicked(i)}
                    className={cn(
                      'w-full rounded-[var(--r-md)] border px-4 py-3 text-left leading-6 transition-colors duration-[var(--dur-1)]',
                      !done && 'border-hair-strong hover:border-edge hover:bg-wash',
                      done && o.right && 'border-success bg-[color-mix(in_srgb,var(--success)_12%,transparent)] text-ink',
                      done && mine && !o.right && 'border-danger text-danger',
                      done && !mine && !o.right && 'border-hair text-ink-2',
                    )}
                  >
                    {pixelText(o.text)}
                    {done && o.right && <span className="sr-only"> (correct answer)</span>}
                    {done && mine && !o.right && <span className="sr-only"> (your answer, incorrect)</span>}
                  </button>
                </li>
              )
            })}
          </ul>
          {done && (
            <div className="rise mt-6 border-t border-hair pt-6" aria-live="polite">
              <p className={cn('label font-medium', right ? '!text-success' : '!text-danger')}>{right ? 'Correct' : 'Not quite'}</p>
              <p className="mt-2">{pixelText(spec.why)}</p>
              <Button className="mt-6" variant="ghost" size="sm" onClick={() => setPicked(null)}>
                Try again
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
