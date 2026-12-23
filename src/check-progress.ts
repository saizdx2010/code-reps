import type { TestResult } from './runner.types.ts'

/** Only compare matching checks from two completed runs. A SQL preparation error ran no checks. */
export function checkProgress(previous: TestResult[] | null | undefined, current: TestResult[]) {
  if (!previous?.length || previous.length !== current.length || current.some(row => row.sqlError) || previous.some(row => row.sqlError))
    return null
  const before = new Map(previous.map(row => [row.name, row.passed]))
  if (before.size !== previous.length || new Set(current.map(row => row.name)).size !== current.length) return null
  const changes = new Map<string, string>()
  let fixed = 0,
    remaining = 0,
    broken = 0
  for (const { name, passed } of current) {
    const wasPassing = before.get(name)
    if (wasPassing === undefined) return null
    if (passed && wasPassing) continue
    if (passed) fixed++
    else if (wasPassing) broken++
    else remaining++
    changes.set(name, passed ? 'Now passing' : wasPassing ? 'New failure' : 'Still failing')
  }
  return changes.size ? { changes, fixed, remaining, broken } : null
}
