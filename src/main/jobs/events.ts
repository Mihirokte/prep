import { EventEmitter } from 'node:events'
import type { RunState } from '../../shared/jobs'

// What the Jobs side announces to the phone's event stream: the database
// changed (a page re-reads the snapshot), and the manual run's state as it
// streams. The Mac window hears the same through Electron IPC.

export interface JobsEvents {
  changed: []
  run: [state: RunState]
}

const emitter = new EventEmitter()
emitter.setMaxListeners(16)

export const jobsEvents = {
  on<K extends keyof JobsEvents>(name: K, cb: (...args: JobsEvents[K]) => void): () => void {
    emitter.on(name, cb as (...a: unknown[]) => void)
    return () => {
      emitter.off(name, cb as (...a: unknown[]) => void)
    }
  },
  emit<K extends keyof JobsEvents>(name: K, ...args: JobsEvents[K]): void {
    emitter.emit(name, ...args)
  },
}
