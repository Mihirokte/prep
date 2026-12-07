import type { Pattern } from '../../shared/types'
import { useModel } from '../model/context'
import { useAppSelector } from '../store'
import { Difficulty, StatusDot } from '../components/ui'
import Markdown, { InlineMarkdown } from '../components/Markdown'
import { NotFound, BackLink } from '../components/nav'
import { Badge } from '../ui/layout'
import { pixelText } from '../components/pixelText'
import TraceTable from '../components/blocks/TraceTable'
import { Num, useDsaCurriculum } from '../components/curriculum'
import { traceFor } from '../../shared/traces'
import { IconForward } from '../ui/icons'
import { DsaList } from './Dsa'

// A DSA module: one pattern, read like a lesson. What it is and when to reach
// for it, a static trace of it running on a small input, how it works, its
// template and failure modes, then the module's numbered problems and the
// next module.

/** #/patterns is the DSA curriculum: the patterns are its modules. */
export function PatternIndex() {
  return <DsaList />
}

export function PatternPage({ patternKey }: { patternKey: string }) {
  const m = useModel()
  const dsa = useDsaCurriculum()
  const problems = useAppSelector((s) => s.progress.problems)
  const pat = m.findPattern(patternKey)
  const idx = dsa.modules.findIndex((x) => x.key === patternKey)
  if (!pat || idx < 0) return <NotFound />
  const mod = dsa.modules[idx]
  const next = dsa.modules[idx + 1]
  const trace = traceFor(pat.key)
  const statusOf = (id: string) => problems[id]?.status ?? 'none'
  const solved = mod.problems.filter((p) => statusOf(p.id) === 'solved').length

  return (
    <div className="mx-auto max-w-[760px] pt-8">
      <BackLink href="#/dsa">DSA / {pixelText(mod.family)}</BackLink>
      <h1 className="text-balance">
        <span className="num text-ink-2">{mod.number}</span> {pixelText(pat.name)}
      </h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        {pat.canonical && <Badge>core 16</Badge>}
        <span className="label num">
          Module {mod.number} of {dsa.modules.length}
        </span>
        <span className="label num">
          {mod.problems.length} {mod.problems.length === 1 ? 'problem' : 'problems'}, {solved} solved
        </span>
      </div>

      <div className="md mt-8">
        <p>{pixelText(pat.essence)}</p>
      </div>

      <section className="mt-10" aria-labelledby="cues">
        <h2 id="cues" className="mb-3">
          Reach for it when
        </h2>
        <div className="md">
          <ul>
            {pat.cues.map((cue) => (
              <li key={cue}>
                <InlineMarkdown body={cue} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {trace && (
        <section className="mt-10" aria-labelledby="trace">
          <h2 id="trace">Trace it by hand</h2>
          <p className="label mt-1">Every row is one step of the code below, with each variable's value after it. Values that changed on that step are in bold.</p>
          <TraceTable trace={trace} />
        </section>
      )}

      <section className="mt-10" aria-labelledby="how">
        <h2 id="how" className="mb-3">
          How it works
        </h2>
        <Markdown body={pat.mechanism} scope={`pm-${pat.key}`} />
      </section>

      <section className="mt-10" aria-labelledby="template">
        <h2 id="template" className="mb-3">
          Code template
        </h2>
        <pre className="overflow-x-auto rounded-[var(--r-md)] border border-hair bg-sunken p-4 text-[14px] leading-6">{pat.template}</pre>
        <p className="mt-3">
          <span className="font-semibold">Cost. </span>
          {pixelText(pat.complexity)}
        </p>
      </section>

      <section className="mt-10" aria-labelledby="pitfalls">
        <h2 id="pitfalls" className="mb-3">
          Where it goes wrong
        </h2>
        <div className="md">
          <ul>
            {pat.pitfalls.map((pit) => (
              <li key={pit}>
                <InlineMarkdown body={pit} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {pat.contrasts && pat.contrasts.length > 0 && (
        <section className="mt-10" aria-labelledby="contrasts">
          <h2 id="contrasts" className="mb-3">
            Do not confuse it with
          </h2>
          <dl className="list">
            {pat.contrasts.map((c) => {
              const other = m.findPattern(c.key)
              const otherMod = dsa.modules.find((x) => x.key === c.key)
              return (
                <div key={c.key} className="px-4 py-3">
                  <dt className="flex items-baseline gap-3">
                    {otherMod && <Num>{otherMod.number}</Num>}
                    <a href={`#/pattern/${c.key}`}>{pixelText(other?.name ?? c.key)}</a>
                  </dt>
                  <dd className="mt-1 text-ink-2">
                    <InlineMarkdown body={c.how} />
                  </dd>
                </div>
              )
            })}
          </dl>
        </section>
      )}

      <section className="mt-14" aria-labelledby="problems">
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 id="problems">Problems</h2>
          <span className="label num">
            {solved}/{mod.problems.length} solved
          </span>
        </div>
        <div className="list">
          {mod.problems.map((p) => (
            <a key={p.id} href={`#/drill/${p.id}`} className="lesson-row" data-problem={p.number}>
              <Num>{p.number}</Num>
              <span className="min-w-0 truncate text-ink">{pixelText(p.title)}</span>
              <span className="flex items-center gap-4">
                <Difficulty value={p.difficulty} className="hidden w-24 sm:inline-flex" />
                <StatusDot status={statusOf(p.id)} className="w-20 text-right capitalize" />
              </span>
            </a>
          ))}
          {mod.revisits.map((r) => (
            <a key={r.id} href={`#/drill/${r.id}`} className="lesson-row">
              <Num>{r.number}</Num>
              <span className="min-w-0 truncate text-ink">
                {pixelText(r.title)} <span className="label">(from module {r.number.slice(0, 2)})</span>
              </span>
              <StatusDot status={statusOf(r.id)} className="w-20 text-right capitalize" />
            </a>
          ))}
          {mod.problems.length + mod.revisits.length === 0 && <p className="px-4 py-6 text-ink-2">No problems mapped to this pattern yet.</p>}
        </div>
      </section>

      {next ? (
        <a href={`#/pattern/${next.key}`} className="group mt-12 flex items-center gap-4 rounded-[var(--r-lg)] border border-hair bg-surface px-5 py-4 no-underline hover:border-hair-strong" data-next-lesson>
          <span className="min-w-0 flex-1">
            <span className="label block">Next module</span>
            <span className="mt-1 flex items-baseline gap-3">
              <Num className="!text-ink">{next.number}</Num>
              <span className="font-semibold text-ink">{pixelText(next.name)}</span>
            </span>
          </span>
          <IconForward className="size-5 shrink-0 text-ink-2 group-hover:text-ink" />
        </a>
      ) : (
        <p className="mt-12 text-ink">This is the last DSA module.</p>
      )}
    </div>
  )
}

/** Pattern chips for the drill page: the reverse mapping. */
export function PatternChips({ problemId }: { problemId: string }) {
  const pats: Pattern[] = useModel().patternsForProblem(problemId)
  if (pats.length === 0) return null
  return (
    <>
      {pats.map((pat) => (
        <a key={pat.key} href={`#/pattern/${pat.key}`} className="chip">
          {pixelText(pat.name)}
        </a>
      ))}
    </>
  )
}
