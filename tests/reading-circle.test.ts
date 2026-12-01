import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addMember,
  addStop,
  additionalRound,
  adjustClock,
  beginStop,
  closeCircle,
  limits,
  moveStop,
  newCircle,
  parkTopic,
  parseCircle,
  recordTurn,
  rotateRoles,
  setRole,
  tally,
  timeLeft,
  writeRecord,
  type Circle,
} from '../lib/reading-circle'
import { circleMinutes, discussionPrompt } from '../lib/reading-circle-minutes'

const first = { start: 129, end: 129, minutes: 2, lens: 'voice' as const, custom: '' }
const second = {
  start: 1,
  end: 2,
  minutes: 3,
  lens: 'image' as const,
  custom: 'Bạn nghe chữ nào rõ nhất?',
}
function plan() {
  let circle = newCircle()
  for (const alias of ['An', 'Bình', 'Chi']) circle = addMember(circle, alias)
  return addStop(addStop(circle, 'a', first), 'b', second)
}
function live() {
  return beginStop(plan(), 'a', 1000)
}
function resolve(circle: Circle, name: string, choice: 'spoke' | 'passed' | 'undo') {
  return recordTurn(circle, 'a', 1, name, choice)
}

test('agenda source ranges honor irregular imported lines, preserve the chosen question and bound the clock', () => {
  const p = plan()
  assert.match(discussionPrompt(first), /Giọng thơ/)
  assert.equal(discussionPrompt(second), second.custom)
  assert.equal(addStop(p, 'bad', { ...first, end: 300 }), p)
  assert.equal(addStop(p, 'bad', { ...first, minutes: 61 }), p)
  assert.equal(addStop(p, 'a', second), p)
  assert.deepEqual(
    moveStop(p, 'b', -1).stops.map(s => s.id),
    ['b', 'a']
  )
  assert.equal(beginStop(p, 'b', 1000), p)
  assert.deepEqual(parseCircle(p), p)
})

test('exclusive assignments rotate to the next seat, and participant aliases remain distinct', () => {
  let p = plan()
  assert.equal(addMember(p, ' Bình  '), p)
  p = setRole(setRole(p, 'An', 'reader'), 'Bình', 'reader')
  assert.deepEqual(
    p.members.map(person => person.role),
    [null, 'reader', null]
  )
  p = rotateRoles(setRole(p, 'An', 'keeper'))
  assert.deepEqual(
    p.members.map(person => person.role),
    [null, 'keeper', 'reader']
  )
  assert.deepEqual(parseCircle(p), p)
  assert.equal(addMember(live(), 'Lan').members.length, 3)
})

test('the fair queue protects against stale actions and gives quieter readers priority in later rounds', () => {
  let c = live()
  const initial = c
  assert.equal(resolve(c, 'Chi', 'spoke'), c)
  assert.equal(additionalRound(c, 'a', 1), c)
  c = resolve(c, 'An', 'spoke')
  assert.equal(resolve(c, 'An', 'spoke'), c)
  c = resolve(c, 'Bình', 'passed')
  c = resolve(c, 'Bình', 'undo')
  assert.equal(tally(c, 'Bình').passed, 0)
  c = resolve(resolve(c, 'Bình', 'passed'), 'Chi', 'spoke')
  c = additionalRound(c, 'a', 1)
  assert.equal(c.stops[0].rounds[1][0].name, 'Bình')
  assert.equal(resolve(c, 'Bình', 'spoke'), c)
  assert.deepEqual(tally(c, 'Bình'), { spoke: 0, passed: 1 })
  assert.equal(initial.stops[0].rounds[0][0].result, 'waiting')
  assert.deepEqual(parseCircle(c), c)
  c = beginStop(c, 'b', 5000)
  assert.equal(c.stops[1].rounds[0][0].name, 'Bình')
  assert.equal(recordTurn(c, 'a', 2, 'Bình', 'spoke'), c)
})

test('the clock uses elapsed wall time, survives reload, pauses, and stays at zero until the facilitator acts', () => {
  let c = live()
  assert.equal(timeLeft(c, 31_000), 90_000)
  c = adjustClock(c, 'a', 'pause', 31_000)
  assert.equal(timeLeft(c, 991_000), 90_000)
  c = adjustClock(c, 'a', 'extend', 1000_000)
  assert.equal(c.leftMs, 150_000)
  c = adjustClock(c, 'a', 'resume', 1000_000)
  assert.equal(timeLeft(parseCircle(JSON.parse(JSON.stringify(c)))!, 1190_000), 0)
  assert.equal(c.active, 0)
  assert.equal(adjustClock(c, 'b', 'pause', 1010_000), c)
  c = adjustClock(c, 'a', 'extend', 1200_000)
  assert.equal(timeLeft(c, 1200_000), 60_000)
})

test('closed public minutes omit private notes, names and pass counts while the facilitator debrief includes them', () => {
  let c = resolve(live(), 'An', 'passed')
  c = writeRecord(c, 'a', 'note', 'Ghi chú tuyệt mật')
  c = writeRecord(c, 'a', 'outcome', 'Ý kiến chung đã thống nhất')
  c = parkTopic(c, 'a', 'parking', 'Câu hỏi hẹn lại')
  c = closeCircle(c, 'a')
  assert.equal(c.phase, 'closed')
  const publicText = circleMinutes(c, false)
  const privateText = circleMinutes(c, true)
  for (const expected of ['Nguyễn Du, Truyện Kiều', 'Dòng 129', 'Ý kiến chung', 'Câu hỏi hẹn lại'])
    assert.ok(publicText.includes(expected))
  assert.doesNotMatch(publicText, /tuyệt mật|lượt nhường|Chặng 2|Bình/)
  assert.match(privateText, /Ghi chú tuyệt mật/)
  assert.match(privateText, /An · Thành viên · 0 lượt nói, 1 lượt nhường/)
  assert.equal(writeRecord(c, 'a', 'note', 'thay đổi'), c)
  assert.equal(beginStop(c, 'b', 5000), c)
  assert.deepEqual(parseCircle(c), c)
})

test('validation rejects unknown rosters, inconsistent progress, duplicated roles, unsupported versions and oversized notes', () => {
  const c = live()
  const stage = c.stops[0]
  const round = stage.rounds[0]
  const invalid = [
    { ...c, version: 2 },
    { ...c, topics: [{ id: 'x', stopId: 'b', text: 'future', resolved: false }] },
    { ...c, stops: [stage, { ...c.stops[1], note: 'future' }] },
    { ...c, active: 2 },
    { ...c, phase: 'plan' },
    { ...c, members: c.members.map(p => ({ ...p, role: 'reader' })) },
    { ...c, topics: [{ id: 'x', stopId: 'absent', text: 'why', resolved: false }] },
    { ...c, stops: [{ ...stage, note: 'x'.repeat(limits.note + 1) }] },
    { ...c, stops: [{ ...stage, rounds: [[...round.slice(1), round[1]]] }] },
    {
      ...c,
      stops: [{ ...stage, rounds: [[round[0], { ...round[1], result: 'spoke' }, round[2]]] }],
    },
  ]
  for (const value of invalid) assert.equal(parseCircle(value), null)
})
