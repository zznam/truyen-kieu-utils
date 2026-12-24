import test from 'node:test'
import assert from 'node:assert/strict'
import {
  annotate,
  createPlan,
  dayIsValid,
  emptyPlans,
  lastLine,
  importPlan,
  planFile,
  readPlanFile,
  PLAN_FILE_BYTES,
  listSessions,
  nextLine,
  parsePlans,
  planStats,
  previewPlan,
  rebuildFrom,
  recordProgress,
  reschedule,
  type Recipe,
} from '../lib/reading-plan'
import { agendaText, calendarFile } from '../lib/reading-plan-export'
import { verses } from '../lib/kieu'

const recipe: Recipe = {
  title: 'Mùa xuân',
  start: 121,
  end: 136,
  firstDay: '2028-02-28',
  weekdays: [1, 2, 3, 4, 5],
  daysOff: ['2028-02-29'],
  method: 'pace',
  perDay: 4,
  finish: '2028-03-03',
}
function plan() {
  return createPlan(emptyPlans(), 'my-plan', recipe).plans[0]
}
test('pace schedules preserve physical source entries, skip rest dates and handle leap years', () => {
  const { sessions, error } = previewPlan(recipe)
  assert.equal(error, '')
  assert.deepEqual(
    sessions.map(s => s.date),
    ['2028-02-28', '2028-03-01', '2028-03-02', '2028-03-03']
  )
  assert.deepEqual(
    sessions.map(s => [s.start, s.end]),
    [
      [121, 124],
      [125, 128],
      [129, 132],
      [133, 136],
    ]
  )
  assert.ok(dayIsValid('2028-02-29'))
  assert.equal(dayIsValid('2027-02-29'), false)
  const full = previewPlan({ ...recipe, start: 1, end: lastLine, perDay: 40 }).sessions
  assert.equal(full.length, Math.ceil(verses.length / 40))
  assert.equal(full.at(-1)?.end, lastLine)
})
test('finish-date pacing spreads material to the last available date with even loads', () => {
  const due = previewPlan({ ...recipe, method: 'finish', end: 130 }).sessions
  assert.deepEqual(
    due.map(s => s.end - s.start + 1),
    [3, 3, 2, 2]
  )
  const light = previewPlan({ ...recipe, method: 'finish', end: 122 }).sessions
  assert.deepEqual(
    light.map(s => s.date),
    ['2028-02-28', '2028-03-03']
  )
  for (const invalid of [
    { weekdays: [] },
    { daysOff: ['2028-02-31'] },
    { perDay: 41 },
    { start: 0 },
    { end: 120 },
    { method: 'finish' as const, finish: '2028-01-01' },
    { method: 'finish' as const, finish: '2028-02-28', end: 3220 },
    { start: 1, end: lastLine, perDay: 1 },
  ])
    assert.ok(previewPlan({ ...recipe, ...invalid }).error)
})
test('partial progress, catch-up workload, completion date and source lookup use the specified plan', () => {
  let p = recordProgress(plan(), 129, 130, '2028-03-03')
  const item = p.sessions[2]
  assert.equal(nextLine(item), 131)
  assert.deepEqual(listSessions(p, 'partial', '2028-03-03', '131'), [item])
  assert.equal(planStats(p, '2028-03-03').backlog, 10)
  assert.equal(recordProgress(p, 129, 140, '2028-03-03'), p)
  p = recordProgress(p, 129, 132, '2028-03-04')
  assert.equal(p.sessions[2].completed, '2028-03-04')
  assert.equal(recordProgress(p, 129, 132, '2028-03-05'), p)
  assert.equal(recordProgress(p, 129, null, '2028-03-05').sessions[2].completed, null)
})
test('manual moves and catch-up leave source coverage, notes, partials and finished dates intact', () => {
  let p = recordProgress(plan(), 125, 128, '2028-03-01')
  p = annotate(recordProgress(p, 129, 129, '2028-03-02'), 129, 'giữ lại', '')
  assert.equal(reschedule(p, 121, '2028-03-01'), p)
  assert.equal(reschedule(p, 121, '2028-02-29'), p)
  assert.equal(reschedule(p, 125, '2028-03-06'), p)
  const moved = reschedule(p, 121, '2028-03-06')
  assert.equal(moved.sessions[0].date, '2028-03-06')
  const recovered = rebuildFrom(moved, '2028-02-29')
  assert.deepEqual(
    recovered.sessions.map(s => s.date),
    ['2028-03-02', '2028-03-01', '2028-03-03', '2028-03-06']
  )
  assert.deepEqual(recovered.sessions[1], p.sessions[1])
  assert.equal(recovered.sessions[2].through, 129)
  assert.equal(recovered.sessions[2].note, 'giữ lại')
  assert.equal(rebuildFrom(recovered, '2028-02-29'), recovered)
})
test('storage validates source coverage, rule consistency, active plan, completion stamps and limits', () => {
  const shelf = createPlan(emptyPlans(), 'p', recipe)
  assert.deepEqual(parsePlans(shelf), shelf)
  assert.equal(createPlan(shelf, 'p', recipe), shelf)
  assert.equal(parsePlans({ ...shelf, active: 'absent' }), null)
  assert.equal(parsePlans({ ...shelf, plans: [shelf.plans[0], shelf.plans[0]] }), null)
  const [p] = shelf.plans
  for (const patch of [
    { date: '2028-02-29' },
    { date: p.sessions[1].date },
    { end: 128 },
    { through: 125 },
    { through: 124 },
    { completed: '2028-03-02' },
    { note: 'x'.repeat(501) },
  ]) {
    assert.equal(
      parsePlans({
        ...shelf,
        plans: [{ ...p, sessions: [{ ...p.sessions[0], ...patch }, ...p.sessions.slice(1)] }],
      }),
      null
    )
  }
})
test('calendar files use exclusive all-day ends, stable UIDs, escaped folded UTF-8 text and attributed links', () => {
  let p = { ...plan(), title: 'Kiều,;\\\n'.repeat(8) }
  p = recordProgress(annotate(p, 121, 'Ghi chú tuyệt mật', ''), 121, 124, '2028-02-28')
  const now = new Date('2028-02-28T18:30:00Z')
  const raw = calendarFile(p, false, now, 'https://example.org')
  for (const line of raw.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75)
  const text = raw.replace(/\r\n /g, '')
  assert.match(text, /DTSTART;VALUE=DATE:20280228\r\nDTEND;VALUE=DATE:20280229/)
  assert.match(text, /UID:my-plan-121@lich-doc-kieu/)
  assert.match(text, /DTSTAMP:20280228T183000Z/)
  assert.ok(text.includes('/reading-room?from=121&to=124'))
  assert.ok(text.includes('Kiều\\,\\;\\\\\\n'))
  assert.equal((text.match(/BEGIN:VEVENT/g) ?? []).length, 4)
  assert.equal(
    (calendarFile(p, true, now, 'https://example.org').match(/BEGIN:VEVENT/g) ?? []).length,
    3
  )
  for (const result of [text, agendaText(p)]) assert.ok(!result.includes('Ghi chú tuyệt mật'))
})

test('short finish-date plans also work at the upper supported date boundary', () => {
  const result = previewPlan({
    ...recipe,
    start: 1,
    end: 2,
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    firstDay: '9998-12-30',
    method: 'finish',
    finish: '9998-12-31',
  })
  assert.equal(result.error, '')
  assert.deepEqual(
    result.sessions.map(s => s.date),
    ['9998-12-30', '9998-12-31']
  )
})

test('a stale note cannot overwrite a more recent version of the same assignment', () => {
  const p = annotate(plan(), 121, 'ghi mới', '')
  assert.equal(annotate(p, 121, 'ghi cũ', ''), p)
  assert.equal(annotate(p, 121, 'đã hợp nhất', 'ghi mới').sessions[0].note, 'đã hợp nhất')
})

test('editable transfer preserves progress and includes notes only on request', () => {
  const original = annotate(recordProgress(plan(), 121, 123, '2028-03-01'), 121, 'riêng', '')
  const shared = planFile(original)
  assert.ok(!shared.includes('riêng'))
  assert.equal(readPlanFile(shared)?.sessions[0].through, 123)
  const restored = readPlanFile(planFile(original, true))!
  assert.deepEqual(restored, original)
  const shelf = { ...emptyPlans(), active: original.id, plans: [original] }
  const next = importPlan(shelf, restored, 'copy')
  assert.equal(next.active, original.id)
  assert.equal(next.plans[0], original)
  assert.deepEqual(next.plans[1], { ...original, id: 'copy', title: 'Mùa xuân (2)' })
  assert.deepEqual(parsePlans(next), next)
  assert.equal(importPlan(next, original, 'copy'), next)
  let full = emptyPlans()
  for (let i = 0; i < 8; i++) full = importPlan(full, original, 'copy-' + i)
  assert.equal(new Set(full.plans.map(p => p.title)).size, 8)
  assert.equal(importPlan(full, original, 'too-many'), full)
  assert.deepEqual(parsePlans(full), full)
})

test('editable transfer rejects invalid versions, editions, ranges, dates and oversized files', () => {
  const valid = JSON.parse(planFile(plan()))
  const first = valid.plan.sessions[0]
  for (const patch of [{ version: 2 }, { edition: 'other' }, { format: 'other' }, { plan: null }])
    assert.equal(readPlanFile(JSON.stringify({ ...valid, ...patch })), null)
  for (const patch of [
    { through: 125 },
    { date: '2028-02-29' },
    { end: 123 },
    { note: 'x'.repeat(501) },
  ]) {
    const bad = {
      ...valid.plan,
      sessions: [{ ...first, ...patch }, ...valid.plan.sessions.slice(1)],
    }
    assert.equal(readPlanFile(planFile(bad, true)), null)
    const shelf = emptyPlans()
    assert.equal(importPlan(shelf, bad, 'copy'), shelf)
  }
  assert.equal(readPlanFile('{'), null)
  assert.equal(readPlanFile(' '.repeat(PLAN_FILE_BYTES) + planFile(plan())), null)
})
