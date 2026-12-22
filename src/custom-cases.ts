import type { Check, Rep } from './rep-types.ts'

export type CaseDraft = { args: string; expected: string }
export const maxCases = 8
export const maxField = 2000
export const blankCase = { args: '', expected: '' }

export function supportsCases(rep: Rep) {
  return !rep.sql && !rep.runtime && !rep.breakIt && rep.format !== 'frontend'
}

export function readCases(raw: string): CaseDraft[] {
  try {
    const rows = JSON.parse(raw)
    if (
      Array.isArray(rows) &&
      rows.length &&
      rows.length <= maxCases &&
      rows.every(
        row =>
          typeof row?.args === 'string' &&
          row.args.length <= maxField &&
          typeof row.expected === 'string' &&
          row.expected.length <= maxField,
      )
    )
      return rows
  } catch {
    /* An unreadable session preference must never block practice. */
  }
  return [blankCase]
}

function parse(text: string, label: string) {
  try {
    return JSON.parse(text, (_, value) => {
      if (typeof value === 'number' && !Number.isFinite(value)) throw new Error()
      return value
    })
  } catch {
    throw new Error(`${label} must be valid JSON. Put text in double quotes.`)
  }
}

export function caseChecks(rows: CaseDraft[]): Check[] {
  return rows.map(({ args, expected }, index) => {
    const name = `Case ${index + 1}`
    const input = parseArguments(args, name)
    return { name, input, expected: parse(expected, `${name} expected result`) }
  })
}

export function parseArguments(args: string, name: string) {
  const input = parse(args, `${name} arguments`)
  if (!Array.isArray(input)) throw new Error(`${name} needs an array of arguments. Use [] for no arguments.`)
  return input
}
