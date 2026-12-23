import { Button } from './Button'
import { useEffect, useState } from 'react'
import { preloadPractice } from './editor-loader'
import { Icon } from './Icon'
import { ListRow } from './Layout'
import type { PortableRecord } from './portability'
import type { getPracticePlan, PracticeAction } from './practice'
import { dayNumber } from './profile-progress'
import { repTitle } from './rep-index.ts'
import { setOrder, todayPlan } from './today-plan'
import type { TodayItem } from './today-plan'
import type { SetItem } from './warmup'
import type { FluencyState } from './fluency'
import { useSessionPreference } from './useSessionPreference'
import { dueQuestions, openRevisit } from './question-revisit'
import { skillIndex } from './catalog-index.ts'

type TodaySeen = { day: number; done: string[] }
function readSeen(value: string): TodaySeen | null {
  try {
    const parsed: unknown = JSON.parse(value)
    if (typeof parsed !== 'object' || parsed === null) return null
    const { day, done } = parsed as Partial<TodaySeen>
    return typeof day === 'number' && Array.isArray(done) ? { day, done: done.filter(id => typeof id === 'string') } : null
  } catch {
    return null
  }
}

export type TodayPlanProps = {
  /** The plan continues the lead rep's card; the other ways to practice follow it as one list. */
  part: 'plan' | 'more'
  history: PortableRecord[]
  now: number
  practicePlan: Pick<ReturnType<typeof getPracticePlan>, 'next' | 'recommended' | 'due' | 'unfinished'>
  /** The rep the panel above opens. It counts toward today, and the rows below never repeat it. */
  lead: PracticeAction | null
  where: (repId: string) => string
  onOpen: (item: Pick<TodayItem, 'repId' | 'action'>) => void
  onAllReviews: () => void
  onStartSet: (items: SetItem[]) => void
  /** Earlier Beginner reps for a quick warm-up (src/warmup.ts). */
  warmup: string[]
  startWarmup: () => void
  /** Ends the day on Trail: what today held and the rep for next time. */
  onCloseDay: () => void
  onLibrary: () => void
  /** Lesson answers, for missed questions that are back for another try (src/question-revisit.ts). */
  answers: FluencyState['answers']
}

/**
 * Today's plan on Trail: one new rep and the reviews that are due, each done once an attempt for it is completed today.
 * Items finished since the last visit this session pop their check in and fill their meter segment once; the record
 * of what was shown is session UI state, so it never enters backups. Without a record, arriving never replays earlier work.
 */
function Plan({ history, now, practicePlan, lead, where, onOpen, onAllReviews, onStartSet, onCloseDay }: TodayPlanProps) {
  const plan = todayPlan(history, practicePlan, new Date(now), lead)
  const day = dayNumber(new Date(now))
  const doneIds = plan.items.filter(item => item.done).map(item => item.repId)
  const [seenValue, setSeen] = useSessionPreference<string>('today-seen', '')
  const [fresh] = useState(() => {
    const seen = readSeen(seenValue)
    if (!seen) return new Set<string>()
    return new Set(doneIds.filter(id => seen.day !== day || !seen.done.includes(id)))
  })
  const record = JSON.stringify({ day, done: doneIds })
  useEffect(() => {
    if (seenValue !== record) setSeen(record)
  }, [record, seenValue, setSeen])
  const isFresh = (item: TodayItem) => item.done && fresh.has(item.repId)
  const set = setOrder(plan.items)
  const rows = plan.items.filter(item => item.done || item.repId !== lead?.repId)
  // Marks read in the order the day goes: what is done, the lead rep, then the rest.
  const place = (item: TodayItem) => (item.done ? 0 : item.repId === lead?.repId ? 1 : 2)
  const marks = [...plan.items].sort((a, b) => place(a) - place(b))
  if (!plan.shown) return null
  return (
    <section className="today-plan" aria-labelledby="today-heading">
      <div className="today-plan-head">
        <h2 id="today-heading">Today</h2>
        <span className="today-meter" aria-hidden="true">
          {marks.map(item => (
            <span
              key={item.repId}
              data-done={item.done || undefined}
              data-lead={item.repId === lead?.repId || undefined}
              className={isFresh(item) ? 'is-fresh' : undefined}
            />
          ))}
        </span>
        <span className="today-plan-count">
          {plan.done} of {plan.items.length} done
        </span>
      </div>
      {rows.length > 0 && (
        <ul className="list-rows today-rows">
          {rows.map(item => (
            <ListRow
              key={item.repId}
              className={item.done ? 'is-done' : undefined}
              marker={
                <span className={`today-mark${isFresh(item) ? ' is-fresh' : ''}`} data-done={item.done || undefined}>
                  {item.done && <Icon name="check" />}
                </span>
              }
              title={repTitle(item.repId)}
              meta={`${item.kind === 'new' ? 'New rep' : item.done ? 'Review' : item.action?.mode === 'retry' ? 'Try without hints' : 'Review due'} · ${item.done ? 'Done' : where(item.repId)}`}
              onOpen={() => onOpen(item)}
              onPreview={() => preloadPractice(item.repId)}
            />
          ))}
        </ul>
      )}
      {plan.moreDue > 0 && (
        <p className="today-more">
          <Button variant="text" onClick={onAllReviews}>
            See all {plan.moreDue + plan.items.filter(item => practicePlan.due.some(due => due.repId === item.repId)).length} due reviews
            <Icon name="arrow" />
          </Button>
        </p>
      )}
      {set.length >= 2 && (
        <p className="today-set">
          {/* The panel above holds the one primary action; the set is the quiet way through all of Today. */}
          <Button
            variant="text"
            onMouseEnter={() => preloadPractice(set[0].repId)}
            onFocus={() => preloadPractice(set[0].repId)}
            onClick={() => onStartSet(set)}
          >
            <Icon name="play" />
            Start set
          </Button>
          <span>
            {set.length === 2 ? 'Both' : `All ${set.length}`} in a row
            {set.some(item => item.kind === 'review') && set.some(item => item.kind === 'new') && ', reviews first'}
          </span>
        </p>
      )}
      {plan.complete && (
        <p className={`today-done${fresh.size ? ' is-fresh' : ''}`}>
          <Icon name="check" />
          <span>
            <strong>Today's practice is done.</strong>{' '}
            {lead ? 'You can stop here; the next rep above is there if you want more.' : 'You can stop here.'}
          </span>
          <Button variant="text" onClick={onCloseDay}>
            Finish for today
          </Button>
        </p>
      )}
    </section>
  )
}

/**
 * Everything else Trail can offer, as one list of quiet rows: a saved draft, one short rep, a warm-up, and a missed
 * lesson question. None of them repeats the lead rep or a row of Today.
 */
function More({ history, now, practicePlan, lead, where, onOpen, warmup, startWarmup, onLibrary, answers }: TodayPlanProps) {
  const plan = todayPlan(history, practicePlan, new Date(now), lead)
  const listed = new Set([lead?.repId, ...plan.items.map(item => item.repId)])
  const drafts = practicePlan.unfinished.filter(action => !listed.has(action.repId))
  const [draft] = drafts
  // The smallest day that still counts: before anything is finished today, and with no review due, one short rep
  // finished before is offered on its own, since any completed attempt makes a practice day.
  const practicedToday = history.some(record => dayNumber(new Date(record.completedAt)) === dayNumber(new Date(now)))
  const short = !practicedToday && !practicePlan.due.length ? warmup.find(repId => !listed.has(repId)) : undefined
  // Missed lesson questions coming back: practice beside the plan, never one of its items.
  const missed = dueQuestions(answers, now)
  if (!draft && !short && !missed.length && warmup.length < 2) return null
  return (
    <section className="more-ways" aria-labelledby="more-ways-heading">
      <h2 id="more-ways-heading">Or pick something else</h2>
      <ul className="list-rows">
        {draft && (
          <ListRow
            title={repTitle(draft.repId)}
            meta={['In progress', where(draft.repId), drafts.length > 1 && `${drafts.length - 1} more in progress`]
              .filter(Boolean)
              .join(' · ')}
            onOpen={() => onOpen({ repId: draft.repId, action: draft })}
            onPreview={() => preloadPractice(draft.repId)}
          />
        )}
        {short && (
          <ListRow
            title={`Just one rep: ${repTitle(short)}`}
            meta="Short on time? It still makes today a practice day."
            onOpen={() => onOpen({ repId: short, action: { repId: short, reason: '', mode: 'review' } })}
            onPreview={() => preloadPractice(short)}
          />
        )}
        {warmup.length >= 2 && (
          <ListRow
            title="Quick warm-up"
            meta={`${warmup.length} short reps you finished before`}
            onOpen={startWarmup}
            onPreview={() => preloadPractice(warmup[0])}
          />
        )}
        {missed[0] && (
          <ListRow
            title={`Revisit: ${skillIndex.find(skill => skill.id === missed[0].skillId)?.title}`}
            meta={
              missed.length === 1
                ? 'A lesson question you missed is back for another try.'
                : `${missed.length} lesson questions you missed are back for another try.`
            }
            onOpen={() => openRevisit(missed[0].skillId)}
          />
        )}
      </ul>
      {drafts.length > 1 && (
        <Button variant="text" onClick={onLibrary}>
          Find saved drafts in the Library
        </Button>
      )}
    </section>
  )
}

export default function TodayPlan(props: TodayPlanProps) {
  return props.part === 'plan' ? <Plan {...props} /> : <More {...props} />
}
