import assert from 'node:assert/strict'
import test from 'node:test'
import { repIndex } from '../src/catalog-index.ts'
import { formatSteps, growthInfo, growths, judgeCost, sampleSizes, stepsFor, timeRows } from '../src/cost.ts'
import { paths } from '../src/path.ts'
import { repCosts } from '../src/rep-costs.ts'

const problemSolving = paths.find(path => path.id === 'algorithms-data-structures').stages.flatMap(stage => stage.repIds)

test('every Problem solving rep except the API interview round has a cost entry, and every entry names a real rep', () => {
  const missing = [...new Set(problemSolving)].filter(id => id !== 'interview-backend' && !Object.hasOwn(repCosts, id))
  assert.deepEqual(missing, [])
  const known = new Set(repIndex.map(rep => rep.id))
  assert.deepEqual(
    Object.keys(repCosts).filter(id => !known.has(id)),
    [],
  )
})

test('every entry defines n and explains approaches that a prediction can tell apart', () => {
  for (const [id, cost] of Object.entries(repCosts)) {
    assert.match(cost.size, /^n is .+\.$/, `${id}: say what n is`)
    assert.ok(cost.approaches.length >= 1, id)
    assert.ok(cost.approaches.length >= 2 || id === 'algo-subsets', `${id}: compare at least two approaches`)
    assert.equal(new Set(cost.approaches.map(approach => approach.name)).size, cost.approaches.length, `${id}: names must differ`)
    assert.equal(
      new Set(cost.approaches.map(approach => `${approach.time}/${approach.space}`)).size,
      cost.approaches.length,
      `${id}: two approaches share a cost, so a prediction could not tell them apart`,
    )
    for (const approach of cost.approaches) {
      assert.ok(growths.includes(approach.time) && growths.includes(approach.space), `${id}: unknown growth`)
      assert.ok(growths.indexOf(approach.space) <= growths.indexOf(approach.time), `${id}: storing takes at least one step per item`)
      assert.ok(approach.why.trim().length > 20, `${id}: explain ${approach.name}`)
      for (const text of [approach.name, approach.why])
        assert.equal((text.match(/`/g) ?? []).length % 2, 0, `${id}: unmatched backtick in ${text}`)
    }
  }
})

test('step counts follow each growth and stay in order at every sample size', () => {
  assert.deepEqual(
    growths.map(growth => stepsFor(growth, 10)),
    [1, 4, 10, 40, 100, 1024],
  )
  assert.deepEqual(
    growths.slice(0, 5).map(growth => stepsFor(growth, 1000)),
    [1, 10, 1000, 10_000, 1_000_000],
  )
  for (const n of sampleSizes) {
    const steps = growths.map(growth => stepsFor(growth, n))
    assert.ok(steps.every(Number.isFinite))
    assert.deepEqual(
      steps,
      steps.toSorted((a, b) => a - b),
    )
  }
  assert.equal(formatSteps(1_000_000), '1,000,000')
  assert.equal(formatSteps(stepsFor('2n', 100)), 'about 10³⁰')
  assert.equal(formatSteps(stepsFor('2n', 1000)), 'about 10³⁰¹')
  for (const growth of growths) assert.ok(growthInfo[growth].meaning.length > 20)
})

test('a prediction matches an approach only when time and space both fit it', () => {
  const cost = repCosts['has-duplicate']
  const names = verdict => verdict.approaches.map(approach => approach.name)
  assert.equal(judgeCost(cost, 'n', 'n').kind, 'match')
  assert.deepEqual(names(judgeCost(cost, 'n2', '1')), ['Compare every pair'])
  assert.equal(judgeCost(cost, 'n', '1').kind, 'space-differs')
  assert.deepEqual(names(judgeCost(cost, 'n', '1')), ['Remember seen numbers in a Set'])
  assert.deepEqual(judgeCost(cost, '2n', 'n'), { kind: 'time-differs', approaches: [] })
})

test('the step table has one row per distinct time, from the slowest growth to the fastest', () => {
  assert.deepEqual(timeRows(repCosts['algo-climb-stairs']), ['n', '2n'])
  assert.deepEqual(timeRows(repCosts['has-duplicate']), ['n', 'nlog', 'n2'])
})
