import { useCallback, useEffect, useRef, useState } from 'react'
import { startCheckRun } from './check-run'
import { releaseSpareWorker, takeCheckWorker, warmCheckWorker } from './practice-worker'
import { repIndex } from './catalog-index'
import type { Rep } from './rep-types'
import type { TestResult } from './runner.types'

/**
 * Owns one rep's check run: its results, error, and notice. Only the latest run may report; stopping or
 * replacing a run cancels it, so a stale worker or frame cannot overwrite newer feedback.
 */
export function useCheckRun() {
  const [results, setResults] = useState<TestResult[] | null>(null)
  // The last run's results after the code changed. Kept only as a reference for the learner; never a pass.
  const [staleResults, setStaleResults] = useState<TestResult[] | null>(null)
  const [previous, setPrevious] = useState<TestResult[] | null>(null)
  const [runError, setRunError] = useState('')
  const [running, setRunning] = useState(false)
  // A SQLite rep's engine loads before its checks run; the drawer says so instead of "Running checks".
  const [loadingEngine, setLoadingEngine] = useState(false)
  const [runNotice, setRunNotice] = useState('')
  const cancelRunRef = useRef<(() => void) | null>(null)
  // The rep whose checks a spare worker should prepare next. Frontend reps run in a frame and need no spare.
  const workerRepRef = useRef<string | null>(null)
  const sourceOf = (repId: string) => repIndex.find(item => item.id === repId)?.source ?? ''

  useEffect(() => {
    const activeRun = cancelRunRef
    return () => {
      activeRun.current?.()
      releaseSpareWorker()
    }
  }, [])

  /** Starts a worker for this rep ahead of Run, so pressing Run does not wait for the checker to load. */
  const prepare = useCallback((rep: Rep, repId: string) => {
    workerRepRef.current = rep.format === 'frontend' ? null : repId
    if (workerRepRef.current) warmCheckWorker(workerRepRef.current, sourceOf(workerRepRef.current))
    else releaseSpareWorker()
  }, [])

  // Each run uses its worker once, so the next spare starts after a run ends.
  function rewarm() {
    if (workerRepRef.current) warmCheckWorker(workerRepRef.current, sourceOf(workerRepRef.current))
  }

  function stop() {
    const wasRunning = Boolean(cancelRunRef.current)
    cancelRunRef.current?.()
    cancelRunRef.current = null
    if (wasRunning) rewarm()
    setRunning(false)
    setLoadingEngine(false)
  }

  /** Stops checks at the learner's request. The draft is untouched. */
  function cancel() {
    stop()
    setRunNotice('Checks stopped. Your code is unchanged; run again when you are ready.')
  }

  /** Clears every result for a new rep or attempt. */
  function reset() {
    setPrevious(null)
    stop()
    setResults(null)
    setStaleResults(null)
    setRunError('')
    setRunNotice('')
  }

  /**
   * Edited code makes the verdict obsolete: stop any run and clear the results, so nothing stale counts as a pass.
   * The last results stay visible as an out-of-date reference, so the failing input is still there while it is fixed.
   */
  function invalidate() {
    if (running || results || runError) setRunNotice('Your code changed. Run checks again to check this version.')
    if (results) setStaleResults(results)
    stop()
    setResults(null)
    setRunError('')
  }

  function run(code: string, rep: Rep, repId: string) {
    const last = results ?? staleResults
    reset()
    setPrevious(last && !last.some(row => row.sqlError) ? last : previous)
    setRunning(true)
    if (rep.format === 'frontend') {
      let cancelled = false
      let cancelFrame = () => {}
      cancelRunRef.current = () => {
        cancelled = true
        cancelFrame()
      }
      void import('./frontend-run')
        .then(({ startFrontendRun }) => {
          if (cancelled) return
          cancelFrame = startFrontendRun(
            code,
            rep,
            nextResults => {
              setRunning(false)
              setResults(nextResults)
            },
            message => {
              setRunning(false)
              setRunError(message)
            },
          )
        })
        .catch(() => {
          if (!cancelled) {
            setRunning(false)
            setRunError('Browser checks could not load. Your code is still here; try again.')
          }
        })
      return
    }
    setLoadingEngine(Boolean(rep.sql))
    cancelRunRef.current = startCheckRun(code, repId, {
      createWorker: takeCheckWorker,
      source: sourceOf(repId),
      schedule: (callback, milliseconds) => window.setTimeout(callback, milliseconds),
      clearTimer: id => window.clearTimeout(id),
      usesSqlite: Boolean(rep.sql),
      onReady: () => setLoadingEngine(false),
      onResults: nextResults => {
        cancelRunRef.current = null
        rewarm()
        setRunning(false)
        setLoadingEngine(false)
        setResults(nextResults)
      },
      onError: message => {
        cancelRunRef.current = null
        rewarm()
        setRunning(false)
        setLoadingEngine(false)
        setRunError(message)
      },
    })
  }

  function clearResults() {
    setPrevious(null)
    setResults(null)
    setStaleResults(null)
  }

  // A Break it hunt runs its own tries (src/BreakIt.tsx) and reports their verdict with setResults, so completion reads it here.
  return {
    results,
    staleResults,
    previous,
    runError,
    running,
    loadingEngine,
    runNotice,
    prepare,
    run,
    stop,
    cancel,
    reset,
    invalidate,
    clearResults,
    setResults,
  }
}
