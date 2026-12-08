import { readFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { Agent, type AgentSettings } from './agent'
import { bus } from './events'
import { isMissing } from './fsutil'
import { createHandlers, type Handler } from './handlers'
import { jobsEvents } from './jobs/events'
import { JobsService } from './jobs/service'
import { ProgressStore } from './progress'
import { ContentStore } from './store'
import { tailnetIdentity } from './tailscale'
import { Tutor } from './tutor'
import { startWebServer, type WebServer } from './webserver'

// Career's whole back end in plain Node: the content and progress stores, the
// assistant, the tutor and Jobs, behind the web server that UI Hub shows. There
// is no app window; a browser (through the hub) is the only way in.

const RENDERER_DIR = path.join(__dirname, '..', 'renderer')
const SEED = path.join(__dirname, '..', '..', 'seed', 'content.json')

/** The data folder the Mac app always used (it was named Prep before Career). */
export const DEFAULT_USER_DATA = path.join(os.homedir(), 'Library', 'Application Support', 'Prep')
export const DEFAULT_WEB_PORT = 5390
const HUB_PORT = 4747

export const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-src 'none'",
  "form-action 'none'",
].join('; ')

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.zip': 'application/zip',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.map': 'application/json',
}

export interface WebConfig {
  port: number
  logins: string[]
  hosts: string[]
  hubOrigins?: string[]
  host?: string
}

export interface ServerOptions {
  /** Defaults to ~/Library/Application Support/Prep. */
  userData?: string
  /** Defaults to the tailnet login that owns this Mac and the hub on port 4747. */
  web?: WebConfig
}

export interface ServerHandles {
  store: ContentStore
  progress: ProgressStore
  agent: Agent
  tutor: Tutor
  handlers: Record<string, Handler>
  dataDir: string
  web: WebServer
  close(): Promise<void>
}

interface Settings {
  agent?: AgentSettings
  /** port: where the server listens (default 5390). hubOrigins: the UI Hub
   *  origins that may frame and call it (default: the hub on this Mac's tailnet
   *  name and on loopback, port 4747). */
  web?: { port?: number; hubOrigins?: string[] }
}

export async function startServer(opts: ServerOptions = {}): Promise<ServerHandles> {
  const userData = opts.userData ?? DEFAULT_USER_DATA
  const dataDir = path.join(userData, 'data')
  const settingsFile = path.join(userData, 'settings.json')
  const store = new ContentStore(dataDir, SEED)
  const problems = await store.init()
  if (problems.length) console.error(`content store has ${problems.length} integrity problem(s):\n${problems.join('\n')}`)

  const progress = new ProgressStore(path.join(userData, 'progress.json'))
  await progress.init()

  const settings = await readSettings(settingsFile)
  const agent = new Agent(
    store,
    path.join(userData, 'agent'),
    settings.agent ?? {},
    () => bus.emit('content'),
    (text) => bus.emit('agent-progress', text),
  )
  await agent.init()
  const tutor = new Tutor(path.join(userData, 'agent'), settings.agent ?? {}, () => store.get(), (text) => bus.emit('tutor-progress', text))
  await tutor.init()

  const jobs = new JobsService({
    send: (channel, payload) => {
      if (channel === 'jobs:changed') jobsEvents.emit('changed')
      else if (payload) jobsEvents.emit('run', payload)
    },
    settingsFile: () => settingsFile,
  })

  const web = opts.web ?? (await defaultWebConfig(settings.web ?? {}))
  const handlers = createHandlers({ store, progress, agent, tutor, jobs })
  const server = await startWebServer({
    handlers,
    rendererDir: RENDERER_DIR,
    csp: CSP,
    mime: MIME,
    allowedLogins: web.logins,
    allowedHosts: web.hosts,
    hubOrigins: web.hubOrigins,
    port: web.port,
    host: web.host,
  })
  return {
    store,
    progress,
    agent,
    tutor,
    handlers,
    dataDir,
    web: server,
    close: async () => {
      jobs.dispose()
      await server.close()
    },
  }
}

async function defaultWebConfig(web: NonNullable<Settings['web']>): Promise<WebConfig> {
  const me = await tailnetIdentity()
  // Without the owner's login nobody could be let in, so do not start at all.
  if (!me) throw new Error('Tailscale is not running or not signed in; Career only answers the tailnet login that owns this Mac')
  const hubOrigins = Array.isArray(web.hubOrigins)
    ? web.hubOrigins.filter((o): o is string => typeof o === 'string')
    : [`https://${me.dnsName}:${HUB_PORT}`, `http://127.0.0.1:${HUB_PORT}`]
  return { port: web.port ?? DEFAULT_WEB_PORT, logins: [me.login], hosts: [me.dnsName, 'localhost', '127.0.0.1'], hubOrigins }
}

async function readSettings(file: string): Promise<Settings> {
  try {
    const v: unknown = JSON.parse(await readFile(file, 'utf8'))
    return v && typeof v === 'object' ? (v as Settings) : {}
  } catch (e) {
    if (!isMissing(e)) console.error('settings.json is unreadable; using defaults:', e)
    return {}
  }
}
