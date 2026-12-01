import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  dropFigure,
  dropTie,
  emptyWeb,
  MAX_FIGURES,
  nameMentions,
  parseWeb,
  putFigure,
  putTie,
  readWebBackup,
  sourceQuote,
  webBackup,
  WEB_BYTES,
  type CharacterWeb,
  type Figure,
  type Tie,
} from '../lib/character-web'
import {
  compareFigures,
  evidenceSequence,
  filteredTies,
  groups,
  publicWeb,
  shortestPath,
} from '../lib/character-web-graph'
import { verses } from '../lib/kieu'

const figure = (id: string): Figure => ({
  id,
  name: 'Tên ' + id,
  aliases: ['Bí danh ' + id],
  note: 'Ghi chú kín',
})
const edge = (
  id: string,
  from: string,
  to: string,
  line: number,
  kind: Tie['kind'] = 'help'
): Tie => ({
  id,
  from,
  to,
  kind,
  reading: 'proposed',
  citations: [{ start: line, end: line, line }],
  note: 'Lời giải riêng',
})
const figures = ['A', 'B', 'C', 'D', 'E'].map(figure)
const [ab, bc, ad, dc, db] = [
  edge('ab', 'A', 'B', 5),
  edge('bc', 'B', 'C', 4),
  edge('ad', 'A', 'D', 3),
  edge('dc', 'D', 'C', 2),
  edge('db', 'D', 'B', 1, 'oppose'),
]
const w: CharacterWeb = { version: 1, figures, ties: [ab, bc, ad, dc, db] }

test('edition ranges, identities, reference integrity and evidence limits are enforced on writes and imports', () => {
  assert.deepEqual(readWebBackup(webBackup(w)), w)
  assert.equal(readWebBackup(' '.repeat(WEB_BYTES + 1)), null)
  const invalid = [
    { ...w, version: 2 },
    { ...w, figures: [{ ...figures[0], name: 'A\nB' }, ...figures.slice(1)] },
    { ...w, figures: Array.from({ length: MAX_FIGURES + 1 }, (_, i) => figure(String(i))) },
    { ...w, figures: [...figures, { ...figure('F'), name: 'tÊn a' }] },
    { ...w, figures: [{ ...figures[0], aliases: ['Tên A'] }, ...figures.slice(1)] },
    { ...w, ties: [{ ...ab, to: 'unknown' }] },
    { ...w, ties: [{ ...ab, from: 'B' }] },
    { ...w, ties: [ab, { ...ab, id: 'also' }] },
    { ...w, ties: [{ ...ab, kind: 'abc' }] },
    { ...w, ties: [{ ...ab, citations: [] }] },
    { ...w, ties: [{ ...ab, citations: [{ start: 1, end: 9, line: 10 }] }] },
    { ...w, ties: [{ ...ab, citations: [{ start: 1, end: 41, line: 1 }] }] },
    { ...w, ties: [{ ...ab, citations: [...ab.citations, ...ab.citations] }] },
  ]
  for (const item of invalid) assert.equal(parseWeb(item), null)
  assert.equal(putTie(w, null, { ...ab, id: 'different' }), w)
  assert.deepEqual(
    putTie(w, null, { ...ab, id: 'return', from: 'B', to: 'A' }).ties.at(-1)?.id,
    'return'
  )
})
test('rename, recategorise and remove only the displayed records, preserving unrelated changes', () => {
  let s = putFigure(emptyWeb(), null, figures[0])
  assert.equal(s.figures.length, 1)
  s = putFigure(s, figures[0], { ...figures[0], name: 'Mới' })
  assert.equal(s.figures[0].name, 'Mới')
  assert.equal(putFigure(s, figures[0], { ...figures[0], name: 'Cũ' }), s)
  const revised = putTie(w, ab, {
    ...ab,
    reading: 'supported',
    citations: [...ab.citations, { start: 1, end: 2, line: 2 }],
  })
  assert.equal(revised.ties[0].citations.length, 2)
  assert.equal(putTie(revised, ab, { ...ab, note: 'Cũ' }), revised)
  assert.equal(dropTie(revised, ab), revised)
  assert.equal(dropFigure(revised, w, 'A'), revised)
  const removed = dropFigure(revised, w, 'E')
  assert.equal(removed.figures.length, 4)
  assert.deepEqual(removed.ties, revised.ties)
  const removedA = dropFigure(revised, revised, 'A')
  assert.ok(!removedA.ties.some(t => t.from === 'A' || t.to === 'A'))
})
test('whole-word multiword aliases find accent-insensitive candidate lines without adding links', () => {
  const f = { ...figure('X'), name: 'Tên giả', aliases: ['tram nam'] }
  assert.equal(nameMentions(f)[0].id, 1)
  assert.equal(nameMentions({ ...f, aliases: ['ram na'] }).length, 0)
  assert.deepEqual(nameMentions({ ...f, aliases: ['---'] }), [])
})
test('paths respect orientation, filtered edges and components, also with cycles and parallel edges', () => {
  assert.deepEqual(
    shortestPath(w.ties, 'A', 'C', true)?.map(s => s.tie.id),
    ['ab', 'bc']
  )
  assert.equal(shortestPath(w.ties, 'C', 'A', true), null)
  assert.deepEqual(
    shortestPath(w.ties, 'C', 'A', false)?.map(s => [s.from, s.to, s.tie.from, s.tie.to]),
    [
      ['C', 'B', 'B', 'C'],
      ['B', 'A', 'A', 'B'],
    ]
  )
  assert.deepEqual(shortestPath(w.ties, 'A', 'A', true), [])
  const all = [...w.ties, edge('ba', 'B', 'A', 6), edge('ab2', 'A', 'B', 7, 'protect')]
  assert.deepEqual(
    shortestPath(all, 'B', 'D', true)?.map(s => s.tie.id),
    ['ba', 'ad']
  )
  assert.equal(shortestPath(all, 'A', 'E', false), null)
  assert.deepEqual(
    groups(w, w.ties).map(g => g.sort()),
    [['A', 'B', 'C', 'D'], ['E']]
  )
  const subset = filteredTies(w, { kind: 'oppose', reading: 'proposed' })
  assert.deepEqual(subset, [db])
  assert.deepEqual(groups(w, subset), [['A'], ['B', 'D'], ['C'], ['E']])
  assert.deepEqual(filteredTies(w, { kind: '', reading: 'supported' }), [])
})
test('two-profile comparison deduplicates neighbors and keeps all directed ties and source order', () => {
  const ba = edge('ba', 'B', 'A', 1)
  assert.deepEqual(compareFigures([...w.ties, ba], 'A', 'B'), {
    direct: [ab, ba],
    shared: ['D'],
    onlyA: [],
    onlyB: ['C'],
  })
  assert.deepEqual(
    evidenceSequence([ab, ba]).map(x => x.c.line),
    [1, 5]
  )
  assert.equal(sourceQuote(1), verses[0].text)
})
test('exports use edition quotes and respect scope, original edge direction and private text', () => {
  const report = publicWeb(w, [ab], false)
  for (const text of ['Tên A', 'Bí danh', 'Ghi chú kín', 'Lời giải riêng', 'Dòng 4 ('])
    assert.ok(!report.includes(text))
  for (const text of [sourceQuote(5), 'Nguyễn Du', 'Nhân vật 1 → Giúp đỡ → Nhân vật 2'])
    assert.ok(report.includes(text))
  const path = shortestPath(w.ties, 'C', 'A', false)!
  const printed = publicWeb(w, w.ties, true, path)
  for (const text of [
    'Hành trình: Tên C → Tên B → Tên A',
    'Tên B → Giúp đỡ → Tên C',
    sourceQuote(4),
  ])
    assert.ok(printed.includes(text))
  for (const text of ['Bí danh', 'Ghi chú kín', 'Lời giải riêng', 'Tên D'])
    assert.ok(!printed.includes(text))
})
