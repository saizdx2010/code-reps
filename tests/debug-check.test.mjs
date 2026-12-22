import assert from 'node:assert/strict'
import test from 'node:test'
import { debugQuestion, passingExamples } from '../src/debug-check.ts'

test('comparison uses only passing calls from this rep and preserves authored order', () => {
  const checks = ['a', 'b', 'c', 'd'].map(name => ({ name, input: [name], expected: name }))
  const results = ['c', 'b', 'a', 'unknown'].map(name => ({ name, passed: name !== 'b' }))
  assert.deepEqual(passingExamples({ checks }, results), [checks[0], checks[2]])
  assert.deepEqual(passingExamples({ checks }, []), [])
  for (const special of [{ sql: {} }, { runtime: {} }, { breakIt: {} }, { format: 'frontend' }])
    assert.deepEqual(passingExamples({ checks, ...special }, results), [])
})

test('debug questions distinguish a throw, missing return, mutation and value differences', () => {
  const result = { name: 'case', passed: false, expected: '2' }
  assert.match(debugQuestion(result), /last operation/)
  assert.match(debugQuestion({ ...result, actual: 'undefined' }), /reach a return/)
  assert.match(
    debugQuestion({ ...result, actual: '2', message: 'The function changed its input. Return the result' }),
    /changes its contents/,
  )
  assert.match(debugQuestion({ ...result, actual: '9' }), /value 9/)
  assert.match(debugQuestion({ ...result, expected: '[]', actual: 'null' }), /kinds of values/)
  assert.match(debugQuestion({ ...result, expected: '[]', actual: '[1]' }), /first position/)
})

test('special formats ask about the evidence available in their checks', () => {
  assert.match(debugQuestion({ tables: [{ columnNote: 'Missing column' }] }), /columns/)
  assert.match(debugQuestion({ tables: [{}] }), /row/)
  assert.match(debugQuestion({ plan: ['SCAN users'] }), /SQLite/)
  assert.match(debugQuestion({}, { format: 'frontend' }), /preview/)
  assert.match(debugQuestion({}, { breakIt: {} }), /suspect/)
  assert.match(debugQuestion({ actual: '{}' }, { runtime: {} }), /events/)
})
