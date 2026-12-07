import { useMemo } from 'react'
import type { Course } from '../../shared/types'
import { buildCurriculum, buildPatternCurriculum, KIND_HINT, KIND_LABEL, type Curriculum, type LessonKind, type PatternCurriculum } from '../../shared/curriculum'
import { useModel } from '../model/context'
import type { Model } from '../model/buildModel'
import { useAppSelector } from '../store'
import { cn } from '../lib/utils'

// The curriculum, as the pages read it. buildCurriculum is pure, so each
// course's curriculum is built once per course record and reused; a new store
// version (the assistant edited a lesson) gives new records and a fresh build.

const courseCache = new WeakMap<Course, Curriculum>()
export function curriculumOf(course: Course): Curriculum {
  let c = courseCache.get(course)
  if (!c) courseCache.set(course, (c = buildCurriculum(course)))
  return c
}

const dsaCache = new WeakMap<Model, PatternCurriculum>()
export function dsaCurriculumOf(m: Model): PatternCurriculum {
  let c = dsaCache.get(m)
  if (!c) dsaCache.set(m, (c = buildPatternCurriculum(m.patternFamilies, m.areas.find((a) => a.key === 'dsa')?.drills ?? [])))
  return c
}

export function useDsaCurriculum(): PatternCurriculum {
  const m = useModel()
  return useMemo(() => dsaCurriculumOf(m), [m])
}

/** The ids of every lesson marked read. */
export function useReadSet(): Set<string> {
  const lessons = useAppSelector((s) => s.progress.lessons)
  return useMemo(() => new Set(Object.entries(lessons).filter(([, p]) => p.status === 'read').map(([id]) => id)), [lessons])
}

/** The ids of every problem marked solved. */
export function useSolvedSet(): Set<string> {
  const problems = useAppSelector((s) => s.progress.problems)
  return useMemo(() => new Set(Object.entries(problems).filter(([, p]) => p.status === 'solved').map(([id]) => id)), [problems])
}

/** The lesson type, as a quiet tag. Concept lessons carry no tag: it is the
 *  default, and tagging every row would hide the ones that differ. */
export function KindTag({ kind, always = false, className }: { kind: LessonKind; always?: boolean; className?: string }) {
  if (kind === 'concept' && !always) return null
  return (
    <span className={cn('kind-tag', className)} data-kind={kind} title={KIND_HINT[kind]}>
      {KIND_LABEL[kind]}
    </span>
  )
}

/** A curriculum number, "01.02", in the mono face so columns line up. */
export function Num({ children, className }: { children: string; className?: string }) {
  return <span className={cn('curr-num', className)}>{children}</span>
}

/** Read / not read, as a small mark with its word for screen readers. */
export function DoneMark({ done, label = 'read' }: { done: boolean; label?: string }) {
  return (
    <span className="done-mark" data-done={done || undefined} aria-label={done ? label : `not ${label}`} role="img">
      {done && (
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  )
}

/** A thin progress meter with its count. */
export function Meter({ value, total, label }: { value: number; total: number; label: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0
  return (
    <span className="meter" role="meter" aria-valuemin={0} aria-valuemax={total} aria-valuenow={value} aria-label={label}>
      <span className="meter-fill" style={{ width: `${pct}%` }} />
    </span>
  )
}

/** Jump the content pane to an element by id. The app routes on the hash, so
 *  in-page anchors cannot use it; this scrolls instead, with no glide. */
export function jumpTo(id: string) {
  const el = document.getElementById(id)
  const pane = el?.closest<HTMLElement>('[data-scroll]')
  if (el && pane) pane.scrollTo({ top: pane.scrollTop + el.getBoundingClientRect().top - pane.getBoundingClientRect().top - 72 })
}
