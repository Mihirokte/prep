import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { mergeProgress } from '../progressFile'

// Unified progress store. Lessons are read/unread (+ optional bookmark);
// problems keep the richer attempted/solved/revisit + code + notes model.

export type LessonStatus = 'unread' | 'read'
export type ProblemStatus = 'none' | 'attempted' | 'solved' | 'revisit'

export interface LessonProgress {
  status: LessonStatus
  notes?: string
  updatedAt: string
}

export interface ProblemProgress {
  status: ProblemStatus
  notes?: string
  code?: string
  /** ISO time the problem was first marked solved. */
  solvedAt?: string
  /** Seconds spent on the problem page timer. */
  seconds?: number
  updatedAt: string
}

/** One self-check card in the Leitner box system. */
export interface RecallCard {
  box: number
  /** ISO time the card is next due. */
  due: string
  seen: number
  /** ISO time of the last review, so a reset can tell old cards from new ones. */
  updatedAt?: string
}

export interface ProgressState {
  lessons: Record<string, LessonProgress>
  problems: Record<string, ProblemProgress>
  recall: Record<string, RecallCard>
  /** ISO time progress was last reset; records not newer than it are dropped on merge. */
  resetAt?: string
}

/** Days until a card returns, by box. Box 0 is "again": due immediately. */
export const RECALL_DAYS = [0, 1, 3, 7, 16, 35]

const initialState: ProgressState = { lessons: {}, problems: {}, recall: {} }

const now = () => new Date().toISOString()

/** An imported file is a deliberate restore, so records from before the last
 *  reset count as written just after it: they survive the reset, and anything
 *  written since the reset still wins over them. */
function afterReset(file: ProgressState, resetAt: string | undefined): ProgressState {
  if (!resetAt) return file
  const floor = Date.parse(resetAt)
  const just = new Date(floor + 1).toISOString()
  const lift = <V extends { updatedAt?: string }>(rs: Record<string, V>) =>
    Object.fromEntries(Object.entries(rs).map(([id, r]) => [id, (Date.parse(r.updatedAt ?? '') || 0) > floor ? r : { ...r, updatedAt: just }]))
  return { lessons: lift(file.lessons), problems: lift(file.problems), recall: lift(file.recall ?? {}) }
}

export const progressSlice = createSlice({
  name: 'progress',
  initialState,
  reducers: {
    setLessonStatus(state, action: PayloadAction<{ id: string; status: LessonStatus }>) {
      const cur = state.lessons[action.payload.id] ?? { status: 'unread', updatedAt: '' }
      state.lessons[action.payload.id] = { ...cur, status: action.payload.status, updatedAt: now() }
    },
    setLessonNotes(state, action: PayloadAction<{ id: string; notes: string }>) {
      const cur = state.lessons[action.payload.id] ?? { status: 'unread', updatedAt: '' }
      state.lessons[action.payload.id] = { ...cur, notes: action.payload.notes, updatedAt: now() }
    },
    setProblemStatus(state, action: PayloadAction<{ id: string; status: ProblemStatus }>) {
      const cur = state.problems[action.payload.id] ?? { status: 'none', updatedAt: '' }
      const solvedAt = action.payload.status === 'solved' ? (cur.solvedAt ?? now()) : cur.solvedAt
      state.problems[action.payload.id] = { ...cur, status: action.payload.status, solvedAt, updatedAt: now() }
    },
    addProblemTime(state, action: PayloadAction<{ id: string; seconds: number }>) {
      const cur = state.problems[action.payload.id] ?? { status: 'none', updatedAt: '' }
      state.problems[action.payload.id] = { ...cur, seconds: (cur.seconds ?? 0) + action.payload.seconds, updatedAt: now() }
    },
    rateRecall(state, action: PayloadAction<{ id: string; good: boolean }>) {
      state.recall ??= {}
      const cur = state.recall[action.payload.id] ?? { box: 0, due: '', seen: 0 }
      const box = action.payload.good ? Math.min(cur.box + 1, RECALL_DAYS.length - 1) : 0
      const due = new Date(Date.now() + RECALL_DAYS[box] * 86400000).toISOString()
      state.recall[action.payload.id] = { box, due, seen: cur.seen + 1, updatedAt: now() }
    },
    setProblemNotes(state, action: PayloadAction<{ id: string; notes: string }>) {
      const cur = state.problems[action.payload.id] ?? { status: 'none', updatedAt: '' }
      state.problems[action.payload.id] = { ...cur, notes: action.payload.notes, updatedAt: now() }
    },
    setProblemCode(state, action: PayloadAction<{ id: string; code: string }>) {
      const cur = state.problems[action.payload.id] ?? { status: 'none', updatedAt: '' }
      state.problems[action.payload.id] = { ...cur, code: action.payload.code, updatedAt: now() }
    },
    /** Import a progress file: merges into current progress (see mergeProgress),
     *  and restores records from before the last reset. */
    importAll(state, action: PayloadAction<ProgressState>) {
      return mergeProgress(state, afterReset(action.payload, state.resetAt))
    },
    /** Take in what another device wrote: newer records win, and a newer reset
     *  empties this window too. */
    syncFrom(state, action: PayloadAction<ProgressState>) {
      return mergeProgress(state, action.payload)
    },
    /** Empty progress as of the given reset time (from progress:reset). */
    resetAll(_state, action: PayloadAction<string | undefined>) {
      return { ...initialState, resetAt: action.payload ?? now() }
    },
  },
})

export const {
  setLessonStatus,
  setLessonNotes,
  setProblemStatus,
  addProblemTime,
  rateRecall,
  setProblemNotes,
  setProblemCode,
  importAll,
  syncFrom,
  resetAll,
} = progressSlice.actions

export default progressSlice.reducer
