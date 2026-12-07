import { app, BrowserWindow, shell } from 'electron'
import path from 'node:path'
import type { RevealRef } from '../../shared/jobs'
import type { Handler } from '../handlers'
import { JobsService } from './service'

// The Jobs calls in the shared handler table. Mac window only: none of these
// channels is in WEB_CHANNELS, and each one refuses the web door as well.

const PLACES = new Set(['home', 'db', 'raw', 'logs'])

const id = (v: unknown, what: string): string => {
  if (typeof v !== 'string' || v.length === 0 || v.length > 300) throw new Error(`invalid ${what}`)
  return v
}

function revealRef(v: unknown): RevealRef {
  const r = (v ?? {}) as Record<string, unknown>
  if (r.kind === 'raw') return { kind: 'raw', id: id(r.id, 'raw item id') }
  if (r.kind === 'application' && Number.isSafeInteger(r.id)) return { kind: 'application', id: r.id as number }
  if (r.kind === 'place' && typeof r.place === 'string' && PLACES.has(r.place)) return { kind: 'place', place: r.place as 'home' }
  throw new Error('invalid reveal target')
}

export function jobsHandlers(): Record<string, Handler> {
  const jobs = new JobsService({
    send: (channel, payload) => {
      for (const w of BrowserWindow.getAllWindows()) w.webContents.send(channel, payload)
    },
    openExternal: (link) => shell.openExternal(link),
    showItemInFolder: (file) => shell.showItemInFolder(file),
    settingsFile: () => path.join(app.getPath('userData'), 'settings.json'),
  })
  app.on('will-quit', () => jobs.dispose())
  const mac =
    (fn: (args: unknown[]) => unknown): Handler =>
    (args, via) => {
      if (via !== 'ipc') throw new Error('Jobs is available on the Mac only')
      return fn(args)
    }
  return {
    'jobs:snapshot': mac(() => jobs.snapshot()),
    'jobs:journey': mac(([rawId]) => jobs.journey(id(rawId, 'raw item id'))),
    'jobs:run-detail': mac(([runId]) => jobs.runDetail(id(runId, 'run id'))),
    'jobs:opportunity': mac(([oppId]) => jobs.opportunity(id(oppId, 'opportunity id'))),
    'jobs:run-state': mac(() => jobs.runState()),
    'jobs:run': mac(() => jobs.runNow()),
    'jobs:prompt-save': mac(([text, andRun]) => jobs.savePrompt(text, andRun === true)),
    'jobs:cancel': mac(() => jobs.cancel()),
    'jobs:open': mac(([link]) => jobs.open(link)),
    'jobs:reveal': mac(([ref]) => jobs.reveal(revealRef(ref))),
  }
}
