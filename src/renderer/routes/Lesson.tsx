import { useEffect, useMemo, useRef, useState } from 'react'
import { useModel } from '../model/context'
import { useAppDispatch, useAppSelector } from '../store'
import { setLessonStatus } from '../store/progressSlice'
import Markdown, { slug } from '../components/Markdown'
import { LessonNotes, ProblemRow } from '../components/ui'
import { NotFound, BackLink } from '../components/nav'
import { Button } from '../ui/button'
import { pixelText } from '../components/pixelText'
import { LessonQuestions } from '../components/Questions'
import { lessonResources } from '../components/resources'
import { DoneMark, KindTag, Num, curriculumOf, jumpTo, useReadSet } from '../components/curriculum'
import { stripPrerequisites } from '../../shared/curriculum'
import { stripQuestions } from '../../shared/tutor'
import { IconForward } from '../ui/icons'
import { cn } from '../lib/utils'

// One lesson: a clean reading column with its number and module, what to read
// first, the lesson itself, then its questions and practice problems, and one
// clear next lesson. The rail beside it lists the module, so you always see
// where this lesson sits, and the lesson's own sections.

/** The `##` sections of a lesson, outside code fences. */
function outline(body: string): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = []
  let fence = false
  for (const line of body.split('\n')) {
    if (/^```/.test(line)) fence = !fence
    if (fence) continue
    const m = /^##\s+(.+)$/.exec(line)
    if (m) out.push({ id: slug(m[1].replace(/[*`]/g, '')), text: pixelText(m[1].replace(/[*`]/g, '')) })
  }
  return out
}

export function LessonPage({ courseKey, lessonId }: { courseKey: string; lessonId: string }) {
  const m = useModel()
  const found = m.findLesson(courseKey, lessonId)
  const dispatch = useAppDispatch()
  const entry = useAppSelector((s) => s.progress.lessons[lessonId])
  const read = useReadSet()
  const root = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState('')
  const body = useMemo(() => (found ? stripPrerequisites(stripQuestions(found.lesson.body)) : ''), [found])
  const sections = useMemo(() => outline(body), [body])
  const resources = useMemo(() => (found ? lessonResources(found.lesson, { ...found.course, references: [] }) : []), [found])
  const practice = useMemo(
    () => (found?.chapter.problemIds ?? []).map((id) => m.drillById(id)).filter((d): d is NonNullable<typeof d> => Boolean(d)),
    [found, m],
  )

  // The current section follows the content pane's scroll.
  useEffect(() => {
    const scroller = root.current?.closest<HTMLElement>('[data-scroll]')
    if (!scroller || sections.length === 0) return
    const onScroll = () => {
      let cur = ''
      for (const s of sections) {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top - scroller.getBoundingClientRect().top < 160) cur = s.id
      }
      setActive(cur)
    }
    onScroll()
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => scroller.removeEventListener('scroll', onScroll)
  }, [sections, lessonId])

  if (!found) return <NotFound />
  const { course, lesson } = found
  const cur = curriculumOf(course)
  const here = cur.byId[lessonId]
  const mod = cur.modules[here.module - 1]
  const next = here.next ? cur.byId[here.next] : undefined
  const prev = here.prev ? cur.byId[here.prev] : undefined
  const done = entry?.status === 'read'
  const toggleRead = () => dispatch(setLessonStatus({ id: lessonId, status: done ? 'unread' : 'read' }))

  return (
    // The 680px reading column and its 200px rail are centred as one unit; the
    // rail joins only when the pane (not the window) has room for both.
    <div ref={root} className="mx-auto grid max-w-[680px] grid-cols-[minmax(0,1fr)] gap-x-10 pt-8 @min-[920px]:w-fit @min-[920px]:max-w-none @min-[920px]:grid-cols-[680px_200px]">
      <article className="min-w-0" aria-labelledby="lesson-title">
        <BackLink href={`#/study/${course.key}`}>
          {course.label} / Module {mod.number} {pixelText(mod.title)}
        </BackLink>
        <h1 id="lesson-title" className="text-balance">
          <span className="num text-ink-2">{here.number}</span> {pixelText(lesson.title)}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <KindTag kind={here.kind} always />
          <span className="label num">{lesson.minutes} min</span>
          <span className="label num">
            Lesson {here.position} of {mod.lessons.length} in module {mod.number}
          </span>
          {done && <span className="label !text-ink">Read</span>}
        </div>

        {here.prereqs.length > 0 && (
          <aside className="mt-6 rounded-[var(--r-md)] border border-hair bg-sunken px-4 py-3" aria-label="Before this lesson">
            <p className="label !text-ink font-medium">{here.prereqsStated ? 'Prerequisites' : 'Before this'}</p>
            <ul className="mt-1 flex flex-col gap-1">
              {here.prereqs.map((p) => (
                <li key={p.id ?? p.title} className="flex items-center gap-3">
                  {p.id ? (
                    <>
                      <Num>{p.number ?? ''}</Num>
                      <a href={`#/study/${course.key}/${p.id}`}>{pixelText(p.title)}</a>
                      {read.has(p.id) && <span className="label">read</span>}
                    </>
                  ) : (
                    <span className="text-ink">{pixelText(p.title)}</span>
                  )}
                </li>
              ))}
            </ul>
          </aside>
        )}

        <div className="mt-8">
          <Markdown body={body} scope={lessonId} />
          {lesson.deeper && (
            <section className="mt-12 border-t border-hair pt-8" aria-labelledby="deeper">
              <h2 id="deeper" className="mb-4">
                Go deeper
              </h2>
              <Markdown body={stripQuestions(lesson.deeper)} scope={lessonId} />
            </section>
          )}
        </div>

        <section className="mt-16 border-t border-hair pt-8" aria-labelledby="questions">
          <h2 id="questions" className="mb-4">
            Questions
          </h2>
          <LessonQuestions lesson={lesson} />
        </section>

        {practice.length > 0 && (
          <section className="mt-12" aria-labelledby="practice">
            <h2 id="practice" className="mb-1">
              Practice
            </h2>
            <p className="label mb-3">Problems this module prepares you for.</p>
            <div className="list">
              {practice.map((d) => (
                <ProblemRow key={d.id} drill={d} />
              ))}
            </div>
          </section>
        )}

        {resources.length > 0 && (
          <section className="mt-12" aria-labelledby="reading">
            <h2 id="reading" className="mb-3">
              Further reading
            </h2>
            <div className="list">
              {resources.map((r) => (
                <a key={r.url} href={r.url} target="_blank" rel="noopener" className="row flex-col !items-start !gap-0 no-underline">
                  <span className="text-brand">{r.label}</span>
                  <span className="label max-w-full truncate">{r.url.replace(/^https?:\/\//, '')}</span>
                </a>
              ))}
            </div>
          </section>
        )}

        <section className="mt-12" aria-label="Notes">
          <p className="label mb-2">Your notes</p>
          <LessonNotes id={lessonId} initial={entry?.notes} />
        </section>

        <nav className="mt-12 border-t border-hair pt-6" aria-label="Lesson navigation">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant={done ? 'outline' : 'default'} onClick={toggleRead}>
              {done ? 'Marked read' : 'Mark as read'}
            </Button>
            {prev && (
              <a href={`#/study/${course.key}/${prev.id}`} className="label ml-auto hover:text-ink" title={prev.title}>
                Previous: {prev.number}
              </a>
            )}
          </div>
          {next ? (
            <a href={`#/study/${course.key}/${next.id}`} className="group mt-4 flex items-center gap-4 rounded-[var(--r-lg)] border border-hair bg-surface px-5 py-4 no-underline hover:border-hair-strong" data-next-lesson>
              <span className="min-w-0 flex-1">
                <span className="label block">
                  Next lesson{next.module !== here.module ? `, module ${cur.modules[next.module - 1].number}` : ''}
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Num className="!text-ink">{next.number}</Num>
                  <span className="font-semibold text-ink">{pixelText(next.title)}</span>
                  <KindTag kind={next.kind} />
                </span>
              </span>
              <IconForward className="size-5 shrink-0 text-ink-2 group-hover:text-ink" />
            </a>
          ) : (
            <p className="mt-4 text-ink">This is the last lesson in {course.label}.</p>
          )}
        </nav>
      </article>

      <aside className="sticky top-[calc(var(--chrome-h)+32px)] hidden h-fit max-h-[calc(100vh-var(--chrome-h)-64px)] overflow-y-auto @min-[920px]:block" aria-label="In this lesson">
        <p className="caption mb-2 font-medium !text-ink">
          Module {mod.number} {pixelText(mod.title)}
        </p>
        <ol className="flex flex-col">
          {mod.lessons.map((l) => (
            <li key={l.id}>
              <a
                href={`#/study/${course.key}/${l.id}`}
                aria-current={l.id === lessonId ? 'page' : undefined}
                className={cn(
                  'grid grid-cols-[44px_minmax(0,1fr)_18px] items-start gap-2 rounded-[var(--r-sm)] px-2 py-1.5 text-[14px] leading-5 no-underline hover:bg-wash',
                  l.id === lessonId ? 'bg-[var(--bg-active)] font-medium text-ink' : 'text-ink-2 hover:text-ink',
                )}
              >
                <span className="num font-mono">{l.number}</span>
                <span className="min-w-0">{pixelText(l.title)}</span>
                <DoneMark done={read.has(l.id)} />
              </a>
            </li>
          ))}
        </ol>
        {sections.length > 1 && (
          <>
            <p className="caption mt-6 mb-2 font-medium !text-ink">On this page</p>
            <ol className="border-l border-hair" aria-label="Sections">
              {sections.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#/study/${course.key}/${lessonId}`}
                    data-section={s.id}
                    onClick={(e) => {
                      e.preventDefault()
                      jumpTo(s.id)
                    }}
                    className={cn('-ml-px block border-l-2 py-1 pl-3 text-[14px] leading-5 no-underline', active === s.id ? 'border-brand text-ink' : 'border-transparent text-ink-2 hover:text-ink')}
                  >
                    {s.text}
                  </a>
                </li>
              ))}
            </ol>
          </>
        )}
      </aside>
    </div>
  )
}
