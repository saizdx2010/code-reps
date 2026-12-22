/** Use the count of the named thing (the total for “1 of 1 rep”). */
export function plural(count: number, word: string): string {
  return count === 1 ? word : `${word}s`
}

const dateOptions = { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' } as const
let dateFormat: Intl.DateTimeFormat | undefined
let dateTimeFormat: Intl.DateTimeFormat | undefined

/** A readable local date shared by Progress and the Journal. */
export function formatDate(value: string | number, includeTime = false): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Invalid Date'
  const localTime = date.getTime() - date.getTimezoneOffset() * 60_000
  if (!includeTime) return (dateFormat ??= new Intl.DateTimeFormat(undefined, dateOptions)).format(localTime)
  dateTimeFormat ??= new Intl.DateTimeFormat(undefined, { ...dateOptions, hour: 'numeric', minute: '2-digit' })
  return dateTimeFormat.format(localTime)
}
