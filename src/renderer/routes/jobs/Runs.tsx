import type { ReactNode } from 'react'
import { isProblemSourceRun, localText, runCounts, spanText, type JobsSnapshot, type Run, type RunDetail, type SourceRun } from '../../../shared/jobs'
import { jobsBridge } from '../../jobs/api'
import { hrefs } from '../../jobs/route'
import { useJobsDetail } from '../../jobs/store'
import { DataTable, EmptyState, KeyValues, PageHeader, Section, type Column } from '../../ui/layout'
import { JsonBlock, Status } from './common'
import { RunButtons, RunOutput } from './RunControl'

const RUN_COLUMNS: Column<Run>[] = [
  { key: 'started', header: 'Started', cell: (r) => localText(r.startedAt), width: '190px' },
  { key: 'trigger', header: 'Trigger', cell: (r) => r.trigger, width: '96px' },
  { key: 'status', header: 'Status', cell: (r) => <Status status={r.status} />, width: '110px' },
  { key: 'duration', header: 'Duration', cell: (r) => spanText(r.startedAt, r.finishedAt), align: 'right', width: '96px' },
  {
    key: 'counts',
    header: 'Counts',
    cell: (r) => (
      <span className="label line-clamp-2">
        {runCounts(r.summaryJson)
          .map(([k, v]) => `${k} ${v}`)
          .join(' · ')}
      </span>
    ),
    hideBelow: 'md',
  },
]

const SOURCE_COLUMNS: Column<SourceRun>[] = [
  {
    key: 'source',
    header: 'Source',
    cell: (r) => (
      <>
        <span className={isProblemSourceRun(r) ? 'text-danger' : undefined}>{r.source}</span>
        {r.errorText && <span className="label mt-0.5 block font-normal break-words select-text">{r.errorText}</span>}
      </>
    ),
  },
  { key: 'group', header: 'Group', cell: (r) => r.group, width: '90px', hideBelow: 'sm' },
  { key: 'status', header: 'Status', cell: (r) => <Status status={r.status} />, width: '110px' },
  { key: 'fetched', header: 'Fetched', cell: (r) => r.fetched, align: 'right', width: '80px' },
  { key: 'errors', header: 'Errors', cell: (r) => (r.errors ? <span className="text-danger">{r.errors}</span> : 0), align: 'right', width: '72px' },
  { key: 'duration', header: 'Duration', cell: (r) => spanText(r.startedAt, r.finishedAt), align: 'right', width: '96px', hideBelow: 'sm' },
]

/** The run list keeps to this height and scrolls inside, so the selected run's sources start on screen. */
const RUN_LIST_HEIGHT = 'min(360px, 40vh)'

const fetchRun = async (id: string): Promise<RunDetail | null> => (await jobsBridge()?.runDetail(id)) ?? null

export function Runs({ snapshot, id }: { snapshot: JobsSnapshot; id: string | null }) {
  // A run link may name a run older than the snapshot's newest 200: read that
  // one by id rather than showing another run in its place.
  const inSnapshot = id === null ? (snapshot.runs[0] ?? null) : (snapshot.runs.find((r) => r.id === id) ?? null)
  const lookup = useJobsDetail(id !== null && !inSnapshot ? id : null, fetchRun)
  let detail: ReactNode = null
  if (inSnapshot) detail = <RunSources run={inSnapshot} sources={snapshot.sourceRuns.filter((s) => s.runId === inSnapshot.id)} />
  else if (id !== null) {
    detail = lookup.error ? (
      <EmptyState title="Could not read this run" className="mt-10">
        {lookup.error}
      </EmptyState>
    ) : lookup.loading ? (
      <p className="label mt-10">Loading…</p>
    ) : lookup.data ? (
      <RunSources run={lookup.data.run} sources={lookup.data.sources} />
    ) : (
      <EmptyState title="Run unavailable" className="mt-10" action={<a href="#/jobs/runs">Latest run</a>}>
        <span className="font-mono">{id}</span> is not in the database.
      </EmptyState>
    )
  }
  return (
    <>
      <PageHeader title="Runs" description="Every pipeline run, newest first. Pick one to see each source it ran." actions={<RunButtons />} />
      <RunOutput />
      <DataTable
        className="mt-4"
        caption="Pipeline runs"
        columns={RUN_COLUMNS}
        rows={snapshot.runs}
        rowKey={(r) => r.id}
        onSelect={(r) => {
          window.location.hash = hrefs.run(r.id).slice(1)
        }}
        selectedKey={inSnapshot?.id ?? null}
        maxHeight={RUN_LIST_HEIGHT}
        empty={<EmptyState title="No runs yet">Run now starts the first one.</EmptyState>}
      />
      {detail}
    </>
  )
}

function RunSources({ run, sources }: { run: Run; sources: SourceRun[] }) {
  return (
    <Section title="Sources in this run" meta={run.id} className="mt-8">
      <KeyValues
        className="mb-4"
        items={[
          ['Status', <Status status={run.status} />],
          ['Started', localText(run.startedAt)],
          ['Finished', localText(run.finishedAt)],
          ['Trigger', run.trigger],
        ]}
      />
      <DataTable caption={`Sources in ${run.id}`} columns={SOURCE_COLUMNS} rows={sources} rowKey={(r) => r.source} empty={<EmptyState title="No sources recorded for this run" />} />
      <div className="mt-4">
        <JsonBlock json={run.summaryJson} label="summary_json" />
      </div>
    </Section>
  )
}
