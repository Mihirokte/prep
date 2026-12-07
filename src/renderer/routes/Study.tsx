import { useModel } from '../model/context'
import { useAppSelector } from '../store'
import { Difficulty, ProblemRow, StatusDot } from '../components/ui'
import type { Drill } from '../../shared/types'
import { NotFound } from '../components/nav'
import { pixelText } from '../components/pixelText'
import { DoneMark, KindTag, Meter, Num, curriculumOf, jumpTo, useReadSet } from '../components/curriculum'
import { KIND_LABEL, nextUnread, progressOf, type CurriculumLesson, type LessonKind } from '../../shared/curriculum'
import { Button } from '../ui/button'
import { cn } from '../lib/utils'

// A course as a curriculum map, the way fanout.sh lays one out: the course and
// where you are, an index of its numbered modules, then the full curriculum
// with every numbered lesson, its type and whether you have read it.

const hours = (minutes: number) => (minutes < 90 ? `${minutes} min` : `about ${Math.round(minutes / 6) / 10} h`)

export function LessonLine({ courseKey, lesson, read, current }: { courseKey: string; lesson: CurriculumLesson; read: boolean; current?: boolean }) {
  return (
    <a className="lesson-row" href={`#/study/${courseKey}/${lesson.id}`} aria-current={current ? 'page' : undefined} data-lesson={lesson.number}>
      <Num>{lesson.number}</Num>
      <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="min-w-0 text-ink">{pixelText(lesson.title)}</span>
        <KindTag kind={lesson.kind} />
      </span>
      <span className="flex items-center gap-4">
        <span className="label num hidden w-14 text-right sm:inline">{lesson.minutes} min</span>
        <DoneMark done={read} />
      </span>
    </a>
  )
}

/** A module's practice problem, on the same grid as its lessons. */
function PracticeLine({ drill, status }: { drill: Drill; status: string }) {
  return (
    <a className="lesson-row" href={`#/drill/${drill.id}`}>
      <span className="caption">Practice</span>
      <span className="min-w-0 text-ink">{pixelText(drill.title)}</span>
      <span className="flex items-center gap-4">
        <Difficulty value={drill.difficulty} className="hidden w-24 sm:inline-flex" />
        <StatusDot status={status} className="w-20 text-right capitalize" />
      </span>
    </a>
  )
}

export function CoursePage({ courseKey }: { courseKey: string }) {
  const m = useModel()
  const course = m.findCourse(courseKey)
  const read = useReadSet()
  const problems = useAppSelector((s) => s.progress.problems)
  if (!course) return <NotFound />
  const cur = curriculumOf(course)
  const isRead = (id: string) => read.has(id)
  const prog = progressOf(cur, isRead)
  const next = nextUnread(cur, isRead)
  const { perChapter, leftovers } = m.courseProblemLayout(course)
  const kinds = (Object.keys(cur.kinds) as LessonKind[]).filter((k) => k !== 'concept' && cur.kinds[k] > 0)

  return (
    <div className="mx-auto max-w-[880px] pt-8">
      <header>
        <h1>{course.label}</h1>
        {course.blurb && <p className="mt-3 max-w-[62ch] text-[16px] leading-6 text-ink-2">{pixelText(course.blurb)}</p>}
        <p className="label num mt-4">
          {cur.modules.length} modules, {cur.lessons.length} lessons, {hours(cur.minutes)}
          {kinds.length > 0 && `. ${kinds.map((k) => `${cur.kinds[k]} ${KIND_LABEL[k].toLowerCase()}`).join(', ')}`}
        </p>
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-center gap-4 rounded-[var(--r-lg)] border border-hair bg-surface p-4 @min-[640px]:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <p className="label num">
              {prog.read} of {prog.total} read
            </p>
            <div className="mt-2">
              <Meter value={prog.read} total={prog.total} label={`${course.label} progress`} />
            </div>
          </div>
          {next ? (
            <Button asChild>
              <a href={`#/study/${course.key}/${next.id}`} className="max-w-full min-w-0">
                <span className="min-w-0 truncate">
                  {prog.read === 0 ? 'Start' : 'Continue'} with {next.number} {pixelText(next.title)}
                </span>
              </a>
            </Button>
          ) : (
            <p className="font-medium text-ink">Every lesson is read.</p>
          )}
        </div>
      </header>

      <section className="mt-12" aria-labelledby="structure">
        <h2 id="structure" className="mb-4">
          Curriculum structure
        </h2>
        <ol className="grid grid-cols-[minmax(0,1fr)] gap-2 @min-[640px]:grid-cols-2 @min-[960px]:grid-cols-3">
          {cur.modules.map((mod) => {
            const done = prog.byModule[mod.id] ?? 0
            return (
              <li key={mod.id}>
                <a
                  className="module-tile h-full"
                  href={`#/study/${course.key}/${mod.lessons[0]?.id ?? ''}`}
                  onClick={(e) => {
                    e.preventDefault()
                    jumpTo(`module-${mod.number}`)
                  }}
                >
                  <Num>{mod.number}</Num>
                  <span className="min-w-0 font-medium">{pixelText(mod.title)}</span>
                  <span className="label num">
                    {done}/{mod.lessons.length}
                  </span>
                  <span />
                  <span className="label col-span-2">
                    {mod.lessons.length} {mod.lessons.length === 1 ? 'lesson' : 'lessons'}, {mod.minutes} min
                  </span>
                </a>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="mt-14" aria-labelledby="full">
        <h2 id="full">Full curriculum</h2>
        {cur.modules.map((mod) => {
          const done = prog.byModule[mod.id] ?? 0
          const probs = perChapter[mod.id] ?? []
          return (
            <section key={mod.id} id={`module-${mod.number}`} className="mt-10" aria-label={`Module ${mod.number}: ${mod.title}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4">
                <h3 className="min-w-0">
                  <span className="text-ink-2">Module {mod.number}</span> {pixelText(mod.title)}
                </h3>
                <span className="label num">
                  {done}/{mod.lessons.length} read
                </span>
              </div>
              {mod.summary && <p className="mt-1 mb-3 max-w-[65ch] px-4 text-ink-2">{pixelText(mod.summary)}</p>}
              <div className={cn('list', !mod.summary && 'mt-3')}>
                {mod.lessons.map((l) => (
                  <LessonLine key={l.id} courseKey={course.key} lesson={l} read={read.has(l.id)} current={next?.id === l.id} />
                ))}
              </div>
              {probs.length > 0 && (
                <>
                  <p className="label mt-4 mb-2 px-4">Practice for this module</p>
                  <div className="list">
                    {probs.map((d) => (
                      <PracticeLine key={d.id} drill={d} status={problems[d.id]?.status ?? 'none'} />
                    ))}
                  </div>
                </>
              )}
            </section>
          )
        })}
      </section>

      {leftovers.length > 0 && (
        <section className="mt-14" aria-labelledby="more">
          <h2 id="more">More problems</h2>
          <p className="label mt-1">
            {leftovers.reduce((n, g) => n + g.drills.length, 0)} problems, {leftovers.reduce((n, g) => n + g.drills.filter((d) => problems[d.id]?.status === 'solved').length, 0)} solved
          </p>
          {leftovers.map((g) => (
            <div key={g.topic}>
              <p className="label mt-6 mb-2 px-4 capitalize">{g.topic}</p>
              <div className="list">
                {g.drills.map((d) => (
                  <ProblemRow key={d.id} drill={d} />
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {course.references && course.references.length > 0 && (
        <section className="mt-14" aria-labelledby="refs">
          <h2 id="refs" className="mb-3">
            References
          </h2>
          <ul className="list">
            {course.references.map((r) => (
              <li key={r.url}>
                <a href={r.url} target="_blank" rel="noopener" className="row flex-col !items-start !gap-0 no-underline">
                  <span className="text-brand">{pixelText(r.label)}</span>
                  <span className="label truncate">{r.url.replace(/^https?:\/\//, '')}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
