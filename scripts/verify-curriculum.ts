// Curriculum numbering checks. Run with `npm run verify:curriculum`.
// 1. Small hand-made courses: numbering, lesson types, prerequisites and the
//    next-lesson path come out exactly as specified.
// 2. The shipped seed: every lesson gets one unique number in the course's own
//    order, the next path visits every lesson once, and every DSA problem is
//    numbered exactly once.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Chapter, Content, Course, Lesson, Pattern } from '../src/shared/types'
import { buildCurriculum, buildPatternCurriculum, dsaStart, lessonKind, nextUnread, parsePrerequisites, progressOf, stripPrerequisites } from '../src/shared/curriculum'
import { FLOWCHART_SOURCE, lintBlocks, lintSequence } from '../src/shared/blocks'

const results: [string, boolean, string][] = []
const check = (name: string, ok: boolean, detail = '') => results.push([name, ok, detail])

const lesson = (id: string, title: string, body = 'Text.', minutes = 5): Lesson => ({ id, title, body, minutes })
const chapter = (id: string, title: string, lessons: Lesson[], problemIds?: string[]): Chapter => ({ id, title, summary: `${title} summary`, lessons, problemIds })

// ---- 1. a hand-made course ----
const code = '```python\n' + Array.from({ length: 8 }, (_, i) => `x${i} = ${i}`).join('\n') + '\n```'
const shortCode = '```python\nx = 1\n```'
const shell = '```bash\n' + Array.from({ length: 12 }, () => 'echo hi').join('\n') + '\n```'
const course: Course = {
  key: 'demo',
  label: 'Demo',
  blurb: '',
  chapters: [
    chapter('m1', 'Foundations', [
      lesson('a', 'Requirements'),
      lesson('b', 'A key-value store', `Intro.\n\n${code}`),
      lesson('c', 'Short snippet', `Intro.\n\n${shortCode}\n\n${shell}`),
    ]),
    chapter('m2', 'Design cases', [
      lesson('d', 'A support assistant', '**Prerequisites:** [Requirements](#/study/demo/a), [Short snippet](#/study/demo/c), basic Python\n\nBody.'),
      lesson('e', 'Case study: Instagram', '**Prerequisites:** None\n\nBody.'),
    ]),
    chapter('m3', 'Builds', [lesson('f', 'Design a URL shortener'), lesson('g', 'Tokenizer', 'x\n\n## Build It\n\nWrite it.')], ['p1']),
  ],
}
const cur = buildCurriculum(course)

check('numbers follow the chapter and lesson order', cur.lessons.map((l) => l.number).join() === '01.01,01.02,01.03,02.01,02.02,03.01,03.02', cur.lessons.map((l) => l.number).join())
check('modules are numbered 01..n with their lessons', cur.modules.map((m) => `${m.number}:${m.lessons.length}`).join() === '01:3,02:2,03:2')
check('module minutes add up', cur.modules[0].minutes === 15 && cur.minutes === 35)
check('module practice problems carry over', cur.modules[2].problemIds.join() === 'p1')
check(
  'lesson types: concept, with code (8+ lines), concept (short code and shell), design (module), case, design (title), code (Build It)',
  cur.lessons.map((l) => l.kind).join() === 'concept,code,concept,design,case,design,code',
  cur.lessons.map((l) => l.kind).join(),
)
check('kind counts', JSON.stringify(cur.kinds) === JSON.stringify({ concept: 2, code: 2, design: 2, case: 1 }), JSON.stringify(cur.kinds))
check('the next path runs through every module', cur.lessons.map((l) => l.next ?? '-').join() === 'b,c,d,e,f,g,-' && cur.byId.a.prev === undefined && cur.byId.d.prev === 'c')

const d = cur.byId.d
check('stated prerequisites resolve to numbered lessons, plain items stay text', d.prereqsStated && JSON.stringify(d.prereqs) === JSON.stringify([
  { id: 'a', number: '01.01', title: 'Requirements' },
  { id: 'c', number: '01.03', title: 'Short snippet' },
  { title: 'basic Python' },
]), JSON.stringify(d.prereqs))
check('"None" is stated and empty', cur.byId.e.prereqsStated && cur.byId.e.prereqs.length === 0)
check('without a stated line the prerequisite is the lesson before', !cur.byId.b.prereqsStated && cur.byId.b.prereqs[0]?.id === 'a' && cur.byId.a.prereqs.length === 0)
check('a link into another course stays text', JSON.stringify(parsePrerequisites('**Prerequisites:** [X](#/study/other/x)', 'demo').items) === JSON.stringify([{ title: 'X' }]))
check('stripPrerequisites removes only that line', stripPrerequisites(course.chapters[1].lessons[0].body) === 'Body.')

const read = new Set(['a', 'b'])
check('nextUnread is the first unread lesson in order', nextUnread(cur, (id) => read.has(id))?.id === 'c')
check('nextUnread is null when everything is read', nextUnread(cur, () => true) === null)
const prog = progressOf(cur, (id) => read.has(id))
check('progress per module', prog.read === 2 && prog.total === 7 && prog.byModule.m1 === 2 && prog.byModule.m2 === 0)
check('the same course always gives the same curriculum', JSON.stringify(buildCurriculum(course)) === JSON.stringify(cur))
check('lessonKind without a chapter', lessonKind({ title: 'Design a cache', body: '' }) === 'design')

// ---- DSA, hand-made ----
const pat = (key: string, family: string, problemIds: string[]): Pattern => ({
  key, name: key, family, canonical: true, essence: `${key} essence`, cues: [], mechanism: '', template: '', complexity: '', pitfalls: [], problemIds,
})
const drill = (id: string) => ({ id, title: `T${id}`, topic: '', difficulty: 'Easy', prompt: '', link: '', notes: '' })
const dsa = buildPatternCurriculum(
  [
    { name: 'F1', patterns: [pat('window', 'F1', ['1', '2']), pat('pointers', 'F1', ['2', '3'])] },
    { name: 'F2', patterns: [pat('dp', 'F2', ['4', 'missing'])] },
  ],
  ['1', '2', '3', '4', '5'].map(drill),
)
check('DSA: patterns become modules 01..n in family order', dsa.modules.map((m) => `${m.number}:${m.key}`).join() === '01:window,02:pointers,03:dp')
check('DSA: each problem is numbered once, under its first pattern', JSON.stringify(dsa.home) === JSON.stringify({
  1: { module: 'window', number: '01.01' }, 2: { module: 'window', number: '01.02' }, 3: { module: 'pointers', number: '02.01' }, 4: { module: 'dp', number: '03.01' },
}), JSON.stringify(dsa.home))
check('DSA: a later pattern lists it as a revisit with its number', JSON.stringify(dsa.modules[1].revisits) === JSON.stringify([{ id: '2', number: '01.02', title: 'T2' }]))
check('DSA: the first home records where else it appears', dsa.modules[0].problems[1].alsoIn.join() === 'pointers')
check('DSA: unknown ids are skipped and unlisted problems are kept', dsa.unplaced.map((x) => x.id).join() === '5' && dsa.total === 4)
const startFresh = dsaStart(dsa, () => 'none')
check('DSA start: a first visit opens the first pattern page, not a drill', startFresh?.kind === 'pattern' && startFresh.href === '#/pattern/window', JSON.stringify(startFresh))
const startBack = dsaStart(dsa, (id) => (id === '1' ? 'attempted' : 'none'))
check('DSA start: once a problem has progress it resumes at the first unsolved drill', startBack?.kind === 'drill' && startBack.href === '#/drill/1', JSON.stringify(startBack))
const startOn = dsaStart(dsa, (id) => (id === '1' ? 'solved' : 'none'))
check('DSA start: after a solve it continues with the next drill', startOn?.kind === 'drill' && startOn.href === '#/drill/2' && startOn.number === '01.02', JSON.stringify(startOn))
check('DSA start: nothing to start when every problem is solved', dsaStart(dsa, () => 'solved') === null)

// ---- 2. the shipped seed ----
const seed = JSON.parse(readFileSync(path.resolve('seed', 'content.json'), 'utf8')) as Content
let lessons = 0
for (const co of seed.courses) {
  const c = buildCurriculum(co)
  lessons += c.lessons.length
  const ids = co.chapters.flatMap((ch) => ch.lessons.map((l) => l.id))
  const numbers = new Set(c.lessons.map((l) => l.number))
  check(`seed ${co.key}: every lesson numbered once, in course order`, numbers.size === ids.length && c.lessons.map((l) => l.id).join() === ids.join())
  const seen: string[] = []
  for (let l = c.lessons[0]; l; l = l.next ? c.byId[l.next] : (undefined as never)) seen.push(l.id)
  check(`seed ${co.key}: the next path visits every lesson once`, seen.join() === ids.join())
  const dangling = c.lessons.flatMap((l) => l.prereqs.filter((p) => p.id && !c.byId[p.id]).map((p) => `${l.id}->${p.id}`))
  check(`seed ${co.key}: every prerequisite id is a lesson in the course`, dangling.length === 0, dangling.slice(0, 3).join())
}
const families: { name: string; patterns: Pattern[] }[] = []
for (const p of seed.patterns) {
  let f = families.find((x) => x.name === p.family)
  if (!f) families.push((f = { name: p.family, patterns: [] }))
  f.patterns.push(p)
}
const dsaDrills = seed.areas.find((a) => a.key === 'dsa')?.drills ?? []
const seedDsa = buildPatternCurriculum(families, dsaDrills)
check(`seed DSA: all ${dsaDrills.length} problems numbered exactly once`, seedDsa.total === dsaDrills.length && seedDsa.unplaced.length === 0 && new Set(Object.values(seedDsa.home).map((h) => h.number)).size === dsaDrills.length)
check(`seed DSA: one module per pattern (${seed.patterns.length})`, seedDsa.modules.length === seed.patterns.length)

// ---- 3. sequence diagrams: alternatives drawn as alternatives ----
const lintOk = (src: string) => lintSequence(src).errors.length === 0
const seqOf = (...lines: string[]) => ['sequenceDiagram', '    participant A', '    participant B', ...lines].join('\n')
check('lint: alt / else / end is accepted', lintOk(seqOf('alt hit', 'A->>B: cached', 'else miss', 'A->>B: fetch', 'end')))
check('lint: opt and loop frames nest', lintOk(seqOf('loop each step', 'A->>B: step', 'opt cap hit', 'B-->>A: stop', 'end', 'end')))
check('lint: an unclosed frame is an error', !lintOk(seqOf('alt hit', 'A->>B: cached')))
check('lint: else outside alt is an error', !lintOk(seqOf('loop x', 'A->>B: y', 'else z', 'A->>B: w', 'end')))
check('lint: a frame without a condition is an error', !lintOk(seqOf('opt', 'A->>B: y', 'end')))
check('lint: an empty branch is an error', !lintOk(seqOf('alt a', 'else b', 'A->>B: y', 'end')))
check('lint: a stray end is an error', !lintOk(seqOf('A->>B: y', 'end')))

const allLessons = seed.courses.flatMap((co) => co.chapters.flatMap((ch) => ch.lessons))
const diagramsOf = (id: string) => {
  const l = allLessons.find((x) => x.id === id)
  return [...`${l?.body ?? ''}\n${l?.deeper ?? ''}`.matchAll(/```mermaid\n([\s\S]*?)```/g)].map((m) => m[1])
}
/** The frames (by their opening line) a message sits inside, outermost first. */
const branchOf = (src: string, message: string): string[] | null => {
  const path: string[] = []
  for (const raw of src.split('\n')) {
    const line = raw.trim()
    if (/^(alt|opt|loop|par)\b/.test(line)) path.push(line)
    else if (/^(else|and)\b/.test(line)) path[path.length - 1] = line
    else if (line === 'end') path.pop()
    else if (line.startsWith(message)) return [...path]
  }
  return null
}
const support = diagramsOf('ai-case-support-bot')[0] ?? ''
const answered = branchOf(support, 'C->>U')
const handedOff = branchOf(support, 'C-->>H')
check(
  'seed: the support bot answers and hands off on different branches of one alt',
  !!answered && !!handedOff && answered.length === handedOff.length && answered.at(-1)?.startsWith('alt') === true && handedOff.at(-1)?.startsWith('else') === true,
  JSON.stringify({ answered, handedOff }),
)
check('seed: the support bot guard hands out-of-scope questions off instead of retrieving', branchOf(support, 'G-->>H')?.at(-1)?.startsWith('alt') === true && branchOf(support, 'G->>R')?.at(-1)?.startsWith('else') === true)
const gateway = diagramsOf('ai-eval-and-gateway-tools')[0] ?? ''
const primary = branchOf(gateway, 'PA-->>GW')
const fallback = branchOf(gateway, 'GW->>PB')
check(
  'seed: the gateway calls the fallback provider only on the branch where the primary fails',
  !!primary && !!fallback && primary.at(-1)?.startsWith('alt') === true && fallback.at(-1)?.startsWith('else') === true && fallback.length === primary.length,
  JSON.stringify({ primary, fallback }),
)
const loops = diagramsOf('ai-agent-loop')
check('seed: both agent-loop diagrams draw the loop as a loop frame', loops.length === 2 && loops.every((d) => branchOf(d, 'M->>')?.[0]?.startsWith('loop') === true))
const seqBlocks = allLessons.flatMap((l) => [...`${l.body}\n${l.deeper ?? ''}`.matchAll(/```mermaid\n([\s\S]*?)```/g)].map((m) => ({ id: l.id, src: m[1] })))
const badSeq = seqBlocks.filter((b) => !lintOk(b.src))
check(`seed: all ${seqBlocks.length} sequence diagrams pass the block lint`, badSeq.length === 0, badSeq.slice(0, 3).map((b) => b.id).join())

// ---- 4. flowchart source is rejected in any fence ----
const flowErrors = (md: string) => lintBlocks(md, 't').errors.filter((e) => e.includes(FLOWCHART_SOURCE))
const fenced = (lang: string, ...lines: string[]) => ['Intro.', '```' + lang, ...lines, '```', ''].join('\n')
check('lint: flowchart source in a text fence is an error', flowErrors(fenced('text', 'flowchart TD', '    A[Start] --> B{Done?}')).length === 1)
check('lint: graph source in an unlabeled fence is an error', flowErrors(fenced('', 'graph LR', '    A --> B')).length === 1)
check('lint: a mermaid flowchart is an error, named as a flowchart', flowErrors(fenced('mermaid', 'flowchart LR', '    A --> B')).length === 1)
check('lint: an indented or bare graph header is an error', flowErrors(fenced('text', '  graph', '    A --> B')).length === 1 && flowErrors(fenced('text', 'flowchart', '  A --> B')).length === 1)
check('lint: a directive line before the header does not hide it', flowErrors(fenced('text', '%%{init: {}}%%', 'graph TB', '    A --> B')).length === 1)
check(
  'lint: words like graph inside code and prose are not flowcharts',
  lintBlocks(fenced('python', 'graph = build_graph(nodes)', 'flowchart_id = 3', '# a graph TD layout'), 't').errors.length === 0 &&
    lintBlocks('A flowchart TD header in prose is fine.\n\ngraph LR\n', 't').errors.length === 0,
)
check('lint: a sequence diagram is still accepted', lintBlocks(fenced('mermaid', 'sequenceDiagram', '    participant A', '    participant B', '    A->>B: hi'), 't').errors.length === 0)
const flowLessons = allLessons.filter((l) => flowErrors(l.body ?? '').length + flowErrors(l.deeper ?? '').length > 0)
check(`seed: no lesson carries flowchart/graph source in any fence (${allLessons.length} lessons)`, flowLessons.length === 0, flowLessons.slice(0, 5).map((l) => l.id).join())

let failed = 0
for (const [name, ok, detail] of results) {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? ` — ${detail}` : ''}`)
}
console.log(`\n${results.length - failed}/${results.length} curriculum checks passed (${lessons} seed lessons)`)
if (failed) process.exit(1)
