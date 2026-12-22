import test from 'node:test'
import assert from 'node:assert/strict'
import { plural, formatDate } from '../src/ui-copy.ts'
import { catalogTopic, formatLabels } from '../src/catalog-labels.ts'
import { reps } from '../src/rep.ts'

test('plural labels use the count of the named thing', () => {
  assert.equal(`1 ${plural(1, 'day')}`, '1 day')
  assert.equal(`0 ${plural(0, 'day')}`, '0 days')
  assert.equal(`2 ${plural(2, 'day')}`, '2 days')
  assert.equal(`1 of 1 ${plural(1, 'rep')}`, '1 of 1 rep')
  assert.equal(`1 of 2 ${plural(2, 'rep')}`, '1 of 2 reps')
})

test('Journal and Progress dates use readable local calendar dates', () => {
  const date = new Date(2026, 9, 10, 14, 30)
  assert.equal(formatDate(date.getTime()), date.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }))
  assert.equal(
    formatDate(date.toISOString(), true),
    date.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }),
  )
  assert.equal(formatDate('not a date'), 'Invalid Date')
  assert.equal(formatDate('not a date', true), 'Invalid Date')
})

test('catalog gives each rep one primary topic without overlapping array labels', () => {
  const topic = id => catalogTopic(reps.find(rep => rep.id === id))
  assert.equal(topic('sum-matching-prices'), 'Arrays')
  assert.equal(topic('first-long-word'), 'Arrays')
  assert.equal(topic('first-duplicate-label'), 'Maps and sets')
  assert.equal(topic('first-unique-character'), 'Maps and sets')
  assert.equal(topic('has-duplicate'), 'Maps and sets')
  assert.equal(topic('algo-insertion-sort'), topic('sort-score-records'))
  assert.equal(topic('valid-parentheses'), topic('remove-adjacent-pairs'))
  assert.equal(topic('repair-visible-count'), topic('debug-cart-total'))
  assert.equal(formatLabels.algorithm, 'Exercise')
  for (const rep of reps) assert.ok(catalogTopic(rep))
  assert.ok(!reps.map(catalogTopic).some(topic => /Arrays &|Algorithm (applications|techniques)/.test(topic)))
})

test('task limits stay in the brief and assessment sentences move without rewriting', async () => {
  const { repNotes } = await import('../src/rep-notes.ts')
  assert.deepEqual(repNotes('Numbers may be decimals. Return 0 for empty input.'), {
    brief: 'Numbers may be decimals. Return 0 for empty input.',
    checking: '',
  })
  assert.deepEqual(repNotes('Keep the starter name. Checks verify the greeting; review your use of const and let.'), {
    brief: 'Keep the starter name.',
    checking: 'Checks verify the greeting; review your use of const and let.',
  })
  assert.deepEqual(repNotes('Review your types yourself. No network or packages are available.'), {
    brief: 'No network or packages are available.',
    checking: 'Review your types yourself.',
  })
  // Every authored sentence stays available; none are discarded or reworded.
  for (const rep of reps) {
    const notes = repNotes(rep.note)
    const sentences = text =>
      text
        .split(/(?<=[.!?])\s+(?=[A-Z])/)
        .filter(Boolean)
        .sort()
    assert.deepEqual(sentences(`${notes.brief} ${notes.checking}`.trim()), sentences(rep.note))
  }
})

test('visible UI and authored content use US English and the shared term list', async () => {
  const { readFile, readdir } = await import('node:fs/promises')
  const { default: ts } = await import('typescript')
  for (const name of await readdir('src')) {
    if (!/\.tsx?$/.test(name)) continue
    const source = ts.createSourceFile(name, await readFile(`src/${name}`, 'utf8'), ts.ScriptTarget.Latest, true)
    const visit = node => {
      if (
        ts.isStringLiteralLike(node) ||
        ts.isJsxText(node) ||
        ts.isTemplateHead(node) ||
        ts.isTemplateMiddle(node) ||
        ts.isTemplateTail(node)
      ) {
        const text = node.text
        // Existing evidence-state and lesson-section IDs are compatibility contracts.
        const internalId =
          (text === 'practising' && ['learning.ts', 'practice.ts'].includes(name)) ||
          (name === 'LearningLesson.tsx' &&
            ((text === 'practise' && (ts.isArrayLiteralExpression(node.parent) || ts.isBinaryExpression(node.parent))) ||
              (text === 'lesson-practise' && ts.isJsxAttribute(node.parent) && node.parent.name.text === 'id')))
        if (!internalId) assert.doesNotMatch(text, /\bpractis(?:e[ds]?|ing)\b|\bgoal (?:trail|path)\b/i, `${name}: ${text}`)
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
})

test('every practice topic sits in exactly one Library area, and the areas use the lesson group names', async () => {
  const { catalogAreas } = await import('../src/catalog-labels.ts')
  const { knowledgeGroups } = await import('../src/knowledge.ts')
  const listed = catalogAreas.flatMap(area => area.topics)
  assert.equal(new Set(listed).size, listed.length, 'a topic is listed twice')
  assert.deepEqual([...new Set(reps.map(catalogTopic))].sort(), [...listed].sort())
  assert.deepEqual(
    catalogAreas.map(area => area.title),
    knowledgeGroups.map(group => group.title),
  )
  // No catch-all or single-rep topics remain in the Library.
  for (const topic of listed) assert.ok(reps.filter(rep => catalogTopic(rep) === topic).length >= 2, topic)
})
