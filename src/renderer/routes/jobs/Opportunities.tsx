import type { ReactNode } from 'react'
import { displayCompany, groupByCompany, jsonDict, jsonStrings, localText, SEGMENTS, words, type JobsSnapshot, type Opportunity, type OpportunityDetail as Detail, type Segment } from '../../../shared/jobs'
import { fallbackRoutes, profileLink, routeLink } from '../../../shared/jobsLinks'
import { jobsBridge } from '../../jobs/api'
import { hrefs } from '../../jobs/route'
import { useJobsDetail } from '../../jobs/store'
import { cn } from '../../lib/utils'
import { Button } from '../../ui/button'
import { DetailPanel, EmptyState, KeyValues, PageHeader, PageToolbar, SplitView } from '../../ui/layout'
import { Card, FitScore, JsonBlock, LinkText, Status } from './common'

const fetchDetail = async (id: string): Promise<Detail | null> => (await jobsBridge()?.opportunity(id)) ?? null

export function Opportunities({ snapshot, segment, id }: { snapshot: JobsSnapshot; segment: Segment; id: string | null }) {
  const rows = snapshot.opportunities.filter((o) => o.segment === segment)
  const selected = rows.find((o) => o.id === id) ?? rows[0] ?? null
  const groups = groupByCompany(rows)
  const list = (
    <div className="overflow-hidden rounded-[var(--r-lg)] border border-hair bg-surface">
      {groups.map((g) => {
        const open = g.opportunities.some((o) => o.id === selected?.id)
        return (
          <details key={g.key} open={open || groups.length === 1} className="group border-b border-hair last:border-b-0">
            <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-2.5 hover:bg-wash [&::-webkit-details-marker]:hidden">
              <span aria-hidden className="label w-3 transition-transform group-open:rotate-90 motion-reduce:transition-none">›</span>
              <span className="min-w-0 flex-1 truncate font-medium text-ink">{g.name}</span>
              <span className="label num">{g.opportunities.length} {g.opportunities.length === 1 ? 'role' : 'roles'}</span>
              <FitScore score={g.bestFit} />
            </summary>
            <ul className="divide-y divide-hair border-t border-hair">
              {g.opportunities.map((o) => (
                <li key={o.id}>
                  <a
                    href={hrefs.opportunity(segment, o.id)}
                    aria-current={o.id === selected?.id ? 'page' : undefined}
                    className={cn('flex items-center gap-3 py-2 pr-4 pl-10 no-underline hover:bg-wash', o.id === selected?.id && 'bg-[var(--bg-active)]')}
                  >
                    <span className="min-w-0 flex-1 truncate text-ink">{o.title}</span>
                    <FitScore score={o.fitScore} />
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )
      })}
    </div>
  )
  return (
    <>
      <PageHeader title="Opportunities" description="Roles and founders worth a look, grouped by company, best fit first. Dismissed and archived ones are hidden." />
      <PageToolbar label="Segment">
        <nav aria-label="Segment" className="seg">
          {SEGMENTS.map((s) => (
            <a key={s.key} href={hrefs.segment(s.key)} aria-current={s.key === segment ? 'page' : undefined}>
              {s.title}<span className="num ml-1">({snapshot.opportunities.filter((o) => o.segment === s.key).length})</span>
            </a>
          ))}
        </nav>
      </PageToolbar>
      {rows.length === 0 ? (
        <EmptyState title="Nothing in this segment yet">Opportunities appear after a run classifies them.</EmptyState>
      ) : (
        <SplitView list={list} detail={selected ? <OpportunityDetail opp={selected} /> : null} />
      )}
    </>
  )
}

function OpportunityDetail({ opp }: { opp: Opportunity }) {
  const { data, error } = useJobsDetail(opp.id, fetchDetail)
  const comp = jsonDict(opp.compJson)
    .map(([k, v]) => `${k} ${v}`)
    .join(' · ')
  const stack = jsonStrings(opp.stackJson).join(', ')
  return (
    <DetailPanel
      title={opp.title}
      meta={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>{displayCompany(opp)}</span>
          <span>
            fit <FitScore score={opp.fitScore} />
          </span>
          <Status status={opp.status} />
        </span>
      }
      actions={
        opp.rawItemId && (
          <Button asChild variant="secondary" size="sm">
            <a href={hrefs.journey(opp.rawItemId)} title="How this was parsed, extracted, classified and stored">
              Journey
            </a>
          </Button>
        )
      }
    >
      <div className="space-y-3">
        {error && <p className="text-danger">{error}</p>}
        {data && <Routes opp={opp} detail={data} />}
        <Card title="Why it fits">
          <p className="select-text">{opp.fitReason ?? 'No reason recorded'}</p>
        </Card>
        <Card title="Role">
          <KeyValues
            items={(
              [
                ['Location', opp.location],
                ['Remote', opp.remote],
                ['Comp', comp],
                ['Stack', stack],
                ['Source', opp.source],
                ['Posting', opp.url ? <LinkText text={opp.url} /> : null],
              ] as [string, ReactNode][]
            ).filter(([, v]) => v !== null && v !== '')}
          />
          {opp.description && <p className="mt-3 whitespace-pre-line select-text">{opp.description}</p>}
        </Card>
        {data?.company && (
          <Card title="Company">
            <KeyValues
              items={(
                [
                  ['Name', data.company.name],
                  ['Domain', data.company.domain ? <LinkText text={data.company.domain} link={routeLink('link', data.company.domain)} /> : null],
                  ['Segment', data.company.segment],
                  ['Stage', data.company.stage ? words(data.company.stage) : null],
                  ['Headcount', data.company.headcount === null ? null : `~${data.company.headcount}`],
                  ['HQ', data.company.hq],
                  ...linkRows(data.company.linksJson),
                ] as [string, ReactNode][]
              ).filter(([, v]) => v !== null && v !== '')}
            />
            {data.company.fundingJson !== '[]' && (
              <div className="mt-3">
                <JsonBlock json={data.company.fundingJson} label="Funding" />
              </div>
            )}
          </Card>
        )}
        {data && data.people.length > 0 && (
          <Card title="People">
            <ul className="space-y-3">
              {data.people.map((p) => (
                <li key={p.id}>
                  <p className="font-medium text-ink">{p.name}</p>
                  {p.headline && <p className="label">{p.headline}</p>}
                  <KeyValues className="mt-1" items={linkRows(p.linksJson)} />
                </li>
              ))}
            </ul>
          </Card>
        )}
        {data && data.signals.length > 0 && (
          <Card title="Signals">
            <ul className="space-y-3">
              {data.signals.map((s) => (
                <li key={s.id}>
                  <p className="text-ink">
                    <span className="label mr-2 font-medium">{words(s.kind)}</span>
                    {s.summary}
                  </p>
                  <p className="label mt-0.5 flex flex-wrap gap-x-3">
                    <span>{localText(s.observedAt)}</span>
                    {s.url && <LinkText text={s.url} />}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </DetailPanel>
  )
}

function linkRows(json: string): [string, ReactNode][] {
  return jsonDict(json).map(([k, v]) => [k, <LinkText text={v} link={profileLink(k, v)} />])
}

function Routes({ opp, detail }: { opp: Opportunity; detail: Detail }) {
  if (detail.routes.length === 0) {
    const fallback = fallbackRoutes(opp.url, detail.company)
    return (
      <Card title="Ways to apply">
        <p className="label">{fallback.length ? 'No apply route recorded; the posting and company links are the way in.' : 'No routes found yet.'}</p>
        {fallback.length > 0 && (
          <KeyValues className="mt-2" items={fallback.map((r): [string, ReactNode] => [words(r.label), <LinkText text={r.target} link={r.link} />])} />
        )}
      </Card>
    )
  }
  return (
    <Card title="Ways to apply">
      <ul className="space-y-2">
        {detail.routes.map((r) => (
          <li key={r.id} className="grid grid-cols-[110px_minmax(0,1fr)] gap-x-4">
            <span className="label font-medium">{words(r.kind)}</span>
            <span className="min-w-0">
              <LinkText text={r.target} link={routeLink(r.kind, r.target)} />
              {r.note && <span className="label block">{r.note}</span>}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
