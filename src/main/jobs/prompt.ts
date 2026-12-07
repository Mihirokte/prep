import { spawn } from 'node:child_process'
import { accessSync, constants } from 'node:fs'
import path from 'node:path'
import { parsePromptSet, PROMPT_LIMIT } from '../../shared/jobs'
import type { RunTarget } from './runner'

// Saving the search prompt. The app never writes the Job Crawler database: it
// runs <repo>/.venv/bin/python -m jobcrawler prompt set with the text on stdin
// (an argv array, no shell), and the engine decides whether the text is a new
// version. Its last stdout line is {"id":N,"version":V,"created":bool}.

export const PROMPT_SET_ARGS = ['-m', 'jobcrawler', 'prompt', 'set'] as const

/** One agent call reads a new prompt into query_json, so allow it time. */
export const PROMPT_SET_TIMEOUT_MS = 180_000

const OUTPUT_LIMIT = 8000

export type PromptSetOutcome = { ok: true; id: number; version: number; created: boolean } | { ok: false; error: string }

/** The text the engine receives, or why there is none to send. */
export function promptInput(text: unknown): { ok: true; text: string } | { ok: false; error: string } {
  if (typeof text !== 'string') return { ok: false, error: 'The prompt must be text.' }
  const t = text.replace(/\r\n?/g, '\n').trim()
  if (!t) return { ok: false, error: 'The prompt is empty.' }
  if (t.length > PROMPT_LIMIT) return { ok: false, error: `The prompt is ${t.length} characters; the limit is ${PROMPT_LIMIT}.` }
  // NUL cannot pass through SQLite text cleanly, and other controls have no place in a prompt.
  const control = [...t].some((ch) => {
    const c = ch.charCodeAt(0)
    return (c < 32 && ch !== '\n' && ch !== '\t') || c === 127
  })
  if (control) return { ok: false, error: 'The prompt contains control characters.' }
  return { ok: true, text: t }
}

const tail = (s: string) => s.trim().split('\n').slice(-4).join('\n')

/** Run `prompt set` once. Never throws; a failure comes back as its message. */
export function setPrompt(target: RunTarget, text: unknown, timeoutMs = PROMPT_SET_TIMEOUT_MS): Promise<PromptSetOutcome> {
  const input = promptInput(text)
  if (!input.ok) return Promise.resolve(input)
  const python = path.join(target.repo, '.venv', 'bin', 'python')
  try {
    accessSync(python, constants.X_OK)
  } catch {
    return Promise.resolve({ ok: false, error: `No Python at ${python}. Set jobs.repoPath in Career's settings.json.` })
  }
  return new Promise((resolve) => {
    let stdout = ''
    let stderr = ''
    let settled = false
    const done = (r: PromptSetOutcome) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(r)
    }
    const child = spawn(python, [...PROMPT_SET_ARGS], {
      cwd: target.repo,
      env: { ...process.env, JOBCRAWLER_HOME: target.home },
      shell: false,
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    const timer = setTimeout(() => {
      child.kill('SIGTERM')
      done({ ok: false, error: `The engine did not answer within ${Math.round(timeoutMs / 1000)} s; the prompt was not saved.` })
    }, timeoutMs)
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', (c: string) => {
      stdout = (stdout + c).slice(-OUTPUT_LIMIT)
    })
    child.stderr.on('data', (c: string) => {
      stderr = (stderr + c).slice(-OUTPUT_LIMIT)
    })
    child.on('error', (e) => done({ ok: false, error: `Could not start the engine: ${e.message}` }))
    child.on('close', (code) => {
      const reply = parsePromptSet(stdout)
      if (code === 0 && reply) done({ ok: true, ...reply })
      else if (code === 0) done({ ok: false, error: `The engine's reply was not understood: ${tail(stdout) || 'no output'}` })
      else done({ ok: false, error: `prompt set exited with code ${code ?? 'none'}: ${tail(stderr) || tail(stdout) || 'no output'}` })
    })
    // A child that exits before reading stdin raises EPIPE here; its exit code says why.
    child.stdin.on('error', (e) => {
      stderr += `\n(stdin: ${e.message})`
    })
    child.stdin.end(input.text)
  })
}
