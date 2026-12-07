import { app, BrowserWindow, shell } from 'electron'
import path from 'node:path'
import { phoneSnapshot, type RevealRef } from '../../shared/jobs'
import type { Handler } from '../handlers'
import { jobsEvents } from './events'
import { NOT_ON_PHONE, WEB_JOBS_CHANNELS } from './phone'
import { JobsService } from './service'

// The Jobs calls in the shared handler table. The Mac window may call all of
// them. The phone (the web door) may call only WEB_JOBS_CHANNELS: read the
// snapshot (which carries the prompt list), a run, a role, the run state; save
// the prompt, Run now and Cancel. Each handler checks the door itself too, so
// a call missing from the list is refused here even if the web server let it by.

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
      if (channel === 'jobs:changed') jobsEvents.emit('changed')
      else if (payload) jobsEvents.emit('run', payload)
    },
    openExternal: (link) => shell.openExternal(link),
    showItemInFolder: (file) => shell.showItemInFolder(file),
    settingsFile: () => path.join(app.getPath('userData'), 'settings.json'),
  })
  app.on('will-quit', () => jobs.dispose())
  const handlers: Record<string, (args: unknown[], via: 'ipc' | 'web') => unknown> = {
    'jobs:snapshot': (_args, via) => (via === 'web' ? phoneSnapshot(jobs.snapshot()) : jobs.snapshot()),
    'jobs:journey': ([rawId]) => jobs.journey(id(rawId, 'raw item id')),
    'jobs:run-detail': ([runId]) => jobs.runDetail(id(runId, 'run id')),
    'jobs:opportunity': ([oppId]) => jobs.opportunity(id(oppId, 'opportunity id')),
    'jobs:run-state': () => jobs.runState(),
    'jobs:run': () => jobs.runNow(),
    'jobs:prompt-save': ([text, andRun]) => jobs.savePrompt(text, andRun === true),
    'jobs:cancel': () => jobs.cancel(),
    'jobs:open': ([link]) => jobs.open(link),
    'jobs:reveal': ([ref]) => jobs.reveal(revealRef(ref)),
  }
  return Object.fromEntries(
    Object.entries(handlers).map(([channel, fn]): [string, Handler] => [
      channel,
      (args, via) => {
        if (via !== 'ipc' && !WEB_JOBS_CHANNELS.has(channel)) throw new Error(NOT_ON_PHONE)
        return fn(args, via)
      },
    ]),
  )
}
