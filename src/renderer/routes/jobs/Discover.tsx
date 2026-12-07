import { type MouseEvent as ReactMouseEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Dialog } from 'radix-ui'
import {
  activePrompt,
  answerFor,
  filterRoles,
  groupByCompany,
  MIN_SCORES,
  promptRoles,
  promptTitle,
  SEGMENTS,
  shortDate,
  type CompanyGroup,
  type JobsSnapshot,
  type Opportunity,
  type PromptMatch,
  type PromptVersion,
  type RankedRole,
  type RoleFilter,
  type SegmentFilter,
} from '../../../shared/jobs'
import { hrefs } from '../../jobs/route'
import { setPromptDraft } from '../../jobs/store'
import { cn } from '../../lib/utils'
import { Button } from '../../ui/button'
import { EmptyState, PageHeader, PageToolbar, SplitView, StatusChip, ToolbarGroup } from '../../ui/layout'
import { IconBack, IconForward } from '../../ui/icons'
import { Answer } from './Answer'
import { CompanyHead, Score, usePhoneLayout } from './common'
import { PROMPT_FIELD_ID, PromptEditor } from './PromptEditor'
import { RoleDetail } from './RoleDetail'
import { RunOutput } from './RunControl'

// Discover: the prompt, then the results of one prompt version (the active
// one unless the address names another): its answer quoted first, then its
// matches grouped by company, best score first, with one role open.

/** The filters stay as they were when you come back to Discover. */
let lastFilter: RoleFilter = { segment: 'all', minScore: 0 }

export function Discover({ snapshot, version, id }: { snapshot: JobsSnapshot; version: number | null; id: string | null }) {
  const active = activePrompt(snapshot.prompts)
  const shown = version === null ? active : (snapshot.prompts.find((p) => p.version === version) ?? null)
  return (
    <>
      <PageHeader title="Discover" description="One prompt drives every run. Each saved version keeps its own matches and answer, grouped by company." />
      <PromptEditor prompts={snapshot.prompts} promptsReady={snapshot.promptsReady} />
      <RunOutput />
      {snapshot.prompts.length > 0 && (
        <section aria-labelledby="results-title" className="mt-10">
          <VersionTabs prompts={snapshot.prompts} selected={shown?.version ?? null} />
          {shown ? (
            <Results key={shown.id} snapshot={snapshot} prompt={shown} id={id} />
          ) : (
            <EmptyState title={`There is no Prompt ${version}`} className="mt-6" action={<a href="#/jobs">Active prompt</a>}>
              The database has {snapshot.prompts.length} {snapshot.prompts.length === 1 ? 'version' : 'versions'}.
            </EmptyState>
          )}
        </section>
      )}
    </>
  )
}

/** Every saved version, newest first, with its date and match count. On the
 *  phone they stay on one line and the strip scrolls sideways by itself,
 *  with the selected version brought into view. */
function VersionTabs({ prompts, selected }: { prompts: PromptVersion[]; selected: number | null }) {
  const phone = usePhoneLayout()
  const strip = useRef<HTMLUListElement>(null)
  useLayoutEffect(() => {
    const ul = strip.current
    const tab = ul?.querySelector<HTMLElement>('a[aria-current="page"]')
    if (!ul || !tab || ul.scrollWidth <= ul.clientWidth) return
    const left = tab.offsetLeft - ul.offsetLeft
    if (left < ul.scrollLeft || left + tab.offsetWidth > ul.scrollLeft + ul.clientWidth) ul.scrollLeft = Math.max(0, left - 16)
  }, [selected, phone, prompts.length])
  return (
    <nav aria-label="Prompt versions" className="border-b border-hair">
      <ul
        ref={strip}
        data-slot="version-strip"
        className={cn('-mb-px flex gap-x-1', phone ? 'flex-nowrap overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden' : 'flex-wrap')}
      >
        {prompts.map((p) => {
          const current = p.version === selected
          return (
            <li key={p.id} className="shrink-0">
              <a
                href={p.active ? '#/jobs' : hrefs.prompt(p.version)}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'block border-b-2 px-3 pt-1.5 pb-2 no-underline hover:bg-wash',
                  phone && 'min-h-11 whitespace-nowrap',
                  current ? 'border-[var(--accent)]' : 'border-transparent',
                )}
              >
                <span className="flex items-center gap-2 text-[14px] leading-5 font-medium text-ink">
                  {promptTitle(p.version)}
                  {p.active && <span className="caption">active</span>}
                </span>
                <span className="caption num block">
                  {shortDate(p.createdAt)} · {p.matches} {p.matches === 1 ? 'match' : 'matches'}
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function Results({ snapshot, prompt, id }: { snapshot: JobsSnapshot; prompt: PromptVersion; id: string | null }) {
  const [filter, setFilterState] = useState<RoleFilter>(lastFilter)
  const setFilter = (f: RoleFilter) => {
    lastFilter = f
    setFilterState(f)
  }
  const roles = promptRoles(snapshot, prompt.id)
  const scored = filterRoles(roles, { segment: 'all', minScore: filter.minScore })
  const shownRoles = filterRoles(roles, filter)
  const groups = groupByCompany(shownRoles, (r) => r.opp, (r) => r.match.score)
  const known = new Set(snapshot.opportunities.map((o) => o.id))
  // The open role: the one the address names (an answer may cite one the filters hide), else the best shown.
  let selected: { opp: Opportunity; match: PromptMatch | null } | null = groups[0]?.items[0] ?? null
  if (id !== null) {
    const opp = snapshot.opportunities.find((o) => o.id === id)
    selected = roles.find((r) => r.opp.id === id) ?? (opp ? { opp, match: null } : null)
  }
  const segmentCount = (s: SegmentFilter) => (s === 'all' ? scored.length : scored.filter((r) => r.opp.segment === s).length)
  const phone = usePhoneLayout()
  const listHref = prompt.active ? '#/jobs' : hrefs.prompt(prompt.version)
  useListPlace(phone && id !== null)

  return (
    // On the phone a role opens over the list; keep the list's place for when it closes.
    <div onClickCapture={phone ? rememberListPlace : undefined}>
      {phone && id !== null && <RoleSheet role={selected} version={prompt.version} listHref={listHref} />}
      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="results-title" className="flex items-center gap-3">
          {promptTitle(prompt.version)}
          {prompt.active && (
            <StatusChip tone="accent" dot={false}>
              active
            </StatusChip>
          )}
        </h2>
        <span className="label num">
          saved {shortDate(prompt.createdAt)} · {prompt.lastRunAt ? `last run ${shortDate(prompt.lastRunAt)}` : 'not run yet'} · {prompt.matches}{' '}
          {prompt.matches === 1 ? 'match' : 'matches'}
        </span>
      </div>
      <PromptText prompt={prompt} />
      <div className="mt-4">
        <Answer answer={answerFor(snapshot, prompt.id)} version={prompt.version} known={known} />
      </div>
      {roles.length === 0 ? (
        <EmptyState title={`No matches for ${promptTitle(prompt.version)} yet`} className="mt-6">
          {prompt.active
            ? 'Run now scores what is already stored against this prompt and fetches new postings.'
            : 'Runs only score the active prompt. Edit from this version and save to bring it back.'}
        </EmptyState>
      ) : (
        <>
          <PageToolbar label="Filter matches" className="mt-4" end={<span className="label num">{countText(groups.length, shownRoles.length)}</span>}>
            <ToolbarGroup label="Segment">
              {(['all', ...SEGMENTS.map((s) => s.key)] as SegmentFilter[]).map((s) => (
                <button key={s} type="button" className="chip" data-segment={s} aria-pressed={filter.segment === s} onClick={() => setFilter({ ...filter, segment: s })}>
                  {s === 'all' ? 'All' : SEGMENTS.find((x) => x.key === s)?.title}
                  <span className="num">{segmentCount(s)}</span>
                </button>
              ))}
            </ToolbarGroup>
            <ToolbarGroup label="Minimum score">
              <div className="seg">
                {MIN_SCORES.map((m) => (
                  <button key={m} type="button" data-min={m} aria-pressed={filter.minScore === m} onClick={() => setFilter({ ...filter, minScore: m })}>
                    {m === 0 ? 'Any' : <span className="num">{m.toFixed(2)}+</span>}
                  </button>
                ))}
              </div>
            </ToolbarGroup>
          </PageToolbar>
          {groups.length === 0 ? (
            <EmptyState
              title="No matches with these filters"
              action={
                <Button variant="secondary" onClick={() => setFilter({ segment: 'all', minScore: 0 })}>
                  Clear filters
                </Button>
              }
            >
              {roles.length} {roles.length === 1 ? 'role matches' : 'roles match'} {promptTitle(prompt.version)} in all.
            </EmptyState>
          ) : phone ? (
            <CompanyRows groups={groups} version={prompt.version} promptId={prompt.id} openId={id} />
          ) : (
            <SplitView
              listWidth={440}
              list={<CompanyList groups={groups} version={prompt.version} selectedId={selected?.opp.id ?? null} />}
              detail={
                selected ? (
                  <RoleDetail key={selected.opp.id} opp={selected.opp} match={selected.match} version={prompt.version} />
                ) : (
                  <EmptyState title="Role unavailable">That role is not listed any more.</EmptyState>
                )
              }
            />
          )}
        </>
      )}
    </div>
  )
}

const countText = (companies: number, roles: number) => `${companies} ${companies === 1 ? 'company' : 'companies'} · ${roles} ${roles === 1 ? 'role' : 'roles'}`

/** The version's full text, folded by default, with a way back into the editor for older versions. */
function PromptText({ prompt }: { prompt: PromptVersion }) {
  const edit = () => {
    setPromptDraft(prompt.text)
    const field = document.getElementById(PROMPT_FIELD_ID)
    field?.scrollIntoView({ block: 'center' })
    field?.focus()
  }
  return (
    <details className="group mt-3 rounded-[var(--r-md)] border border-hair bg-surface">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-2.5 hover:bg-wash [&::-webkit-details-marker]:hidden">
        <span className="shrink-0 font-medium text-ink">Prompt text</span>
        <span className="label min-w-0 flex-1 truncate group-open:invisible">{prompt.text}</span>
        <span className="label shrink-0">
          <span className="group-open:hidden">Show</span>
          <span className="hidden group-open:inline">Hide</span>
        </span>
      </summary>
      <div className="border-t border-hair px-4 py-3">
        <p className="max-w-[72ch] whitespace-pre-wrap text-ink select-text">{prompt.text}</p>
        {!prompt.active && (
          <Button variant="secondary" size="sm" className="mt-3" onClick={edit}>
            Edit from this version
          </Button>
        )}
      </div>
    </details>
  )
}

/** The matches, one block per company: its facts, role count and best score, then its roles by score. */
function CompanyList({ groups, version, selectedId }: { groups: ReturnType<typeof groupByCompany<RankedRole>>; version: number; selectedId: string | null }) {
  return (
    <div className="space-y-3">
      {groups.map((g) => (
        <section key={g.key} aria-label={g.name} className="overflow-hidden rounded-[var(--r-lg)] border border-hair bg-surface">
          <CompanyHead
            name={g.name}
            facts={g.facts}
            end={
              <>
                <span className="label num">
                  {g.items.length} {g.items.length === 1 ? 'role' : 'roles'}
                </span>
                <Score score={g.best} kind="match" />
              </>
            }
          />
          <ul className="divide-y divide-hair">
            {g.items.map((r) => {
              const current = r.opp.id === selectedId
              return (
                <li key={r.opp.id}>
                  <a
                    href={hrefs.role(version, r.opp.id)}
                    aria-current={current ? 'page' : undefined}
                    className={cn('block px-4 py-2.5 no-underline hover:bg-wash', current && 'bg-[var(--bg-active)] hover:bg-[var(--bg-active)]')}
                  >
                    <span className="flex items-baseline gap-3">
                      <span className="min-w-0 flex-1 font-medium text-ink">{r.opp.title}</span>
                      <Score score={r.match.score} kind="match" />
                    </span>
                    <span className="label mt-0.5 line-clamp-2 block">{r.match.reason}</span>
                  </a>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}

// ---- the phone layout ----

/** Which companies are expanded, per prompt, so they stay open across the role sheet and back. */
const openCompanies = new Map<number, Set<string>>()

/** The list's scroll position when a role link was followed from it, for when the sheet closes. */
let listPlace: number | null = null

const ROLE_HREF = /^#\/jobs\/prompt\/\d+\/./

function rememberListPlace(e: ReactMouseEvent) {
  const a = e.target instanceof Element ? e.target.closest('a[href]') : null
  if (a && ROLE_HREF.test(a.getAttribute('href') ?? '')) listPlace = document.querySelector('[data-scroll]')?.scrollTop ?? 0
}

/** Close the role sheet: step back when the list opened it, else replace the address with the list's. */
function closeRole(listHref: string) {
  if (listPlace !== null) history.back()
  else location.replace(listHref)
}

/** Put the list back where it was once the sheet has closed. The shell scrolls
 *  to the top on every address change, after this component's effects, so wait a tick. */
function useListPlace(open: boolean) {
  useEffect(() => {
    if (open || listPlace === null) return
    const top = listPlace
    listPlace = null
    const t = window.setTimeout(() => document.querySelector('[data-scroll]')?.scrollTo({ top }), 0)
    return () => window.clearTimeout(t)
  }, [open])
}

/** The matches on the phone: one row per company (name, facts, best score,
 *  role count) that expands to its roles. A role opens in a full-screen sheet. */
function CompanyRows({ groups, version, promptId, openId }: { groups: CompanyGroup<RankedRole>[]; version: number; promptId: number; openId: string | null }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => {
    const set = new Set(openCompanies.get(promptId) ?? [])
    // A role named in the address opens its company.
    const holder = openId === null ? null : groups.find((g) => g.items.some((r) => r.opp.id === openId))
    if (holder) set.add(holder.key)
    return set
  })
  const toggle = (key: string) => {
    const next = new Set(open)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    openCompanies.set(promptId, next)
    setOpen(next)
  }
  return (
    <ul data-slot="company-rows" className="divide-y divide-hair overflow-hidden rounded-[var(--r-lg)] border border-hair bg-surface">
      {groups.map((g) => {
        const expanded = open.has(g.key)
        const panel = `company-${promptId}-${g.key}`.replace(/[^A-Za-z0-9_-]/g, '-')
        return (
          <li key={g.key} data-company={g.name}>
            <h3>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={panel}
                onClick={() => toggle(g.key)}
                className={cn('flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left hover:bg-wash', expanded && 'bg-sunken hover:bg-sunken')}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] leading-6 font-semibold text-ink">{g.name}</span>
                  {g.facts.length > 0 && <span className="caption block truncate">{g.facts.join(' · ')}</span>}
                </span>
                <span className="flex shrink-0 flex-col items-end">
                  <Score score={g.best} kind="match" />
                  <span className="caption num">
                    {g.items.length} {g.items.length === 1 ? 'role' : 'roles'}
                  </span>
                </span>
                <IconForward className={cn('size-4 shrink-0 text-ink-2', expanded && 'rotate-90')} />
              </button>
            </h3>
            {expanded && (
              <ul id={panel} className="divide-y divide-hair border-t border-hair">
                {g.items.map((r) => (
                  <li key={r.opp.id}>
                    <a href={hrefs.role(version, r.opp.id)} data-role={r.opp.id} className="block min-h-11 py-3 pr-4 pl-6 no-underline hover:bg-wash">
                      <span className="flex items-baseline gap-3">
                        <span className="min-w-0 flex-1 font-medium text-ink">{r.opp.title}</span>
                        <Score score={r.match.score} kind="match" />
                      </span>
                      <span className="label mt-0.5 line-clamp-2 block">{r.match.reason}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** One role over the whole screen on the phone. The address names it, so the
 *  browser's Back closes it too; Close returns to the list where it was. */
function RoleSheet({ role, version, listHref }: { role: { opp: Opportunity; match: PromptMatch | null } | null; version: number; listHref: string }) {
  return (
    <Dialog.Root open onOpenChange={(o) => !o && closeRole(listHref)}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          data-slot="role-sheet"
          className="fixed inset-0 z-50 flex flex-col bg-[var(--bg)] pt-[env(safe-area-inset-top)] outline-none"
        >
          <header className="flex h-[var(--chrome-h)] shrink-0 items-center gap-2 border-b border-hair bg-chrome px-2">
            <Dialog.Close asChild>
              <button type="button" className="tool !h-11 !px-2">
                <IconBack />
                <span>{promptTitle(version)}</span>
              </button>
            </Dialog.Close>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-5 pb-[max(32px,env(safe-area-inset-bottom))]">
            {role ? (
              <RoleDetail key={role.opp.id} opp={role.opp} match={role.match} version={version} sheet />
            ) : (
              <>
                <Dialog.Title className="sr-only">Role unavailable</Dialog.Title>
                <EmptyState title="Role unavailable">That role is not listed any more.</EmptyState>
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
