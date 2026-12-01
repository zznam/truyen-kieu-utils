import test from 'node:test'
import assert from 'node:assert/strict'
import { verses, words } from '../lib/kieu'
import { anchoredText } from '../lib/marginalia'
import {
  addSighting,
  attach,
  backup,
  changeConnection,
  deleteMotif,
  editMotif,
  emptyShelf,
  keepMotif,
  LIMITS,
  lineGap,
  motifCoverage,
  newMotif,
  parseShelf,
  readBackup,
  removeSighting,
  sourceKey,
  trajectory,
  updateSighting,
  type Evidence,
} from '../lib/motifs'
import { decodeTrail, publicTrail, trailPath, trailText } from '../lib/motifs-trail'

const first = { start: 1, end: 2, line: 2, first: 0, last: 0 }
const second = { ...first, first: 2, last: 2 }
const distant = { start: 3, end: 4, line: 4, first: 0, last: 1 }
function motif() {
  const m = newMotif('m', 'Mô-típ riêng')!
  let next = addSighting(addSighting(addSighting(m, distant), second), first)
  next = updateSighting(next, sourceKey(first), {
    form: 'Dạng riêng A',
    note: 'Bình riêng B',
    function: 'tension',
  })
  return { ...next, question: 'Câu hỏi riêng C' }
}
test('anchored records preserve repeated words, context overlap and edition order around the combined source line', () => {
  const m = motif()
  assert.deepEqual(
    trajectory(m, '', '', false).map(sourceKey),
    [first, second, distant].map(sourceKey)
  )
  assert.equal(anchoredText(first), 'Chữ')
  assert.equal(anchoredText(second), 'chữ')
  assert.equal(addSighting(m, first), m)
  for (const bad of [
    { ...first, line: 3 },
    { ...first, first: -1 },
    { ...first, last: 100 },
    { ...first, start: 0 },
  ])
    assert.equal(addSighting(m, bad), m)
  assert.equal(trajectory(m, 'dang rieng', 'tension', false).length, 1)
  assert.equal(trajectory(m, 'binh rieng', 'open', false).length, 0)
  const coverage = motifCoverage(m.sightings)
  assert.deepEqual([coverage.contexts, coverage.lines, coverage.widest?.gap], [4, 2, 2])
  const gap = verses.findIndex(v => words(v.text).length > 8)
  assert.ok(gap > 0)
  const at = (line: number): Evidence => ({ start: line, end: line, line, first: 0, last: 0 })
  assert.equal(lineGap(at(verses[gap - 1].id), at(verses[gap + 1].id)), 2)
  assert.equal(anchoredText({ ...at(verses[gap].id), first: 6, last: 7 }), 'Tạ lòng')
})
test('links are forward, deduplicated and cleaned up atomically after an unchanged deletion', () => {
  const m = motif(),
    a = sourceKey(first),
    b = sourceKey(second)
  const linked = attach(m, b, a, 'contrast')
  assert.deepEqual(linked.links, [{ from: a, to: b, type: 'contrast', reason: '' }])
  assert.equal(attach(linked, a, b, 'transform'), linked)
  assert.equal(attach(linked, a, a, 'repeat'), linked)
  assert.equal(attach(linked, a, 'invalid', 'repeat'), linked)
  assert.deepEqual(trajectory(linked, '', '', true).map(sourceKey), [sourceKey(distant)])
  const updated = changeConnection(linked, linked.links[0], { reason: 'Vừa sửa' })
  assert.equal(removeSighting(updated, linked, a), updated)
  assert.equal(changeConnection(updated, linked.links[0], null), updated)
  const wrong = updateSighting(updated, a, { note: 'Từ thẻ hai' })
  assert.equal(removeSighting(wrong, updated, a), wrong)
  const deleted = removeSighting(updated, updated, a)
  assert.equal(deleted.links.length, 0)
  assert.deepEqual(deleted.sightings.map(sourceKey), [sourceKey(distant), b])
  const book = keepMotif(emptyShelf(), updated)
  assert.equal(deleteMotif(book, linked), book)
  assert.equal(
    editMotif(book, 'stale', () => m),
    book
  )
  assert.deepEqual(deleteMotif(book, updated), emptyShelf())
})
test('share links and text contain only source references and selected edge types; parser rejects corrupt graph and ranges', () => {
  let m = attach(motif(), sourceKey(first), sourceKey(distant), 'transform')
  m = changeConnection(m, m.links[0], { reason: 'Luận riêng D' })
  const trail = publicTrail(m, m.sightings)
  const path = trailPath(trail)
  const params = new URL(path, 'https://example.test').searchParams
  assert.deepEqual(decodeTrail(params.get('trail')!, params.get('arcs')!), trail)
  const text = trailText(trail)
  assert.match(text, /Nguyễn Du/)
  assert.match(text, /Biến đổi → dấu 3/)
  assert.match(text, /dòng 2, tiếng 3–3/)
  for (const value of [
    'Mô-típ riêng',
    'Dạng riêng A',
    'Bình riêng B',
    'Câu hỏi riêng C',
    'Luận riêng D',
    'Tạo xung đột',
  ])
    for (const body of [path, text, JSON.stringify(trail)]) assert.ok(!body.includes(value))
  const partial = publicTrail(m, trajectory(m, '', 'tension', false))
  assert.equal(partial.stops.length, 1)
  assert.equal(partial.links.length, 0)
  const base = params.get('trail')!
  for (const [stops, arcs] of [
    [base, '2.0.t'],
    [base, '0.3.t'],
    [base, '0.1.r~0.1.c'],
    [base, '0.1.m'],
    ['0.3.2.0.0', ''],
    ['1.2.2.0.50', ''],
    ['1.2.2.0.0~1.2.2.0.0', ''],
    ['1.2.2.1.1~1.2.2.0.0', ''],
  ])
    assert.equal(decodeTrail(stops, arcs), null)
})
test('private import validates all references, lengths and distinct document IDs before copying', () => {
  const m = attach(motif(), sourceKey(first), sourceKey(distant), 'repeat')
  assert.deepEqual(readBackup(backup(m), 'copy'), { ...m, id: 'copy' })
  assert.deepEqual(parseShelf(keepMotif(emptyShelf(), m))?.motifs, [m])
  for (const changes of [
    { sightings: [...m.sightings, m.sightings[0]] },
    { links: [...m.links, ...m.links] },
    { links: [{ ...m.links[0], to: 'missing' }] },
    { name: '   ' },
    { sightings: [{ ...m.sightings[0], last: 100 }] },
    { sightings: [{ ...m.sightings[0], note: 'x'.repeat(601) }] },
  ])
    assert.equal(
      readBackup(
        JSON.stringify({ format: 'kieu-motif-notebook', version: 1, motif: { ...m, ...changes } }),
        'copy'
      ),
      null
    )
  assert.equal(parseShelf({ version: 1, motifs: [m, m] }), null)
  assert.equal(readBackup('x'.repeat(LIMITS.bytes + 1), 'copy'), null)
})
