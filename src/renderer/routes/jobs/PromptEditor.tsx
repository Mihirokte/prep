import type { KeyboardEvent } from 'react'
import { activePrompt, localText, promptChanged, PROMPT_LIMIT, promptTitle, queryFacets, shortDate, type PromptVersion, type QueryFacet } from '../../../shared/jobs'
import { jobsBridge } from '../../jobs/api'
import { savePromptDraft, setPromptDraft, usePromptDraft, usePromptSave, useRunState } from '../../jobs/store'
import { Button } from '../../ui/button'
import { StatusChip } from '../../ui/layout'
import { Textarea } from '../../ui/textarea'
import { usePhoneLayout } from './common'

// The first thing in Jobs: one text box with the search prompt. Save is live
// only when the text changed; the engine (prompt set) decides the version.
// Runs always use the active prompt.

export const PROMPT_FIELD_ID = 'jobs-prompt'

export function PromptEditor({ prompts, promptsReady }: { prompts: PromptVersion[]; promptsReady: boolean }) {
  const active = activePrompt(prompts)
  const draft = usePromptDraft()
  const save = usePromptSave()
  const run = useRunState()
  const api = jobsBridge()
  const phone = usePhoneLayout()
  const size = phone ? 'lg' : 'default'
  const value = draft ?? active?.text ?? ''
  const changed = promptChanged(value, active)
  const running = run?.running === true
  const next = Math.max(0, ...prompts.map((p) => p.version)) + 1
  const facets = active ? queryFacets(active.queryJson) : []

  const doSave = (andRun: boolean) => {
    if (!changed || save.saving || (andRun && running)) return
    void savePromptDraft(value, andRun).then((r) => {
      // A new version: show its results.
      if (r?.ok && window.location.hash !== '#/jobs') window.location.hash = '/jobs'
    })
  }
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(e.metaKey || e.ctrlKey)) return
    if (e.key === 's') {
      e.preventDefault()
      doSave(false)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (changed) doSave(true)
      else if (!running) void api?.runNow()
    }
  }

  let status: { text: string; tone?: 'danger' } = {
    text: active ? `Runs use ${promptTitle(active.version)}.` : 'Write what you are looking for, then save it.',
  }
  if (save.saving) status = { text: 'Saving. The engine reads a new prompt with one agent call, which can take a minute.' }
  else if (save.result && !save.result.ok) status = { text: `Not saved: ${save.result.error}`, tone: 'danger' }
  else if (save.result?.ok)
    status = {
      text: save.result.created
        ? `Saved as ${promptTitle(save.result.version)}.${save.result.run?.running ? ' The run has started.' : ''}`
        : `No change: this is already ${promptTitle(save.result.version)}.`,
    }
  else if (changed) status = { text: `Unsaved changes. Saving keeps them as ${promptTitle(next)}.` }

  return (
    <section aria-labelledby="prompt-label" className={phone ? 'panel px-4 py-4' : 'panel px-5 py-4'}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <label id="prompt-label" htmlFor={PROMPT_FIELD_ID} className="text-[16px] leading-6 font-semibold text-ink">
          Search prompt
        </label>
        {active && (
          <span className="flex items-center gap-2">
            <span className="label num" title={localText(active.createdAt)}>
              {promptTitle(active.version)} · saved {shortDate(active.createdAt)}
            </span>
            <StatusChip tone="accent" dot={false}>
              active
            </StatusChip>
          </span>
        )}
      </div>
      <p id="prompt-help" className="label mt-1 max-w-[70ch]">
        The kind of role and company you want, in your own words. Every saved change becomes a new version with its own results.
      </p>
      <Textarea
        id={PROMPT_FIELD_ID}
        aria-describedby="prompt-help prompt-status"
        className="mt-3 max-h-[50vh] min-h-24 text-[16px] leading-6 [field-sizing:content]"
        value={value}
        maxLength={PROMPT_LIMIT}
        spellCheck
        onChange={(e) => setPromptDraft(e.target.value)}
        onKeyDown={onKey}
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <p id="prompt-status" role="status" className={status.tone === 'danger' ? 'label text-danger' : 'label'}>
          {status.text}
          {value.length > PROMPT_LIMIT * 0.8 && <span className="num"> {value.length}/{PROMPT_LIMIT} characters.</span>}
        </p>
        {/* On the phone the two actions share the full width at 44px, in thumb reach under the field. */}
        <div className={phone ? 'grid w-full grid-cols-2 gap-2' : 'flex flex-wrap items-center gap-2'}>
          {!phone && <span className="caption mr-1 hidden sm:inline">⌘S save · ⌘↩ save and run</span>}
          <Button variant="secondary" size={size} disabled={!changed || save.saving} onClick={() => doSave(false)}>
            {save.saving && !save.andRun ? 'Saving…' : 'Save'}
          </Button>
          {running ? (
            <Button variant="secondary" size={size} onClick={() => void api?.cancel()}>
              Cancel run
            </Button>
          ) : changed ? (
            <Button size={size} disabled={save.saving} onClick={() => doSave(true)}>
              {save.saving && save.andRun ? 'Saving…' : 'Save and run'}
            </Button>
          ) : (
            <Button size={size} disabled={save.saving || !active} onClick={() => void api?.runNow()}>
              Run now
            </Button>
          )}
        </div>
      </div>
      {!promptsReady ? (
        <p className="label mt-4 border-t border-hair pt-4">
          This database is from before prompts. Update the engine and run <span className="font-mono">python -m jobcrawler migrate</span>; it seeds Prompt 1 from your profile.
        </p>
      ) : (
        active &&
        (phone ? (
          // On the phone the reading folds away, so the results start sooner.
          <details className="mt-4 border-t border-hair pt-3">
            <summary className="flex min-h-11 cursor-pointer items-center text-[14px] leading-5 font-semibold text-ink">
              How the engine reads {promptTitle(active.version)}
            </summary>
            <Facets facets={facets} />
          </details>
        ) : (
          <div className="mt-4 border-t border-hair pt-4">
            <p className="text-[14px] leading-5 font-semibold text-ink">
              How the engine reads {promptTitle(active.version)}
              {changed && <span className="label font-normal"> · save to have it read your changes</span>}
            </p>
            <Facets facets={facets} />
          </div>
        ))
      )}
    </section>
  )
}

/** The engine's structured reading of the active prompt, as labelled chips. */
function Facets({ facets }: { facets: QueryFacet[] }) {
  if (facets.length === 0) return <p className="label mt-1">No structured reading recorded for this version.</p>
  return (
    <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
      {facets.map((f) => (
        <div key={f.key} className="flex min-w-0 flex-wrap items-center gap-1.5">
          <dt className="label mr-1">{f.label}</dt>
          {f.values.map((v) => (
            <dd key={v} className="inline-flex h-6 items-center rounded-full border border-hair-strong bg-surface px-2.5 text-[12px] leading-4 font-medium text-ink">
              {v}
            </dd>
          ))}
        </div>
      ))}
    </dl>
  )
}
