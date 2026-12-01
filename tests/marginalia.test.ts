import test from 'node:test'
import assert from 'node:assert/strict'
import {
  addMark,
  anchoredText,
  compareMark,
  emptyNotebook,
  markedCoverage,
  markKey,
  matchingMarks,
  marginHandout,
  MARK_LIMIT,
  mergeLayer,
  packLayer,
  parallelOccurrences,
  parseNotebook,
  readLayer,
  recurringPhrases,
  reviseMark,
  sourceWords,
  type Mark,
} from '../lib/marginalia'
import { verses } from '../lib/kieu'

const a: Mark = {
  layer: 'A',
  line: 2,
  first: 0,
  last: 1,
  category: 'diction',
  note: 'Cặp từ mở đầu',
  reviewed: false,
}
const peer: Mark = { ...a, layer: 'B' }
test('anchors identify repeated words and preserve punctuation inside a span', () => {
  assert.equal(anchoredText(a), 'Chữ tài')
  assert.equal(anchoredText({ ...a, first: 2, last: 3 }), 'chữ mệnh')
  assert.equal(anchoredText({ line: 10, first: 3, last: 4 }), 'lặng, hai')
  for (const invalid of [{ line: -1 }, { first: 1.5 }, { last: 200 }, { first: 2 }, { first: -1 }])
    assert.equal(anchoredText({ ...a, ...invalid }), '')
  assert.equal(sourceWords('Trăm na\u0306m')[1].text, 'na\u0306m')
})
test('different categories and overlapping anchors coexist while exact identities stay unique', () => {
  const one = addMark(emptyNotebook(), a)
  assert.equal(addMark(one, { ...a, note: 'x' }), one)
  const two = addMark(one, { ...a, category: 'figure' })
  assert.equal(two.marks.length, 2)
  assert.equal(reviseMark(two, two.marks[1], a), two)
  const reviewed = reviseMark(one, a, { ...a, reviewed: true })
  assert.equal(reviseMark(reviewed, a, null), reviewed)
  assert.deepEqual(reviseMark(reviewed, reviewed.marks[0], null), emptyNotebook())
  assert.deepEqual(markedCoverage(verses.slice(1, 2), two.marks), { covered: 2, all: 8 })
})
test('classifies independent layers by pairwise word overlap with exact same-label matches first', () => {
  assert.equal(compareMark(a, [a, { ...a, first: 1, layer: 'A' }]), 'alone')
  assert.equal(compareMark(a, [{ ...peer, first: 2, last: 2 }]), 'alone')
  assert.equal(compareMark(a, [{ ...peer, first: 1, last: 3 }]), 'overlap')
  assert.equal(compareMark(a, [{ ...peer, category: 'voice' }]), 'different')
  assert.equal(compareMark(a, [{ ...peer, category: 'voice' }, peer]), 'shared')
})
test('search and exports honor the review subset and the choice to publish private commentary', () => {
  const reviewed = { ...peer, reviewed: true }
  assert.deepEqual(matchingMarks([a, reviewed], 'cap tu', 'diction', 'reviewed'), [reviewed])
  assert.deepEqual(matchingMarks([a], 'chu tai', '', 'all'), [a])
  assert.deepEqual(matchingMarks([a], '2', 'voice', 'all'), [])
  assert.doesNotMatch(marginHandout([a], false), /Cặp từ mở đầu/)
  assert.match(marginHandout([a], true), /Nguyễn Du[^]*Dòng 2[^]*Cặp từ mở đầu/)
})
test('interchange checks stored quotes against edition positions and merges without overwriting a peer', () => {
  const book = { version: 1 as const, marks: [a, peer] }
  const raw = packLayer(book.marks, 'A')
  assert.deepEqual(readLayer(raw), [a])
  const doc = JSON.parse(raw)
  for (const replacement of [
    { quote: 'Chữ mệnh' },
    { first: -2 },
    { layer: 'B' },
    { category: 'constructor' },
    { note: 3 },
  ]) {
    assert.equal(
      readLayer(JSON.stringify({ ...doc, marks: [{ ...doc.marks[0], ...replacement }] })),
      null
    )
  }
  assert.equal(parseNotebook({ ...book, marks: [a, a] }), null)
  assert.equal(readLayer('bad'), null)
  assert.equal(mergeLayer(book, [{ ...a, note: 'khác' }], 'B'), book)
  assert.equal(markKey(mergeLayer(emptyNotebook(), [a], 'B').marks[0]), markKey(peer))
  const full = {
    ...book,
    marks: Array.from({ length: MARK_LIMIT }, (_, i) => ({ ...a, line: i + 1 })),
  }
  assert.equal(mergeLayer(full, [peer], 'B'), full)
})
test('finds every occurrence of a tone-sensitive phrase and groups marked passages by distinct line', () => {
  const term = { ...a, first: 0, last: 0 }
  const hits = parallelOccurrences(term)
  assert.deepEqual(
    hits.filter(hit => hit.line === 2).map(hit => hit.first),
    [0, 2]
  )
  assert.ok(hits.length > 2)
  assert.ok(hits.every(h => anchoredText(h).toLocaleLowerCase('vi') === 'chữ'))
  const another = hits.find(h => h.line !== 2)!
  assert.deepEqual(recurringPhrases([term, { ...term, layer: 'B' }]), [])
  const groups = recurringPhrases([term, { ...term, ...another }])
  assert.equal(groups[0][0], 'chữ')
  assert.deepEqual(
    groups[0][1].map(m => m.line),
    [2, another.line]
  )
})
