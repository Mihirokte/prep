// Assemble authored lessons (content-src/<course>/lessons/*.md) into the bundled
// seed. Idempotent: re-running replaces the course's chapters from the sources.
//
//   node scripts/run-ts.mjs scripts/build-content.ts            # build ai
//   node scripts/run-ts.mjs scripts/build-content.ts --check    # validate only
//   node scripts/run-ts.mjs scripts/build-content.ts --course=sd --extract   # seed -> content-src (once, to start authoring a course)
//
// Lesson file: front matter (id, chapter, title, minutes), the body, then an
// optional `===DEEPER===` section. Rich blocks are validated with the same
// rules the renderer uses, so a malformed diagram fails here, not on screen.
// The only diagram is a static Mermaid sequenceDiagram: a retired `flow` or
// `steps` block is an error.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { Chapter, Content, Drill, Lesson } from '../src/shared/types'
import { lintBlocks } from '../src/shared/blocks'
import { validateContent } from '../src/shared/validate'

const root = process.cwd()
const check = process.argv.includes('--check')
const courseKey = process.argv.find((a) => a.startsWith('--course='))?.slice(9) ?? 'ai'
const srcDir = path.join(root, 'content-src', courseKey)
const errors: string[] = []
const warnings: string[] = []

interface ChapterDef {
  id: string
  title: string
  summary: string
  lessons: string[]
  problemIds: string[]
}
interface CourseDef {
  course: string
  /** Set for a course the seed does not have yet: the build creates it. */
  label?: string
  blurb?: string
  references?: { label: string; url: string }[]
  /** Place a new course after this one (defaults to the end). */
  after?: string
  chapters: ChapterDef[]
}

interface DrillDef {
  label?: string
  drills: Drill[]
}

if (process.argv.includes('--extract')) {
  const seedNow = JSON.parse(readFileSync(path.join(root, 'seed', 'content.json'), 'utf8')) as Content
  const c = seedNow.courses.find((x) => x.key === courseKey)
  if (!c) throw new Error(`seed has no course "${courseKey}"`)
  mkdirSync(path.join(srcDir, 'lessons'), { recursive: true })
  const outDef: CourseDef = {
    course: c.key,
    chapters: c.chapters.map((ch) => ({ id: ch.id, title: ch.title, summary: ch.summary, lessons: ch.lessons.map((l) => l.id), problemIds: ch.problemIds ?? [] })),
  }
  writeFileSync(path.join(srcDir, 'course.json'), JSON.stringify(outDef, null, 2) + '\n')
  for (const ch of c.chapters)
    for (const l of ch.lessons) {
      const head = `---\nid: ${l.id}\nchapter: ${ch.id}\ntitle: ${l.title}\nminutes: ${l.minutes}\n---\n`
      writeFileSync(path.join(srcDir, 'lessons', `${l.id}.md`), head + l.body + '\n' + (l.deeper ? `\n===DEEPER===\n${l.deeper}\n` : ''))
    }
  console.log(`extracted ${c.chapters.reduce((n, ch) => n + ch.lessons.length, 0)} lessons of ${c.key} to content-src/${c.key}`)
  process.exit(0)
}

const def = JSON.parse(readFileSync(path.join(srcDir, 'course.json'), 'utf8')) as CourseDef

function parseFile(file: string): { meta: Record<string, string>; body: string; deeper?: string } | null {
  const raw = readFileSync(file, 'utf8')
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw)
  if (!m) return null
  const meta: Record<string, string> = {}
  for (const line of m[1].split('\n')) {
    const kv = /^(\w+):\s*(.*)$/.exec(line)
    if (kv) meta[kv[1]] = kv[2].trim()
  }
  const [body, deeper] = m[2].split(/\n===DEEPER===\n/)
  return { meta, body: body.trim(), deeper: deeper?.trim() || undefined }
}

const words = (md: string) =>
  md
    .replace(/```[\s\S]*?```/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length

function checkBlocks(id: string, md: string, where: string) {
  const lint = lintBlocks(md, `${id} (${where})`)
  errors.push(...lint.errors)
  warnings.push(...lint.warnings)
}

function checkProse(id: string, md: string) {
  let inFence = false
  for (const line of md.split('\n')) {
    if (/^```/.test(line)) inFence = !inFence
    if (inFence) continue
    const h = /^(#{2,3})\s+(.+)$/.exec(line)
    if (h) {
      if (/['"`]/.test(h[2])) warnings.push(`${id}: heading has quote/apostrophe: "${h[2]}"`)
      if (h[2].split(/\s+/).length > 7) warnings.push(`${id}: long heading: "${h[2]}"`)
    }
  }
}

const seedFile = path.join(root, 'seed', 'content.json')
const seed = JSON.parse(readFileSync(seedFile, 'utf8')) as Content
let course = seed.courses.find((c) => c.key === def.course)
if (!course) {
  if (!def.label) throw new Error(`seed has no course "${def.course}" and course.json gives no label to create it`)
  course = { key: def.course, label: def.label, blurb: def.blurb ?? '', chapters: [] }
  const at = def.after ? seed.courses.findIndex((c) => c.key === def.after) : -1
  seed.courses.splice(at < 0 ? seed.courses.length : at + 1, 0, course)
}
if (def.label) course.label = def.label
if (def.references) course.references = def.references

// Optional authored practice for non-DSA courses. The file is additive: it
// replaces drills with matching ids and preserves unrelated drills already in
// the seed. This lets a course own its interview exercises without forcing the
// large DSA pack through this lesson builder.
const drillFile = path.join(srcDir, 'drills.json')
if (existsSync(drillFile)) {
  const authored = JSON.parse(readFileSync(drillFile, 'utf8')) as DrillDef
  let area = seed.areas.find((a) => a.key === def.course)
  if (!area) {
    area = { key: def.course, label: authored.label ?? course.label, drills: [] }
    seed.areas.push(area)
  }
  if (authored.label) area.label = authored.label
  const byId = new Map(area.drills.map((d) => [d.id, d]))
  for (const drill of authored.drills) byId.set(drill.id, drill)
  area.drills = [...byId.values()]
  course.problemAreaKey = def.course
}

const allIds = def.chapters.flatMap((c) => c.lessons)
const dup = allIds.filter((id, i) => allIds.indexOf(id) !== i)
if (dup.length) errors.push(`duplicate lesson ids in course.json: ${dup.join(', ')}`)

const chapters: Chapter[] = []
let totalWords = 0
for (const ch of def.chapters) {
  const lessons: Lesson[] = []
  for (const id of ch.lessons) {
    const file = path.join(srcDir, 'lessons', `${id}.md`)
    const parsed = existsSync(file) ? parseFile(file) : null
    if (!parsed) {
      errors.push(`${id}: no lesson file, or its front matter is malformed`)
      continue
    }
    const { meta, body, deeper } = parsed
    if (meta.id !== id) errors.push(`${id}: front matter id is "${meta.id}"`)
    if (!meta.title) errors.push(`${id}: missing title`)
    if (meta.chapter !== ch.id) errors.push(`${id}: front matter chapter "${meta.chapter}" but course.json puts it in ${ch.id}`)
    checkBlocks(id, body, 'body')
    if (deeper) checkBlocks(id, deeper, 'deeper')
    checkProse(id, body)
    const wb = words(body)
    const wd = deeper ? words(deeper) : 0
    if (!/```recall/.test(body)) warnings.push(`${id}: no recall block in the body`)
    // A lesson shows its machine with a static sequence diagram, a numbered
    // list, a table or a chart; prose alone gets a warning.
    if (!/```(mermaid|stack|bars)\n|^\|.*\|\s*$|^\d+\.\s/m.test(body)) warnings.push(`${id}: no diagram, numbered list or table in the body`)
    totalWords += wb + wd
    const minutes = Math.max(2, Math.round((words(body) + (deeper ? words(deeper) : 0)) / 180))
    lessons.push({ id, title: meta.title, minutes, body, ...(deeper ? { deeper } : {}) })
  }
  chapters.push({ id: ch.id, title: ch.title, summary: ch.summary, lessons, problemIds: ch.problemIds })
}

course.chapters = chapters
if (def.blurb) course.blurb = def.blurb

const problems = validateContent(seed)
for (const p of problems) errors.push(`store: ${p}`)

const count = chapters.reduce((n, c) => n + c.lessons.length, 0)
console.log(`${def.course}: ${chapters.length} chapters, ${count} lessons, ${totalWords} authored words`)
for (const w of warnings) console.log(`  warn  ${w}`)
for (const e of errors) console.log(`  ERROR ${e}`)
if (errors.length) process.exit(1)
if (!check) {
  writeFileSync(seedFile, JSON.stringify(seed))
  console.log(`wrote ${path.relative(root, seedFile)}`)
}
