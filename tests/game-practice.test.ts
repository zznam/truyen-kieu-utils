import assert from 'node:assert/strict'
import test from 'node:test'
import { practicePlan, sessionSummary, weeklyPractice } from '../lib/game-practice'
import {
  applyResult,
  claimMissionBonus,
  emptyProgress,
  parseGameProgress,
} from '../lib/game-progress'
import type { PlayMode } from '../lib/games'

const today = '2026-01-01'
function round(id: string, mode: PlayMode, correct = 5, date = today) {
  return { id, mode, date, correct, score: correct * 10 }
}

test('first visits suggest the daily set, while daily replays never appear as mission progress', () => {
  const first = practicePlan(emptyProgress(), today)
  assert.equal(first.suggestion.kind, 'daily')
  assert.equal(first.tasks[0].mode, 'daily')

  // Older players can have a completed daily set with no per-day mission counters.
  const legacy = parseGameProgress({ xp: 60, sessions: 1, dailyDates: [today] })
  const plan = practicePlan(legacy, today)
  assert.equal(plan.suggestion.kind, 'practice')
  assert.ok(plan.tasks.every(task => task.mode !== 'daily'))
  assert.equal(practicePlan(legacy, '2026-01-02').suggestion.kind, 'daily')
})

test('a second practice game advances variety, then guidance counts missing correct answers', () => {
  let progress = applyResult(emptyProgress(), round('first', 'missing', 2))
  const plan = practicePlan(progress, today)
  assert.deepEqual(plan.suggestion, {
    kind: 'practice',
    mode: 'continuation',
    correct: 0,
    total: 0,
    remaining: 8,
    changeMode: true,
  })
  assert.equal(plan.tasks.find(task => task.id === 'variety')?.mode, 'continuation')
  progress = applyResult(progress, round('second', 'continuation', 3))
  assert.deepEqual(practicePlan(progress, today).suggestion, {
    kind: 'practice',
    mode: 'order',
    correct: 0,
    total: 0,
    remaining: 5,
    changeMode: false,
  })
})

test('practice uses recent accuracy, excludes completed modes when needed and ignores daily scores', () => {
  let progress = emptyProgress()
  const yesterday = '2025-12-31'
  for (const result of [
    round('a', 'continuation', 2, yesterday),
    round('b', 'continuation', 3, yesterday),
    round('c', 'order', 3, yesterday),
    round('d', 'missing', 0),
    round('e', 'daily', 5),
  ])
    progress = applyResult(progress, result)
  const before = structuredClone(progress)
  assert.deepEqual(practicePlan(progress, today).suggestion, {
    kind: 'practice',
    mode: 'continuation',
    correct: 5,
    total: 10,
    remaining: 5,
    changeMode: true,
  })
  assert.deepEqual(progress, before)
})

test('claiming a bonus takes priority over review, followed by an optional daily and a stopping point', () => {
  let progress = applyResult(emptyProgress(), round('a', 'missing'))
  progress.review = [{ mode: 'order', verseId: 1 }]
  assert.equal(practicePlan(progress, today).suggestion.kind, 'review')
  progress = applyResult(progress, round('b', 'order'))
  assert.equal(practicePlan(progress, today).suggestion.kind, 'claim')
  progress = claimMissionBonus(progress, today)
  assert.equal(practicePlan(progress, today).suggestion.kind, 'review')
  progress.review = []
  assert.equal(practicePlan(progress, today).suggestion.kind, 'daily')
  progress = applyResult(progress, round('c', 'daily'))
  assert.equal(practicePlan(progress, today).suggestion.kind, 'done')
  assert.equal(progress.xp, 180)
})

test('journal counts correct answers including hints and distinguishes no sessions from zero accuracy', () => {
  const history = [
    { ...round('a', 'order'), score: 25 },
    round('b', 'daily', 0),
    round('c', 'order', 4),
  ]
  const all = sessionSummary(history, 'all')
  assert.equal(all.accuracy, 60)
  const ordered = sessionSummary(history, 'order')
  assert.deepEqual(
    ordered.sessions.map(item => item.id),
    ['a', 'c']
  )
  assert.equal(ordered.accuracy, 90)
  assert.equal(sessionSummary(history, 'daily').accuracy, 0)
  assert.equal(sessionSummary(history, 'missing').accuracy, null)
})

test('two weeks use non-overlapping local dates and retain activity beyond the latest 20 rounds', () => {
  let progress = parseGameProgress({
    dates: ['2025-12-18', '2025-12-19', '2025-12-25', '2025-12-26', '2026-01-02'],
  })
  for (let i = 0; i < 21; i++) progress = applyResult(progress, round(String(i), 'missing'))
  const { activeDays, previousDays, days } = weeklyPractice(progress, today)
  assert.equal(activeDays, 2)
  assert.equal(previousDays, 2)
  assert.deepEqual(days[0], { date: '2025-12-26', active: true, activity: undefined })
  assert.equal(days.at(-1)?.activity?.sessions, 21)
  assert.equal(progress.history.length, 20)
})
