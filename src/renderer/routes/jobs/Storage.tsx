import { bytesText, type JobsSnapshot } from '../../../shared/jobs'
import { DataTable, PageHeader, Section } from '../../ui/layout'
import { Mono, RevealButton } from './common'

export function Storage({ snapshot }: { snapshot: JobsSnapshot }) {
  const s = snapshot.storage
  const places: { label: string; path: string; detail?: string; place: 'home' | 'db' | 'raw' | 'logs' }[] = [
    { label: 'Data folder', path: s.home, place: 'home' },
    { label: 'Database', path: s.dbPath, detail: `${bytesText(s.dbBytes)} with WAL`, place: 'db' },
    { label: 'Raw payloads', path: s.rawDir, detail: `${bytesText(s.rawBytes)} in ${s.rawFiles} files`, place: 'raw' },
    { label: 'Logs', path: s.logsDir, place: 'logs' },
  ]
  return (
    <>
      <PageHeader title="Storage" description="Where Job Crawler keeps its data, how big it is, and how many rows each table holds." />
      <Section title="Locations">
        <ul className="divide-y divide-hair rounded-[var(--r-lg)] border border-hair bg-surface">
          {places.map((p) => (
            <li key={p.place} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink">{p.label}</p>
                <Mono>{p.path}</Mono>
                {p.detail && <p className="label num">{p.detail}</p>}
              </div>
              <RevealButton target={{ kind: 'place', place: p.place }} />
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Rows per table">
        <DataTable
          caption="Rows per table"
          columns={[
            { key: 'table', header: 'Table', cell: (c) => <Mono>{c.table}</Mono> },
            { key: 'rows', header: 'Rows', cell: (c) => c.rows.toLocaleString('en'), align: 'right', width: '120px' },
          ]}
          rows={s.counts}
          rowKey={(c) => c.table}
        />
      </Section>
      <p className="label mt-6">
        Read {new Date(snapshot.loadedAt).toLocaleTimeString('en')}; the screens refresh when the database changes.
      </p>
    </>
  )
}
