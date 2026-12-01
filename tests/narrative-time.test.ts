import test from 'node:test'
import assert from 'node:assert/strict'
import { anchoredText } from '../lib/marginalia'
import {
  addEvent,
  backup,
  claimKey,
  discourse,
  discourseCompare,
  emptyTimeline,
  parseTimeline,
  readBackup,
  removeEvent,
  reviseEvent,
  saveClaim,
  type Claim,
  type TimeEvent,
  type Timeline,
} from '../lib/narrative-time'
import { chronology, oriented, publicTimeline } from '../lib/narrative-time-order'

function card(id: string, line: number): TimeEvent {
  return {
    id,
    title: 'Tên riêng ' + id,
    start: line,
    end: line,
    line,
    first: 0,
    last: 0,
    device: 'memory',
    note: 'Lời bình kín',
  }
}
function start() {
  let w = emptyTimeline()
  for (const [id, line] of [
    ['d', 4],
    ['c', 3],
    ['b', 2],
    ['a', 1],
  ] as const)
    w = addEvent(w, card(id, line))
  return { ...w, title: 'Tên trục kín' }
}
function add(w: Timeline, a: string, b: string, order: Claim['order']) {
  return saveClaim(w, null, {
    a,
    b,
    order,
    line: w.events.find(e => e.id === a)!.line,
    reason: 'Lý do kín',
  })
}
test('anchors are checked within their event context while narrative order follows the edition', () => {
  const w = start()
  assert.deepEqual(
    discourse(w).map(e => e.id),
    ['a', 'b', 'c', 'd']
  )
  const combined = { ...card('k', 129), first: 6, last: 7 }
  assert.equal(anchoredText(combined), 'Tạ lòng')
  assert.equal(discourseCompare(combined, { ...combined, last: 8 }), 0)
  assert.equal(addEvent(w, combined).events.length, 5)
  assert.equal(addEvent(w, { ...combined, last: 99 }), w)
  assert.equal(addEvent(w, { ...combined, line: 130 }), w)
  assert.equal(addEvent(w, { ...combined, id: 'a' }), w)
  assert.equal(add(w, 'a', 'a', 'before'), w)
  assert.equal(saveClaim(w, null, { a: 'a', b: 'd', line: 2, order: 'before', reason: '' }), w)
})
test('same-instant groups transmit chronology, independent events stay incomparable and explicit unknowns do not erase indirect evidence', () => {
  let w = add(add(start(), 'a', 'b', 'same'), 'c', 'b', 'after')
  w = add(w, 'a', 'c', 'unknown')
  const g = chronology(w)
  assert.equal(g.relation('a', 'b'), 'same')
  assert.equal(g.relation('a', 'c'), 'before')
  assert.equal(g.relation('c', 'a'), 'after')
  assert.equal(g.relation('d', 'c'), 'unknown')
  assert.equal(g.openPairs.length, 3)
  assert.deepEqual(
    g.levels.map(l => l.map(g => g.map(e => e.id))),
    [[['a', 'b'], ['d']], [['c']]]
  )
  assert.equal(oriented(w.claims[1], 'b'), 'before')
  assert.equal(claimKey('c', 'a'), claimKey('a', 'c'))
})
test('strict loops in and between equal-time groups withhold chronology until a claim changes', () => {
  const base = add(add(start(), 'a', 'b', 'same'), 'b', 'c', 'same')
  const contradiction = add(base, 'c', 'a', 'before')
  const g = chronology(contradiction)
  assert.deepEqual(
    g.conflictEvents.map(e => e.id),
    ['a', 'b', 'c']
  )
  assert.deepEqual(g.levels, [])
  assert.deepEqual(g.openPairs, [])
  assert.equal(g.relation('a', 'b'), 'conflict')
  assert.equal(g.conflictClaims.length, 3)
  const revised = saveClaim(contradiction, contradiction.claims[2], {
    ...contradiction.claims[2],
    order: 'unknown',
  })
  assert.equal(chronology(revised).relation('a', 'c'), 'same')
  const loop = add(add(add(start(), 'a', 'b', 'before'), 'b', 'c', 'before'), 'a', 'c', 'after')
  assert.deepEqual(
    chronology(loop).conflictEvents.map(e => e.id),
    ['a', 'b', 'c']
  )
})
test('restore and destructive edits validate claims and preserve competing changes', () => {
  const w = add(start(), 'b', 'a', 'before')
  assert.deepEqual(readBackup(backup(w)), w)
  assert.equal(readBackup('{"bad":true}'), null)
  for (const bad of [
    { ...w, version: 2 },
    { ...w, events: [...w.events, w.events[0]] },
    { ...w, claims: [...w.claims, { ...w.claims[0], a: 'a', b: 'b' }] },
    { ...w, claims: [{ ...w.claims[0], line: 4 }] },
    { ...w, claims: [{ ...w.claims[0], b: 'missing' }] },
    { ...w, events: [{ ...card('bad', 1), first: 22, last: 22 }] },
  ])
    assert.equal(parseTimeline(bad), null)
  const other = saveClaim(w, w.claims[0], { ...w.claims[0], reason: 'Đã sửa' })
  assert.equal(removeEvent(other, w, 'b'), other)
  assert.equal(saveClaim(other, w.claims[0], null), other)
  const changed = reviseEvent(w, 'a', { note: 'Thay đổi mới' })
  assert.equal(removeEvent(changed, w, 'a'), changed)
  assert.equal(removeEvent(other, w, 'd').events.length, 3)
  const deleted = removeEvent(w, w, 'b')
  assert.equal(deleted.claims.length, 0)
  assert.equal(deleted.events.length, 3)
})
test('public edition identifies source and inference and only shares event titles on opt-in', () => {
  const w = add(start(), 'b', 'a', 'before')
  const text = publicTimeline(w)
  for (const field of ['Tên riêng', 'Tên trục kín', 'Lời bình kín', 'Lý do kín', '"b"'])
    assert.ok(!text.includes(field))
  assert.match(text, /Nguyễn Du/)
  assert.match(text, /«Trăm»/)
  assert.match(text, /M2 — xảy ra trước — M1 \(dòng 2\)/)
  assert.match(publicTimeline(w, true), /Tên riêng b/)
  assert.doesNotMatch(publicTimeline(w, true), /Lý do kín|Lời bình kín|Tên trục kín/)
})
