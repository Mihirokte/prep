# Career design system

The app has two areas, **Prep** and **Jobs**, and one design system. It takes the language of the portfolio site ([mihirokte.info](https://mihirokte.info), `portfolio/src/scene/app.css`) and turns it into an app system: warm paper and ink instead of pure black and white, one red accent, Inter variable with the system mono, hairlines drawn from ink at low alpha, a soft `--lift` shadow and frosted `--glass` only on surfaces that float, and a sparing dotted `--grid`. Nothing moves. Night is the default and day is a switch.

The source of truth is [`src/renderer/prep.css`](../src/renderer/prep.css) for tokens and base styles, and [`src/renderer/ui/`](../src/renderer/ui) for components.

## Principles

- **Calm and dense where data is dense; generous where you read.** Interface text is 14px. Lesson prose is 16px with a 1.7 line height in a 640px column.
- **The accent means one thing:** the primary action, the current place and focus. It is never decoration. Status colours always come with a word.
- **Elevation is mostly hairlines.** Cards and rows are a raised surface with a 1px line. Only floating surfaces get the effects: the toolbar is `--glass`, and dialogs, the palette and the Ask popover get `--lift`. Dialogs stay opaque because they carry reading. The verify audit allows soft shadow and blur on exactly the `.lift` and `.glass` classes.
- **Browser surfaces are themed:** selection is an accent tint, the caret is the accent, and scrollbars stay native (macOS overlay bars take no layout space and follow `color-scheme`).
- **Static is the rule.** Nothing in the app animates: no transitions, no entrances, no animated diagrams. Hover, focus, press, open and selected are instant changes of colour or opacity. A global rule in `prep.css` (`transition: none; animation: none` on every element) also stills anything a library brings, and `verify:app` checks every screen type for running animations and non-zero transitions. `prefers-reduced-motion` has nothing left to turn off.
- **Diagrams are static and in the theme.** Lessons draw only Mermaid `sequenceDiagram` blocks, in full on first paint, with ink lines on the raised surface and the dotted grid. Pattern walk-throughs are trace tables. Any other fence renders as a plain code block.

## Tokens

There are three layers. Components use only the semantic and component layers, through CSS variables or the Tailwind utilities mapped onto them in `@theme`.

### 1. Primitives (`--p-*`)

| Token | Day | Night | Use |
|---|---|---|---|
| paper | `#F4F1EC` (`--p-paper-100`) | `#111114` (`--p-night-900`) | page |
| chrome | `#ECE8E1` | `#0D0D10` | sidebar |
| raised | `#FFFDFA` | `#1A1A1F` | cards, rows, fields |
| sunken | `#F8F6F2` | `#222228` | code, table heads, wells |
| ink | `#1D1D21` | `#EDEAE4` | text |
| ink-2 | `#5C5C64` | `#A09C95` | secondary text |
| red | `#C8302F` | `#E8574E` (marks, focus); `#EC6A60` for accent text | accent |
| red fill | `#C8302F`, hover `#B42A29` | same | primary button fill |
| on red | `#FBFAF7` | same | text on the fill |
| green / amber / blue / crimson | `#24653C` / `#7A4D00` / `#2A5794` / `#A8221B` | `#71C08E` / `#E3A64F` / `#8FB0E6` / `#F2786C` | status |

### 2. Semantic

| Token | Meaning | Tailwind |
|---|---|---|
| `--bg` | page | `bg-paper` |
| `--bg-chrome` | sidebar layer | `bg-chrome` |
| `--bg-raised` | cards, rows, fields | `bg-surface` / `bg-raised` |
| `--bg-sunken` | code, table heads | `bg-sunken` |
| `--bg-hover`, `--bg-active` | ink at 6–7% and 10–11% | `bg-wash`, `bg-[var(--bg-active)]` |
| `--text`, `--text-2` | ink, secondary ink | `text-ink`, `text-ink-2` |
| `--line`, `--line-strong` | hairlines, ink at 10% and 18% | `border-hair`, `border-hair-strong` |
| `--edge` | control boundary at 3:1 | `border-edge` |
| `--accent` | links, current place, focus | `text-brand`, `border-brand` |
| `--accent-fill`, `--on-accent` | primary button | `bg-primary text-primary-foreground` |
| `--accent-tint` | selection wash | `bg-[var(--accent-tint)]` |
| `--success`, `--warning`, `--info`, `--danger` | status words | `text-success` ... |
| `--glass`, `--lift`, `--grid` | the three portfolio effects | `.glass`, `.lift`, `.dot-grid` |

Older names (`--paper`, `--surface`, `--ink`, `--fill`, `--hair`, `--wash`) are aliases of these, so earlier code restyles without edits. Prefer the semantic names in new code.

### 3. Component tokens

| Token | Value |
|---|---|
| `--btn-h`, `--btn-h-sm`, `--btn-h-xs` | 36, 32, 28px |
| `--field-h` | 36px |
| `--row-h` | 44px (list rows and table rows) |
| `--nav-h` | 32px (sidebar items; 44px on touch) |
| `--chrome-h` | 52px (toolbar, title-bar strip) |
| `--sidebar-w` | 248px |

### Type

Inter variable (OFL, self-hosted in `src/renderer/public/fonts`) with `cv11` and `ss03`, and the system mono for code. The scale has five steps, and the verify audit enforces it on every route:

| Size / line | Weight | Use |
|---|---|---|
| 32 / 38 | 600, −0.025em | page title, one per page |
| 20 / 28 | 600, −0.015em | section heading, key figures |
| 16 / 24 (prose 1.7) | 400; 600 for h3 | reading, lesson body, palette input |
| 14 / 20 | 400; 500 for controls | interface text, rows, buttons, tables |
| 12 / 16 | 500 | captions, table headers, chips, kbd, diagrams |

Numbers in tables and figures use `tabular-nums` (`.num`).

### Spacing, radii, motion

- **Spacing:** a 4px base, using Tailwind steps (4, 8, 12, 16, 20, 24, 32, 40, 48, 64). Groups are tight; sections are separated by 40px (`Section` uses `mt-10`).
- **Radii:** `--r-xs` 6 (kbd, small pills), `--r-sm` 8 (buttons, fields, segments, nav items), `--r-md` 10 (code, callouts), `--r-lg` 14 (cards, lists, tables), `--r-xl` 20 (dialogs). Chips are fully round.
- **Motion:** none. `--dur-1`, `--dur-2` and `--dur-3` remain as names for older class strings and are all `0ms`; `--ease` is unused. The sidebar, drawer, dialogs, accordions and the theme switch change state at once.

### Focus and states

- Focus is a 2px accent outline with a 2px offset (`:focus-visible`), which follows the element's radius. Fields also take an accent border.
- Every control has rest, hover (`--bg-hover`), pressed (`--bg-active`, 1px press on buttons), focus and disabled. Disabled controls keep full-opacity text on a wash; text is never faded with opacity.
- Selected: chips invert (ink fill, paper text). Segments raise the pressed one. Tabs get a 2px accent rule. The current sidebar item gets `--bg-active` and a 6px accent dot.

### Contrast

Every text pair passes WCAG AA, which `npm run verify:app` checks on every route by night and on every screen type by day. Measured pairs: ink on paper 14.9 (day) and 15.7 (night); ink-2 on paper 5.9 and 6.9; accent text on paper 4.8 and 6.1; on-accent on the fill 5.1; status words on their 12% tints 4.4–6.6. The portfolio's night red `#E8574E` falls to 4.45:1 on the sunken surface, so night accent *text* uses `#EC6A60` (5.1:1 or more on every night surface) and night inline code uses `#F0857B` on its wash. `#E8574E` stays for marks and the focus ring.

## Components (`src/renderer/ui/`)

| File | Exports |
|---|---|
| `button.tsx` | `Button` (`default`, `secondary`, `outline`, `ghost`, `destructive`, `link`; sizes `xs`, `sm`, `default`, `lg`, `icon*`) |
| `input.tsx`, `textarea.tsx` | fields |
| `tabs.tsx` | underline tabs |
| `dialog.tsx` | `Dialog`, `DialogContent` (`top`, `glass`) |
| `command.tsx` | the palette parts (cmdk) |
| `accordion.tsx`, `progress.tsx` | |
| `icons.tsx` | the authored icon set (24px grid, 1.6 stroke, `currentColor`, always `aria-hidden`) |
| `layout.tsx` | the layout primitives below |

CSS component classes in `prep.css`: `.panel`, `.panel-quiet`, `.list` + `.row`, `.label`, `.caption`, `.chip`, `.seg`, `.tool`, `.side-item`, `.kbd`, `.callout`, `.diagram`, `.md`, the curriculum classes below, and the three effects `.lift`, `.glass`, `.dot-grid`.

## The curriculum (Prep)

Prep's courses read as numbered curricula, after fanout.sh ([LEARNING-DESIGN.md](LEARNING-DESIGN.md)). Numbers come from `buildCurriculum` and `buildPatternCurriculum` in `src/shared/curriculum.ts`; the React helpers are in `src/renderer/components/curriculum.tsx`.

| Class or component | Use |
|---|---|
| `.curr-num` / `Num` | a module or lesson number (`01`, `01.02`) in the mono face, 14px, secondary ink, tabular |
| `.kind-tag` / `KindTag` | the lesson type as a 12px pill with its word: **With code** (info hue border), **Design walkthrough** (success hue border), **Case study** (warning hue border). Concept lessons carry no tag except in a lesson's own header |
| `.done-mark` / `DoneMark` | read or solved: an 18px ring, filled with ink and a tick when done; it has an accessible name |
| `.meter` / `Meter` | a 4px progress meter on `--bg-active` with the accent fill, always next to its count in words |
| `.module-tile` | one module in a "Curriculum structure" index: number, title, read count, lesson count |
| `.lesson-row` | a row in a full curriculum: a 56px number column, the title and its tag, minutes and the done mark |
| `TraceTable` (`components/blocks/`) | a DSA pattern's trace: numbered code, one row per step, changed values in ink and semibold, the key step on the accent tint |

Page shapes:

- **Home:** the page title, one Continue card (the next lesson along the learning order, with its number, module, type and minutes), Review and the next DSA problem beside it, then every course as a card with its number, size, meter and next lesson.
- **Course map:** the course and its blurb, one Start or Continue button with the lesson number, "Curriculum structure" (module tiles), "Full curriculum" (every module with its lessons and practice problems).
- **Lesson:** a breadcrumb to the course and module, `01.02 Title` as the one 32px title with the number in secondary ink, type, minutes and position, prerequisites, a 680px reading column, then Questions, Practice, Further reading and Notes, and a single Next lesson card. A 200px rail lists the module's lessons and the page's sections when the pane is 920px or wider.
- **DSA map and pattern page:** the same shapes, with patterns as modules and problems as numbered lessons.

## Layout primitives (`src/renderer/ui/layout.tsx`)

These are the building blocks for any screen, and the Jobs area is built from them. Pages render inside the content pane: a centred `@container` column (1024px for Prep) that scrolls under the frosted toolbar. Sticky things offset by `var(--chrome-h)`.

### `PageHeader`

```tsx
<PageHeader
  title="Runs"
  description="Every pipeline run, newest first."
  back={{ href: '#/jobs', label: 'Overview' }}
  actions={<Button>Run now</Button>}
/>
```

This is the page's only 32px title. Put actions on the right, and use one `default` (filled) button at most.

### `Section`

```tsx
<Section title="Sources" meta="17" actions={<Button variant="ghost" size="sm">Refresh</Button>}>…</Section>
```

### `PageToolbar` and `ToolbarGroup`

```tsx
<PageToolbar end={<span className="label num">{shown} of {total}</span>}>
  <Input className="w-64" placeholder="Search" aria-label="Search opportunities" />
  <ToolbarGroup label="Segment">
    <button className="chip" aria-pressed={seg === 'big'}>Big</button>
  </ToolbarGroup>
</PageToolbar>
```

### `DataTable`

```tsx
<DataTable
  caption="Runs"
  rows={runs}
  rowKey={(r) => String(r.id)}
  rowHref={(r) => `#/jobs/activity/${r.id}`}       // or onSelect + selectedKey for a split
  columns={[
    { key: 'started', header: 'Started', cell: (r) => fmt(r.started_at) },
    { key: 'status', header: 'Status', cell: (r) => <StatusChip tone={tone(r.status)}>{r.status}</StatusChip> },
    { key: 'items', header: 'Items', align: 'right', width: '88px', cell: (r) => r.items },
    { key: 'trigger', header: 'Trigger', hideBelow: 'sm', cell: (r) => r.trigger },
  ]}
  empty={<EmptyState title="No runs yet">Runs appear here after the first scheduled run.</EmptyState>}
/>
```

The first column is the row's name (medium weight). Right-align numbers and dates. Rows are focusable and open with Enter or Space. A row given `onSelect` reports `aria-selected`.

### `SplitView`, `DetailPanel` and `KeyValues`

```tsx
<SplitView
  list={<DataTable … onSelect={(r) => setSel(r.id)} selectedKey={sel} />}
  detail={sel ? <DetailPanel title={o.title} meta={o.company} actions={…}><KeyValues items={[['Fit', o.fit], ['Source', o.source]]} /></DetailPanel> : <EmptyState title="Pick an opportunity" />}
  listWidth={420}
/>
```

The list sits on the left and the detail on the right, sticky under the toolbar. Below 880px of pane width the two stack in reading and focus order: `listHeader` (a search field, say), then the list in a box of bounded height that scrolls itself, then the detail. Give `DataTable` a `maxHeight` for a long table above a detail section: it scrolls inside its box under a sticky header and keeps the selected row in view.

### `StatTile` and `StatGrid`

```tsx
<StatGrid>
  <StatTile label="Last run" value="2 h ago" note="ok, 468 stored" tone="success" href="#/jobs/activity" />
</StatGrid>
```

Figures are 20px. The page title stays the largest text, so no tile is a hero number.

### `StatusChip` and `Badge`

```tsx
<StatusChip tone="success">ok</StatusChip>  // tones: neutral, accent, success, warning, danger, info
<Badge>14</Badge>
```

The word carries the meaning, and the dot and tint only repeat it.

### `EmptyState`

```tsx
<EmptyState title="Job Crawler hasn't run yet" action={<Button>Run now</Button>}>
  The first run fills this page. Runs also start on their own every 4 hours.
</EmptyState>
```

The title names the state, one sentence says what fills it, and the action does it. It is drawn on the dotted grid.

### `CodeBlock`

```tsx
<CodeBlock label="detail_json" value={stage.detail_json} maxHeight={320} />
```

It pretty-prints objects and JSON strings, shows anything else as given, scrolls and has a copy button.

## Shell

- **Sidebar** (`components/nav.tsx`): an area switch (**Prep** | **Jobs**) under the title-bar strip, then the current area's groups. On the phone it is a drawer, and Jobs is hidden there (the phone serves Prep only).
- **Toolbar**: a frosted bar floating over the top of the content pane, with the sidebar toggle, back and forward, search (`⌘K`), assistant (`⌘J`) and the theme switch. Icons come from `ui/icons.tsx` and every button has an accessible name.
- **Jobs area hook-up**: `App.tsx` loads `src/renderer/routes/jobs/index.tsx` when it exists, through `import.meta.glob`, so the build works before and after it lands. The module's default export renders `#/jobs...` and gets `{ hash }`, the full location hash. An optional `nav` export (`{ label, href }[]`) fills the sidebar, where the entry whose `href` is the longest prefix of the hash is marked current. Until it exists, `#/jobs` shows a placeholder. Jobs pages render in a 1280px column.
