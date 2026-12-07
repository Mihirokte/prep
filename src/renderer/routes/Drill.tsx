import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { validator, type JudgeState, type ValidateOutcome } from '../judge'
import { useModel } from '../model/context'
import { useAppDispatch, useAppSelector } from '../store'
import { addProblemTime, setProblemCode, setProblemStatus } from '../store/progressSlice'
import Editor from '../components/Editor'
import Markdown from '../components/Markdown'
import TraceTable from '../components/blocks/TraceTable'
import { traceFor } from '../../shared/traces'
import { Difficulty, ProblemNotes, ProblemStatusBar, StatusDot } from '../components/ui'
import { NotFound, BackLink } from '../components/nav'
import { IconBack, IconForward } from '../ui/icons'
import { PatternChips } from './Patterns'
import { dsaCurriculumOf } from '../components/curriculum'
import { Button } from '../ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion'
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '../ui/command'
import { pixelText } from '../components/pixelText'
import { cn } from '../lib/utils'
import type { Drill, Problem } from '../types'
import type { Pattern } from '../../shared/types'
import type { TutorVerifyResult } from '../../shared/api'
import { Feedback, useTutorLine } from '../components/Feedback'
import { isWebClient } from '../platform'

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="label inline-flex items-center gap-1 no-underline hover:text-brand">
      {children}
    </a>
  )
}

function useStopwatch(id: string) {
  const dispatch = useAppDispatch()
  const [sec, setSec] = useState(0)
  // On the phone you are reading, not working the problem, so the clock stays off.
  const [running, setRunning] = useState(!isWebClient)
  const secRef = useRef(0)
  secRef.current = sec
  useEffect(() => {
    if (!running) return
    const t = window.setInterval(() => setSec((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [running])
  useEffect(
    () => () => {
      if (secRef.current >= 10) dispatch(addProblemTime({ id, seconds: secRef.current }))
    },
    [id, dispatch],
  )
  return { sec, running, toggle: () => setRunning((r) => !r) }
}

/** Hints that get more specific one step at a time, drawn from the pattern cards. */
function HintLadder({ topic, patterns }: { topic?: string; patterns: Pattern[] }) {
  const [shown, setShown] = useState(0)
  const p = patterns[0]
  const hints = useMemo(() => {
    const out: { title: string; body: React.ReactNode }[] = []
    if (topic || p) {
      out.push({
        title: 'What to notice',
        body: (
          <>
            {topic && <p className="mb-2">Topic: {topic}.</p>}
            {p && (
              <ul>
                {p.cues.slice(0, 3).map((c, i) => (
                  <li key={i}>{pixelText(c)}</li>
                ))}
              </ul>
            )}
          </>
        ),
      })
    }
    if (p)
      out.push(
        {
          title: 'The pattern',
          body: (
            <p>
              <a href={`#/pattern/${p.key}`}>{pixelText(p.name)}</a>: {pixelText(p.essence)}
            </p>
          ),
        },
        { title: 'How it works', body: <p>{pixelText(p.mechanism)}</p> },
        {
          title: 'Where it goes wrong',
          body: (
            <ul>
              {p.pitfalls.slice(0, 3).map((c, i) => (
                <li key={i}>{pixelText(c)}</li>
              ))}
            </ul>
          ),
        },
      )
    return out
  }, [p, topic])
  if (hints.length === 0) return null
  return (
    <section aria-label="Hints">
      <p className="label mb-3">Hints</p>
      <div className="flex flex-col">
        {hints.slice(0, shown).map((h, i) => (
          <div key={i} className="border-t border-hair py-4 first:border-t-0">
            <p className="label mb-2 text-ink">
              {i + 1}. {h.title}
            </p>
            <div className="[&_li]:relative [&_li]:pl-5 [&_li]:before:absolute [&_li]:before:left-1 [&_li]:before:top-3 [&_li]:before:size-1.5 [&_li]:before:rounded-full [&_li]:before:bg-ink-2">{h.body}</div>
          </div>
        ))}
      </div>
      {shown < hints.length ? (
        <Button variant="outline" size="sm" className="mt-2" onClick={() => setShown(shown + 1)}>
          {shown === 0 ? 'Give me a hint' : 'Another hint'} ({shown}/{hints.length})
        </Button>
      ) : (
        <p className="label mt-2">That is every hint. The approach tab has the walk-through.</p>
      )}
    </section>
  )
}

function ApproachTab({ problem, patterns }: { problem: Problem; patterns: Pattern[] }) {
  const [reveal, setReveal] = useState(false)
  const p = patterns[0]
  const trace = p ? traceFor(p.key) : undefined
  return (
    <div className="flex flex-col gap-10 py-6">
      {p ? (
        <section>
          <p className="label mb-1">Pattern</p>
          <h3 className="mb-2">
            <a href={`#/pattern/${p.key}`} className="no-underline hover:text-brand">
              {pixelText(p.name)}
            </a>
          </h3>
          <p>{pixelText(p.essence)}</p>
          <p className="label mt-4">{pixelText(p.complexity)}</p>
        </section>
      ) : (
        <p className="text-ink-2">No pattern is mapped to this problem yet.</p>
      )}
      {trace && (
        <section>
          <p className="label">The pattern, traced by hand</p>
          <TraceTable trace={trace} />
        </section>
      )}
      {p?.template && (
        <section>
          <p className="label mb-3">Template</p>
          <pre className="overflow-x-auto rounded-[var(--r-md)] border border-hair bg-sunken p-4 text-[14px] leading-6">{p.template}</pre>
        </section>
      )}
      {problem.reference_solution && (
        <section>
          <p className="label mb-3">Reference solution</p>
          {reveal ? (
            <pre className="overflow-x-auto rounded-[var(--r-md)] border border-hair bg-sunken p-4 text-[14px] leading-6">{problem.reference_solution}</pre>
          ) : (
            <Button variant="outline" onClick={() => setReveal(true)}>
              Reveal solution
            </Button>
          )}
        </section>
      )}
    </div>
  )
}

function ProblemsPicker({ open, onOpenChange, currentId }: { open: boolean; onOpenChange: (o: boolean) => void; currentId: string }) {
  const m = useModel()
  const problems = useAppSelector((s) => s.progress.problems)
  const areaKey = m.areaKeyOf(currentId) ?? 'dsa'
  const drills = m.drillsForArea(areaKey)
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="Problems" description="Jump to a problem">
      <CommandInput placeholder="Jump to a problem..." />
      <CommandList>
        <CommandEmpty>No match.</CommandEmpty>
        <CommandGroup heading={`${drills.length} problems`}>
          {drills.map((d, i) => (
            <CommandItem
              key={d.id}
              value={`${i + 1} ${d.title} ${d.topic}`}
              onSelect={() => {
                window.location.hash = `/drill/${d.id}`
                onOpenChange(false)
              }}
            >
              <StatusDot status={problems[d.id]?.status ?? 'none'} />
              <span className="label num w-10">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{pixelText(d.title)}</span>
              <Difficulty value={d.difficulty} />
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}

function ProblemView({ drill, problem }: { drill: Drill; problem: Problem }) {
  const m = useModel()
  const dispatch = useAppDispatch()
  const savedCode = useAppSelector((s) => s.progress.problems[problem.id]?.code)
  const savedStatus = useAppSelector((s) => s.progress.problems[problem.id]?.status ?? 'none')
  const [code, setCode] = useState(() => savedCode ?? problem.starter_code)
  const [edited, setEdited] = useState(false)
  const [editorVersion, setEditorVersion] = useState(0)
  const [state, setState] = useState<JudgeState>(validator.state)
  const [outcome, setOutcome] = useState<ValidateOutcome | null>(null)
  const [busy, setBusy] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [review, setReview] = useState<TutorVerifyResult | null>(null)
  const [tab, setTab] = useState('description')
  const tutorLine = useTutorLine()
  const [picker, setPicker] = useState(false)
  const [split, setSplit] = useState(() => Number(localStorage.getItem('prep.split')) || 46)
  const timer = useStopwatch(problem.id)
  const host = useRef<HTMLDivElement>(null)

  const areaKey = m.areaKeyOf(drill.id) ?? 'dsa'
  // DSA problems step through the curriculum (pattern by pattern); other
  // areas keep their own list order.
  const dsa = dsaCurriculumOf(m)
  const home = areaKey === 'dsa' ? dsa.home[drill.id] : undefined
  const list = areaKey === 'dsa' ? dsa.modules.flatMap((mod) => mod.problems.map((p) => m.drillById(p.id)).filter((d): d is NonNullable<typeof d> => Boolean(d))) : m.drillsForArea(areaKey)
  const idx = list.findIndex((d) => d.id === drill.id)
  const prev = idx > 0 ? list[idx - 1] : null
  const next = idx < list.length - 1 ? list[idx + 1] : null
  const patterns = m.patternsForProblem(drill.id)
  const similar = m.relatedProblems(drill.id, 8)

  const hasTests = Boolean(problem.tests?.length)
  // Pyodide only matters for packs with authored local tests, and never loads on the phone.
  useEffect(() => {
    if (!hasTests || isWebClient) return
    validator.onState = setState
    validator.start()
    setState(validator.state)
  }, [hasTests])

  // Keep work when the learner navigates away without pressing Check. Delay
  // the write so typing does not serialize the entire progress store per key.
  useEffect(() => {
    if (!edited) return
    const timer = window.setTimeout(() => dispatch(setProblemCode({ id: problem.id, code })), 500)
    return () => window.clearTimeout(timer)
  }, [code, dispatch, edited, problem.id])

  const check = useCallback(async () => {
    setBusy(true)
    setOutcome(null)
    dispatch(setProblemCode({ id: problem.id, code }))
    if (savedStatus === 'none') dispatch(setProblemStatus({ id: problem.id, status: 'attempted' }))
    setOutcome(await validator.validate(code, problem))
    setBusy(false)
  }, [code, dispatch, problem, savedStatus])

  // Verify: the tutor graph reviews the code; the result opens in Feedback.
  const verify = useCallback(async () => {
    setReviewing(true)
    setReview(null)
    setTab('feedback')
    dispatch(setProblemCode({ id: problem.id, code }))
    if (savedStatus === 'none') dispatch(setProblemStatus({ id: problem.id, status: 'attempted' }))
    setReview(await window.prep.tutor.verify(problem.id, code))
    setReviewing(false)
  }, [code, dispatch, problem.id, savedStatus])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !reviewing && !isWebClient) {
        e.preventDefault()
        void verify()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [verify, reviewing])

  const reset = () => {
    setCode(problem.starter_code)
    setEdited(false)
    setEditorVersion((v) => v + 1)
    setOutcome(null)
    dispatch(setProblemCode({ id: problem.id, code: problem.starter_code }))
  }

  const startDrag = (e: React.PointerEvent) => {
    e.preventDefault()
    const el = host.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const move = (ev: PointerEvent) => setSplit(Math.max(28, Math.min(70, ((ev.clientX - rect.left) / rect.width) * 100)))
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      setSplit((s) => {
        localStorage.setItem('prep.split', String(Math.round(s)))
        return s
      })
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const nav = (d: Drill | null, label: string) =>
    d ? (
      <a href={`#/drill/${d.id}`} className="tool no-underline" aria-label={`${label}: ${d.title}`} title={`${label}: ${d.title}`}>
        {label === 'Previous' && <IconBack />}
        {label}
        {label === 'Next' && <IconForward />}
      </a>
    ) : (
      <span className="tool" aria-disabled="true">
        {label === 'Previous' && <IconBack />}
        {label}
        {label === 'Next' && <IconForward />}
      </span>
    )

  // Hierarchy in the workspace: the editor and the statement are the focal
  // surfaces, so there is no L title; the problem title is M and leads the
  // description pane, with its level, link and your status grouped under it.
  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* navigation bar: moving between problems, and the clock for this one */}
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-hair px-3 sm:gap-4">
        <button type="button" className="tool" onClick={() => setPicker(true)}>
          Problems
        </button>
        <span className="flex">
          {nav(prev, 'Previous')}
          {nav(next, 'Next')}
        </span>
        <span className="flex-1" />
        {!isWebClient && (
          <button
            type="button"
            onClick={timer.toggle}
            className={cn('tool num gap-2', timer.running && '!text-ink')}
            aria-label={timer.running ? 'Pause timer' : 'Resume timer'}
          >
            {fmt(timer.sec)}
            <span className="text-ink-2">{timer.running ? 'pause' : 'resume'}</span>
          </button>
        )}
      </div>

      {/* panes */}
      <div ref={host} className={cn('flex min-h-0 flex-1', isWebClient ? 'flex-col overflow-y-auto' : 'max-lg:flex-col')}>
        <div
          className={cn('relative px-4 pb-16 pt-6 sm:px-6', isWebClient ? 'w-full shrink-0' : 'min-h-0 overflow-y-auto max-lg:max-h-[55%]')}
          style={isWebClient ? undefined : { width: `${split}%` }}
        >
          <header className="border-b border-hair pb-6">
            <h1 className="!text-[20px] !leading-snug">{pixelText(drill.title)}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
              <span className="label num">{home ? `${home.number}, ${m.findPattern(home.module)?.name ?? ''}` : `No. ${idx + 1}`}</span>
              <Difficulty value={drill.difficulty} />
              <ExternalLink href={problem.link}>LeetCode</ExternalLink>
              <span className="flex-1" />
              <ProblemStatusBar id={problem.id} />
            </div>
          </header>
          <Tabs value={tab} onValueChange={setTab} className="mt-4">
            {/* five tabs share a narrow pane: tighter padding keeps them on one line */}
            <TabsList className="flex-nowrap [&>[role=tab]]:px-2">
              <TabsTrigger value="description">Description</TabsTrigger>
              <TabsTrigger value="approach">Approach</TabsTrigger>
              {!isWebClient && <TabsTrigger value="feedback">Feedback</TabsTrigger>}
              <TabsTrigger value="similar">Similar</TabsTrigger>
              <TabsTrigger value="notes">Notes</TabsTrigger>
            </TabsList>
            <TabsContent value="description" className="pt-2">
              <div className="flex flex-col gap-8 py-4">
                <Markdown body={problem.description_md} scope={`p-${problem.id}`} />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="label mr-2">{drill.topic}</span>
                  <PatternChips problemId={drill.id} />
                </div>
                <HintLadder topic={drill.topic} patterns={patterns} />
              </div>
            </TabsContent>
            <TabsContent value="approach">
              <ApproachTab problem={problem} patterns={patterns} />
            </TabsContent>
            <TabsContent value="feedback" className="pt-4">
              <Feedback
                busy={reviewing}
                line={tutorLine}
                result={review}
                patternName={(k) => m.findPattern(k)?.name ?? k}
                onSolved={() => dispatch(setProblemStatus({ id: problem.id, status: 'solved' }))}
                solved={savedStatus === 'solved'}
              />
            </TabsContent>
            <TabsContent value="similar" className="pt-4">
              <div className="list">
                {similar.map((sid) => {
                  const d = m.drillById(sid)
                  return d ? <SimilarRow key={sid} d={d} /> : null
                })}
                {similar.length === 0 && <p className="px-4 py-6 text-ink-2">No similar problems mapped.</p>}
              </div>
            </TabsContent>
            <TabsContent value="notes" className="pt-6">
              <ProblemNotes id={problem.id} />
            </TabsContent>
          </Tabs>
        </div>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize panes"
          tabIndex={0}
          onPointerDown={startDrag}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setSplit((s) => Math.max(28, s - 2))
            if (e.key === 'ArrowRight') setSplit((s) => Math.min(70, s + 2))
          }}
          className="group relative hidden w-3 shrink-0 cursor-col-resize lg:block"
        >
          <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-hair-strong group-hover:w-[3px] group-hover:bg-brand" />
        </div>

        {isWebClient ? (
          <section aria-label="Your code" className="shrink-0 border-t border-hair-strong px-4 pb-10 pt-4 sm:px-6">
            <p className="label text-ink">Your code (read only)</p>
            <pre className="mt-3 max-h-[60vh] overflow-auto rounded-[var(--r-md)] border border-hair bg-sunken p-3 text-[12px] leading-5">{savedCode ?? problem.starter_code}</pre>
            <p className="mt-3 text-ink-2">Writing, running tests and tutor review happen on the Mac. Your status and notes sync both ways.</p>
          </section>
        ) : (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col border-l border-hair bg-surface pt-0 lg:border-l-0">
          <div className="flex h-11 shrink-0 items-center gap-3 border-b border-hair px-4">
            <span className="label text-ink">Pseudocode or Python</span>
            <span className="flex-1" />
            <Button variant="ghost" size="sm" onClick={reset}>
              Reset
            </Button>
            {hasTests && (
              <Button variant="outline" aria-label="Run local Python validation" size="sm" onClick={check} disabled={busy || state !== 'ready'}>
                {busy ? 'Running' : state === 'booting' ? 'Loading Python' : state === 'failed' ? 'Python failed' : `Run ${problem.tests!.length} tests`}
              </Button>
            )}
            {reviewing ? (
              <Button size="sm" variant="outline" onClick={() => void window.prep.tutor.cancel()}>
                Cancel
              </Button>
            ) : (
              <Button size="sm" onClick={() => void verify()} aria-label="Verify with the tutor" title="Verify (Cmd Enter)">
                Verify
              </Button>
            )}
          </div>
          <div className="min-h-0 flex-1">
            <Editor
              key={`${problem.id}-${editorVersion}`}
              initial={code}
              onChange={(value) => {
                setCode(value)
                setEdited(true)
              }}
            />
          </div>
          <div className="h-28 shrink-0 overflow-y-auto border-t border-hair bg-sunken px-5 py-3" aria-live="polite">
            {outcome ? (
              <p className={cn(outcome.status === 'ok' ? 'text-ink' : 'text-danger')}>
                {outcome.status === 'ok' ? outcome.message : outcome.status === 'timeout' ? 'Timed out. The runtime restarted.' : outcome.message}
              </p>
            ) : (
              <p className="text-ink-2">
                Write your approach, then press Verify (Cmd Enter). The tutor reviews it, and the result opens in Feedback.
                {hasTests ? ` Run ${problem.tests!.length} tests checks Python code against local cases.` : ''}
              </p>
            )}
          </div>
        </div>
        )}
      </div>
      <ProblemsPicker open={picker} onOpenChange={setPicker} currentId={drill.id} />
    </div>
  )
}

function SimilarRow({ d }: { d: Drill }) {
  const status = useAppSelector((s) => s.progress.problems[d.id]?.status ?? 'none')
  return (
    <a href={`#/drill/${d.id}`} className="row no-underline">
      <StatusDot status={status} />
      <span className="min-w-0 flex-1 truncate">{pixelText(d.title)}</span>
      <Difficulty value={d.difficulty} />
    </a>
  )
}

/** A discussion drill: a prompt to answer out loud, lessons that prepare for it, then the worked answer. */
function DrillView({ drill }: { drill: Drill }) {
  const m = useModel()
  const prep = useMemo(() => {
    const out: { courseKey: string; lessonId: string; title: string }[] = []
    for (const c of m.courses)
      for (const ch of c.chapters) if (ch.problemIds?.includes(drill.id)) for (const l of ch.lessons) out.push({ courseKey: c.key, lessonId: l.id, title: l.title })
    return out
  }, [m.courses, drill.id])
  return (
    <div className="prose-col flex flex-col gap-10 pt-2">
      <p className="whitespace-pre-wrap rounded-[var(--r-lg)] border border-hair bg-surface px-6 py-5 text-[16px] leading-7">{pixelText(drill.prompt)}</p>
      <ProblemStatusBar id={drill.id} />
      {prep.length > 0 && (
        <section>
          <p className="label mb-2">Read first</p>
          <div className="list">
            {prep.map((l) => (
              <a key={l.lessonId} className="row no-underline" href={`#/study/${l.courseKey}/${l.lessonId}`}>
                <span className="bullet" />
                <span className="min-w-0 flex-1 truncate">{pixelText(l.title)}</span>
              </a>
            ))}
          </div>
        </section>
      )}
      <section>
        <p className="label mb-2">Your answer</p>
        <ProblemNotes id={drill.id} />
      </section>
      {drill.solution && (
        <Accordion type="single" collapsible className="overflow-hidden rounded-[var(--r-lg)] border border-hair bg-surface">
          <AccordionItem value="sol" className="border-b-0">
            <AccordionTrigger>Show solution</AccordionTrigger>
            <AccordionContent className="pt-4">
              <Markdown body={drill.solution} scope={`d-${drill.id}`} />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}
      {drill.link && (
        <div>
          <ExternalLink href={drill.link}>Reference</ExternalLink>
        </div>
      )}
    </div>
  )
}

export function DrillPage({ id }: { id: string }) {
  const m = useModel()
  const drill = m.drillById(id)
  const areaKey = m.areaKeyOf(id)
  if (!drill) return <NotFound />
  const problem = m.packs[id]
  if (problem) return <ProblemView key={id} drill={drill} problem={problem} />

  const back =
    areaKey === 'dsa'
      ? { href: '#/dsa', label: 'DSA' }
      : areaKey
        ? { href: `#/study/${areaKey}`, label: m.findCourse(areaKey)?.label ?? 'Course' }
        : { href: '#/', label: 'Overview' }
  const similar = m.relatedProblems(id, 6)
  return (
    <div className="relative h-full overflow-y-auto px-4 pb-24 pt-8 sm:px-8 md:px-12">
      <div className="mx-auto max-w-[640px]">
        <BackLink href={back.href}>{back.label}</BackLink>
        <div className="mb-6 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h1>{pixelText(drill.title)}</h1>
          <Difficulty value={drill.difficulty} />
        </div>
        <div className="mb-8 flex flex-wrap gap-2">
          <PatternChips problemId={id} />
        </div>
        <DrillView drill={drill} />
        {similar.length > 0 && (
          <section className="mt-14">
            <h2>Similar problems</h2>
            <div className="list mt-4">
              {similar.map((sid) => {
                const d = m.drillById(sid)
                return d ? <SimilarRow key={sid} d={d} /> : null
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
