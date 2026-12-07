import { groupApplications, localText, relativeText, segmentTitle, type JobsSnapshot } from '../../../shared/jobs'
import { checkedLink, webLink } from '../../../shared/jobsLinks'
import { jobsBridge, onPhone } from '../../jobs/api'
import { Button } from '../../ui/button'
import { EmptyState, PageHeader } from '../../ui/layout'
import { CompanyHead, Mono, RevealButton, Status, usePhoneLayout } from './common'

// Applications, grouped by company like every job listing: the company most
// recently touched first, each application with its state, notes and folder.

export function Applications({ snapshot }: { snapshot: JobsSnapshot }) {
  const groups = groupApplications(snapshot.applications)
  const phone = usePhoneLayout()
  return (
    <>
      <PageHeader title="Applications" description="Where each application stands, from preparing to an offer, grouped by company." />
      {groups.length === 0 ? (
        <EmptyState title="No applications yet">Send “apply &lt;link&gt;” to the Telegram bot to prepare one.</EmptyState>
      ) : (
        <div className="space-y-3">
          {groups.map((g) => (
            <section key={g.company} aria-label={g.company} className="overflow-hidden rounded-[var(--r-lg)] border border-hair bg-surface">
              <CompanyHead
                name={g.company}
                facts={[...new Set(g.items.map((a) => segmentTitle(a.segment)).filter((s): s is string => !!s))]}
                end={
                  <span className="label num">
                    {g.items.length} {g.items.length === 1 ? 'application' : 'applications'}
                  </span>
                }
              />
              <ul className="divide-y divide-hair">
                {g.items.map((a) => {
                  const posting = a.url ? checkedLink(webLink(a.url)) : null
                  return (
                    <li key={a.id} className="flex flex-wrap items-start gap-x-6 gap-y-2 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-medium text-ink">{a.title}</span>
                          <Status status={a.state} />
                        </p>
                        {a.notes && <p className="mt-1 select-text">{a.notes}</p>}
                        {a.folder && (
                          <p className="mt-1 truncate" title={a.folder}>
                            <Mono>{a.folder}</Mono>
                          </p>
                        )}
                      </div>
                      <div className={phone ? 'flex w-full flex-col items-start gap-2' : 'flex flex-col items-end gap-1 text-right'}>
                        <p className="label">
                          {a.via && <span>via {a.via} · </span>}
                          {a.appliedAt && <span>applied {localText(a.appliedAt)} · </span>}
                          updated {relativeText(a.updatedAt)}
                        </p>
                        <div className={phone ? 'flex w-full flex-wrap gap-2' : 'flex flex-wrap justify-end gap-2'}>
                          {a.folder && <RevealButton target={{ kind: 'application', id: a.id }} label="Show folder" />}
                          {posting &&
                            (onPhone ? (
                              // The phone opens the posting in its own browser, after the same link check.
                              <Button asChild variant="secondary" size={phone ? 'lg' : 'sm'}>
                                <a href={posting} target="_blank" rel="noopener noreferrer" title={posting}>
                                  Open posting
                                </a>
                              </Button>
                            ) : (
                              <Button variant="secondary" size={phone ? 'lg' : 'sm'} title={posting} onClick={() => void jobsBridge()?.open(posting)}>
                                Open posting
                              </Button>
                            ))}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  )
}
