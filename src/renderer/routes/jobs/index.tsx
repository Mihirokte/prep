import type { ReactNode } from 'react'
import { jobsBridge } from '../../jobs/api'
import { JOBS_SCREENS, parseJobsHash } from '../../jobs/route'
import { useJobsSnapshot } from '../../jobs/store'
import { EmptyState, PageHeader } from '../../ui/layout'
import { Applications } from './Applications'
import { Journey } from './Journey'
import { Opportunities } from './Opportunities'
import { Overview } from './Overview'
import { Problems } from './Problems'
import { RunButtons, RunOutput } from './RunControl'
import { Runs } from './Runs'
import { Storage } from './Storage'

// The Jobs area: everything the SwiftUI Job Crawler app showed, read from the
// engine's database through the main process. The shell routes every
// #/jobs... hash here (the default export) and lists `nav` in its sidebar.

/** The Jobs entries for the shell's sidebar. */
export const nav: { label: string; href: string }[] = JOBS_SCREENS.map(({ label, href }) => ({ label, href }))

export default function JobsArea({ hash }: { hash: string }) {
  const route = parseJobsHash(hash)
  const { result } = useJobsSnapshot()
  if (!jobsBridge()) {
    return (
      <>
        <PageHeader title="Jobs" />
        <EmptyState title="Jobs is on the Mac only">Open Prep on the Mac to see Job Crawler's runs and opportunities.</EmptyState>
      </>
    )
  }
  if (!route) {
    return (
      <>
        <PageHeader title="Jobs" />
        <EmptyState title="Not found" action={<a href="#/jobs">Jobs overview</a>}>
          There is no Jobs page at this address.
        </EmptyState>
      </>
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
          There is no database at <span className="font-mono">{result.home}</span>. Run now starts the first run, or the launchd job will within 4 hours.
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
      route.screen === 'overview' ? (
        <Overview snapshot={s} />
      ) : route.screen === 'runs' ? (
        <Runs snapshot={s} id={route.id} />
      ) : route.screen === 'problems' ? (
        <Problems snapshot={s} />
      ) : route.screen === 'journey' ? (
        <Journey snapshot={s} id={route.id} />
      ) : route.screen === 'opportunities' ? (
        <Opportunities snapshot={s} segment={route.segment} id={route.id} />
      ) : route.screen === 'applications' ? (
        <Applications snapshot={s} />
      ) : (
        <Storage snapshot={s} />
      )
  }
  return <div data-area="jobs">{body}</div>
}
