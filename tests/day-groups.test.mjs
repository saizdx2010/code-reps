import assert from 'node:assert/strict'
import test from 'node:test'
import { dayNumber } from '../src/dates.ts'
import { dayLabel, groupByDay, timeLabel } from '../src/day-groups.ts'

const at = (...parts) => new Date(...parts).toISOString()

test('attempts split at local midnight and keep their order', () => {
  const records = [
    { id: 'c', completedAt: at(2026, 2, 2, 0, 5) },
    { id: 'b', completedAt: at(2026, 2, 1, 23, 55) },
    { id: 'a', completedAt: at(2026, 2, 1, 8) },
  ]
  assert.deepEqual(
    groupByDay(records).map(group => group.items.map(item => item.id)),
    [['c'], ['b', 'a']],
  )
  assert.deepEqual(groupByDay([]), [])
})

test('unreadable dates share one group instead of breaking the list', () => {
  const groups = groupByDay([{ completedAt: 'x' }, { completedAt: 'y' }])
  assert.equal(groups.length, 1)
  assert.equal(dayLabel(groups[0].day, Date.now()), 'Date unknown')
  assert.equal(timeLabel('x'), '')
})

test('day labels are relative for two days and name the year only when it differs', () => {
  const now = new Date(2026, 0, 2, 9).getTime()
  const label = (...parts) => dayLabel(dayNumber(new Date(...parts)), now)
  assert.equal(label(2026, 0, 2), 'Today')
  assert.equal(label(2026, 0, 1), 'Yesterday')
  assert.match(label(2025, 11, 30), /2025/)
  assert.doesNotMatch(dayLabel(dayNumber(new Date(2026, 5, 3)), new Date(2026, 5, 20).getTime()), /2026/)
})
