import type { ReactNode } from 'react'
import { Dialog } from 'radix-ui'
import { displayCompany, jsonDict, jsonStrings, localText, promptTitle, words, type Opportunity, type OpportunityDetail, type PromptMatch } from '../../../shared/jobs'
import { fallbackRoutes, profileLink, routeLink } from '../../../shared/jobsLinks'
import { jobsBridge, onPhone } from '../../jobs/api'
import { hrefs } from '../../jobs/route'
import { useJobsDetail } from '../../jobs/store'
import { Button } from '../../ui/button'
import { DetailPanel, KeyValues } from '../../ui/layout'
import { Card, JsonBlock, LinkText, Score, Status } from './common'

// One role, opened from a prompt's results or a citation in its answer: why it
// matches the prompt, how to apply, the role, the company, its people and
// signals, and the Journey of the payload it came from.

const fetchDetail = async (id: string): Promise<OpportunityDetail | null> => (await jobsBridge()?.opportunity(id)) ?? null

export function RoleDetail({ opp, match, version, sheet = false }: { opp: Opportunity; match: PromptMatch | null; version: number; sheet?: boolean }) {
  const { data, error } = useJobsDetail(opp.id, fetchDetail)
  const comp = jsonDict(opp.compJson)
    .map(([k, v]) => `${k} ${v}`)
    .join(' · ')
  const stack = jsonStrings(opp.stackJson).join(', ')
  const meta = (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span>{displayCompany(opp)}</span>
      <Status status={opp.status} />
    </span>
  )
  // The Journey reads raw files, so it is on the Mac only.
  const actions = opp.rawItemId && !onPhone && (
    <Button asChild variant="secondary" size="sm">
      <a href={hrefs.journey(opp.rawItemId)} title="How this was parsed, extracted, classified and stored">
        Journey
      </a>
    </Button>
  )
  const body = (
      <div className="space-y-3">
        {error && <p className="text-danger">{error}</p>}
        <Card title={`Why it matches ${promptTitle(version)}`} meta={match && <Score score={match.score} kind="match" />}>
          <p className="select-text">{match ? match.reason || 'No reason recorded' : `${promptTitle(version)} has not scored this role.`}</p>
        </Card>
        {data && <Routes opp={opp} detail={data} />}
        <Card title="Fit with your profile" meta={<Score score={opp.fitScore} />}>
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
          {opp.description && <p className="mt-3 max-w-[72ch] whitespace-pre-line select-text">{opp.description}</p>}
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
  )
  if (!sheet) {
    return (
      <DetailPanel title={opp.title} meta={meta} actions={actions}>
        {body}
      </DetailPanel>
    )
  }
  // In the phone's full-screen sheet: the sheet is the panel, the title is the dialog's.
  return (
    <article className="min-w-0">
      <header className="mb-4">
        <Dialog.Title asChild>
          <h2 className="break-words">{opp.title}</h2>
        </Dialog.Title>
        <div className="label mt-1 flex flex-wrap items-center justify-between gap-2">
          {meta}
          {actions}
        </div>
      </header>
      {body}
    </article>
  )
}

function linkRows(json: string): [string, ReactNode][] {
  return jsonDict(json).map(([k, v]) => [k, <LinkText text={v} link={profileLink(k, v)} />])
}

function Routes({ opp, detail }: { opp: Opportunity; detail: OpportunityDetail }) {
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
