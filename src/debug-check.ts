import { supportsCases } from './custom-cases.ts'
import type { Rep } from './rep-types.ts'
import type { TestResult } from './runner.types.ts'

/** Only ordinary function calls have a complete example in the authored arguments and return value. */
export function passingExamples(rep: Rep | undefined, results: TestResult[]) {
  if (!rep || !supportsCases(rep)) return []
  const passed = new Set(results.filter(result => result.passed).map(result => result.name))
  return rep.checks.filter(check => passed.has(check.name))
}

/** Ask about visible evidence without inferring a bug or giving away an approach. */
export function debugQuestion(result: TestResult, rep?: Rep): string {
  if (rep?.breakIt) return 'Pick one rule in the contract. What should happen just inside its boundary? Trace the suspect on that input.'
  if (rep?.format === 'frontend')
    return 'Replay the actions one at a time in the preview. After which action does the page first differ from what you expected?'
  if (result.plan) return 'Find the table named in the check. How does SQLite reach its rows in the plan above?'
  if (result.tables?.length) {
    if (result.tables.some(table => table.columnNote))
      return 'Read the output columns from left to right. Which name or position differs first?'
    return 'Pick the first row that differs. Which rows in the starting data should contribute to it?'
  }
  if (rep?.format === 'sql') return 'Read the check against the starting data. Which part of the statement controls that rule?'
  if (result.message?.startsWith('The function changed its input.'))
    return 'Follow the original array or object, including any other names for it. Which operation first changes its contents?'
  if (result.actual === undefined)
    return 'Trace this call up to the error. What was the last operation that worked, and what values went into the next one?'
  if (result.actual === 'undefined')
    return 'Follow the path this input takes. Does it reach a return statement? If so, what does that expression evaluate to?'
  if (rep?.runtime) return 'Compare the returned value and the sequence of events separately. Where does the first difference appear?'
  if (result.expected && ['[', '{', '"'].includes(result.expected[0]) && result.expected[0] !== result.actual[0])
    return 'Compare the kinds of values shown above. What does the expression on the return path produce for this input?'
  if (result.expected?.startsWith('[')) return 'Find the first position where the lists differ. Which step decides what belongs there?'
  if (result.expected?.startsWith('{')) return 'Pick one missing, extra or different field. Where does your code decide its name and value?'
  if (result.expected?.startsWith('"'))
    return 'Read both values one character at a time, including spaces. Where does your code produce the first difference?'
  if (result.expected === 'true' || result.expected === 'false')
    return 'Evaluate each condition by hand for this input. Which decision leads to the opposite answer?'
  if (result.expected && Number.isFinite(Number(result.expected)) && Number.isFinite(Number(result.actual)))
    return `Follow the value ${result.actual} back from the return statement. Which step chose or calculated it? Work through that step by hand.`
  return 'Work out the answer by hand. Trace the same input through your code. At which step do the two paths first disagree?'
}
