import { useMemo } from 'react'
import type { Model } from '../model/buildModel'
import { useModel } from '../model/context'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '../ui/command'

// Global search. Every record in the store is one entry, and on the Mac every
// Jobs page (the shell passes the Jobs sidebar entries; the phone has none).
// ⌘K is handled by the App shell, which owns the open state (the sidebar and
// toolbar open it too).

interface Entry {
  id: string
  label: string
  group: string
  href: string
}

function buildIndex(m: Model, jobs: { label: string; href: string }[]): Entry[] {
  const out: Entry[] = []
  for (const a of m.homeAreas) out.push({ id: `a-${a.key}`, label: a.label, group: 'Areas', href: a.href })
  for (const j of jobs) out.push({ id: `j-${j.href}`, label: j.label, group: 'Jobs', href: j.href })
  for (const c of m.courses)
    for (const ch of c.chapters)
      for (const l of ch.lessons)
        out.push({ id: `l-${l.id}`, label: l.title, group: c.label, href: `#/study/${c.key}/${l.id}` })
  for (const a of m.areas)
    for (const d of a.drills)
      out.push({ id: `d-${d.id}`, label: d.title, group: `${a.label} problems`, href: `#/drill/${d.id}` })
  for (const co of m.companies)
    out.push({ id: `c-${co.key}`, label: co.name, group: 'Companies', href: `#/company/${co.key}` })
  for (const pat of m.patterns)
    out.push({ id: `p-${pat.key}`, label: pat.name, group: 'Patterns', href: `#/pattern/${pat.key}` })
  return out
}

const NO_JOBS: { label: string; href: string }[] = []

export default function CommandPalette({
  open,
  onOpenChange,
  jobs = NO_JOBS,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The Jobs pages to list (the Jobs sidebar entries); empty on the phone. */
  jobs?: { label: string; href: string }[]
}) {
  const m = useModel()
  const index = useMemo(() => buildIndex(m, jobs), [m, jobs])

  // group entries, keeping Areas first
  const groups = useMemo(() => {
    const byGroup = new Map<string, Entry[]>()
    for (const e of index) {
      if (!byGroup.has(e.group)) byGroup.set(e.group, [])
      byGroup.get(e.group)!.push(e)
    }
    return [...byGroup.entries()].sort(([a], [b]) => (a === 'Areas' ? -1 : b === 'Areas' ? 1 : 0))
  }, [index])

  const go = (href: string) => {
    window.location.hash = href.replace(/^#/, '')
    onOpenChange(false)
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search"
      description="Jump to anything"
      showCloseButton={false}
      footer={
        <div className="flex h-10 shrink-0 items-center gap-4 border-t border-hair px-5 caption" aria-hidden="true">
          <span className="flex items-center gap-1.5">
            <span className="kbd">↑</span>
            <span className="kbd">↓</span> move
          </span>
          <span className="flex items-center gap-1.5">
            <span className="kbd">↵</span> open
          </span>
          <span className="flex items-center gap-1.5">
            <span className="kbd">esc</span> close
          </span>
        </div>
      }
    >
      <CommandInput placeholder={jobs.length ? "Search lessons, problems, patterns, companies, Jobs pages" : "Search lessons, problems, patterns, companies"} />
      <CommandList className="px-2 pb-2">
        <CommandEmpty>No match.</CommandEmpty>
        {groups.map(([group, entries]) => (
          <CommandGroup key={group} heading={group}>
            {entries.map((e) => (
              <CommandItem key={e.id} value={`${e.label} ${e.group}`} onSelect={() => go(e.href)}>
                <span className="min-w-0 flex-1 truncate">{e.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  )
}
