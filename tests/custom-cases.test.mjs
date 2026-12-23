import assert from 'node:assert/strict'
import test from 'node:test'
import { checkProgress } from '../src/check-progress.ts'
import { blankCase, caseChecks, maxCases, maxField, readCases, supportsCases } from '../src/custom-cases.ts'
import { runRepChecksAsync } from '../src/run-rep.ts'

test('check progress follows names through reordering and distinguishes fixes from regressions', () => {
  const before = ['a', 'b', 'c', 'd'].map((name, i) => ({ name, passed: i < 2 }))
  const after = before.map(row => ({ ...row, passed: ['b', 'c'].includes(row.name) })).reverse()
  const progress = checkProgress(before, after)
  assert.deepEqual(
    [...progress.changes],
    [
      ['d', 'Still failing'],
      ['c', 'Now passing'],
      ['a', 'New failure'],
    ],
  )
  assert.deepEqual([progress.fixed, progress.remaining, progress.broken], [1, 1, 1])
  for (const other of [
    null,
    [],
    before.slice(1),
    [...before.slice(1), before[1]],
    [...before.slice(1), { name: 'x', passed: true }],
    before.map(row => ({ ...row, sqlError: { message: 'bad query' } })),
  ])
    assert.equal(checkProgress(other, after), null)
  assert.equal(checkProgress([before[0]], [before[0]]), null)
})

test('case drafts recover from missing, oversized or invalid session data', () => {
  for (const value of [
    '',
    'oops',
    '[]',
    '[{}]',
    JSON.stringify(Array(maxCases + 1).fill(blankCase)),
    JSON.stringify([{ ...blankCase, args: 'x'.repeat(maxField + 1) }]),
  ])
    assert.deepEqual(readCases(value), [blankCase])
  const rows = [
    { args: '[[1,2]]', expected: '2' },
    { args: '[', expected: '' },
  ]
  assert.deepEqual(readCases(JSON.stringify(rows)), rows)
  assert.equal(supportsCases({}), true)
  for (const rep of [{ sql: {} }, { runtime: 'async-fixture' }, { breakIt: {} }, { format: 'frontend' }])
    assert.equal(supportsCases(rep), false)
})

test('cases parse JSON values and identify the field and case to correct', () => {
  const first = { args: '[false, null, {"x":"a"}]', expected: '"yes"' }
  assert.deepEqual(caseChecks([first]), [{ name: 'Case 1', input: [false, null, { x: 'a' }], expected: 'yes' }])
  assert.throws(() => caseChecks([first, { args: '{}', expected: '3' }]), /Case 2 needs an array/)
  assert.throws(() => caseChecks([{ args: '[1e999]', expected: '3' }]), /Case 1 arguments/)
  assert.throws(() => caseChecks([{ args: '[]', expected: 'foo()' }]), /Case 1 expected result/)
})

test('custom calls retain mutation detection, isolate inputs and report thrown errors', async () => {
  const checks = caseChecks([
    { args: '[[1]]', expected: '1' },
    { args: '[[]]', expected: 'null' },
  ])
  const results = await runRepChecksAsync('function take(a: number[]) { if (!a.length) throw new Error("empty"); return a.pop() }', {
    functionName: 'take',
    preserveInput: true,
    checks,
  })
  assert.match(results[0].message, /changed its input/)
  assert.match(results[1].message, /empty/)
  assert.deepEqual(checks[0].input, [[1]])
})
