import { useDeferredValue, useState } from 'react'
import { bytesText, durationText, isEmptyJson, localText, rawItemMatches, STAGES, type Journey as JourneyData, type JobsSnapshot, type StageEvent } from '../../../shared/jobs'
import { jobsBridge } from '../../jobs/api'
import { hrefs } from '../../jobs/route'
import { useJobsDetail } from '../../jobs/store'
import { cn } from '../../lib/utils'
import { Input } from '../../ui/input'
import { DetailPanel, EmptyState, KeyValues, PageHeader, SplitView, StatusChip } from '../../ui/layout'
import { Card, JsonBlock, LinkText, Mono, RevealButton, Status } from './common'

const LIST_LIMIT = 400

const fetchJourney = async (id: string): Promise<JourneyData | null> => (await jobsBridge()?.journey(id)) ?? null

export function Journey({ snapshot, id }: { snapshot: JobsSnapshot; id: string | null }) {
  const [query, setQuery] = useState('')
  const q = useDeferredValue(query)
  const items = snapshot.rawItems.filter((i) => rawItemMatches(i, q))
  const selected = id ?? snapshot.rawItems[0]?.id ?? null
  const search = (
    <>
      <label htmlFor="journey-search" className="sr-only">
        Search raw items
      </label>
      <Input id="journey-search" type="search" placeholder="Search URL, source, run or id" value={query} onChange={(e) => setQuery(e.target.value)} />
      <p className="label mt-2 mb-2 num">
        {items.length > LIST_LIMIT ? `Showing ${LIST_LIMIT} of ${items.length}; narrow the search` : `${items.length} raw ${items.length === 1 ? 'item' : 'items'}`}
      </p>
    </>
  )
  const list = (
    <ul className="divide-y divide-hair overflow-hidden rounded-[var(--r-lg)] border border-hair bg-surface">
      {items.slice(0, LIST_LIMIT).map((item) => (
        <li key={item.id}>
          <a
            href={hrefs.journey(item.id)}
            aria-current={item.id === selected ? 'page' : undefined}
            className={cn('block px-4 py-2.5 no-underline hover:bg-wash', item.id === selected && 'bg-[var(--bg-active)]')}
          >
            <span className="block truncate text-ink">{item.url ?? item.id}</span>
            <span className="label block truncate">
              {item.source} · {localText(item.fetchedAt)}
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
  return (
    <>
      <PageHeader title="Journey" description="One fetched payload through every stage: source, parse, extract, classify and store." />
      {snapshot.rawItems.length === 0 ? (
        <EmptyState title="Nothing fetched yet">Raw items appear here after a run fetches them.</EmptyState>
      ) : (
        <SplitView listHeader={search} list={list} detail={selected ? <JourneyDetail id={selected} /> : <EmptyState title="Pick a raw item" />} />
      )}
    </>
  )
}

function JourneyDetail({ id }: { id: string }) {
  const { data, error, loading } = useJobsDetail(id, fetchJourney)
  if (error) return <EmptyState title="Could not read this item">{error}</EmptyState>
  if (loading) return <p className="label">Loading…</p>
  if (!data) return <EmptyState title="No such raw item">{id} is not in the database.</EmptyState>
  const { item, events, produced } = data
  return (
    <DetailPanel title={<span className="break-all">{item.url ?? item.id}</span>} meta={item.id}>
      <div className="space-y-3">
        <Card title="Source" meta={<StageMark events={events.filter((e) => e.stage === 'source')} />}>
          <KeyValues
            items={[
              ['Source', item.source],
              ['URL', item.url ? <LinkText text={item.url} /> : '—'],
              ['Run', <a href={hrefs.run(item.runId)}>{item.runId}</a>],
              ['Fetched', localText(item.fetchedAt)],
              ['Type / size', `${item.contentType} · ${bytesText(item.bytes)}`],
              ['Raw file', <Mono>raw/{item.path}</Mono>],
            ]}
          />
          <div className="mt-3">
            <RevealButton target={{ kind: 'raw', id: item.id }} />
          </div>
          <Events events={events.filter((e) => e.stage === 'source')} />
        </Card>
        {STAGES.slice(1).map((stage) => {
          const evs = events.filter((e) => e.stage === stage)
          return (
            <Card key={stage} title={stage[0].toUpperCase() + stage.slice(1)} meta={<StageMark events={evs} />}>
              {evs.length === 0 && <p className="label">Not reached</p>}
              <Events events={evs} />
              {stage === 'store' && produced.length > 0 && (
                <div className="mt-3">
                  <p className="text-[14px] font-semibold text-ink">Records produced</p>
                  <ul className="mt-1 list-disc pl-5">
                    {produced.map((p) => (
                      <li key={p} className="break-words select-text">
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          )
        })}
      </div>
    </DetailPanel>
  )
}

/** The stage's outcome in a word: not reached, ok, recovered after an error, or failed. */
function StageMark({ events }: { events: StageEvent[] }) {
  if (events.length === 0) return <StatusChip tone="neutral">not reached</StatusChip>
  const failed = events.some((e) => e.status === 'error')
  if (!failed) return <StatusChip tone="success">ok</StatusChip>
  return events.at(-1)?.status === 'error' ? <StatusChip tone="danger">failed</StatusChip> : <StatusChip tone="warning">recovered</StatusChip>
}

function Events({ events }: { events: StageEvent[] }) {
  return (
    <div className="space-y-3">
      {events.map((e) => (
        <div key={e.id} className="mt-2">
          <p className="label flex flex-wrap items-center gap-x-3 gap-y-1">
            <Status status={e.status} />
            <span>{e.agent ? `agent: ${e.agent}` : 'rule-based'}</span>
            <span className="num">{durationText(e.durationMs)}</span>
            <span>{localText(e.startedAt)}</span>
          </p>
          {e.errorText && <p className="mt-1 break-words text-danger select-text">{e.errorText}</p>}
          {!isEmptyJson(e.detailJson) && (
            <div className="mt-2">
              <JsonBlock json={e.detailJson} label="detail_json" />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
