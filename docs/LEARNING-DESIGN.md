# Learning design: what Prep takes from fanout.sh

Studied on 8 December 2026 from [fanout.sh](https://fanout.sh), its course pages [System Design](https://fanout.sh/system-design), [AI Engineering](https://fanout.sh/ai-engineering) and [ML Math](https://fanout.sh/ml-math), and two free lessons: [01.01 Requirements clarification](https://fanout.sh/system/archive/requirements-clarification) and [AI Engineering 01.03 One model call, end to end](https://fanout.sh/ai-engineering/lessons/one-model-call-end-to-end). The pages were read as text and rendered once to see the layout. Everything below about fanout.sh is a summary in my own words.

## How fanout.sh structures learning

**Numbered modules and lessons.** Every course is a numbered list of modules, and every lesson carries a two-part number. System Design has 18 modules (`01 Foundations · 13 lessons` through `18 Engineering case studies · 5 lessons`), and its lessons run `01.01 Requirements clarification`, `01.02 Logical system design` and so on. AI Engineering has 9 modules and 43 lessons. ML Math uses the same scheme one level up: `01.01 Introduction to set theory` is a topic of 8 lessons. The number tells you where a lesson sits and what came before it, so a reader never has to ask "where am I".

**Lesson types.** Lessons are marked by what they are, inline after the title:

- plain lessons (a concept, no mark);
- `· with code`, a runnable build (load balancers, consistent hashing, Bloom filters, a sliding-window rate limiter);
- `· A design walkthrough you can build from.` (a URL shortener, a notification system, ride matching);
- `· A company case: what they built, and what it cost them.` (Instagram's first architecture, Stripe's idempotency keys, Discord's message storage, the Dynamo paper, GitLab's database incident).

The mark is a promise about the kind of work ahead, and the course order moves from concepts to builds to walkthroughs to cases: the walkthroughs and cases sit in the last modules, after the ideas they use.

**The curriculum map.** A course page has two views of the same list. "Curriculum structure" is an index: one tile per module with its number, title and lesson count. "Full curriculum" lists every module with every numbered lesson and its type mark. A left sidebar repeats the module list with lesson counts, expands the current module, and shows progress per module (`0/3`) once you are signed in. There is one obvious start: "start with Requirements clarification".

## What a lesson page looks like

- A breadcrumb back to the course and the module (`Overview / Part 1 · Module 01`), then the lesson number (`01.01`) and the title as the only large heading.
- A single reading column of plain, direct prose with `h2` sections. The free lesson opens with what the lesson turns a broad request into, states its assumptions, and ends by pointing at the next lesson by name ("Non-functional requirements makes those promises testable").
- Tables carry comparisons (the requirements checklist is a two-column table of area and question). Short tinted callouts hold "try it" tasks and "common misconception" notes.
- A fixed bar at the bottom: the module and position (`Foundations 1/13`), previous and next, a mark-as-done check, and a primary **Next** button. "Used in" on the side links the later design walkthroughs that depend on the lesson.

## How they use diagrams and code

- Code appears where the lesson builds something: install lines, a short script, and the output it printed on a stated date, followed by the prose reading that output line by line. Each code block is one step of the build, not a dump of a file.
- Interactive tools (a tokenizer, a next-token explorer) are linked or embedded, each with a precise task ("drag the temperature from 0.8 to 0.2 and the top word goes from about 55% to about 98%").
- Diagrams and illustrations are static. Module overview pages carry a hand-drawn illustration per lesson; the lesson text itself leans on tables and short worked examples rather than animated figures.

## What Prep takes

- **Numbering from the existing order.** Every Prep course is now a numbered curriculum: chapters become modules `01`, `02` ..., and lessons become `01.01`, `01.02` ... in the order the course already had. The numbers are computed by `buildCurriculum` in `src/shared/curriculum.ts`, never stored, and tested by `npm run verify:curriculum`.
- **Lesson types, inferred honestly.** A lesson is tagged **With code** when it has a "Build It" section or a code block of eight or more lines in a programming language, **Design walkthrough** when it is a "Design a ..." lesson or sits in a design-cases module, and **Case study** when its title says so. Concept lessons carry no tag, so the tags stand out. In the current seed that gives 319 lessons with code (303 of them in AI Engineering, 14 in Security, 1 in LLD), 4 design walkthroughs and 1 case study, all counted by the same function. The System Design, Architecture and Production courses are concept lessons throughout, so their maps show no tags rather than invented ones.
- **The curriculum map.** Each course page has the course, where you are with one Start or Continue button, a "Curriculum structure" index of module tiles with read counts, and a "Full curriculum" of every module with its numbered lessons, type tags, minutes and read marks, plus the module's practice problems.
- **The lesson page.** A breadcrumb to the course and module, the number and title, the type, minutes and position in the module ("Lesson 3 of 13 in module 02"), the prerequisites, a 680px reading column, then the lesson's questions, practice problems, further reading and notes at the end, and a single "Next lesson" card. The rail beside it lists the module's numbered lessons with the current one marked, which does the job of fanout.sh's expanded sidebar module. Prerequisites come from the lesson's own `**Prerequisites:**` line (421 lessons have one); for the rest, the lesson before it is shown as "Before this".
- **DSA on the same scheme.** Each of the 29 patterns is a module, in the family order from easiest to hardest, and each of the 148 problems is numbered once under the first pattern that solves it (`04.02`). A later pattern that also solves it lists it with its original number. The pattern page reads like a lesson and ends with its numbered problems and the next module.
- **Static diagrams only.** Lessons draw Mermaid `sequenceDiagram` blocks once, in full, in the theme's colours. A condition is an `alt`/`else` frame, an optional step an `opt` frame and a repeat a `loop` frame, so a branch is never drawn as one more step on the same path. Pattern walk-throughs are trace tables: the code with numbered lines, one row per step with every variable's value, changed values in bold, and the key step marked. A trace is what you write on paper when you run an algorithm by hand, and it is all on the page at once.
- **Tables and worked examples over pictures** where a flow diagram used to stand in for a list (the content side converts those).

## What Prep does not take

- **Paywalls and locks.** Every Prep lesson is open; there is no star for "Pro" lessons.
- **Video.** Prep is a reading and practice app; lessons stay text, code, tables and sequence diagrams.
- **Per-lesson illustrations and the hand-drawn hero.** They suit a marketing course catalogue. Prep keeps its portfolio-derived system of paper, ink and one red accent, and spends the space on the lesson list.
- **Animated or interactive visualisations.** Fanout embeds interactive tools; Prep deliberately has no motion at all. The owner found the flowing diagrams distracting, so state is shown in static tables.
- **A fixed bottom bar.** The app already has a frosted toolbar and a sidebar; a third fixed bar would crowd the reading column, and on the phone it would cover text. The "Next lesson" card at the end of the lesson and the module rail do the same job.
- **"Used in" links.** The content has no reverse map from a lesson to the later lessons that depend on it. Prerequisites (the forward direction) are shown instead.
- **A separate Patterns index.** The DSA curriculum map is the index of patterns, so `#/patterns` shows it.
