import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import type { Rep } from './rep-types.ts'
import { Button } from './Button'
import { Select } from './Input'
import { debugQuestion, passingExamples } from './debug-check.ts'
import { Icon } from './Icon'
import type { ResultTable, TestResult } from './runner.types'
import { describeDifference } from './value-diff.ts'

// A failed check's details: loaded with the first failure, so passing runs and startup never pay for them.
const SqlPlan = lazy(() =>
  import('./SqlResults')
    .then(module => ({ default: module.SqlPlan }))
    .catch(() => ({ default: ({ lines }: { lines: string[] }) => <pre>{lines.join('\n')}</pre> })),
)
const SqlComparison = lazy(() =>
  import('./SqlResults')
    .then(module => ({ default: module.SqlComparison }))
    .catch(() => ({
      default: ({ table }: { table: ResultTable; stale: boolean }) => <p>{[table.columnNote, table.first].filter(Boolean).join(' ')}</p>,
    })),
)

function formatValue(value: string) {
  try {
    return JSON.stringify(JSON.parse(value), null, 2)
  } catch {
    return value
  }
}

function ValueDifference({ value, other }: { value: string; other: string }) {
  const lines = formatValue(value).split('\n')
  const comparison = formatValue(other).split('\n')
  return (
    <pre>
      {lines.map((line, index) => (
        <span key={index} className={line === comparison[index] ? '' : 'diff-line'}>
          {line}
          {index < lines.length - 1 ? '\n' : ''}
        </span>
      ))}
    </pre>
  )
}

/** What went wrong, the expected and actual values, and the input for one failed check. */
type FailureProps = { result: TestResult; stale: boolean; rep?: Rep; results: TestResult[] }

export function FailedCheck({ result, stale, rep, results }: FailureProps) {
  return (
    <>
      <summary>{result.name}</summary>
      {result.input?.startsWith('Starting data: ') && <p className="sql-starting">{result.input}</p>}
      {!!result.tables?.length && (
        <Suspense fallback={<p className="utility-note">Loading the row comparison…</p>}>
          {result.tables.map(table => (
            <SqlComparison key={table.label} table={table} stale={stale} />
          ))}
        </Suspense>
      )}
      {result.plan && (
        <Suspense fallback={<pre>{result.plan.join('\n')}</pre>}>
          <SqlPlan lines={result.plan} />
        </Suspense>
      )}
      {/* What went wrong comes first, in one sentence; then the values, then the call that produced them. */}
      {/* SQLite checks compare rows in their own tables, so only plain values get a sentence. */}
      {result.expected !== undefined && result.actual !== undefined && !result.tables?.length && (
        <DifferenceNote expected={result.expected} actual={result.actual} />
      )}
      {result.message &&
        (!result.tables?.length || result.plan) &&
        !(result.expected !== undefined && result.message.startsWith('Expected ')) && (
          <p className={result.actual === undefined && !result.tables?.length ? 'value-error' : undefined}>{result.message}</p>
        )}
      {/* Code that threw returned nothing to compare, so only the expected value follows the error. */}
      {result.expected !== undefined && result.actual === undefined && (
        <div className="check-input">
          <span className="field-label">Expected</span>
          <pre>{result.expected}</pre>
        </div>
      )}
      {result.expected !== undefined && result.actual !== undefined && (
        <div className="value-comparison">
          <div>
            <span className="field-label">Expected</span>
            <ValueDifference value={result.expected} other={result.actual} />
          </div>
          <div>
            <span className="field-label">{stale ? 'Actual (last run)' : 'Actual'}</span>
            <ValueDifference value={result.actual} other={result.expected} />
          </div>
        </div>
      )}
      {result.input && !result.input.startsWith('Starting data: ') && (
        <div className="check-input">
          <span className="field-label">Input</span>
          <pre>{result.input}</pre>
        </div>
      )}
      {!stale && <DebugHelp result={result} rep={rep} results={results} />}
    </>
  )
}

/** The difference in one sentence, beside the marked lines: words, never colour alone. */
function DifferenceNote({ expected, actual }: { expected: string; actual: string }) {
  const difference = describeDifference(expected, actual)
  return difference ? <p className="value-difference">{difference}</p> : null
}

function DebugHelp({ result, rep, results }: Omit<FailureProps, 'stale'>) {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (open) panel.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [open])
  const examples = open ? passingExamples(rep, results) : []
  const example = examples.find(check => check.name === selected) ?? examples[0]
  return (
    <div className="debug-help" ref={panel}>
      <Button variant="text" aria-expanded={open} onClick={() => setOpen(!open)}>
        Help me debug <Icon name="chevron" />
      </Button>
      {open && (
        <>
          <p>{debugQuestion(result, rep)}</p>
          {example && rep && (
            <>
              <label>
                Compare with a passing check
                <Select value={example.name} onChange={event => setSelected(event.target.value)}>
                  {examples.map(check => (
                    <option key={check.name}>{check.name}</option>
                  ))}
                </Select>
              </label>
              <pre>
                {rep.functionName}({example.input.map(value => JSON.stringify(value)).join(', ')}){'\n'}Expected{' '}
                {JSON.stringify(example.expected)}
              </pre>
              <p>Where do the two inputs first take different paths through your code?</p>
            </>
          )}
          <p>Make one change. Predict which checks will pass, then run them again.</p>
        </>
      )}
    </div>
  )
}
