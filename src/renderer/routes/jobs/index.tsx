import type { ReactNode } from 'react'
import { jobsBridge, onPhone } from '../../jobs/api'
import { JOBS_SCREENS, MAC_ONLY_SCREENS, parseJobsHash, PHONE_SCREENS } from '../../jobs/route'
import { useJobsSnapshot } from '../../jobs/store'
import { EmptyState, PageHeader } from '../../ui/layout'
import { Activity } from './Activity'
import { Applications } from './Applications'
import { Discover } from './Discover'
import { Journey } from './Journey'
import { RunButtons, RunOutput } from './RunControl'
import { Storage } from './Storage'

// The Jobs area, built around one search prompt: Discover (the prompt and its
// results by version, grouped by company), Activity, Applications, Journey and
// Storage, read from the engine's database through the main process. The shell
// routes every #/jobs... hash here (the default export) and lists `nav` in its
// sidebar and the ⌘K palette. On the phone the same pages come over HTTP,
// without Journey and Storage, which are about files on the Mac.

/** The Jobs entries for the shell's sidebar. */
export const nav: { label: string; href: string }[] = (onPhone ? PHONE_SCREENS : JOBS_SCREENS).map(({ label, href }) => ({ label, href }))

export default function JobsArea({ hash }: { hash: string }) {
  const route = parseJobsHash(hash)
  const { result } = useJobsSnapshot()
  if (!jobsBridge()) {
    return (
      <>
        <PageHeader title="Jobs" />
        <EmptyState title="Jobs is not available here">Open Career on the Mac to search with your prompt and see what Job Crawler found.</EmptyState>
      </>
    )
  }
  if (!route) {
    return (
      <>
        <PageHeader title="Jobs" />
        <EmptyState title="Not found" action={<a href="#/jobs">Discover</a>}>
          There is no Jobs page at this address.
        </EmptyState>
      </>
    )
  }
  if (onPhone && MAC_ONLY_SCREENS.has(route.screen)) {
    const label = JOBS_SCREENS.find((s) => s.screen === route.screen)?.label ?? 'This page'
    return (
      <div data-area="jobs">
        <PageHeader title={label} />
        <EmptyState title={`${label} is on the Mac`} action={<a href="#/jobs">Discover</a>}>
          It shows the files Job Crawler keeps on the Mac. Open Career there to see it.
        </EmptyState>
      </div>
    )
  }
  let body: ReactNode
  if (!result) body = <p className="label mt-8">Reading the Job Crawler database…</p>
  else if (result.kind === 'missing') {
    body = (
      <>
        <PageHeader title="Jobs" actions={<RunButtons />} />
        {/* The first run's errors (no Python, say), progress and Cancel show here too. */}
        <RunOutput />
        <EmptyState title="Job Crawler hasn't run yet" className="mt-4">
          {onPhone ? 'There is no database on the Mac yet.' : <>There is no database at <span className="font-mono">{result.home}</span>.</>} Run now starts the first run, or the launchd job will within 4 hours.
        </EmptyState>
      </>
    )
  } else if (result.kind === 'error') {
    body = (
      <>
        <PageHeader title="Jobs" />
        <EmptyState title="The Job Crawler database is not readable">{result.message}</EmptyState>
      </>
    )
  } else {
    const s = result.snapshot
    body =
      route.screen === 'discover' ? (
        <Discover snapshot={s} version={route.version} id={route.id} />
      ) : route.screen === 'activity' ? (
        <Activity snapshot={s} id={route.id} />
      ) : route.screen === 'journey' ? (
        <Journey snapshot={s} id={route.id} />
      ) : route.screen === 'applications' ? (
        <Applications snapshot={s} />
      ) : (
        <Storage snapshot={s} />
      )
  }
  return <div data-area="jobs">{body}</div>
}
