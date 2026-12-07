import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useModel } from '../model/context'
import { useAppSelector } from '../store'
import { Difficulty, StatusDot } from '../components/ui'
import { NotFound } from '../components/nav'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { pixelText } from '../components/pixelText'
import { Meter, Num, useDsaCurriculum } from '../components/curriculum'
import { dsaStart, type PatternModule, type PatternProblem } from '../../shared/curriculum'

// DSA as a curriculum: one module per pattern, in the order the patterns build
// on each other, and every problem numbered once (04.02) under the first
// pattern that solves it. Learn the module's pattern, then solve its problems.
// Filters narrow every module at once and survive opening a problem.

interface Filters {
  q: string
  diff: string
  status: string
}
const KEY = 'prep.dsa.filters'
const DEFAULT: Filters = { q: '', diff: 'all', status: 'all' }

const loadFilters = (): Filters => {
  try {
    const raw = JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Partial<Filters>
    return { q: raw.q ?? '', diff: raw.diff ?? 'all', status: raw.status ?? 'all' }
  } catch {
    return DEFAULT
  }
}

function ProblemLine({ p, status }: { p: PatternProblem; status: string }) {
  return (
    <a href={`#/drill/${p.id}`} className="lesson-row" data-problem={p.number}>
      <Num>{p.number}</Num>
      <span className="min-w-0 truncate text-ink">{pixelText(p.title)}</span>
      <span className="flex items-center gap-4">
        <Difficulty value={p.difficulty} className="hidden w-24 sm:inline-flex" />
        <StatusDot status={status} className="w-20 text-right capitalize" />
      </span>
    </a>
  )
}

export function DsaList() {
  const m = useModel()
  const area = m.areas.find((a) => a.key === 'dsa')
  const dsa = useDsaCurriculum()
  const problems = useAppSelector((s) => s.progress.problems)
  const [f, setF] = useState<Filters>(loadFilters)
  const query = useDeferredValue(f.q.trim().toLowerCase())
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => sessionStorage.setItem(KEY, JSON.stringify(f)), [f])

  // `/` jumps to search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.key === '/' && !/INPUT|TEXTAREA/.test(t.tagName) && !t.closest('.cm-editor')) {
        e.preventDefault()
        search.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const statusOf = (id: string) => problems[id]?.status ?? 'none'
  const families = useMemo(() => {
    const out: { name: string; modules: PatternModule[] }[] = []
    for (const mod of dsa.modules) {
      const last = out[out.length - 1]
      if (last?.name === mod.family) last.modules.push(mod)
      else out.push({ name: mod.family, modules: [mod] })
    }
    return out
  }, [dsa])

  if (!area) return <NotFound />
  const all = dsa.modules.flatMap((mod) => mod.problems)
  const solved = all.filter((p) => statusOf(p.id) === 'solved').length
  const start = dsaStart(dsa, statusOf)

  const keep = (p: PatternProblem, mod: PatternModule) => {
    if (f.diff !== 'all' && p.difficulty.toLowerCase() !== f.diff) return false
    if (f.status !== 'all' && statusOf(p.id) !== f.status) return false
    if (query && !`${p.number} ${p.title} ${mod.name}`.toLowerCase().includes(query)) return false
    return true
  }
  const shown = dsa.modules.map((mod) => ({ mod, rows: mod.problems.filter((p) => keep(p, mod)) }))
  const shownCount = shown.reduce((n, s) => n + s.rows.length, 0)
  const dirty = f.q || f.diff !== 'all' || f.status !== 'all'
  const set = (p: Partial<Filters>) => setF((x) => ({ ...x, ...p }))

  return (
    <div className="mx-auto max-w-[880px] pt-8">
      <header>
        <h1>DSA</h1>
        <p className="mt-3 max-w-[62ch] text-[16px] leading-6 text-ink-2">
          One module per pattern. Read the pattern and its trace table, then solve the module's problems in order.
        </p>
        <p className="label num mt-4">
          {dsa.modules.length} patterns, {dsa.total} problems
        </p>
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-center gap-4 rounded-[var(--r-lg)] border border-hair bg-surface p-4 @min-[640px]:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <p className="label num">
              {solved} of {all.length} solved
            </p>
            <div className="mt-2">
              <Meter value={solved} total={all.length} label="DSA progress" />
            </div>
          </div>
          {start && (
            <Button asChild>
              <a href={start.href} className="max-w-full min-w-0" data-dsa-start={start.kind}>
                <span className="min-w-0 truncate">
                  {start.kind === 'pattern' ? 'Start' : 'Continue'} with {start.number} {pixelText(start.title)}
                </span>
              </a>
            </Button>
          )}
        </div>
      </header>

      <section className="mt-12" aria-labelledby="structure">
        <h2 id="structure" className="mb-4">
          Curriculum structure
        </h2>
        <div className="flex flex-col gap-6">
          {families.map((fam) => (
            <div key={fam.name}>
              <p className="label mb-2 px-1">{pixelText(fam.name)}</p>
              <ol className="grid grid-cols-[minmax(0,1fr)] gap-2 @min-[640px]:grid-cols-2 @min-[960px]:grid-cols-3">
                {fam.modules.map((mod) => {
                  const done = mod.problems.filter((p) => statusOf(p.id) === 'solved').length
                  return (
                    <li key={mod.key}>
                      <a className="module-tile h-full" href={`#/pattern/${mod.key}`}>
                        <Num>{mod.number}</Num>
                        <span className="min-w-0 font-medium">{pixelText(mod.name)}</span>
                        <span className="label num">
                          {done}/{mod.problems.length}
                        </span>
                      </a>
                    </li>
                  )
                })}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14" aria-labelledby="full">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="full">Full curriculum</h2>
          <span className="label num">
            {shownCount} of {all.length}
          </span>
        </div>
        <div className="mt-4 flex flex-col gap-3" role="search" aria-label="Filter problems">
          <Input ref={search} placeholder="Search problems, numbers or patterns (press /)" value={f.q} onChange={(e) => set({ q: e.target.value })} aria-label="Search problems" />
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Difficulty">
              <span className="label">Level</span>
              {['easy', 'medium', 'hard'].map((d) => (
                <button key={d} type="button" className="chip capitalize" aria-pressed={f.diff === d} onClick={() => set({ diff: f.diff === d ? 'all' : d })}>
                  {d}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Status">
              <span className="label">Status</span>
              {['none', 'attempted', 'solved', 'revisit'].map((s) => (
                <button key={s} type="button" className="chip capitalize" aria-pressed={f.status === s} onClick={() => set({ status: f.status === s ? 'all' : s })}>
                  {s === 'none' ? 'To do' : s}
                </button>
              ))}
            </div>
            {dirty && (
              <Button variant="link" size="sm" onClick={() => setF(DEFAULT)}>
                Clear filters
              </Button>
            )}
          </div>
        </div>

        {shown.map(({ mod, rows }) => {
          if (rows.length === 0 && (dirty || mod.problems.length === 0)) return null
          const done = mod.problems.filter((p) => statusOf(p.id) === 'solved').length
          return (
            <section key={mod.key} id={`dsa-${mod.number}`} className="mt-10" aria-label={`Module ${mod.number}: ${mod.name}`} data-pattern-group={mod.key}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4">
                <h3 className="min-w-0">
                  <a href={`#/pattern/${mod.key}`} className="text-ink no-underline hover:underline">
                    <span className="text-ink-2">Module {mod.number}</span> {pixelText(mod.name)}
                  </a>
                </h3>
                <span className="label num">
                  {done}/{mod.problems.length} solved
                </span>
              </div>
              <p className="mt-1 mb-3 max-w-[65ch] px-4 text-ink-2">{pixelText(mod.essence)}</p>
              <div className="list" role="list" aria-label={`${mod.name} problems`}>
                {rows.map((p) => (
                  <div role="listitem" key={p.id}>
                    <ProblemLine p={p} status={statusOf(p.id)} />
                  </div>
                ))}
                {!dirty && mod.revisits.length > 0 && (
                  <p className="px-4 py-3 label">
                    Also uses this pattern:{' '}
                    {mod.revisits.map((r, i) => (
                      <span key={r.id}>
                        {i > 0 && ', '}
                        <a href={`#/drill/${r.id}`}>
                          {r.number} {pixelText(r.title)}
                        </a>
                      </span>
                    ))}
                  </p>
                )}
              </div>
            </section>
          )
        })}
        {shownCount === 0 && <p className="mt-8 text-ink-2">No problem matches these filters.</p>}
      </section>
    </div>
  )
}
