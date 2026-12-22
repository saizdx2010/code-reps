import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { renderRepChunks } from '../scripts/catalog-index.mjs'
import { repSourceLoaders, workerSourceLoaders } from '../src/rep-chunks.ts'
import { repSources } from '../src/rep-sources.ts'

test('the generated rep chunk loaders match src/rep-sources.ts', () => {
  assert.equal(
    readFileSync(new URL('../src/rep-chunks.ts', import.meta.url), 'utf8'),
    renderRepChunks(),
    'Run `yarn content:index` and commit src/rep-chunks.ts.',
  )
})

test('each lazy loader returns the same reps and lessons as its static source', async () => {
  assert.deepEqual(
    Object.keys(repSourceLoaders),
    repSources.map(source => source.name),
  )
  for (const source of repSources) {
    const loader = repSourceLoaders[source.name]
    const picked = loader.pick(await loader.load())
    assert.equal(picked.reps, source.reps, source.name)
    assert.equal(picked.lessons, source.lessons, source.name)
  }
})

test('the worker includes every source with function or SQL checks and skips only frontend-only sources', () => {
  for (const source of repSources) {
    const needed = source.reps.some(rep => rep.format !== 'frontend')
    assert.equal(workerSourceLoaders[source.name], needed ? repSourceLoaders[source.name] : undefined, source.name)
  }
})
