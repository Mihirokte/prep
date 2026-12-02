import { jobsBridge } from '../../jobs/api'
import { useRunState } from '../../jobs/store'
import { Button } from '../../ui/button'
import { CodeBlock } from '../../ui/layout'

/** Run now / Cancel, for the page header. One manual run at a time. */
export function RunButtons() {
  const run = useRunState()
  const api = jobsBridge()
  if (!api) return null
  return run?.running ? (
    <Button variant="secondary" onClick={() => void api.cancel()}>
      Cancel run
    </Button>
  ) : (
    <Button onClick={() => void api.runNow()}>Run now</Button>
  )
}

/** What the manual run is doing: its id, the engine's output, how it ended. */
export function RunOutput() {
  const run = useRunState()
  if (!run || (!run.running && !run.output && !run.error && run.exitCode === null)) return null
  const ended =
    run.exitCode === null
      ? null
      : run.exitCode === 0
        ? 'The manual run finished.'
        : run.exitCode === 143
          ? 'The manual run was cancelled.'
          : `The manual run exited with code ${run.exitCode}.`
  return (
    <div className="mt-4 space-y-2" aria-live="polite">
      <p className="label">
        {run.running ? (run.runId ? `Running ${run.runId}…` : 'Starting the engine…') : ended}
        {run.error && <span className="text-danger"> {run.error}</span>}
      </p>
      {(run.running || run.output) && <CodeBlock value={run.output || 'Waiting for output…'} label="Engine output" maxHeight={180} />}
    </div>
  )
}
