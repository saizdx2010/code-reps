import assert from 'node:assert/strict'
import test from 'node:test'
import { retroFacts, retroNoteBody, retroQuestions, reviewAnswers, weeklyRetro } from '../src/retro.ts'

const day = 86_400_000
// A Wednesday at local noon, so day arithmetic never crosses midnight.
const now = new Date(2026, 9, 14, 12)
const at = (daysAgo, hour = 12) => new Date(2026, 9, 14 - daysAgo, hour).toISOString()
const rec = (id, repId, daysAgo, extra = {}) => ({
  id,
  repId,
  completedAt: at(daysAgo),
  plan: '',
  code: '',
  explanation: '',
  hintCount: 0,
  ...extra,
})

test('the weekly retro summarizes the last seven days against the week before', () => {
  const history = [
    rec('a', 'sum-positive-numbers', 1, { hintCount: 2, mistakes: ['off-by-one'], difficulty: 'edge-cases' }),
    rec('b', 'count-words', 2, { mistakes: ['off-by-one', 'missed-empty-case'], difficulty: 'edge-cases' }),
    rec('c', 'count-words', 2, { difficulty: 'none' }),
    rec('d', 'has-duplicate', 10),
    rec('e', 'has-duplicate', 30),
  ]
  const retro = weeklyRetro(history, now.getTime())
  assert.equal(retro.attempts, 3)
  assert.equal(retro.previousAttempts, 1)
  assert.deepEqual(retro.reps, ['sum-positive-numbers', 'count-words'])
  assert.equal(retro.practiceDays, 2)
  assert.equal(retro.unhinted, 2)
  assert.equal(retro.hints, 2)
  assert.deepEqual(retro.topMistake, { label: 'Off-by-one', count: 2 })
  assert.deepEqual(retro.topStuck, { label: 'Handling edge cases', count: 2 })
  assert.match(retroFacts(retro), /3 completed attempts on 2 days; 2 without hints; most tagged mistake: Off-by-one/)
})

test('an empty week has no top answers, and the note keeps only answered questions', () => {
  const retro = weeklyRetro([], now.getTime() + day)
  assert.equal(retro.attempts, 0)
  assert.equal(retro.topMistake, undefined)
  assert.equal(retro.topStuck, undefined)
  const body = retroNoteBody(retro, ['', '  Recursion base cases.  ', ''])
  assert.ok(body.startsWith('Week from '))
  assert.ok(body.endsWith(`${retroQuestions[1]}\nRecursion base cases.`))
  assert.ok(!body.includes(retroQuestions[0]))
})

test('personal bests use older evidence, keep scope and travel into the weekly note', () => {
  const history = [
    rec('old', 'basic-types', 12, { hintCount: 3 }),
    rec('guided', 'sum-positive-numbers', 24, { hintCount: 1 }),
    rec('better', 'basic-types', 2, { hintCount: 1 }),
    rec('independent', 'count-even-numbers', 1),
    rec('future', 'basic-types', -1),
    rec('invalid', 'basic-types', 0, { completedAt: 'bad' }),
  ]
  const retro = weeklyRetro(history, now.getTime())
  assert.equal(retro.highlights.length, 2)
  assert.match(retro.highlights[0], /Count even numbers .*no hints after using 1 hint .*this skill/)
  assert.match(retro.highlights[1], /Use basic types .*1 hint, down from 3 .*this rep/)
  const body = retroNoteBody(retro, ['I traced the input.'])
  assert.ok(body.includes(retro.highlights.join('\n')))
  assert.ok(body.endsWith('I traced the input.'))
  assert.deepEqual(weeklyRetro(history.slice(0, 2), now.getTime()).highlights, [])
})

test('a held recall appears once and only the three most recent distinct reps are shown', () => {
  const history = [
    rec('guided', 'sum-positive-numbers', 30),
    rec('independent', 'count-even-numbers', 20),
    rec('recall', 'count-above-threshold', 3),
    rec('again', 'count-above-threshold', 1),
    ...['basic-types', 'declare-variables', 'make-arrays'].flatMap((id, i) => [
      rec(id + '-older', id, 10, { hintCount: 2 }),
      rec(id, id, 2 + i),
    ]),
  ]
  const { highlights } = weeklyRetro(history, now.getTime())
  assert.equal(highlights.length, 3)
  assert.match(highlights[0], /19 days after your independent rep/)
  assert.match(highlights[1], /Use basic types/)
  assert.match(highlights[2], /Declare a value/)
})

test('only a complete set of text answers is restored from the session', () => {
  const answers = ['a', '', 'c']
  assert.deepEqual(reviewAnswers(JSON.stringify(answers)), answers)
  for (const damaged of ['bad', '{}', '[]', '["ok",false,""]']) assert.deepEqual(reviewAnswers(damaged), ['', '', ''])
})

test('the weekly comparison ignores simultaneous attempts and later evidence', () => {
  const history = [
    rec('a', 'basic-types', 1, { hintCount: 2 }),
    rec('b', 'basic-types', 1),
    rec('early', 'count-above-threshold', 5),
    rec('guided', 'sum-positive-numbers', 3),
    rec('independent', 'count-even-numbers', 2),
  ]
  assert.deepEqual(weeklyRetro(history, now.getTime()).highlights, [])
})
