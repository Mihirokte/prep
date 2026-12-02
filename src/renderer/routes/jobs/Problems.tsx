import { groupProblems, localText, sourcesNeedingSetup, type JobsSnapshot } from '../../../shared/jobs'
import { hrefs } from '../../jobs/route'
import { Badge, EmptyState, PageHeader, Section } from '../../ui/layout'
import { Button } from '../../ui/button'

export function Problems({ snapshot }: { snapshot: JobsSnapshot }) {
  const groups = groupProblems(snapshot.sourceRuns, snapshot.errorEvents)
  const setup = sourcesNeedingSetup(snapshot.sourceRuns)
  return (
    <>
      <PageHeader title="Problems" description="Sources that failed, stages that raised errors, and sources that are skipped until you set them up." />
      {groups.length === 0 && setup.length === 0 && <EmptyState title="No problems">No failed or skipped sources and no stage errors.</EmptyState>}
      {setup.length > 0 && (
        <Section title="Needs setup" meta={`${setup.length} ${setup.length === 1 ? 'source' : 'sources'} skipped`}>
          <ul className="divide-y divide-hair rounded-[var(--r-lg)] border border-hair bg-surface">
            {setup.map((r) => (
              <li key={r.source} className="px-4 py-3">
                <p className="text-ink select-text">{r.errorText ?? 'skipped, no reason recorded'}</p>
                <p className="label mt-1 flex flex-wrap gap-x-3">
                  <span className="font-medium text-ink">{r.source}</span>
                  <span>{r.group}</span>
                  <span>last tried {localText(r.finishedAt ?? r.startedAt)}</span>
                  <a href={hrefs.run(r.runId)}>{r.runId}</a>
                </p>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {groups.map((g) => (
        <Section key={g.source} title={g.source} meta={<Badge>{g.items.length}</Badge>}>
          <ul className="divide-y divide-hair rounded-[var(--r-lg)] border border-hair bg-surface">
            {g.items.map((p) => (
              <li key={p.id} className="flex items-start gap-4 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="break-words text-ink select-text">{p.message}</p>
                  <p className="label mt-1 flex flex-wrap gap-x-3">
                    <span className="font-medium text-danger">{p.kind}</span>
                    <span>{localText(p.at)}</span>
                    <a href={hrefs.run(p.runId)}>{p.runId}</a>
                  </p>
                </div>
                {p.rawItemId && (
                  <Button asChild variant="secondary" size="sm">
                    <a href={hrefs.journey(p.rawItemId)} title={`What happened to ${p.rawItemId} at each stage`}>
                      Journey
                    </a>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </>
  )
}
