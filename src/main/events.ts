import { EventEmitter } from 'node:events'

/** What the server announces to every connected page over /api/events.
 *  Payloads stay tiny: a page that hears "content" fetches the content itself,
 *  so a change never pushes 8 MB to each device. The two progress lines are the
 *  assistant's and the tutor's one-line status while they run. */
export interface AppEvents {
  content: []
  progress: [key: string]
  'agent-progress': [text: string]
  'tutor-progress': [text: string]
}

class Bus {
  private readonly emitter = new EventEmitter()

  constructor() {
    this.emitter.setMaxListeners(64)
  }

  on<K extends keyof AppEvents>(name: K, cb: (...args: AppEvents[K]) => void): () => void {
    this.emitter.on(name, cb as (...a: unknown[]) => void)
    return () => {
      this.emitter.off(name, cb as (...a: unknown[]) => void)
    }
  }

  emit<K extends keyof AppEvents>(name: K, ...args: AppEvents[K]): void {
    this.emitter.emit(name, ...args)
  }
}

export const bus = new Bus()
