import assert from 'node:assert/strict'
import test from 'node:test'
import { DAYS_PER_WEEK, formatLocalDay, localDateKey, recentDays } from '../lib/local-day'

test('local day keys and display labels refer to the same date at either end of a day', () => {
  for (const date of [new Date(2028, 1, 29, 0, 1), new Date(2028, 1, 29, 23, 59)]) {
    assert.equal(localDateKey(date), '2028-02-29')
    assert.equal(formatLocalDay(localDateKey(date)), '29/02/2028')
  }
})

test('a week offset gives the preceding calendar window in chronological order', () => {
  assert.deepEqual(recentDays('2026-01-11', DAYS_PER_WEEK), [
    '2025-12-29',
    '2025-12-30',
    '2025-12-31',
    '2026-01-01',
    '2026-01-02',
    '2026-01-03',
    '2026-01-04',
  ])
  assert.deepEqual(recentDays('', DAYS_PER_WEEK), [])
})
