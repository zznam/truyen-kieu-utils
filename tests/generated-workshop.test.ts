import test from 'node:test'
import assert from 'node:assert/strict'
import { generatePairs } from '../app/services/lay_kieu'
import {
  readGeneratedPairs,
  encodeWorkshopShare,
  decodeWorkshopShare,
  generatedPoemText,
} from '../lib/poetry-workshop'

test('the largest possible generated poem survives workshop exchange with every source in order', () => {
  const pairs = generatePairs(16)
  const selected = readGeneratedPairs(pairs, 16)!
  const text = generatedPoemText(selected)
  const reopened = decodeWorkshopShare(encodeWorkshopShare(selected.map(pair => pair.stanza)))!
  assert.deepEqual(
    reopened.map(pair => [pair.sixId, pair.eightId]),
    pairs.map(pair => [pair.id6, pair.id8])
  )
  for (const item of pairs) {
    assert.ok(text.includes(item.result))
    assert.ok(text.includes('dòng ' + item.id6 + ' + ' + item.id8 + ','))
  }
})
test('a partial response or a false source credit cannot enter the workshop', () => {
  const [pair] = generatePairs(1)
  assert.equal(readGeneratedPairs([pair], 2), null)
  for (const patch of [
    { id6: 129 },
    { id8: 9999 },
    { result: 'other' },
    { verse6: 'other' },
    { verse8: 'other' },
  ])
    assert.equal(readGeneratedPairs([pair, { ...pair, ...patch }], 2), null)
})
