import test from 'node:test'
import assert from 'node:assert/strict'
import { searchVerses, searchMode, verseMatcher } from '../lib/kieu'

test('whole-word Vietnamese search preserves diacritics on request and marks repeated matches', () => {
  const line = 'Hoa, họa hoa hỏa thoang'
  assert.deepEqual(
    verseMatcher('hoa', 'word')
      .matches(line)
      .map(({ start, end }) => line.slice(start, end)),
    ['Hoa', 'họa', 'hoa', 'hỏa']
  )
  assert.deepEqual(verseMatcher('hoa', 'exact').matches(line), [
    { start: 0, end: 3 },
    { start: 9, end: 12 },
  ])
  assert.equal(verseMatcher('hoạ'.normalize('NFD'), 'exact').matches('Hoạ!').length, 1)
  assert.equal(verseMatcher('an', 'word').matches('lan an an').length, 2)
  assert.equal(verseMatcher('an').matches('lan an an').length, 3)
  assert.equal(searchMode('unknown'), 'loose')
})

test('exact phrases, line lookups and empty input retain edition semantics', () => {
  assert.ok(searchVerses('TRĂM   NĂM'.normalize('NFD'), 'exact').some(v => v.id === 1))
  assert.ok(!searchVerses('tram nam', 'exact').some(v => v.id === 1))
  assert.ok(searchVerses('tram nam', 'word').some(v => v.id === 1))
  for (const mode of ['word', 'exact', 'loose'] as const) {
    assert.deepEqual(
      searchVerses('129', mode).map(v => v.id),
      [129]
    )
    assert.equal(searchVerses(' ', mode).length, 3257)
  }
})
