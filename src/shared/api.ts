import type { MemoryNote } from './memory'
import type { Change } from './ops'
import type { SourceRef } from './sources'
import type { Content } from './types'
import type { CodeReview, QuestionSet } from './tutor'

// The bridge the preload script exposes as `window.prep`. Types only — the
// renderer never sees ipcRenderer, Node, or the file system directly.

export interface TranscriptEntry {
  role: 'user' | 'assistant' | 'applied'
  text: string
}

/** Where the reader was when they asked: a passage they selected on a page. */
export type AskContext =
  | {
      kind: 'lesson'
      courseKey: string
      lessonId: string
      /** The selected text, as shown on the page. */
      quote: string
    }
  | { kind: 'page'; route: string; quote: string }

/** Memory changes a command made, shown under its reply. */
export interface MemoryDelta {
  remembered?: MemoryNote[]
  forgotten?: string[]
}

export type AgentResult =
  | ({ kind: 'answer'; reply: string; sources?: SourceRef[] } & MemoryDelta)
  | ({ kind: 'proposal'; id: string; reply: string; changes: Change[]; sources?: SourceRef[] } & MemoryDelta)
  | { kind: 'error'; message: string }

export type ApplyResult = { ok: true; summary: string } | { ok: false; error: string }

export interface AgentStatus {
  /** Path of the agy CLI, or null when it cannot be found. */
  agyPath: string | null
  /** How many applied change sets can be undone. */
  undoable: number
  busy: boolean
}

export type MenuEvent = 'palette' | 'assistant' | 'home' | 'sidebar'

export type TutorQuestionsResult = { ok: true; set: QuestionSet; attempts: number; dropped: number } | { ok: false; error: string }
export type TutorVerifyResult = { ok: true; review: CodeReview; cached: boolean } | { ok: false; error: string }

export interface PrepApi {
  content: {
    get(): Promise<Content>
    /** Fires with the new store after every applied change or undo. */
    onChanged(cb: (content: Content) => void): () => void
  }
  progress: {
    get(key: string): Promise<string | null>
    set(key: string, value: string): Promise<void>
    remove(key: string): Promise<void>
    /** Mac only: empty the progress on every device; resolves with the reset time. */
    reset?(): Promise<string>
    /** Fires with the key after any device wrote it (and with '*' after a phone reconnects). */
    onChanged(cb: (key: string) => void): () => void
  }
  agent: {
    run(request: { message: string; transcript: TranscriptEntry[]; context?: AskContext }): Promise<AgentResult>
    cancel(): Promise<void>
    apply(proposalId: string): Promise<ApplyResult>
    discard(proposalId: string): Promise<void>
    undo(): Promise<ApplyResult>
    status(): Promise<AgentStatus>
    /** Fires with a one-line status while a command runs (reading sources, slices done). */
    onProgress(cb: (text: string) => void): () => void
    /** What the assistant remembers about the learner. */
    memory(): Promise<MemoryNote[]>
    forget(id: string): Promise<void>
  }
  /** Lesson questions and code review, run through the LangGraph tutor. */
  tutor: {
    questions(lessonId: string): Promise<QuestionSet | null>
    generate(lessonId: string): Promise<TutorQuestionsResult>
    clearQuestions(lessonId: string): Promise<void>
    verify(problemId: string, code: string): Promise<TutorVerifyResult>
    cancel(): Promise<void>
    onProgress(cb: (text: string) => void): () => void
  }
  onMenu(cb: (event: MenuEvent) => void): () => void
}
