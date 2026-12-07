import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { MenuEvent, PrepApi } from '../shared/api'
import type { Content } from '../shared/types'

// The only surface the page gets: typed calls into the main process. No Node,
// no ipcRenderer, no file system.

const api: PrepApi = {
  content: {
    get: () => ipcRenderer.invoke('content:get'),
    onChanged: (cb) => {
      const handler = (_e: IpcRendererEvent, content: Content) => cb(content)
      ipcRenderer.on('content:changed', handler)
      return () => {
        ipcRenderer.removeListener('content:changed', handler)
      }
    },
  },
  progress: {
    get: (key) => ipcRenderer.invoke('progress:get', key),
    set: (key, value) => ipcRenderer.invoke('progress:set', key, value),
    remove: (key) => ipcRenderer.invoke('progress:remove', key),
    reset: () => ipcRenderer.invoke('progress:reset'),
    onChanged: (cb) => {
      const handler = (_e: IpcRendererEvent, key: string) => cb(key)
      ipcRenderer.on('progress:changed', handler)
      return () => {
        ipcRenderer.removeListener('progress:changed', handler)
      }
    },
  },
  agent: {
    run: (request) => ipcRenderer.invoke('agent:run', request),
    cancel: () => ipcRenderer.invoke('agent:cancel'),
    apply: (id) => ipcRenderer.invoke('agent:apply', id),
    discard: (id) => ipcRenderer.invoke('agent:discard', id),
    undo: () => ipcRenderer.invoke('agent:undo'),
    status: () => ipcRenderer.invoke('agent:status'),
    memory: () => ipcRenderer.invoke('agent:memory'),
    forget: (id) => ipcRenderer.invoke('agent:forget', id),
    onProgress: (cb) => {
      const handler = (_e: IpcRendererEvent, text: string) => cb(text)
      ipcRenderer.on('agent:progress', handler)
      return () => {
        ipcRenderer.removeListener('agent:progress', handler)
      }
    },
  },
  tutor: {
    questions: (lessonId) => ipcRenderer.invoke('tutor:questions', lessonId),
    generate: (lessonId) => ipcRenderer.invoke('tutor:generate', lessonId),
    clearQuestions: (lessonId) => ipcRenderer.invoke('tutor:clear', lessonId),
    verify: (problemId, code) => ipcRenderer.invoke('tutor:verify', problemId, code),
    cancel: () => ipcRenderer.invoke('tutor:cancel'),
    onProgress: (cb) => {
      const handler = (_e: IpcRendererEvent, text: string) => cb(text)
      ipcRenderer.on('tutor:progress', handler)
      return () => {
        ipcRenderer.removeListener('tutor:progress', handler)
      }
    },
  },
  onMenu: (cb) => {
    const handler = (_e: IpcRendererEvent, event: MenuEvent) => cb(event)
    ipcRenderer.on('menu', handler)
    return () => {
      ipcRenderer.removeListener('menu', handler)
    }
  },
}

contextBridge.exposeInMainWorld('prep', api)

// ---- Jobs (Job Crawler): Mac only, so it is a separate bridge the phone page never has ----
const listen = <T>(channel: string, cb: (payload: T) => void) => {
  const handler = (_e: IpcRendererEvent, payload: T) => cb(payload)
  ipcRenderer.on(channel, handler)
  return () => {
    ipcRenderer.removeListener(channel, handler)
  }
}
const jobs: import('../shared/jobs').JobsApi = {
  snapshot: () => ipcRenderer.invoke('jobs:snapshot'),
  journey: (rawItemId) => ipcRenderer.invoke('jobs:journey', rawItemId),
  runDetail: (id) => ipcRenderer.invoke('jobs:run-detail', id),
  opportunity: (id) => ipcRenderer.invoke('jobs:opportunity', id),
  runState: () => ipcRenderer.invoke('jobs:run-state'),
  runNow: () => ipcRenderer.invoke('jobs:run'),
  savePrompt: (text, andRun) => ipcRenderer.invoke('jobs:prompt-save', text, andRun),
  cancel: () => ipcRenderer.invoke('jobs:cancel'),
  open: (link) => ipcRenderer.invoke('jobs:open', link),
  reveal: (ref) => ipcRenderer.invoke('jobs:reveal', ref),
  onChanged: (cb) => listen<void>('jobs:changed', () => cb()),
  onRun: (cb) => listen<import('../shared/jobs').RunState>('jobs:run', cb),
}
contextBridge.exposeInMainWorld('jobs', jobs)
