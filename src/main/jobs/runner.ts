import { type ChildProcess, spawn } from 'node:child_process'
import { accessSync, constants } from 'node:fs'
import { constants as osConstants } from 'node:os'
import path from 'node:path'
import type { RunState } from '../../shared/jobs'

// "Run now": one manual pipeline run at a time, started as
// <repo>/.venv/bin/python -m jobcrawler run --trigger manual with an argv array
// and no shell. The CLI prints the run id as its first stdout line; Cancel sends
// SIGTERM, which the CLI turns into a cancelled run and exit code 143.

const OUTPUT_LIMIT = 8000
const RUN_ID = /^run_[A-Za-z0-9_-]{1,80}$/

export const RUN_ARGS = ['-m', 'jobcrawler', 'run', '--trigger', 'manual'] as const

export const idleRun = (): RunState => ({ running: false, runId: null, output: '', exitCode: null, error: null })

export interface RunTarget {
  /** The job-crawler checkout. */
  repo: string
  /** JOBCRAWLER_HOME for the run, so it writes the database the app reads. */
  home: string
}

export class RunManager {
  private state: RunState = idleRun()
  private child: ChildProcess | null = null
  /** The first stdout line while it is still arriving; null once read. */
  private stdoutLine: string | null = null
  private readonly onUpdate: (s: RunState) => void

  constructor(onUpdate: (s: RunState) => void) {
    this.onUpdate = onUpdate
  }

  get current(): RunState {
    return { ...this.state }
  }

  private set(next: Partial<RunState>) {
    this.state = { ...this.state, ...next }
    this.onUpdate(this.current)
  }

  private append(text: string) {
    this.set({ output: (this.state.output + text).slice(-OUTPUT_LIMIT) })
  }

  start(target: RunTarget): RunState {
    if (this.child) return this.current
    const python = path.join(target.repo, '.venv', 'bin', 'python')
    try {
      accessSync(python, constants.X_OK)
    } catch {
      this.set({ ...idleRun(), error: `No Python at ${python}. Set jobs.repoPath in Career's settings.json.` })
      return this.current
    }
    const child = spawn(python, [...RUN_ARGS], {
      cwd: target.repo,
      env: { ...process.env, JOBCRAWLER_HOME: target.home },
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    this.child = child
    this.stdoutLine = ''
    this.set({ running: true, runId: null, output: '', exitCode: null, error: null })
    child.stdout?.setEncoding('utf8')
    child.stderr?.setEncoding('utf8')
    child.stdout?.on('data', (chunk: string) => {
      if (this.stdoutLine !== null) {
        this.stdoutLine += chunk
        const nl = this.stdoutLine.indexOf('\n')
        if (nl >= 0) {
          const first = this.stdoutLine.slice(0, nl).trim()
          this.stdoutLine = null
          if (RUN_ID.test(first)) this.set({ runId: first })
        }
      }
      this.append(chunk)
    })
    child.stderr?.on('data', (chunk: string) => this.append(chunk))
    child.on('error', (e) => {
      if (this.child !== child) return
      this.child = null
      this.set({ running: false, error: `Could not start the engine: ${e.message}` })
    })
    child.on('close', (code, signal) => {
      if (this.child !== child) return
      this.child = null
      const exitCode = code ?? (signal ? 128 + (osConstants.signals[signal] ?? 0) : null)
      this.set({ running: false, exitCode })
    })
    return this.current
  }

  /** SIGTERM the running engine; it finalises the run as cancelled. */
  cancel(): void {
    this.child?.kill('SIGTERM')
  }
}
