import type { Chapter, Course, Drill, Lesson, Pattern } from './types'

// A course as a numbered curriculum, the way fanout.sh lays out its courses:
// modules 01, 02 ... in the course's own chapter order, lessons 01.01, 01.02 ...
// in each chapter's own lesson order, each lesson marked by type, with its
// prerequisites and one "next lesson" path through the whole course.
//
// Pure: the same course always gives the same curriculum. Numbering comes only
// from the existing order, so it never needs to be stored.

export type LessonKind = 'concept' | 'code' | 'design' | 'case'

export const KIND_LABEL: Record<LessonKind, string> = {
  concept: 'Concept',
  code: 'With code',
  design: 'Design walkthrough',
  case: 'Case study',
}

/** What the tag tells a reader to expect. */
export const KIND_HINT: Record<LessonKind, string> = {
  concept: 'An idea, explained.',
  code: 'A runnable build: you write and run the code.',
  design: 'A design walkthrough you can build from.',
  case: 'A real system or incident: what was built, and what it cost.',
}

export interface Prereq {
  /** The lesson id when the prerequisite is a lesson in this course. */
  id?: string
  /** Its curriculum number, as "01.02". */
  number?: string
  title: string
}

export interface CurriculumLesson {
  id: string
  title: string
  minutes: number
  /** "01.02": module number, then position in the module. */
  number: string
  /** 1-based module number and 1-based position within the module. */
  module: number
  position: number
  kind: LessonKind
  /** Stated prerequisites (from a "**Prerequisites:**" line), else the lesson before it. */
  prereqs: Prereq[]
  /** True when the lesson states its own prerequisites. */
  prereqsStated: boolean
  prev?: string
  next?: string
}

export interface CurriculumModule {
  id: string
  /** "01" */
  number: string
  n: number
  title: string
  summary: string
  lessons: CurriculumLesson[]
  minutes: number
  /** Drill ids this module prepares you for. */
  problemIds: string[]
}

export interface Curriculum {
  key: string
  label: string
  modules: CurriculumModule[]
  /** Every lesson in reading order. */
  lessons: CurriculumLesson[]
  byId: Record<string, CurriculumLesson>
  minutes: number
  /** How many lessons of each kind. */
  kinds: Record<LessonKind, number>
}

export const pad2 = (n: number): string => String(n).padStart(2, '0')
export const lessonNumber = (module: number, position: number): string => `${pad2(module)}.${pad2(position)}`

// Languages whose fences count as code you build and run. Shell, SQL and
// config fences are commands or queries, not a build.
const BUILD_LANGS = new Set(['python', 'py', 'js', 'javascript', 'ts', 'typescript', 'tsx', 'jsx', 'go', 'java', 'rust', 'c', 'cpp', 'kotlin', 'swift'])
const MIN_BUILD_LINES = 8

/** The longest fenced block in a build language, in lines. */
function longestBuild(md: string): number {
  let best = 0
  for (const m of md.matchAll(/```(\w*)\n([\s\S]*?)```/g)) {
    if (!BUILD_LANGS.has(m[1].toLowerCase())) continue
    best = Math.max(best, m[2].split('\n').filter((l) => l.trim()).length)
  }
  return best
}

/** The lesson's type, from what it contains:
 *  - case:    a company case study ("Case study ..." or "Case: ...")
 *  - design:  "Design a ..." walkthroughs, and lessons in a design-cases module
 *  - code:    a "Build It" section, or a code block of 8+ lines in a programming language
 *  - concept: everything else */
export function lessonKind(lesson: Pick<Lesson, 'title' | 'body'>, chapter?: Pick<Chapter, 'title'>): LessonKind {
  const t = lesson.title
  if (/\bcase stud(y|ies)\b|^case:/i.test(t)) return 'case'
  if (/^design (a|an)\b/i.test(t) || /\bdesign (cases|problems|walkthroughs)\b/i.test(chapter?.title ?? '')) return 'design'
  if (/^##\s+Build It\b/m.test(lesson.body) || longestBuild(lesson.body) >= MIN_BUILD_LINES) return 'code'
  return 'concept'
}

const PREREQ_LINE = /^\s*\*\*Prerequisites?:?\*\*:?\s*(.*)$/im

/** The "**Prerequisites:** ..." line, split into items. Linked items to a
 *  lesson in the same course resolve to that lesson; plain items stay text.
 *  "None" yields an empty list, still marked as stated. */
export function parsePrerequisites(body: string, courseKey: string): { stated: boolean; items: { id?: string; title: string }[] } {
  const m = PREREQ_LINE.exec(body)
  if (!m) return { stated: false, items: [] }
  const text = m[1].trim()
  if (!text || /^none\.?$/i.test(text)) return { stated: true, items: [] }
  const items: { id?: string; title: string }[] = []
  // Split on commas that are outside markdown links and parentheses.
  const parts: string[] = []
  let depth = 0
  let cur = ''
  for (const ch of text) {
    if (ch === '[' || ch === '(') depth++
    if (ch === ']' || ch === ')') depth = Math.max(0, depth - 1)
    if (ch === ',' && depth === 0) {
      parts.push(cur)
      cur = ''
    } else cur += ch
  }
  parts.push(cur)
  for (const raw of parts) {
    const part = raw.trim()
    if (!part) continue
    const link = /\[([^\]]+)\]\(#\/study\/([\w-]+)\/([\w-]+)\)/.exec(part)
    if (link && link[2] === courseKey) items.push({ id: link[3], title: link[1].trim() })
    else items.push({ title: part.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').trim() })
  }
  return { stated: true, items }
}

/** The body without its "**Prerequisites:**" line, which the lesson header shows instead. */
export function stripPrerequisites(body: string): string {
  return body.replace(PREREQ_LINE, '').replace(/^\n+/, '')
}

export function buildCurriculum(course: Course): Curriculum {
  const lessons: CurriculumLesson[] = []
  const modules: CurriculumModule[] = []
  const kinds: Record<LessonKind, number> = { concept: 0, code: 0, design: 0, case: 0 }
  const bodies: Record<string, string> = {}

  course.chapters.forEach((ch, mi) => {
    const n = mi + 1
    const list: CurriculumLesson[] = ch.lessons.map((l, li) => {
      const kind = lessonKind(l, ch)
      kinds[kind]++
      bodies[l.id] = l.body
      return {
        id: l.id,
        title: l.title,
        minutes: l.minutes,
        number: lessonNumber(n, li + 1),
        module: n,
        position: li + 1,
        kind,
        prereqs: [],
        prereqsStated: false,
      }
    })
    lessons.push(...list)
    modules.push({
      id: ch.id,
      number: pad2(n),
      n,
      title: ch.title,
      summary: ch.summary,
      lessons: list,
      minutes: list.reduce((s, l) => s + l.minutes, 0),
      problemIds: ch.problemIds ?? [],
    })
  })

  const byId: Record<string, CurriculumLesson> = {}
  for (const l of lessons) byId[l.id] = l
  lessons.forEach((l, i) => {
    l.prev = lessons[i - 1]?.id
    l.next = lessons[i + 1]?.id
    const stated = parsePrerequisites(bodies[l.id], course.key)
    if (stated.stated) {
      l.prereqsStated = true
      l.prereqs = stated.items
        .filter((p) => p.id !== l.id)
        .map((p) => {
          const target = p.id ? byId[p.id] : undefined
          return target ? { id: target.id, number: target.number, title: target.title } : { title: p.title }
        })
    } else if (l.prev) {
      const before = byId[l.prev]
      l.prereqs = [{ id: before.id, number: before.number, title: before.title }]
    }
  })

  return {
    key: course.key,
    label: course.label,
    modules,
    lessons,
    byId,
    minutes: lessons.reduce((s, l) => s + l.minutes, 0),
    kinds,
  }
}

/** The first lesson not yet read, in curriculum order. */
export function nextUnread(c: Curriculum, isRead: (id: string) => boolean): CurriculumLesson | null {
  return c.lessons.find((l) => !isRead(l.id)) ?? null
}

/** Lessons read in each module, and overall. */
export function progressOf(c: Curriculum, isRead: (id: string) => boolean): { read: number; total: number; byModule: Record<string, number> } {
  const byModule: Record<string, number> = {}
  let read = 0
  for (const m of c.modules) {
    const n = m.lessons.filter((l) => isRead(l.id)).length
    byModule[m.id] = n
    read += n
  }
  return { read, total: c.lessons.length, byModule }
}

// ---- DSA: patterns as modules, problems as numbered lessons ----

export interface PatternProblem {
  id: string
  title: string
  difficulty: string
  /** "04.02" */
  number: string
  /** Patterns after this one that also list the problem. */
  alsoIn: string[]
}

export interface PatternModule {
  key: string
  number: string
  n: number
  name: string
  family: string
  essence: string
  problems: PatternProblem[]
  /** Problems this pattern lists that are numbered under an earlier pattern. */
  revisits: { id: string; number: string; title: string }[]
}

export interface PatternCurriculum {
  modules: PatternModule[]
  /** Where each problem is numbered (its first pattern in module order). */
  home: Record<string, { module: string; number: string }>
  /** Problems no pattern lists, kept so nothing vanishes. */
  unplaced: Drill[]
  total: number
}

/** DSA as a curriculum: one module per pattern, in family order (`families`
 *  is the order to follow, easiest first), and each problem numbered once,
 *  under the first pattern that lists it. A later pattern that also lists it
 *  shows it as a revisit with its original number. */
export function buildPatternCurriculum(families: { name: string; patterns: Pattern[] }[], drills: Drill[]): PatternCurriculum {
  const byId = new Map(drills.map((d) => [d.id, d]))
  const home: Record<string, { module: string; number: string }> = {}
  const modules: PatternModule[] = []
  const ordered = families.flatMap((f) => f.patterns)
  ordered.forEach((p, i) => {
    const n = i + 1
    const problems: PatternProblem[] = []
    const revisits: PatternModule['revisits'] = []
    for (const id of p.problemIds) {
      const d = byId.get(id)
      if (!d) continue
      if (home[id]) revisits.push({ id, number: home[id].number, title: d.title })
      else {
        const number = lessonNumber(n, problems.length + 1)
        home[id] = { module: p.key, number }
        problems.push({ id, title: d.title, difficulty: d.difficulty, number, alsoIn: [] })
      }
    }
    modules.push({ key: p.key, number: pad2(n), n, name: p.name, family: p.family, essence: p.essence, problems, revisits })
  })
  // Record, on each problem, the later patterns that revisit it.
  for (const m of modules)
    for (const r of m.revisits) {
      const owner = modules.find((x) => x.key === home[r.id].module)
      owner?.problems.find((pp) => pp.id === r.id)?.alsoIn.push(m.key)
    }
  const unplaced = drills.filter((d) => !home[d.id])
  return { modules, home, unplaced, total: Object.keys(home).length }
}

/** The DSA page's main action. A first visit (no problem touched yet) starts
 *  with the first pattern's lesson, since each module is read before it is
 *  solved. Once any problem has progress it resumes at the first unsolved
 *  problem. Null when every problem is solved. */
export interface DsaStart {
  kind: 'pattern' | 'drill'
  href: string
  number: string
  title: string
}

export function dsaStart(c: PatternCurriculum, statusOf: (id: string) => string): DsaStart | null {
  const all = c.modules.flatMap((m) => m.problems)
  const touched = all.some((p) => statusOf(p.id) !== 'none')
  const first = c.modules[0]
  if (!touched && first) return { kind: 'pattern', href: `#/pattern/${first.key}`, number: `Module ${first.number}`, title: first.name }
  const next = all.find((p) => statusOf(p.id) !== 'solved')
  return next ? { kind: 'drill', href: `#/drill/${next.id}`, number: next.number, title: next.title } : null
}
