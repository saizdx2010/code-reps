import { DAY_MS, dayNumber } from './dates.ts'

export type DayGroup<T> = { day: number; items: T[] }

/** Records already in order, split wherever the learner's local calendar day changes. */
export function groupByDay<T extends { completedAt: string }>(records: T[]): DayGroup<T>[] {
  const groups: DayGroup<T>[] = []
  for (const record of records) {
    const day = dayNumber(new Date(record.completedAt))
    const last = groups.at(-1)
    if (last && Object.is(last.day, day)) last.items.push(record)
    else groups.push({ day, items: [record] })
  }
  return groups
}

const formats = new Map<string, Intl.DateTimeFormat>()
function format(key: string, options: Intl.DateTimeFormatOptions, value: number) {
  let formatter = formats.get(key)
  if (!formatter) formats.set(key, (formatter = new Intl.DateTimeFormat(undefined, options)))
  return formatter.format(value)
}

/** Today, Yesterday, then the weekday and date; the year appears only when it is not this one. */
export function dayLabel(day: number, now: number): string {
  if (!Number.isFinite(day)) return 'Date unknown'
  const today = dayNumber(new Date(now))
  if (day === today) return 'Today'
  if (day === today - 1) return 'Yesterday'
  const date = day * DAY_MS
  const base = { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' } as const
  return new Date(date).getUTCFullYear() === new Date(now).getFullYear()
    ? format('day', base, date)
    : format('year', { ...base, year: 'numeric' }, date)
}

export function timeLabel(value: string): string {
  const time = Date.parse(value)
  return Number.isNaN(time) ? '' : format('time', { hour: 'numeric', minute: '2-digit' }, time)
}
