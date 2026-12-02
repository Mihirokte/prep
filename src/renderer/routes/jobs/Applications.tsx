import { applicationStates, localText, relativeText, words, type JobsSnapshot } from '../../../shared/jobs'
import { webLink } from '../../../shared/jobsLinks'
import { jobsBridge } from '../../jobs/api'
import { Badge, EmptyState, PageHeader, Section } from '../../ui/layout'
import { Button } from '../../ui/button'
import { Mono, RevealButton, Status } from './common'

export function Applications({ snapshot }: { snapshot: JobsSnapshot }) {
  const apps = snapshot.applications
  return (
    <>
      <PageHeader title="Applications" description="Where each application stands, from preparing to an offer." />
      {apps.length === 0 && <EmptyState title="No applications yet">Send “apply &lt;link&gt;” to the Telegram bot to prepare one.</EmptyState>}
      {applicationStates(apps).map((state) => {
        const rows = apps.filter((a) => a.state === state)
        return (
          <Section key={state} title={<Status status={state} />} meta={<Badge>{rows.length}</Badge>} aria-label={words(state)}>
            <ul className="divide-y divide-hair rounded-[var(--r-lg)] border border-hair bg-surface">
              {rows.map((a) => {
                const posting = a.url ? webLink(a.url) : null
                return (
                  <li key={a.id} className="flex flex-wrap items-start gap-x-6 gap-y-2 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink">{a.title}</p>
                      <p className="label">{[a.company, a.segment].filter(Boolean).join(' · ')}</p>
                      {a.notes && <p className="mt-1 select-text">{a.notes}</p>}
                      {a.folder && (
                        <p className="mt-1 truncate" title={a.folder}>
                          <Mono>{a.folder}</Mono>
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 text-right">
                      <p className="label">
                        {a.via && <span>via {a.via} · </span>}
                        {a.appliedAt && <span>applied {localText(a.appliedAt)} · </span>}
                        updated {relativeText(a.updatedAt)}
                      </p>
                      <div className="flex flex-wrap justify-end gap-2">
                        {a.folder && <RevealButton target={{ kind: 'application', id: a.id }} label="Show folder" />}
                        {posting && (
                          <Button variant="secondary" size="sm" title={posting} onClick={() => void jobsBridge()?.open(posting)}>
                            Open posting
                          </Button>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </Section>
        )
      })}
    </>
  )
}
