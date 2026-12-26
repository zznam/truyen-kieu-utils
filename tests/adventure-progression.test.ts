import assert from 'node:assert/strict'
import test from 'node:test'
import { makeArchive, readArchive } from '../lib/data-center'
import {
  ADVENTURE_STORAGE_KEY,
  applyAdventureEvent,
  emptyAdventure,
  exportAdventure,
  importAdventure,
  longestStreak,
  parseAdventure,
  pinAdventureAchievement,
  shiftDay,
} from '../lib/gamification'
import { verses } from '../lib/kieu'

const date = '2026-01-01'
const [first, second] = verses.map(verse => verse.id)

test('aging out a pinned seven-day streak keeps the saved adventure and backups readable', () => {
  let state = emptyAdventure()
  for (let i = 0; i < 366; i++) {
    const offset = i < 7 ? i : 2 * i
    state = applyAdventureEvent(state, { type: 'create', id: String(i) }, shiftDay(date, offset))
  }
  state = pinAdventureAchievement(state, 'habit')
  assert.equal(state.pinnedAchievement, 'habit')
  const next = applyAdventureEvent(state, { type: 'create', id: 'latest' }, shiftDay(date, 732))
  assert.equal(longestStreak(next), 6)
  assert.deepEqual(importAdventure(exportAdventure(next)), next)
  assert.equal(next.pinnedAchievement, null)

  // Older versions could already have persisted the stale pin.
  assert.deepEqual(parseAdventure({ ...next, pinnedAchievement: 'habit' }), next)
  assert.equal(parseAdventure({ ...next, pinnedAchievement: 'invented' }), null)

  const fromArchive = (value: object) =>
    readArchive(makeArchive([{ key: ADVENTURE_STORAGE_KEY, value }], '2026-01-01T00:00:00Z'))
  const legacy = { ...next, pinnedAchievement: 'habit' }
  assert.deepEqual(fromArchive(legacy)?.entries[0]?.value, next)
  assert.deepEqual(fromArchive(state)?.entries[0]?.value, state)
  for (const value of [
    { ...legacy, stats: { ...next.stats, privateNote: 'preserve me' } },
    { ...legacy, pinnedAchievement: 'invented' },
    { ...emptyAdventure(), pinnedAchievement: 'habit' },
  ]) {
    assert.deepEqual(fromArchive(value)?.invalid, [ADVENTURE_STORAGE_KEY])
  }
})

test('a clock rollback cannot re-award a mastered line or hide the last genuine practice date', () => {
  const later = shiftDay(date, 1)
  let state = applyAdventureEvent(
    emptyAdventure(),
    { type: 'review', id: 'first', verseIds: [first] },
    later
  )
  const before = state
  state = applyAdventureEvent(
    state,
    { type: 'review', id: 'mixed', verseIds: [first, second] },
    date
  )
  assert.equal(state.stats.reviews, 2)
  assert.equal(state.xp - before.xp, 3)
  assert.deepEqual(state.mastery[first], { count: 1, lastDate: later })
  state = applyAdventureEvent(
    state,
    {
      type: 'session',
      id: 'classic',
      mode: 'missing',
      correct: 1,
      total: 5,
      hints: 0,
      verseIds: [first],
    },
    date
  )
  assert.deepEqual(state.mastery[first], { count: 1, lastDate: later })
  assert.equal(
    applyAdventureEvent(state, { type: 'review', id: 'return', verseIds: [first] }, later),
    state
  )
  const next = applyAdventureEvent(
    state,
    { type: 'review', id: 'new', verseIds: [first] },
    shiftDay(later, 1)
  )
  assert.equal(next.mastery[first].count, 2)
})

test('a focus session that spans the daily cap credits all remaining eligible minutes exactly once', () => {
  const focus = (id: string, minutes: number) => ({
    type: 'focus' as const,
    id,
    minutes,
    verseIds: [first],
  })
  let state = applyAdventureEvent(emptyAdventure(), focus('one', 60), date)
  state = applyAdventureEvent(state, focus('two', 59), date)
  const crossing = focus('crossing', 5)
  const next = applyAdventureEvent(state, crossing, date)
  assert.equal(next.stats.focusMinutes, 120)
  assert.equal(next.activity[0].focusMinutes, 120)
  assert.equal(next.xp - state.xp, 2)
  assert.equal(next.coins - state.coins, 1)
  assert.equal(applyAdventureEvent(next, crossing, date), next)
  assert.equal(applyAdventureEvent(next, focus('over', 5), date), next)
  assert.equal(
    applyAdventureEvent(next, focus('tomorrow', 5), shiftDay(date, 1)).stats.focusMinutes,
    125
  )
})

test('adventure backups preserve legacy recall counts without dropping unrecognized fields', () => {
  const state = emptyAdventure()
  const backup = (value: object) =>
    JSON.stringify({ app: 'kieu-adventure', version: 1, state: value })
  for (const count of [4, 5]) {
    const legacy = { ...state, mastery: { 1: { count, lastDate: date } } }
    assert.equal(importAdventure(backup(legacy))?.mastery[1].count, 3)
    assert.equal(legacy.mastery[1].count, count)
    assert.equal(
      importAdventure(backup({ ...legacy, profile: { ...state.profile, future: true } })),
      null
    )
    const archive = readArchive(
      makeArchive([{ key: ADVENTURE_STORAGE_KEY, value: legacy }], '2026-01-01T00:00:00Z')
    )
    assert.deepEqual(archive?.entries[0].value, importAdventure(backup(legacy)))
  }
  assert.equal(
    importAdventure(backup({ ...state, mastery: { 1: { count: 6, lastDate: date } } })),
    null
  )
})
