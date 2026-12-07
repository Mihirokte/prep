import { useMemo, useRef, useState } from 'react'
import { exportProgress, readProgressFile } from '../storage'
import { describeImport } from '../progressFile'
import { importAll } from '../store/progressSlice'
import { useAppDispatch, useAppSelector } from '../store'
import { useModel } from '../model/context'
import { Button } from '../ui/button'
import { pixelText } from '../components/pixelText'
import { dueCards } from './Review'
import { Section } from '../ui/layout'
import { KindTag, Meter, Num, curriculumOf, useDsaCurriculum, useReadSet, useSolvedSet } from '../components/curriculum'
import { nextUnread, progressOf, type Curriculum, type CurriculumLesson } from '../../shared/curriculum'
import { IconForward } from '../ui/icons'

// Home: where you are, what is next, and every course as a curriculum card
// with its progress. The order is the learning order in areas.ts.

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
    return Array.from({ length: weeks * 7 }, (_, i) => {
      const d = new Date(start.getTime() + i * DAY)
      const key = d.toISOString().slice(0, 10)
      return { key, n: d > today ? -1 : (counts.get(key) ?? 0) }
    })
  }, [progress])
}

interface CourseCard {
  key: string
  number: string
  label: string
  blurb: string
  href: string
  shape: string
  done: number
  total: number
  unit: string
  next: { number: string; title: string; href: string } | null
}

export default function Home() {
  const m = useModel()
  const progress = useAppSelector((s) => s.progress)
  const dispatch = useAppDispatch()
  const fileRef = useRef<HTMLInputElement>(null)
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const activity = useActivity()
  const read = useReadSet()
  const solved = useSolvedSet()
  const dsa = useDsaCurriculum()
  const queue = useMemo(() => dueCards(m, progress.recall ?? {}, read), [m, progress.recall, read])
  const due = queue.filter((c) => progress.recall?.[c.id]).length
  const fresh = queue.length - due

  // The study courses in learning order, each with its curriculum.
  const study = useMemo(
    () =>
      m.homeAreas
        .filter((a) => a.kind === 'study')
        .map((a) => m.findCourse(a.key))
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
        .map((c) => ({ course: c, cur: curriculumOf(c) })),
    [m],
  )

  // Where to pick up: the first unread lesson along that same order.
  const resume = useMemo(() => {
    for (const { course, cur } of study) {
      const l = nextUnread(cur, (id) => read.has(id))
      if (l) return { course, cur, lesson: l }
    }
    return null
  }, [study, read])

  const dsaDrills = useMemo(() => m.areas.find((a) => a.key === 'dsa')?.drills ?? [], [m.areas])
  const nextProblem = useMemo(() => {
    for (const mod of dsa.modules) for (const p of mod.problems) if (!solved.has(p.id)) return { ...p, module: mod }
    return null
  }, [dsa, solved])

  const cards: CourseCard[] = useMemo(() => {
    const out: CourseCard[] = []
    let n = 0
    for (const a of m.homeAreas) {
      if (a.kind === 'problems') {
        out.push({
          key: a.key,
          number: String(++n).padStart(2, '0'),
          label: a.label,
          blurb: a.blurb,
          href: a.href,
          shape: `${dsa.modules.length} patterns, ${dsa.total} problems`,
          done: dsaDrills.filter((d) => solved.has(d.id)).length,
          total: dsaDrills.length,
          unit: 'solved',
          next: nextProblem ? { number: nextProblem.number, title: nextProblem.title, href: `#/drill/${nextProblem.id}` } : null,
        })
      } else if (a.kind === 'study') {
        const s = study.find((x) => x.course.key === a.key)
        if (!s) continue
        const prog = progressOf(s.cur, (id) => read.has(id))
        const nx = nextUnread(s.cur, (id) => read.has(id))
        out.push({
          key: a.key,
          number: String(++n).padStart(2, '0'),
          label: a.label,
          blurb: a.blurb,
          href: a.href,
          shape: `${s.cur.modules.length} modules, ${s.cur.lessons.length} lessons`,
          done: prog.read,
          total: prog.total,
          unit: 'read',
          next: nx ? { number: nx.number, title: nx.title, href: `#/study/${a.key}/${nx.id}` } : null,
        })
      }
    }
    return out
  }, [m.homeAreas, study, dsa, dsaDrills, solved, read, nextProblem])

  const totals = {
    read: study.reduce((s, x) => s + x.cur.lessons.filter((l) => read.has(l.id)).length, 0),
    lessons: study.reduce((s, x) => s + x.cur.lessons.length, 0),
  }

  return (
    <div className="mx-auto max-w-[880px]">
      <header className="pt-8 pb-6">
        <h1>Prep</h1>
        <p className="label num mt-2">
          {totals.read} of {totals.lessons} lessons read, {dsaDrills.filter((d) => solved.has(d.id)).length} of {dsaDrills.length} problems solved.
        </p>
      </header>

      <section aria-label="Where you are" className="grid grid-cols-[minmax(0,1fr)] gap-3 @min-[720px]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {resume ? <Resume course={resume.course.label} courseKey={resume.course.key} cur={resume.cur} lesson={resume.lesson} /> : (
          <div className="rounded-[var(--r-lg)] border border-hair bg-surface p-5">
            <p className="text-[20px] leading-7 font-semibold">Every lesson is read</p>
            <p className="label mt-1">Review keeps them fresh.</p>
          </div>
        )}
        <div className="list flex flex-col">
          <a className="row flex-1 !items-start flex-col !gap-1 py-4" href="#/review">
            <span className="label flex items-center gap-2">
              {due > 0 && <span className="live-dot" aria-hidden="true" />}
              Review
            </span>
            <span className="num font-medium text-ink">
              {due} due, {fresh} new
            </span>
          </a>
          {nextProblem && (
            <a className="row flex-1 !items-start flex-col !gap-1 py-4" href={`#/drill/${nextProblem.id}`}>
              <span className="label">
                Next problem, {nextProblem.module.name}
              </span>
              <span className="flex min-w-0 max-w-full items-baseline gap-3">
                <Num>{nextProblem.number}</Num>
                <span className="min-w-0 truncate font-medium text-ink">{pixelText(nextProblem.title)}</span>
              </span>
            </a>
          )}
        </div>
      </section>

      <Section title="Your courses" meta={`${cards.length}`} className="mt-12" aria-label="Your courses">
        <ol className="grid grid-cols-[minmax(0,1fr)] gap-3 @min-[720px]:grid-cols-2">
          {cards.map((c) => (
            <li key={c.key} className="flex">
              <a href={c.href} className="flex w-full flex-col rounded-[var(--r-lg)] border border-hair bg-surface p-5 no-underline hover:border-hair-strong" data-course-card={c.key}>
                <span className="flex items-baseline gap-3">
                  <Num>{c.number}</Num>
                  <span className="text-[16px] leading-6 font-semibold text-ink">{c.label}</span>
                </span>
                <span className="label mt-1 line-clamp-2">{pixelText(c.blurb)}</span>
                <span className="label num mt-3">{c.shape}</span>
                <span className="mt-auto pt-4">
                  <span className="mb-2 flex items-baseline justify-between gap-3">
                    <span className="label num">
                      {c.done}/{c.total} {c.unit}
                    </span>
                    <span className="label num">{c.total ? Math.round((c.done / c.total) * 100) : 0}%</span>
                  </span>
                  <Meter value={c.done} total={c.total} label={`${c.label} progress`} />
                </span>
                {c.next && (
                  <span className="mt-4 flex min-w-0 items-baseline gap-2 border-t border-hair pt-3">
                    <span className="label shrink-0">Next</span>
                    <Num>{c.next.number}</Num>
                    <span className="min-w-0 truncate text-ink">{pixelText(c.next.title)}</span>
                  </span>
                )}
              </a>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Reference" aria-label="Reference">
        <nav className="list" aria-label="Reference">
          <a href="#/companies" className="row grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 no-underline">
            <span className="min-w-0">
              <span className="block truncate font-medium">Company research</span>
              <span className="label block truncate">Round structure, reported questions, and what their LLD and machine-coding rounds expect.</span>
            </span>
            <span className="label num text-right">
              {m.companies.length} {m.companies.length === 1 ? 'company' : 'companies'}
            </span>
          </a>
        </nav>
      </Section>

      <Section title="Activity" meta="last 14 weeks" aria-label="Activity">
        <div className="overflow-x-auto rounded-[var(--r-lg)] border border-hair bg-surface p-4">
          <div className="grid w-fit grid-flow-col gap-[3px]" style={{ gridTemplateRows: 'repeat(7, 12px)', gridAutoColumns: '12px' }} role="img" aria-label="Activity grid">
            {activity.map((d) => (
              <span
                key={d.key}
                title={d.n >= 0 ? `${d.key}: ${d.n}` : undefined}
                className={d.n < 0 ? 'invisible' : 'rounded-[3px]'}
                style={{ background: d.n > 2 ? 'var(--text)' : d.n > 0 ? 'color-mix(in srgb, var(--text) 45%, var(--bg-raised))' : 'var(--bg-hover)' }}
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

/** The one thing to do next: the lesson, where it sits, and Continue. */
function Resume({ course, courseKey, cur, lesson }: { course: string; courseKey: string; cur: Curriculum; lesson: CurriculumLesson }) {
  const mod = cur.modules[lesson.module - 1]
  return (
    <a href={`#/study/${courseKey}/${lesson.id}`} className="group flex min-h-[184px] flex-col rounded-[var(--r-lg)] border border-hair bg-surface p-5 no-underline hover:border-hair-strong" data-continue>
      <span className="label">
        Continue {course}, module {mod.number} {pixelText(mod.title)}
      </span>
      <span className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <Num className="!text-[20px] !leading-7">{lesson.number}</Num>
        <span className="text-[20px] leading-7 font-semibold tracking-[-0.015em] text-ink">{pixelText(lesson.title)}</span>
      </span>
      <span className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-5">
        <span className="flex items-center gap-3">
          <KindTag kind={lesson.kind} always />
          <span className="label num">
            {lesson.minutes} min, lesson {lesson.position} of {mod.lessons.length}
          </span>
        </span>
        <span className="inline-flex h-8 items-center gap-1.5 rounded-[var(--r-sm)] bg-primary px-3 text-[14px] leading-5 font-medium text-primary-foreground group-hover:bg-[var(--accent-fill-hover)]">
          Continue
          <IconForward className="size-4" />
        </span>
      </span>
    </a>
  )
}
