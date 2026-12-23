import { useLayoutEffect, useRef, useState } from 'react'
import { Button } from './Button'
import { Input, Select } from './Input'
import { startCheckRun } from './check-run'
import { maxField, parseArguments, readCases } from './custom-cases'
import { startPracticeWorker } from './practice-worker'
import { repSummaryById } from './rep-index'
import type { Rep } from './rep-types'
import type { TestResult } from './runner.types'
import { isRecording, stepLimit, type Recording } from './trace-recording'
import { useSessionPreference } from './useSessionPreference'

type Props = { rep: Rep; code: string; checks: TestResult[] | null }

export function TraceCode({ rep, code, checks }: Props) {
  const start = useRef<HTMLButtonElement>(null)
  const [drafts] = useSessionPreference<string>(`custom-cases:${rep.id}`, '')
  const examples = readCases(drafts).flatMap((row, index) =>
    row.args.trim() ? [{ label: `Custom case ${index + 1}`, args: row.args, expected: row.expected }] : [],
  )
  // Check inputs are available only after the learner has run the authored checks.
  const cases = (checks ?? []).flatMap(result => {
    const check = rep.checks.find(item => item.name === result.name)
    return check ? [{ label: check.name, args: JSON.stringify(check.input), expected: JSON.stringify(check.expected) }] : []
  })
  const choices = [...cases, ...examples]
  const [selected, setSelected] = useState(() => {
    const failed = checks?.find(row => !row.passed)
    return String(
      Math.max(
        0,
        choices.findIndex(choice => choice.label === failed?.name),
      ),
    )
  })
  const [own, setOwn] = useSessionPreference<string>(`trace-args:${rep.id}`, '')
  const choice = choices[Number(selected)]
  const args = choice?.args ?? own
  return (
    <section className="own-trace" aria-label="Trace your code">
      <p>
        Replay one call to <code>{rep.functionName}</code>. This leaves your check results unchanged.
      </p>
      {!!choices.length && (
        <label>
          Trace input
          <Select value={selected} onChange={event => setSelected(event.target.value)}>
            {choices.map((item, index) => (
              <option key={index} value={index}>
                {item.label}
              </option>
            ))}
            <option value="own">My own arguments</option>
          </Select>
        </label>
      )}
      {choice ? (
        <p>
          Arguments <code>{args}</code>
        </p>
      ) : (
        <label>
          Arguments as a JSON list
          <Input
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                event.stopPropagation()
                start.current?.click()
              }
            }}
            value={own}
            onChange={event => setOwn(event.target.value)}
            maxLength={maxField}
            spellCheck={false}
            placeholder="[[3, 5]] for one array"
          />
        </label>
      )}
      <TraceRun
        startButton={start}
        key={JSON.stringify([code, selected, args])}
        code={code}
        rep={rep}
        args={args}
        expected={choice?.expected}
      />
    </section>
  )
}

function TraceRun({
  code,
  rep,
  args,
  expected,
  startButton,
}: {
  startButton: React.Ref<HTMLButtonElement>
  code: string
  rep: Rep
  args: string
  expected?: string
}) {
  const [recording, setRecording] = useState<Recording | null>(null)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const cancel = useRef<(() => void) | undefined>(undefined)
  useLayoutEffect(() => () => cancel.current?.(), [])
  function fail(message: string) {
    setRunning(false)
    setError(message)
  }
  function start() {
    setError('')
    setRecording(null)
    try {
      const traceInput = parseArguments(args, 'Trace')
      setRunning(true)
      cancel.current = startCheckRun(code, rep.id, {
        traceInput,
        source: repSummaryById.get(rep.id)?.source,
        createWorker: startPracticeWorker,
        schedule: (callback, delay) => window.setTimeout(callback, delay),
        clearTimer: id => window.clearTimeout(id),
        onError: fail,
        onResults: (_, reply) => {
          if (!isRecording(reply.recording, code.split(/\r\n?|\n|\u2028|\u2029/)))
            return fail('The trace could not be read. Try recording it again.')
          setRecording(reply.recording)
          setRunning(false)
        },
      })
    } catch (reason) {
      fail(reason instanceof Error ? reason.message : 'Check your arguments.')
    }
  }
  return (
    <>
      <Button
        ref={running ? undefined : startButton}
        onClick={
          running
            ? () => {
                cancel.current?.()
                fail('Trace stopped. Your code is unchanged.')
              }
            : start
        }
      >
        {running ? 'Stop trace' : 'Record trace'}
      </Button>
      {error && <p role="status">{error}</p>}
      {recording && <Replay recording={recording} code={code} expected={expected} />}
    </>
  )
}

function Replay({ recording, code, expected }: { recording: Recording; code: string; expected?: string }) {
  const [index, setIndex] = useState(0)
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    panel.current?.focus({ preventScroll: true })
    panel.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [])
  const { steps, outcome, truncated } = recording
  const step = steps[index]
  const previous = steps[index - 1]
  const line = step && code.split(/\r\n?|\n|\u2028|\u2029/)[step.line]
  const go = (next: number) => {
    setIndex(Math.max(0, Math.min(steps.length, next)))
    panel.current?.focus({ preventScroll: true })
  }
  const move = (delta: number) => go(index + delta)
  return (
    <div
      ref={panel}
      className="own-replay"
      role="region"
      aria-label="Recorded steps"
      aria-keyshortcuts="ArrowLeft ArrowRight"
      tabIndex={0}
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault()
          event.stopPropagation()
          move(event.key === 'ArrowRight' ? 1 : -1)
        }
      }}
    >
      <div className="case-actions">
        <Button disabled={!index} onClick={() => move(-1)}>
          Previous
        </Button>
        <Button disabled={!step} onClick={() => move(1)}>
          {index === steps.length - 1 ? 'Result' : 'Next'}
        </Button>
        {step && index < steps.length - 1 && (
          <Button variant="text" onClick={() => go(steps.length)}>
            Jump to result
          </Button>
        )}
        {!step && steps.length > 0 && (
          <Button variant="text" onClick={() => go(0)}>
            Restart
          </Button>
        )}
      </div>
      {truncated && <p>Only the first {stepLimit} steps were recorded. The result is from the full run.</p>}
      <div aria-live="polite">
        {step ? (
          <>
            <strong>
              Step {index + 1} of {steps.length} · Before line {step.line + 1}, column {step.column + 1}
            </strong>
            <pre>
              <code>
                {line.slice(0, step.column)}
                <mark>{line.slice(step.column, step.end)}</mark>
                {line.slice(step.end)}
              </code>
            </pre>
            <dl>
              {Object.entries(step.vars).map(([name, text]) => {
                const changed = previous && (!Object.hasOwn(previous.vars, name) || previous.vars[name] !== text)
                return (
                  <div key={name}>
                    <dt>
                      <code>{name}</code> {changed && <span>{Object.hasOwn(previous.vars, name) ? 'Changed' : 'New'}</span>}
                    </dt>
                    <dd>
                      <code>{text}</code>
                    </dd>
                  </div>
                )
              })}
            </dl>
          </>
        ) : (
          <>
            <strong>Result</strong>
            <pre>{outcome}</pre>
            {expected && (
              <p>
                Expected <code>{expected}</code>
              </p>
            )}
          </>
        )}
      </div>
      {step && <p>Use ← and → to step. Values are shown before each statement. Long values are shortened.</p>}
    </div>
  )
}
