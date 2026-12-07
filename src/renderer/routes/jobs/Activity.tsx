import { useState, type ReactNode } from 'react'
import {
  groupProblems,
  isProblemSourceRun,
  localText,
  nextScheduledRun,
  promptTitle,
  relativeText,
  runCounts,
  sourcesNeedingSetup,
  spanText,
  type JobsSnapshot,
  type PromptVersion,
  type Run,
  type RunDetail,
  type SourceRun,
} from '../../../shared/jobs'
import { jobsBridge, onPhone } from '../../jobs/api'
import { hrefs } from '../../jobs/route'
import { useJobsDetail } from '../../jobs/store'
import { cn } from '../../lib/utils'
import { Button } from '../../ui/button'
import { DataTable, EmptyState, KeyValues, PageHeader, Section, type Column } from '../../ui/layout'
import { JsonBlock, Status, usePhoneLayout } from './common'
import { RunButtons, RunOutput } from './RunControl'

// Activity: every run with the prompt version it used and how it went, the
// sources one run ran, the sources that need setup, and every problem.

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

/** The prompt a run used: a link to its results, or plain text inside the run table, whose rows are themselves the click target. */
function promptOf(prompts: PromptVersion[], run: Run, link = true): ReactNode {
  if (run.promptId === null) return <span className="label">—</span>
  const p = prompts.find((x) => x.id === run.promptId)
  if (!p) return <span className="label">prompt {run.promptId}</span>
  return link ? <a href={p.active ? '#/jobs' : hrefs.prompt(p.version)}>{promptTitle(p.version)}</a> : promptTitle(p.version)
}

export function Activity({ snapshot, id }: { snapshot: JobsSnapshot; id: string | null }) {
  // A run link may name a run older than the snapshot's newest 200: read that
  // one by id rather than showing another run in its place.
  const inSnapshot = id === null ? (snapshot.runs[0] ?? null) : (snapshot.runs.find((r) => r.id === id) ?? null)
  const lookup = useJobsDetail(id !== null && !inSnapshot ? id : null, fetchRun)
  const problems = groupProblems(snapshot.sourceRuns, snapshot.errorEvents)
  const problemTotal = problems.reduce((n, g) => n + g.items.length, 0)
  const setup = sourcesNeedingSetup(snapshot.sourceRuns)
  const last = snapshot.runs[0] ?? null
  const next = nextScheduledRun(snapshot.runs)
  const phone = usePhoneLayout()
  const columns: Column<Run>[] = [
    { key: 'started', header: 'Started', cell: (r) => <span className="whitespace-nowrap">{localText(r.startedAt)}</span>, width: '200px' },
    { key: 'prompt', header: 'Prompt', cell: (r) => promptOf(snapshot.prompts, r, false), width: '104px' },
    { key: 'trigger', header: 'Trigger', cell: (r) => r.trigger, width: '96px', hideBelow: 'sm' },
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

  let detail: ReactNode = null
  if (inSnapshot) detail = <RunSources run={inSnapshot} prompts={snapshot.prompts} sources={snapshot.sourceRuns.filter((s) => s.runId === inSnapshot.id)} />
  else if (id !== null) {
    detail = lookup.error ? (
      <EmptyState title="Could not read this run" className="mt-10">
        {lookup.error}
      </EmptyState>
    ) : lookup.loading ? (
      <p className="label mt-10">Loading…</p>
    ) : lookup.data ? (
      <RunSources run={lookup.data.run} prompts={snapshot.prompts} sources={lookup.data.sources} />
    ) : (
      <EmptyState title="Run unavailable" className="mt-10" action={<a href="#/jobs/activity">Latest run</a>}>
        <span className="font-mono">{id}</span> is not in the database.
      </EmptyState>
    )
  }

  return (
    <>
      <PageHeader
        title="Activity"
        description={
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            <span>
              Last run{' '}
              {last ? (
                <>
                  <span className="text-ink">{relativeText(last.startedAt)}</span>, {last.status}
                </>
              ) : (
                'never'
              )}
            </span>
            <span>
              Next scheduled run <span className="text-ink">{!next ? 'within 4 hours' : Date.parse(next) <= Date.now() ? 'due now' : relativeText(next)}</span>
            </span>
            <JumpTo target="activity-setup">
              {setup.length} {setup.length === 1 ? 'source needs' : 'sources need'} setup
            </JumpTo>
            <JumpTo target="activity-problems">
              {problemTotal} {problemTotal === 1 ? 'problem' : 'problems'}
            </JumpTo>
          </span>
        }
        actions={<RunButtons />}
      />
      <RunOutput />
      {phone ? (
        <RunList runs={snapshot.runs} prompts={snapshot.prompts} selectedId={inSnapshot?.id ?? null} />
      ) : (
        <DataTable
          className="mt-4"
          caption="Pipeline runs"
          columns={columns}
          rows={snapshot.runs}
          rowKey={(r) => r.id}
          onSelect={(r) => {
            window.location.hash = hrefs.run(r.id).slice(1)
          }}
          selectedKey={inSnapshot?.id ?? null}
          maxHeight={RUN_LIST_HEIGHT}
          empty={<EmptyState title="No runs yet">Run now starts the first one.</EmptyState>}
        />
      )}
      {detail}
      <Section id="activity-setup" className="scroll-mt-[calc(var(--chrome-h)+16px)]" title="Needs setup" meta={setup.length ? `${setup.length} ${setup.length === 1 ? 'source' : 'sources'} skipped` : undefined}>
        {setup.length === 0 ? (
          <p className="label">Every source ran or is only waiting for its next turn.</p>
        ) : (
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
        )}
      </Section>
      <Section id="activity-problems" className="scroll-mt-[calc(var(--chrome-h)+16px)]" title="Problems" meta={problemTotal || undefined}>
        {problems.length === 0 ? (
          <p className="label">No failed sources and no stage errors.</p>
        ) : (
          <div className="space-y-3">
            {problems.map((g) => (
              <section key={g.source} aria-label={g.source} className="overflow-hidden rounded-[var(--r-lg)] border border-hair bg-surface">
                <div className="flex items-center gap-3 border-b border-hair bg-sunken px-4 py-2.5">
                  <h3 className="min-w-0 flex-1 truncate text-[14px] leading-5 font-semibold text-ink">{g.source}</h3>
                  <span className="label num">
                    {g.items.length} {g.items.length === 1 ? 'problem' : 'problems'}
                  </span>
                </div>
                <ul className="divide-y divide-hair">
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
                      {p.rawItemId && !onPhone && (
                        <Button asChild variant="secondary" size="sm">
                          <a href={hrefs.journey(p.rawItemId)} title={`What happened to ${p.rawItemId} at each stage`}>
                            Journey
                          </a>
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Section>
    </>
  )
}

/** A same-page jump. The hash is the route here, so this scrolls rather than linking to #id. */
function JumpTo({ target, children }: { target: string; children: ReactNode }) {
  return (
    <button
      type="button"
      className="cursor-pointer text-brand underline decoration-[color-mix(in_srgb,currentColor_40%,transparent)] underline-offset-[3px] hover:decoration-current"
      onClick={() => document.getElementById(target)?.scrollIntoView({ block: 'start' })}
    >
      {children}
    </button>
  )
}

function RunSources({ run, prompts, sources }: { run: Run; prompts: PromptVersion[]; sources: SourceRun[] }) {
  const phone = usePhoneLayout()
  return (
    <Section title="Sources in this run" meta={phone ? undefined : run.id} className="mt-8">
      {phone && <p className="label num -mt-2 mb-3 [overflow-wrap:anywhere]">{run.id}</p>}
      <KeyValues
        className="mb-4"
        items={[
          ['Status', <Status status={run.status} />],
          ['Prompt', promptOf(prompts, run)],
          ['Started', localText(run.startedAt)],
          ['Finished', localText(run.finishedAt)],
          ['Trigger', run.trigger],
        ]}
      />
      {phone ? (
        <SourceList sources={sources} />
      ) : (
        <DataTable caption={`Sources in ${run.id}`} columns={SOURCE_COLUMNS} rows={sources} rowKey={(r) => r.source} empty={<EmptyState title="No sources recorded for this run" />} />
      )}
      <div className="mt-4">
        <JsonBlock json={run.summaryJson} label="summary_json" />
      </div>
    </Section>
  )
}

// ---- the phone layout: rows instead of tables ----

/** How many runs the phone lists before "Show all". */
const PHONE_RUNS = 8

/** The runs as rows on the phone: when, how it went, the prompt, the counts.
 *  The newest few show; the rest are one tap away, and a linked run always shows. */
function RunList({ runs, prompts, selectedId }: { runs: Run[]; prompts: PromptVersion[]; selectedId: string | null }) {
  const [all, setAll] = useState(false)
  if (runs.length === 0) return <EmptyState title="No runs yet" className="mt-4">Run now starts the first one.</EmptyState>
  const index = selectedId === null ? -1 : runs.findIndex((r) => r.id === selectedId)
  const shown = all ? runs : runs.slice(0, Math.max(PHONE_RUNS, index + 1))
  return (
    <div className="mt-4">
      <ul aria-label="Pipeline runs" data-slot="run-list" className="divide-y divide-hair overflow-hidden rounded-[var(--r-lg)] border border-hair bg-surface">
        {shown.map((r) => {
          const current = r.id === selectedId
          const counts = runCounts(r.summaryJson)
            .slice(0, 3)
            .map(([k, v]) => `${k} ${v}`)
            .join(' · ')
          return (
            <li key={r.id}>
              <a
                href={hrefs.run(r.id)}
                aria-current={current ? 'page' : undefined}
                className={cn('block min-h-11 px-4 py-3 no-underline hover:bg-wash', current && 'bg-[var(--bg-active)] hover:bg-[var(--bg-active)]')}
              >
                <span className="flex items-center gap-3">
                  <span className="min-w-0 flex-1 truncate font-medium text-ink">{localText(r.startedAt)}</span>
                  <Status status={r.status} />
                </span>
                <span className="label mt-0.5 block truncate">
                  {[promptName(prompts, r), r.trigger, spanText(r.startedAt, r.finishedAt), counts].filter(Boolean).join(' · ')}
                </span>
              </a>
            </li>
          )
        })}
      </ul>
      {!all && shown.length < runs.length && (
        <Button variant="secondary" size="lg" className="mt-3 w-full" onClick={() => setAll(true)}>
          Show all {runs.length} runs
        </Button>
      )}
    </div>
  )
}

/** The prompt a run used, as text. */
function promptName(prompts: PromptVersion[], run: Run): string {
  if (run.promptId === null) return 'no prompt'
  const p = prompts.find((x) => x.id === run.promptId)
  return p ? promptTitle(p.version) : `prompt ${run.promptId}`
}

/** One run's sources as rows on the phone. */
function SourceList({ sources }: { sources: SourceRun[] }) {
  if (sources.length === 0) return <EmptyState title="No sources recorded for this run" />
  return (
    <ul aria-label="Sources in this run" className="divide-y divide-hair overflow-hidden rounded-[var(--r-lg)] border border-hair bg-surface">
      {sources.map((r) => (
        <li key={r.source} className="px-4 py-3">
          <p className="flex items-center gap-3">
            <span className={cn('min-w-0 flex-1 truncate font-medium', isProblemSourceRun(r) ? 'text-danger' : 'text-ink')}>{r.source}</span>
            <Status status={r.status} />
          </p>
          <p className="label num mt-0.5">
            {r.group} · fetched {r.fetched} · {r.errors ? <span className="text-danger">{r.errors} errors</span> : '0 errors'} · {spanText(r.startedAt, r.finishedAt)}
          </p>
          {r.errorText && <p className="label mt-1 break-words select-text">{r.errorText}</p>}
        </li>
      ))}
    </ul>
  )
}
