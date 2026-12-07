import { jobsBridge } from '../../jobs/api'
import { useRunState } from '../../jobs/store'
import { Button } from '../../ui/button'
import { CodeBlock } from '../../ui/layout'
import { usePhoneLayout, WRAP_CODE } from './common'

/** Run now / Cancel, for the page header. One manual run at a time. */
export function RunButtons() {
  const run = useRunState()
  const api = jobsBridge()
  const phone = usePhoneLayout()
  if (!api) return null
  const size = phone ? 'lg' : 'default'
  return run?.running ? (
    <Button variant="secondary" size={size} onClick={() => void api.cancel()}>
      Cancel run
    </Button>
  ) : (
    <Button size={size} onClick={() => void api.runNow()}>
      Run now
    </Button>
  )
}

/** What the manual run is doing: its id, the engine's output, how it ended. */
export function RunOutput() {
  const run = useRunState()
  const phone = usePhoneLayout()
  if (!run || (!run.running && !run.output && !run.error && run.exitCode === null)) return null
  const ended =
    run.exitCode === null
      ? null
      : run.exitCode === 0
        ? 'The manual run finished.'
        : run.exitCode === 143
          ? 'The manual run was cancelled.'
          : `The manual run exited with code ${run.exitCode}.`
  const wrap = phone ? WRAP_CODE : undefined
  return (
    <div className="mt-4 space-y-2" aria-live="polite">
      <p className="label [overflow-wrap:anywhere]">
        {run.running ? (run.runId ? `Running ${run.runId}…` : 'Starting the engine…') : ended}
        {run.error && <span className="text-danger"> {run.error}</span>}
      </p>
      {run.running ? (
        <CodeBlock className={wrap} value={run.output || 'Waiting for output…'} label="Engine output" maxHeight={180} />
      ) : (
        run.output && (
          // A finished run's output stays one click away instead of pushing the page down.
          <details>
            <summary className="label cursor-pointer">Engine output</summary>
            <CodeBlock className={`mt-2 ${wrap ?? ''}`} value={run.output} label="Engine output" maxHeight={180} />
          </details>
        )
      )}
    </div>
  )
}
