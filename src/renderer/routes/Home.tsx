import { useMemo, useRef, useState } from 'react'
import { exportProgress, readProgressFile } from '../storage'
import { describeImport } from '../progressFile'
import { importAll } from '../store/progressSlice'
import { useAppDispatch, useAppSelector } from '../store'
import { useModel } from '../model/context'
import { Bar } from '../components/ui'
import { Button } from '../ui/button'
import { pixelText } from '../components/pixelText'
import { dueCards } from './Review'
import { PageHeader, Section } from '../ui/layout'

const DAY = 86400000

/** Last 14 weeks of activity, one cell per day: anything touched counts. */
function useActivity() {
  const progress = useAppSelector((s) => s.progress)
  return useMemo(() => {
    const counts = new Map<string, number>()
    const bump = (iso?: string) => {
      if (!iso) return
      const k = iso.slice(0, 10)
      counts.set(k, (counts.get(k) ?? 0) + 1)
    }
    Object.values(progress.lessons).forEach((l) => bump(l.updatedAt))
    Object.values(progress.problems).forEach((p) => bump(p.updatedAt))
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const weeks = 14
    const start = new Date(today.getTime() - ((weeks - 1) * 7 + today.getDay()) * DAY)
    const days = Array.from({ length: weeks * 7 }, (_, i) => {
      const d = new Date(start.getTime() + i * DAY)
      const key = d.toISOString().slice(0, 10)
      return { key, n: d > today ? -1 : (counts.get(key) ?? 0) }
    })
    return { days }
  }, [progress])
}

export default function Home() {
  const m = useModel()
  const progress = useAppSelector((s) => s.progress)
  const dispatch = useAppDispatch()
  const fileRef = useRef<HTMLInputElement>(null)
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const activity = useActivity()
  const eligibleLessons = useMemo(
    () => new Set(Object.entries(progress.lessons).filter(([, p]) => p.status === 'read').map(([id]) => id)),
    [progress.lessons],
  )
  const queue = useMemo(
    () => dueCards(m, progress.recall ?? {}, eligibleLessons),
    [m, progress.recall, eligibleLessons],
  )
  const due = queue.filter((c) => progress.recall?.[c.id]).length
  const fresh = queue.length - due

  // Only the sequenced study areas carry a step number; Patterns and Company
  // Research are reference lenses over the same material, not steps in the path.
  const sequenceNumber = useMemo(
    () => new Map(m.homeAreas.filter((a) => a.kind === 'problems' || a.kind === 'study').map((a, i) => [a.key, i + 1])),
    [m.homeAreas],
  )

  const stat = (key: string, kind: string) => {
    if (kind === 'patterns') return { count: `${m.patterns.length}`, pct: -1 }
    if (kind === 'companies') return { count: `${m.companies.length}`, pct: -1 }
    if (kind === 'problems') {
      const drills = m.areas.find((a) => a.key === key)?.drills ?? []
      const solved = drills.filter((d) => progress.problems[d.id]?.status === 'solved').length
      return { count: `${solved}/${drills.length}`, pct: drills.length ? Math.round((solved / drills.length) * 100) : 0 }
    }
    const course = m.findCourse(key)
    const total = course?.chapters.reduce((n, ch) => n + ch.lessons.length, 0) ?? 0
    const read = course?.chapters.reduce((n, ch) => n + ch.lessons.filter((l) => progress.lessons[l.id]?.status === 'read').length, 0) ?? 0
    return { count: `${read}/${total}`, pct: total ? Math.round((read / total) * 100) : 0 }
  }

  // Where to pick up: first unread lesson in the same explicit sequence shown
  // on this page, not the incidental storage order of the course records.
  const nextLesson = useMemo(() => {
    for (const area of m.homeAreas) {
      if (area.kind !== 'study') continue
      const c = m.findCourse(area.key)
      if (!c) continue
      for (const ch of c.chapters)
        for (const l of ch.lessons) if (progress.lessons[l.id]?.status !== 'read') return { course: c, lesson: l }
    }
    return null
  }, [m, progress.lessons])
  const nextProblem = useMemo(() => {
    const dsa = m.areas.find((a) => a.key === 'dsa')
    return dsa?.drills.find((d) => (progress.problems[d.id]?.status ?? 'none') !== 'solved') ?? null
  }, [m.areas, progress.problems])

  const study = m.homeAreas.filter((a) => a.kind === 'problems' || a.kind === 'study')
  const reference = m.homeAreas.filter((a) => a.kind !== 'problems' && a.kind !== 'study')
  const unit = (kind: string) => (kind === 'problems' ? 'solved' : 'read')

  const totals = useMemo(() => {
    const lessons = m.courses.flatMap((c) => c.chapters.flatMap((ch) => ch.lessons))
    const drills = m.areas.find((a) => a.key === 'dsa')?.drills ?? []
    return {
      read: lessons.filter((l) => progress.lessons[l.id]?.status === 'read').length,
      lessons: lessons.length,
      solved: drills.filter((d) => progress.problems[d.id]?.status === 'solved').length,
      drills: drills.length,
    }
  }, [m, progress.lessons, progress.problems])

  // Hierarchy: the title, then what to do next (the focal point: the next
  // lesson gets the primary action), then the progress ledger and the
  // reference lenses, then activity.
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Overview"
        description={`${totals.read} of ${totals.lessons} lessons read, ${totals.solved} of ${totals.drills} problems solved.`}
      />

      <section aria-label="Continue" className="grid gap-3 @min-[640px]:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {nextLesson ? (
          <a
            className="group dot-grid flex min-h-[184px] flex-col justify-between rounded-[var(--r-lg)] border border-hair bg-surface p-5 no-underline transition-colors duration-[var(--dur-1)] hover:border-hair-strong"
            href={`#/study/${nextLesson.course.key}/${nextLesson.lesson.id}`}
          >
            <span className="label">Next lesson · {nextLesson.course.label}</span>
            <span className="mt-6 block text-[20px] leading-7 font-semibold tracking-[-0.015em] text-ink">{pixelText(nextLesson.lesson.title)}</span>
            <span className="mt-4 flex items-center justify-between gap-4">
              <span className="label num">{nextLesson.lesson.minutes} min</span>
              <span className="inline-flex h-8 items-center rounded-[var(--r-sm)] bg-primary px-3 text-[14px] leading-5 font-medium text-primary-foreground transition-colors duration-[var(--dur-1)] group-hover:bg-[var(--accent-fill-hover)]">
                Continue
              </span>
            </span>
          </a>
        ) : (
          <div className="dot-grid flex min-h-[184px] flex-col justify-end rounded-[var(--r-lg)] border border-hair bg-surface p-5">
            <span className="text-[20px] leading-7 font-semibold">Every lesson is read</span>
            <span className="label mt-1">Review keeps them fresh.</span>
          </div>
        )}
        <div className="list flex flex-col">
          {nextProblem && (
            <a className="row flex-1 !items-start flex-col !gap-1 py-4" href={`#/drill/${nextProblem.id}`}>
              <span className="label">Next problem · DSA</span>
              <span className="min-w-0 max-w-full truncate font-medium text-ink">{pixelText(nextProblem.title)}</span>
            </a>
          )}
          <a className="row flex-1 !items-start flex-col !gap-1 py-4" href="#/review">
            <span className="label flex items-center gap-2">
              {due > 0 && <span className="live-dot" />}
              Review
            </span>
            <span className="num font-medium text-ink">
              {due} due, {fresh} new
            </span>
          </a>
        </div>
      </section>

      <Section title="Progress" aria-label="Progress" className="mt-12">
        <nav className="list" aria-label="Areas">
          {study.map((a) => {
            const st = stat(a.key, a.kind)
            const seq = sequenceNumber.get(a.key)
            return (
              <a key={a.key} href={a.href} className="row grid grid-cols-[24px_minmax(0,1fr)_minmax(0,180px)_120px] gap-x-4 no-underline max-[560px]:grid-cols-[24px_minmax(0,1fr)_88px]">
                <span className="label num" aria-hidden="true">
                  {seq ? String(seq).padStart(2, '0') : ''}
                </span>
                <span className="min-w-0 truncate font-medium">{a.label}</span>
                <Bar value={st.pct} label={`${a.label} progress`} className="max-[560px]:hidden" />
                <span className="label num whitespace-nowrap text-right">
                  {st.count} {unit(a.kind)}
                </span>
              </a>
            )
          })}
        </nav>
      </Section>

      {reference.length > 0 && (
        <Section title="Reference" aria-label="Reference">
          <nav className="list" aria-label="Reference">
            {reference.map((a) => {
              const st = stat(a.key, a.kind)
              return (
                <a key={a.key} href={a.href} className="row grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 no-underline">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{a.label}</span>
                    <span className="label block truncate">{a.blurb}</span>
                  </span>
                  <span className="label num text-right">
                    {st.count} {a.kind === 'patterns' ? 'patterns' : Number(st.count) === 1 ? 'company' : 'companies'}
                  </span>
                </a>
              )
            })}
          </nav>
        </Section>
      )}

      <Section title="Activity" meta="last 14 weeks" aria-label="Activity">
        <div className="overflow-x-auto rounded-[var(--r-lg)] border border-hair bg-surface p-4">
          <div
            className="grid w-fit grid-flow-col gap-[3px]"
            style={{ gridTemplateRows: 'repeat(7, 12px)', gridAutoColumns: '12px' }}
            role="img"
            aria-label="Activity grid"
          >
            {activity.days.map((d) => (
              <span
                key={d.key}
                title={d.n >= 0 ? `${d.key}: ${d.n}` : undefined}
                className={d.n < 0 ? 'invisible' : 'rounded-[3px]'}
                style={{
                  background: d.n > 2 ? 'var(--accent)' : d.n > 0 ? 'color-mix(in srgb, var(--accent) 50%, var(--bg-raised))' : 'var(--bg-hover)',
                }}
              />
            ))}
          </div>
        </div>
      </Section>

      <div className="mt-12 flex flex-wrap items-center gap-2 border-t border-hair pt-6">
        <span className="label mr-2">Your progress file</span>
        <Button variant="secondary" size="sm" onClick={() => exportProgress(progress)}>
          Export
        </Button>
        <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
          Import
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={(e) => {
            const input = e.target
            const f = input.files?.[0]
            if (!f) return
            void readProgressFile(f).then((r) => {
              if (r.ok) {
                dispatch(importAll(r.progress))
                setImportMsg({ ok: true, text: describeImport(r.report) })
              } else setImportMsg({ ok: false, text: `Import failed. ${r.error} Your progress is unchanged.` })
              input.value = ''
            })
          }}
        />
        <p className={`w-full ${importMsg?.ok === false ? 'text-destructive' : 'text-ink'}`} role="status" aria-live="polite" data-import-status>
          {importMsg?.text ?? ''}
        </p>
      </div>
    </div>
  )
}
