import assert from 'node:assert/strict'
import test from 'node:test'
import { traceSolution } from '../src/trace-solution.ts'
import { isRecording, stepLimit, valueLimit, variableLimit } from '../src/trace-recording.ts'
import { encodeFiles } from '../src/project-files.ts'

test('recording tracks original positions, parameters, loop bindings and immutable snapshots', async () => {
  const code = `export function collect(xs: number[]) {
  const out: number[] = []
  for (const x of xs) out.push(x)
  return out
}`
  const recording = await traceSolution(code, 'collect', [[4, 2]])
  assert.ok(isRecording(recording, code.split('\n')))
  assert.deepEqual(
    recording.steps.map(step => step.line),
    [1, 2, 2, 2, 3],
  )
  assert.deepEqual(
    recording.steps.map(step => step.vars.out),
    [undefined, '[]', '[]', '[4]', '[4, 2]'],
  )
  assert.deepEqual(
    recording.steps.map(step => step.vars.x),
    [undefined, undefined, '4', '2', undefined],
  )
  assert.equal(recording.steps[2].column, code.split('\n')[2].indexOf('out.push'))
  assert.equal(recording.outcome, 'Returned [4, 2]')
})

test('recursive calls, destructuring, shadowed names, callbacks and labelled loops retain behavior', async () => {
  const code = `const solve = (n:number): number => {
    if (!n) return 0
    const counts = new Map()
    outer: for (const [i,x] of [1,2].entries()) {
      if (i === 0) continue outer
      counts.set(i,x)
    }
    { const n = 4; counts.set(0,n) }
    return [counts.get(1)].map(x => x + solve(n-1))[0]
  }`
  const trace = await traceSolution(code, 'solve', [2])
  assert.equal(trace.outcome, 'Returned 4')
  assert.ok(trace.steps.some(row => row.vars.n === '4'))
  assert.ok(trace.steps.some(row => row.vars.n === '0'))
  assert.ok(trace.steps.some(row => row.vars.counts === 'Map {1 → 2, 0 → 4}'))
})

test('snapshotting skips accessors and handles cycles, bigints, sets and thrown errors', async () => {
  const code = `async function run() {
    let reads=0
    const obj:any={get x(){ reads++; return false }}
    obj.self=obj
    const items=new Set([1n])
    await Promise.resolve()
    throw new Error(String(reads))
  }`
  const trace = await traceSolution(code, 'run', [])
  assert.equal(trace.outcome, 'Threw 0')
  assert.equal(trace.steps.at(-1).vars.obj, '{x: [accessor], self: [circular]}')
  assert.equal(trace.steps.at(-1).vars.items, 'Set {1n}')
})

test('bounded recording still returns the final answer and rejects invalid worker data', async () => {
  const code = 'function run(s:string){let i=0; while(i<500) i++; return i}'
  const trace = await traceSolution(code, 'run', ['a'.repeat(500)])
  assert.equal(trace.steps.length, stepLimit)
  assert.equal(trace.truncated, true)
  assert.equal(trace.outcome, 'Returned 500')
  assert.equal(trace.steps[0].vars.s.length, valueLimit)
  assert.ok(isRecording(trace, [code]))
  const step = trace.steps[0]
  for (const invalid of [
    { line: -1 },
    { column: 500 },
    { vars: { a: 42 } },
    { vars: { x: 'x'.repeat(valueLimit + 1) } },
    { vars: Object.fromEntries(Array.from({ length: variableLimit + 1 }, (_, i) => [i, 'v'])) },
  ])
    assert.equal(isRecording({ ...trace, steps: [{ ...step, ...invalid }] }, [code]), false)
  assert.equal(isRecording({ ...trace, steps: [...trace.steps, step] }, [code]), false)
  await assert.rejects(traceSolution(encodeFiles({ entry: 'app.ts', files: { 'app.ts': code } }), 'run', []), /single TypeScript file/)
  await assert.rejects(traceSolution('function run( {', 'run', []), /solution.ts/)
})

test('the selected switch branch is visible and tracing does not mutate the original input', async () => {
  const code = `function choose(xs: number[]) {
    switch (xs.length) {
      case 1: return xs.pop()
      default: return null
    }
  }`
  const args = [[7]]
  const trace = await traceSolution(code, 'choose', args)
  assert.deepEqual(
    trace.steps.map(step => step.line),
    [1, 2],
  )
  assert.equal(trace.outcome, 'Returned 7')
  assert.deepEqual(args, [[7]])
})
