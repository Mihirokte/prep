import { isProblemSourceRun, localText, runCounts, spanText, type JobsSnapshot, type Run, type SourceRun } from '../../../shared/jobs'
import { hrefs } from '../../jobs/route'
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

export function Runs({ snapshot, id }: { snapshot: JobsSnapshot; id: string | null }) {
  const selected = snapshot.runs.find((r) => r.id === id) ?? snapshot.runs[0] ?? null
  const sources = selected ? snapshot.sourceRuns.filter((s) => s.runId === selected.id) : []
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
        selectedKey={selected?.id ?? null}
        empty={<EmptyState title="No runs yet">Run now starts the first one.</EmptyState>}
      />
      {selected && (
        <Section title="Sources in this run" meta={selected.id} className="mt-10">
          <KeyValues
            className="mb-4"
            items={[
              ['Status', <Status status={selected.status} />],
              ['Started', localText(selected.startedAt)],
              ['Finished', localText(selected.finishedAt)],
              ['Trigger', selected.trigger],
            ]}
          />
          <DataTable caption={`Sources in ${selected.id}`} columns={SOURCE_COLUMNS} rows={sources} rowKey={(r) => r.source} empty={<EmptyState title="No sources recorded for this run" />} />
          <div className="mt-4">
            <JsonBlock json={selected.summaryJson} label="summary_json" />
          </div>
        </Section>
      )}
    </>
  )
}
