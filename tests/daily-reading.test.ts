import assert from 'node:assert/strict'
import test from 'node:test'
import { dailyReadings, dailyReadingText } from '../lib/daily-reading'
import { dailyPassage, passageText } from '../lib/kieu'

test('daily archive uses local calendar days, including leap day and year boundaries', () => {
  const days = dailyReadings('2028-03-01')
  assert.equal(days.length, 7)
  assert.equal(days[1].day, '2028-02-29')
  assert.deepEqual(days[1].passage, dailyPassage(new Date(2028, 1, 29, 23)))
  assert.equal(dailyReadings('2027-01-01')[6].day, '2026-12-26')
  assert.deepEqual(dailyReadings(''), [])
})
test('the weekly download is chronological and credits all seven source passages', () => {
  const text = dailyReadingText('2027-01-01')
  assert.ok(text.startsWith('2026-12-26'))
  assert.equal(text.match(/Nguyễn Du, Truyện Kiều/g)?.length, 7)
  for (const { day, passage } of dailyReadings('2027-01-01'))
    assert.ok(text.includes(day + '\n' + passageText(passage)))
})
