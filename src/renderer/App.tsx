import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react'
import { Sidebar, Toolbar, NotFound, areaOf, type NavEntry } from './components/nav'
import { useHashRoute } from './useHashRoute'
import Assistant from './components/Assistant'
import CommandPalette from './components/CommandPalette'
import SelectionAsk from './components/SelectionAsk'
import Home from './routes/Home'
import { CoursePage } from './routes/Study'
import { LessonPage } from './routes/Lesson'
import { DsaList } from './routes/Dsa'
import { DrillPage } from './routes/Drill'
import { CompanyIndex, CompanyPage } from './routes/Company'
import { PatternIndex, PatternPage } from './routes/Patterns'
import { useTheme } from './useTheme'
import { ReviewPage } from './routes/Review'
import { cn } from './lib/utils'
import Todos from './components/Todos'
import { isWebClient } from './platform'
import { NARROW, useMedia } from './useMedia'
import { useProgressSync } from './useSync'
import { EmptyState } from './ui/layout'

/** The Jobs area, when its module exists (worker B's src/renderer/routes/jobs/index.tsx).
 *  The default export renders every #/jobs route from the full hash; `nav` fills
 *  the sidebar. Until it lands, #/jobs shows a placeholder. */
interface JobsModule {
  default: ComponentType<{ hash: string }>
  nav?: NavEntry[]
}
const jobsModule: JobsModule | null = Object.values(import.meta.glob<JobsModule>('./routes/jobs/index.tsx', { eager: true }))[0] ?? null
const JOBS_NAV: NavEntry[] = jobsModule?.nav ?? [{ label: 'Overview', href: '#/jobs' }]

function JobsPlaceholder() {
  return (
    <div className="pt-8">
      <h1>Jobs</h1>
      <EmptyState title={isWebClient ? 'Jobs is on the Mac only' : 'The Jobs area is on its way'} className="mt-8">
        {isWebClient
          ? 'Open the Mac app to see runs, opportunities and applications.'
          : 'Runs, opportunities and applications from Job Crawler will show here.'}
      </EmptyState>
    </div>
  )
}

type Layout = 'column' | 'data' | 'wide'

// The phone gets Jobs too, over HTTP (src/renderer/webApi.ts); the module lists the pages it has.
const JobsArea = jobsModule ? jobsModule.default : null

const ROUTES: { re: RegExp; render: (m: RegExpExecArray) => React.ReactNode; layout?: Layout }[] = [
  { re: /^#\/jobs(\/.*)?$/, render: (m) => (JobsArea ? <JobsArea hash={m[0]} /> : <JobsPlaceholder />), layout: 'data' },
  { re: /^#\/study\/([^/]+)\/([^/]+)$/, render: (m) => <LessonPage courseKey={m[1]} lessonId={m[2]} /> },
  { re: /^#\/study\/([^/]+)$/, render: (m) => <CoursePage courseKey={m[1]} /> },
  { re: /^#\/dsa\/?$/, render: () => <DsaList /> },
  { re: /^#\/review\/?$/, render: () => <ReviewPage /> },
  { re: /^#\/patterns\/?$/, render: () => <PatternIndex /> },
  { re: /^#\/pattern\/([^/]+)$/, render: (m) => <PatternPage patternKey={m[1]} /> },
  { re: /^#\/companies\/?$/, render: () => <CompanyIndex /> },
  { re: /^#\/company\/([^/]+)$/, render: (m) => <CompanyPage companyKey={m[1]} /> },
  { re: /^#\/drill\/(.+)$/, render: (m) => <DrillPage id={m[1]} />, layout: 'wide' },
  { re: /^#\/?$/, render: () => <Home /> },
]

/** Text fields and the code editor keep their own ⌘[ / ⌘] (indentation). */
const isEditable = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || el.closest('input, textarea, select, .cm-editor') !== null)

const SIDEBAR_KEY = 'prep.sidebar'

export default function App() {
  const hash = useHashRoute()
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [todosOpen, setTodosOpen] = useState(false)
  const narrow = useMedia(NARROW)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(() => localStorage.getItem(SIDEBAR_KEY) !== 'closed')
  useProgressSync()
  const contentRef = useRef<HTMLDivElement>(null)
  const [theme, toggleTheme] = useTheme()

  useEffect(() => {
    localStorage.setItem(SIDEBAR_KEY, sidebarOpen ? 'open' : 'closed')
  }, [sidebarOpen])

  // Closing the desktop sidebar makes it inert; if focus was in it, hand focus
  // to the toggle rather than letting it drop to the page body.
  const sidebarRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (!narrow && !sidebarOpen && sidebarRef.current?.contains(document.activeElement)) toggleRef.current?.focus()
  }, [narrow, sidebarOpen])

  // A new page starts at the top; the content pane is the scroller, not the window.
  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 })
    setDrawerOpen(false)
  }, [hash])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return
      const key = e.key.toLowerCase()
      if (e.altKey) {
        if (key === 's' || e.code === 'KeyS') {
          e.preventDefault()
          setSidebarOpen((v) => !v)
        }
        return
      }
      if (key === 'j') {
        e.preventDefault()
        setAssistantOpen((v) => !v)
      } else if (key === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      } else if ((key === '[' || key === ']') && !isEditable(e.target)) {
        e.preventDefault()
        if (key === '[') history.back()
        else history.forward()
      }
    }
    window.addEventListener('keydown', onKey)
    const off = window.prep.onMenu((ev) => {
      if (ev === 'assistant') setAssistantOpen((v) => !v)
      if (ev === 'palette') setPaletteOpen((v) => !v)
      if (ev === 'sidebar') setSidebarOpen((v) => !v)
      if (ev === 'home') window.location.hash = '/'
    })
    return () => {
      window.removeEventListener('keydown', onKey)
      off()
    }
  }, [])

  let view: React.ReactNode = <NotFound />
  let layout: Layout = 'column'
  for (const r of ROUTES) {
    const m = r.re.exec(hash)
    if (m) {
      view = r.render(m)
      layout = r.layout ?? 'column'
      break
    }
  }
  const wide = layout === 'wide'

  return (
    <div className="flex h-full min-h-0">
      {narrow ? (
        <>
          {drawerOpen && <div className="fixed inset-0 z-30 bg-[var(--scrim)]" onClick={() => setDrawerOpen(false)} aria-hidden="true" />}
          <div
            className={cn('fixed inset-y-0 left-0 z-40', drawerOpen ? 'translate-x-0' : '-translate-x-full')}
            {...(drawerOpen ? {} : { inert: true })}
          >
            <Sidebar hash={hash} open jobsNav={JOBS_NAV} />
          </div>
        </>
      ) : (
        <Sidebar hash={hash} open={sidebarOpen} jobsNav={JOBS_NAV} navRef={sidebarRef} />
      )}

      {/* The main column: the frosted toolbar floats over the top of the pane. */}
      <div className="relative flex min-w-0 flex-1 flex-col" data-area={areaOf(hash)}>
        <Toolbar
          sidebarOpen={narrow ? drawerOpen : sidebarOpen}
          toggleRef={toggleRef}
          narrow={narrow}
          onToggleSidebar={() => (narrow ? setDrawerOpen((v) => !v) : setSidebarOpen((v) => !v))}
          onSearch={() => setPaletteOpen(true)}
          onAssistant={() => setAssistantOpen((v) => !v)}
          onTodos={() => setTodosOpen(true)}
          assistantOpen={assistantOpen}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        {/* relative: absolutely positioned descendants (screen-reader labels) are
            contained and clipped here; otherwise they extend the window's own
            scroll range and scrollIntoView shifts the whole shell. */}
        <div ref={contentRef} data-scroll className={cn('relative min-h-0 flex-1 pt-[var(--chrome-h)]', wide ? 'overflow-hidden' : 'overflow-y-auto')}>
          {/* Balance: the column is centered in the pane, so the weight sits on
              the pane's axis rather than piling up against the sidebar. Data
              screens get a wider column than reading screens. */}
          {wide ? (
            <div className="h-full">{view}</div>
          ) : (
            <div className={cn('@container mx-auto w-full px-4 pb-24 sm:px-8 md:px-12', layout === 'data' ? 'max-w-[1280px]' : 'max-w-[1024px]')}>{view}</div>
          )}
        </div>
      </div>

      {isWebClient ? <Todos open={todosOpen} onClose={() => setTodosOpen(false)} /> : <Assistant open={assistantOpen} onClose={() => setAssistantOpen(false)} />}
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} jobs={JOBS_NAV} />
      {!isWebClient && <SelectionAsk root={contentRef} hash={hash} />}
    </div>
  )
}
