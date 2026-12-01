import assert from 'node:assert/strict'
import test from 'node:test'
import { verses } from '../lib/kieu'
import {
  act,
  appendExcerpt,
  beginRun,
  comparable,
  cueFor,
  cueText,
  emptyRecitation,
  finishReport,
  HISTORY_LIMIT,
  moveCue,
  parseRecitation,
  program,
  recordReport,
  reportText,
  runStats,
  scopedCues,
  source,
  syllables,
  tick,
  type CueSheet,
} from '../lib/recitation'

const sheet: CueSheet = { ...emptyRecitation().sheet, countIn: 0 }
const steps = program(sheet, sheet.cues)
const run = () => beginRun(sheet, steps, 'test-run', 100)!
test('stage is assembled in selected edition order, valid appends are atomic and duplicates are skipped', () => {
  const { sheet: expanded } = appendExcerpt(sheet, 128, 130)
  assert.deepEqual(
    expanded.cues.map(c => c.id),
    [1, 2, 128, 129, 130]
  )
  assert.deepEqual(
    appendExcerpt(expanded, 129, 131).sheet.cues.map(c => c.id),
    [1, 2, 128, 129, 130, 131]
  )
  assert.equal(appendExcerpt(expanded, 129, 128).sheet, expanded)
  assert.equal(appendExcerpt(expanded, 12, 40).sheet, expanded)
  assert.equal(moveCue(expanded, 1, -1), expanded)
  assert.deepEqual(
    moveCue(expanded, 129, -1).cues.map(c => c.id),
    [1, 2, 129, 128, 130]
  )
  assert.equal(syllables(129), 14)
  assert.ok(cueText(expanded).includes(source(129).text))
})
test('role, difficulty, pickup, passes and holds agree with the estimated schedule', () => {
  const duo = {
    ...sheet,
    cues: [cueFor(1), { ...cueFor(2), voice: 'b' as const, hard: true, hold: 2 }, cueFor(3)],
    passes: 2,
  }
  assert.deepEqual(scopedCues(duo, 'hard'), scopedCues(duo, 'b'))
  assert.deepEqual(
    program(duo, scopedCues(duo, 'all'), 2).map(s => [s.cue.id, s.pass, s.target]),
    [
      [2, 1, 6000],
      [3, 1, 3000],
      [2, 2, 6000],
      [3, 2, 3000],
    ]
  )
  assert.equal(beginRun(duo, [], 'empty', 0), null)
})
test('preroll excludes silent time and delayed automatic ticks carry elapsed milliseconds across cues', () => {
  const auto = { ...sheet, countIn: 3, auto: true }
  const r = beginRun(auto, steps, 'auto', 0)!
  assert.equal(tick(r, 2000).leadLeft, 1000)
  const mid = tick(r, 6600)
  assert.equal(mid.splits.length, 1)
  assert.equal(mid.splits[0].actual, 3000)
  assert.equal(mid.elapsed, 600)
  const end = tick(mid, 12000)
  assert.equal(end.phase, 'done')
  assert.deepEqual(
    end.splits.map(s => s.actual),
    [3000, 4000]
  )
})
test('suspension and resume exclude inactive time during count-in and during a line', () => {
  const r = beginRun({ ...sheet, countIn: 3 }, steps, 'pause', 100)!
  const p = act(r, 'pause', 1100)
  assert.equal(tick(p, 10000), p)
  const after = act(p, 'resume', 10000)
  const cue = tick(after, 14000)
  assert.equal(cue.elapsed, 2000)
  const suspended = act(cue, 'pause', 15000)
  const resumed = act(suspended, 'resume', 50000)
  assert.equal(act(resumed, 'next', 50100).splits[0].actual, 3100)
})
test('restarts, flags, early finish and timing diagnostics use active attempts only', () => {
  let r = act(run(), 'restart', 600)
  r = act(r, 'flag', 800)
  r = act(r, 'next', 1600)
  r = act(r, 'finish', 1750)
  const report = finishReport(r, '2026-11-30T12:00:00.000Z')
  assert.deepEqual(
    report.splits.map(s => [s.actual, s.retriedMs, s.hard, s.complete]),
    [
      [1000, 500, true, true],
      [150, 0, false, false],
    ]
  )
  const stats = runStats(report)
  assert.equal(stats.actual, 1650)
  assert.equal(stats.pace, 360)
  assert.equal(stats.delta, -2000)
  assert.equal(stats.offPace.length, 1)
  assert.equal(stats.complete, 1)
  assert.match(reportText(report), /Nguyễn Du, Truyện Kiều/)
  assert.equal(comparable(report, { ...report, id: 'other' }), false)
})
test('history is bounded and idempotent, comparison requires a completed identical timing program', () => {
  const finished = act(act(run(), 'next', 3100), 'next', 7100)
  const report = finishReport(finished, '2026-12-01T12:00:00.000Z')
  let s = recordReport(emptyRecitation(), report)
  assert.equal(recordReport(s, report), s)
  assert.ok(comparable(report, { ...report, id: 'earlier' }))
  assert.equal(comparable(report, { ...report, id: 'earlier', auto: !report.auto }), false)
  for (let i = 0; i < HISTORY_LIMIT; i++) s = recordReport(s, { ...report, id: String(i) })
  assert.equal(s.history.length, HISTORY_LIMIT)
  assert.ok(!s.history.some(item => item.id === report.id))
  assert.deepEqual(parseRecitation(JSON.parse(JSON.stringify(s))), s)
  assert.equal(
    parseRecitation({ ...s, sheet: { ...sheet, cues: [{ ...cueFor(1), breath: 99 }] } }),
    null
  )
  assert.equal(parseRecitation({ ...s, sheet: { ...sheet, cues: [cueFor(1), cueFor(1)] } }), null)
  assert.equal(
    parseRecitation({
      ...s,
      history: [{ ...report, splits: [{ ...report.splits[0], id: verses.at(-1)!.id + 1 }] }],
    }),
    null
  )
})

test('a manual advance on an automatic deadline does not also skip the following cue', () => {
  const r = beginRun({ ...sheet, auto: true }, steps, 'boundary', 0)!
  const next = act(r, 'next', 3010)
  assert.equal(next.splits.length, 1)
  assert.equal(next.phase, 'cue')
  assert.equal(next.elapsed, 10)
})
