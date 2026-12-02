import type { ReactNode, Ref } from 'react'
import { useModel } from '../model/context'
import { cn } from '../lib/utils'
import type { Theme } from '../useTheme'
import { isWebClient } from '../platform'
import { IconBack, IconChecklist, IconForward, IconMenu, IconMoon, IconSearch, IconSidebar, IconSpark, IconSun } from '../ui/icons'

const SITE = 'https://mihirokte.info'

// App chrome. Everything here carries data-chrome so the parity check can
// strip it: the chrome is the app's, the page content is the area's.

export type Area = 'prep' | 'jobs'

/** A sidebar entry an area supplies (the Jobs module exports a list of these). */
export interface NavEntry {
  label: string
  href: string
}

export const areaOf = (hash: string): Area => (/^#\/jobs(\/|$)/.test(hash) ? 'jobs' : 'prep')

/** Which Prep sidebar entry the current hash belongs to. */
function prepKey(hash: string, areaKeyOf: (id: string) => string | null | undefined): string {
  if (/^#\/?$/.test(hash)) return 'home'
  if (/^#\/dsa\/?$/.test(hash)) return 'dsa'
  if (/^#\/review\/?$/.test(hash)) return 'review'
  if (/^#\/patterns?(\/|$)/.test(hash)) return 'patterns'
  if (/^#\/compan(y|ies)(\/|$)/.test(hash)) return 'companies'
  const study = /^#\/study\/([^/]+)/.exec(hash)
  if (study) return study[1]
  const drill = /^#\/drill\/(.+)$/.exec(hash)
  if (drill) return areaKeyOf(drill[1]) ?? ''
  return ''
}

/** The Jobs entry for a hash: the longest href that prefixes it. */
function jobsHref(hash: string, entries: NavEntry[]): string {
  const h = hash.replace(/\/$/, '')
  let best = ''
  for (const e of entries) if ((h === e.href || h.startsWith(`${e.href}/`)) && e.href.length > best.length) best = e.href
  return best
}

// The last page seen in each area, so the area switch returns to it.
const lastSeen: Record<Area, string> = { prep: '#/', jobs: '#/jobs' }

function Item({ href, label, current }: { href: string; label: ReactNode; current: boolean }) {
  return (
    <a href={href} className="side-item" aria-current={current ? 'page' : undefined}>
      <span className="side-mark" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </a>
  )
}

function Group({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col pb-4" role="group" aria-label={label}>
      {label && <p className="caption px-5 pb-1.5 pt-1">{label}</p>}
      {children}
    </div>
  )
}

export function Sidebar({ hash, open, jobsNav, navRef }: { hash: string; open: boolean; jobsNav: NavEntry[]; navRef?: Ref<HTMLElement> }) {
  const m = useModel()
  const area = isWebClient ? 'prep' : areaOf(hash)
  lastSeen[area] = hash || '#/'
  const active = area === 'prep' ? prepKey(hash, (id) => m.areaKeyOf(id)) : jobsHref(hash, jobsNav)
  const study = m.homeAreas.filter((a) => a.kind === 'problems' || a.kind === 'study')

  return (
    <nav
      ref={navRef}
      data-chrome
      aria-label="Sidebar"
      aria-hidden={!open}
      // Closed, it is zero wide: inert keeps its links out of the tab order too.
      inert={!open}
      className={cn(
        'relative h-full shrink-0 overflow-hidden border-r border-hair bg-chrome',
        'transition-[width] duration-[var(--dur-3)] ease-[var(--ease)]',
        open ? 'w-[var(--sidebar-w)]' : 'w-0 border-r-0',
      )}
    >
      <div className="flex h-full w-[var(--sidebar-w)] flex-col">
        {/* Title-bar strip: drags the window and hosts the traffic lights (the Mac app only). */}
        <div className={cn('app-drag shrink-0', isWebClient ? 'h-4' : 'h-[var(--chrome-h)]')} />

        {isWebClient ? (
          <div className="px-5 pb-4">
            <a href="#/" className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink no-underline">
              Prep
            </a>
          </div>
        ) : (
          <div className="px-3 pb-4">
            {/* The two top-level areas. */}
            <div className="seg grid w-full grid-cols-2" role="group" aria-label="Area">
              <a href={area === 'prep' ? '#/' : lastSeen.prep} aria-current={area === 'prep' ? 'page' : undefined}>
                Prep
              </a>
              <a href={area === 'jobs' ? '#/jobs' : lastSeen.jobs} aria-current={area === 'jobs' ? 'page' : undefined}>
                Jobs
              </a>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto pb-3">
          {area === 'prep' ? (
            <>
              <Group>
                <Item href="#/" label="Overview" current={active === 'home'} />
                <Item href="#/review" label="Review" current={active === 'review'} />
              </Group>
              <Group label="Study">
                {study.map((a) => (
                  <Item key={a.key} href={a.href} label={a.label} current={active === a.key} />
                ))}
              </Group>
              <Group label="Reference">
                <Item href="#/patterns" label="Patterns" current={active === 'patterns'} />
                <Item href="#/companies" label="Companies" current={active === 'companies'} />
              </Group>
            </>
          ) : (
            <Group>
              {jobsNav.map((e) => (
                <Item key={e.href} href={e.href} label={e.label} current={active === e.href} />
              ))}
            </Group>
          )}
        </div>

        <div className="shrink-0 border-t border-hair py-2">
          <a href={SITE} className="side-item">
            <span className="side-mark" aria-hidden="true" />
            <span className="flex-1">mihirokte.info</span>
          </a>
        </div>
      </div>
    </nav>
  )
}

export function Toolbar({
  sidebarOpen,
  toggleRef,
  narrow,
  onToggleSidebar,
  onSearch,
  onAssistant,
  onTodos,
  assistantOpen,
  theme,
  onToggleTheme,
}: {
  sidebarOpen: boolean
  toggleRef?: Ref<HTMLButtonElement>
  narrow: boolean
  onToggleSidebar: () => void
  onSearch: () => void
  onAssistant: () => void
  onTodos: () => void
  assistantOpen: boolean
  theme: Theme
  onToggleTheme: () => void
}) {
  // A frosted bar floating over the top of the content pane; the page
  // scrolls under it. Navigation on the left, tools on the right.
  return (
    <header
      data-chrome
      className={cn(
        'glass app-drag absolute inset-x-0 top-0 z-20 flex h-[var(--chrome-h)] items-center gap-1 border-b border-hair pr-3',
        'transition-[padding] duration-[var(--dur-3)] ease-[var(--ease)]',
        narrow ? 'pl-2' : sidebarOpen || isWebClient ? 'pl-3' : 'pl-[84px]', // room for the window buttons
      )}
    >
      <div className="no-drag flex items-center gap-0.5">
        <button ref={toggleRef} type="button" className="tool aria-pressed:bg-transparent aria-pressed:text-ink-2 aria-pressed:hover:bg-wash aria-pressed:hover:text-ink" onClick={onToggleSidebar} aria-label="Toggle sidebar" aria-pressed={sidebarOpen} title="Toggle sidebar (⌘⌥S)">
          {narrow ? <IconMenu /> : <IconSidebar />}
        </button>
        <button type="button" className="tool" onClick={() => history.back()} aria-label="Back" title="Back (⌘[)">
          <IconBack />
        </button>
        {!narrow && (
          <button type="button" className="tool" onClick={() => history.forward()} aria-label="Forward" title="Forward (⌘])">
            <IconForward />
          </button>
        )}
      </div>
      <span className="flex-1" />
      <div className="no-drag flex items-center gap-1">
        <button
          type="button"
          className={cn('tool', !narrow && '!justify-start border border-hair bg-surface !pr-1.5 hover:border-hair-strong md:w-60')}
          onClick={onSearch}
          aria-label="Search"
          title="Search (⌘K)"
        >
          <IconSearch />
          {!narrow && (
            <>
              <span className="flex-1 text-left">Search</span>
              <span className="kbd" aria-hidden="true">
                ⌘K
              </span>
            </>
          )}
        </button>
        {isWebClient ? (
          <button type="button" className="tool" onClick={onTodos} aria-label="To-do list" aria-controls="todos" title="To-do list">
            <IconChecklist />
          </button>
        ) : (
          <button type="button" className="tool" onClick={onAssistant} aria-label="Assistant" aria-expanded={assistantOpen} aria-controls="assistant" title="Assistant (⌘J)">
            <IconSpark />
            {!narrow && <span>Assistant</span>}
          </button>
        )}
        <button
          type="button"
          className="tool"
          onClick={onToggleTheme}
          aria-label={theme === 'night' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'night' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'night' ? <IconSun /> : <IconMoon />}
        </button>
      </div>
    </header>
  )
}

export function NotFound() {
  return (
    <div className="mx-auto max-w-3xl pt-8">
      <h1>Not found</h1>
      <p className="label mt-2">This page does not exist, or it moved.</p>
      <a href="#/" className="mt-6 inline-block">
        Go to the overview
      </a>
    </div>
  )
}

/** The parent of a detail page, on the line above the title. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="label -ml-1 mb-3 flex h-6 w-fit items-center gap-0.5 no-underline hover:text-ink">
      <IconBack className="size-4 shrink-0" />
      <span className="min-w-0 truncate">{children}</span>
    </a>
  )
}
