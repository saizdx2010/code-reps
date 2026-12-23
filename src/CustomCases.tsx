import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button } from './Button'
import { Icon } from './Icon'
import { Input } from './Input'
import { startCheckRun } from './check-run'
import { blankCase, caseChecks, maxCases, maxField, readCases, supportsCases } from './custom-cases'
import type { CaseDraft } from './custom-cases'
import { startPracticeWorker } from './practice-worker'
import { repSummaryById } from './rep-index'
import type { Rep } from './rep-types'
import type { TestResult } from './runner.types'
import { useSessionPreference } from './useSessionPreference'
import { TraceCode } from './TraceCode'
import { decodeFiles } from './project-files'
import './custom-cases.css'

type Props = { rep: Rep; code: string }

/** The two practice tools: their buttons sit in the drawer's top row (`slot`), and the chosen one opens above the results. */
export default function CustomCases({ slot, ...props }: Props & { checks: TestResult[] | null; slot: HTMLElement | null }) {
  const [open, setOpen] = useState<'cases' | 'trace' | null>(null)
  if (!supportsCases(props.rep)) return null
  return (
    <div className="custom-cases">
      {slot &&
        createPortal(
          <>
            <Button variant="text" aria-expanded={open === 'cases'} onClick={() => setOpen(open === 'cases' ? null : 'cases')}>
              Custom cases <Icon name="chevron" />
            </Button>
            {!decodeFiles(props.rep.starter) && (
              <Button variant="text" aria-expanded={open === 'trace'} onClick={() => setOpen(open === 'trace' ? null : 'trace')}>
                Trace your code <Icon name="chevron" />
              </Button>
            )}
          </>,
          slot,
        )}
      {open === 'cases' && <CaseEditor {...props} />}
      {open === 'trace' && <TraceCode {...props} />}
    </div>
  )
}

function CaseEditor({ rep, code }: Props) {
  const [raw, save] = useSessionPreference<string>(`custom-cases:${rep.id}`, '')
  const rows = readCases(raw)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState<TestResult[]>([])
  const cancel = useRef<(() => void) | undefined>(undefined)
  const fields = useRef<HTMLDivElement>(null)
  const report = useRef<HTMLDivElement>(null)
  function clear() {
    cancel.current?.()
    cancel.current = undefined
    setRunning(false)
    setResults([])
    setError('')
  }
  const [testedCode, setTestedCode] = useState<string | null>(null)
  if (testedCode !== null && testedCode !== code) {
    setTestedCode(null)
    setResults([])
    setError('')
    setRunning(false)
  }
  useLayoutEffect(() => () => cancel.current?.(), [code])
  function edit(next: CaseDraft[]) {
    clear()
    save(JSON.stringify(next))
  }
  function runCases() {
    clear()
    setTestedCode(code)
    try {
      const customCases = caseChecks(rows)
      setRunning(true)
      cancel.current = startCheckRun(code, rep.id, {
        source: repSummaryById.get(rep.id)?.source,
        customCases,
        createWorker: startPracticeWorker,
        schedule: (callback, delay) => window.setTimeout(callback, delay),
        clearTimer: id => window.clearTimeout(id),
        onError: message => {
          setRunning(false)
          setError(message)
        },
        onResults: next => {
          setRunning(false)
          if (next.length !== rows.length || next.some((row, i) => row.name !== customCases[i].name)) {
            setError('Could not read the custom results. Try running them again.')
          } else setResults(next)
        },
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Check the arguments and expected results.')
    }
  }
  useLayoutEffect(() => {
    if (error || results.length) report.current?.scrollIntoView({ block: 'nearest' })
  }, [error, results])
  return (
    <div
      ref={fields}
      onKeyDown={event => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
          event.preventDefault()
          event.stopPropagation()
          if (!running) runCases()
        }
      }}
    >
      <p>
        Try <code>{rep.functionName}</code> without affecting completion. Cases stay in this tab for this profile.
      </p>
      <p>
        Enter arguments as a JSON list. Use <code>[3, 5]</code> for two numbers or <code>[[3, 5]]</code> for one array. Quote text with
        double quotes.
      </p>
      {rows.map((row, index) => (
        <fieldset key={index}>
          <legend>Case {index + 1}</legend>
          <div className="case-fields">
            {(['args', 'expected'] as const).map(field => (
              <label key={field}>
                {field === 'args' ? 'Arguments' : 'Expected result'}
                <Input
                  value={row[field]}
                  maxLength={maxField}
                  spellCheck={false}
                  onChange={event => edit(rows.map((item, i) => (i === index ? { ...item, [field]: event.target.value } : item)))}
                />
              </label>
            ))}
            <Button
              variant="text"
              aria-label={`Remove case ${index + 1}`}
              onClick={() => edit(rows.length > 1 ? rows.filter((_, i) => i !== index) : [blankCase])}
            >
              Remove
            </Button>
          </div>
        </fieldset>
      ))}
      <div className="case-actions">
        <Button
          onClick={
            running
              ? () => {
                  clear()
                  setError('Custom run stopped. Your cases are unchanged.')
                }
              : runCases
          }
        >
          {running ? 'Stop custom run' : 'Run custom cases'}
        </Button>
        {rows.length < maxCases && (
          <Button
            variant="text"
            onClick={() => {
              edit([...rows, blankCase])
              requestAnimationFrame(() => fields.current?.querySelectorAll<HTMLInputElement>('fieldset input')[rows.length * 2]?.focus())
            }}
          >
            Add case
          </Button>
        )}
      </div>
      <div ref={report} role="status">
        {running && <p>Running custom cases…</p>}
        {error && <p>{error}</p>}
        {results.map(result => (
          <p key={result.name}>
            <strong>
              {result.name} · {result.passed ? 'Passed' : 'Failed'}
            </strong>
            {!result.passed && <> {result.message}</>}
          </p>
        ))}
      </div>
    </div>
  )
}
