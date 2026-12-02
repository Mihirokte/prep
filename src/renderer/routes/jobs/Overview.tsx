import { localText, nextScheduledRun, problemCount, relativeText, runCounts, spanText, type JobsSnapshot } from '../../../shared/jobs'
import { hrefs } from '../../jobs/route'
import { KeyValues, PageHeader, Section, StatGrid, StatTile } from '../../ui/layout'
import { Status, statusTone } from './common'
import { RunButtons, RunOutput } from './RunControl'

export function Overview({ snapshot }: { snapshot: JobsSnapshot }) {
  const last = snapshot.runs[0] ?? null
  const next = nextScheduledRun(snapshot.runs)
  const problems = problemCount(snapshot)
  const counts = last ? runCounts(last.summaryJson) : []
  return (
    <>
      <PageHeader title="Jobs" description="What Job Crawler collected, how its runs went, and where your applications stand." actions={<RunButtons />} />
      <RunOutput />
      <StatGrid className="mt-6">
        <StatTile label="Last run" value={last ? relativeText(last.startedAt) : 'never'} note={last ? `${last.status} · ${last.trigger}` : undefined} tone={last ? statusTone(last.status) : undefined} href={last ? hrefs.run(last.id) : undefined} />
        <StatTile label="Next scheduled run" value={next ? relativeText(next) : '—'} note={next ? localText(next) : 'every 4 hours'} />
        <StatTile label="Problems" value={problems} note="errors, failed sources, setup" tone={problems ? 'danger' : 'success'} href="#/jobs/problems" />
        <StatTile label="Opportunities" value={snapshot.opportunities.length} note={`${snapshot.applications.length} applications`} href="#/jobs/opportunities" />
      </StatGrid>
      {last && (
        <Section title="Last run" meta={<Status status={last.status} />} className="mt-10">
          <KeyValues
            items={[
              ['Run', <a href={hrefs.run(last.id)}>{last.id}</a>],
              ['Started', localText(last.startedAt)],
              ['Trigger', last.trigger],
              ['Duration', spanText(last.startedAt, last.finishedAt)],
              ...counts.map(([k, v]): [string, string] => [k, v]),
            ]}
          />
        </Section>
      )}
    </>
  )
}
