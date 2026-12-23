import type { PortableRecord } from './portability.ts'
import { byCompletedAt, DAY_MS } from './dates.ts'
import { getJourney, journeys } from './learning.ts'

/** A recall counts as "held" once at least this many days separate it from the skill's first hint-free rep. */
export const recallHeldDays = 14

export type PersonalBest =
  | { kind: 'recall'; days: number }
  | { kind: 'no-hints'; previousHints: number; scope: 'skill' | 'rep' }
  | { kind: 'fewer-hints'; hints: number; previousHints: number; previousAt: string }

/**
 * At most one honest note about growth for one completed attempt, compared only with the learner's own earlier
 * attempts. In priority order:
 * - recall held: a skill's recall rep solved without hints, at least two weeks after its first hint-free rep;
 * - no hints: a hint-free attempt whose previous attempt on the same skill (or rep, outside a skill) used hints;
 * - fewer hints: a repeat of the same rep with fewer hints than last time, but still at least one.
 * First attempts, ties, worse attempts, and invalid or future dates never produce a note. Nothing is stored.
 */
export function personalBest(history: PortableRecord[], recordId: string, now = Date.now()): PersonalBest | null {
  return personalBests(history, now, recordId).get(recordId) ?? null
}

// A rep can occur in several journeys. As on the completion panel, the first matching journey owns the comparison.
const scopes = journeys.map(journey => ({
  journey,
  reps: [journey.guided, journey.independent, journey.recall, ...(journey.practice ?? [])],
}))

/** Index earlier work once for the weekly review. Equal timestamps never count as earlier attempts. */
export function personalBests(history: PortableRecord[], now: number, onlyId?: string) {
  const records = history.filter(record => Date.parse(record.completedAt) <= now).sort(byCompletedAt)
  const bests = new Map<string, PersonalBest>()
  const latest = new Map<string, number>()
  const independentAt = new Map<string, number>()
  let earlier = 0
  for (const record of records) {
    if (onlyId !== undefined && record.id !== onlyId) continue
    const at = Date.parse(record.completedAt)
    while (earlier < records.length && Date.parse(records[earlier].completedAt) < at) {
      latest.set(records[earlier].repId, earlier)
      earlier++
    }
    if (record.hintCount > 0) {
      const previous = records[latest.get(record.repId) ?? -1]
      if (previous && previous.hintCount > record.hintCount)
        bests.set(record.id, {
          kind: 'fewer-hints',
          hints: record.hintCount,
          previousHints: previous.hintCount,
          previousAt: previous.completedAt,
        })
      continue
    }
    const scope = scopes.find(item => item.reps.includes(record.repId))
    if (scope?.journey.recall === record.repId) {
      // Only the first independent attempt matters. A later one yields a negative gap and cannot qualify.
      if (!independentAt.has(record.repId)) {
        const independent = getJourney(scope.journey, records, now).independent
        independentAt.set(record.repId, independent ? Date.parse(independent.completedAt) : Infinity)
      }
      const days = Math.floor((at - independentAt.get(record.repId)!) / DAY_MS)
      if (days >= recallHeldDays) {
        bests.set(record.id, { kind: 'recall', days })
        continue
      }
    }
    const ids = scope?.reps ?? [record.repId]
    const previous = records[Math.max(...ids.map(id => latest.get(id) ?? -1))]
    if (previous && previous.hintCount > 0)
      bests.set(record.id, { kind: 'no-hints', previousHints: previous.hintCount, scope: scope ? 'skill' : 'rep' })
  }
  return bests
}
