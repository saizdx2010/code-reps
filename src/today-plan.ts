import type { PortableRecord } from './portability.ts'
import type { PracticeAction } from './practice.ts'
import { attemptKinds, dayNumber } from './profile-progress.ts'
import type { SetItem } from './warmup.ts'

/** Reviews in a day's plan, alongside one new rep. */
export const todayReviewLimit = 2

export type TodayItem = {
  repId: string
  kind: 'new' | 'review'
  done: boolean
  /** How to open an item that is still to do. */
  action?: PracticeAction
}

/**
 * Today's plan: one new rep and up to two due reviews. An item is done when an attempt for it was completed today, so
 * the plan is recalculated from saved attempts rather than stored, and starts again at local midnight. Nothing is locked.
 * `lead` is the rep Trail puts first (the learner's own choice, or the recommendation): it always has a place in the plan.
 */
export function todayPlan(
  history: PortableRecord[],
  plan: { next: PracticeAction | null; recommended: PracticeAction | null; due: PracticeAction[] },
  now = new Date(),
  lead = plan.next,
) {
  const today = dayNumber(now)
  const kinds = attemptKinds(history, now)
  const doneToday = history
    .filter(record => kinds.has(record.id) && dayNumber(new Date(record.completedAt)) === today)
    .sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt))
  const doneIds = (kind: 'new' | 'review') => [
    ...new Set(doneToday.filter(record => kinds.get(record.id) === kind).map(record => record.repId)),
  ]
  const dueIds = new Set(plan.due.map(action => action.repId))
  const items: TodayItem[] = []
  const [newDone] = doneIds('new')
  // A rep finished today is never offered again the same day, even while it still lacks a hint-free attempt.
  const finishedToday = new Set(doneToday.map(record => record.repId))
  const fresh = [lead, plan.next, plan.recommended].find(action => action && !dueIds.has(action.repId) && !finishedToday.has(action.repId))
  if (newDone) items.push({ repId: newDone, kind: 'new', done: true })
  else if (fresh) {
    // Trying a finished rep again is a review, which is also how its attempt will count.
    const again = fresh.mode === 'retry' || fresh.mode === 'review'
    items.push({ repId: fresh.repId, kind: again ? 'review' : 'new', done: false, action: fresh })
  }
  const reviews: TodayItem[] = doneIds('review')
    .filter(repId => repId !== newDone)
    .slice(0, todayReviewLimit)
    .map(repId => ({ repId, kind: 'review', done: true }))
  for (const action of [...plan.due].sort((a, b) => Number(b.repId === lead?.repId) - Number(a.repId === lead?.repId))) {
    if (reviews.length >= todayReviewLimit) break
    if (!reviews.some(item => item.repId === action.repId) && !items.some(item => item.repId === action.repId))
      reviews.push({ repId: action.repId, kind: 'review', done: false, action })
  }
  items.push(...reviews)
  const done = items.filter(item => item.done).length
  return {
    items,
    done,
    complete: items.length > 0 && done === items.length,
    /** Due reviews beyond the plan, for a quiet "see all" link. */
    moreDue: plan.due.filter(action => !items.some(item => item.repId === action.repId)).length,
    /** With nothing finished and nothing after the lead rep, the plan would only repeat it, so it stays hidden. */
    shown: done > 0 || items.some(item => item.repId !== lead?.repId),
  }
}

/** Today as a set: the open items in one run, reviews first to warm up, then the new rep as the main rep. */
export const setOrder = (items: TodayItem[]): SetItem[] =>
  [...items.filter(item => !item.done && item.kind === 'review'), ...items.filter(item => !item.done && item.kind === 'new')].map(
    ({ repId, kind }) => ({ repId, kind }),
  )

/** What today held: each completed attempt once, new reps apart from reviews (as Today and the streak count them). */
export function todayReceipt(history: PortableRecord[], now = new Date()) {
  const today = dayNumber(now)
  const kinds = attemptKinds(history, now)
  const records = history.filter(record => kinds.has(record.id) && dayNumber(new Date(record.completedAt)) === today)
  return {
    attempts: records.length,
    newReps: records.filter(record => kinds.get(record.id) === 'new').length,
    reviews: records.filter(record => kinds.get(record.id) === 'review').length,
    withoutHints: records.filter(record => record.hintCount === 0).length,
    repIds: [...new Set(records.map(record => record.repId))],
  }
}
