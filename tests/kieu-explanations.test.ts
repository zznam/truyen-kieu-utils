import assert from 'node:assert/strict'
import { test } from 'node:test'
import { words, verses } from '@/lib/kieu'
import {
  appVersesById,
  explanations,
  explanationText,
  explanationVerses,
  nearestExplanation,
  searchExplanations,
} from '@/lib/kieu-explanations'

test('modern notes point to exact words and real passage boundaries in the app edition', () => {
  assert.equal(explanations.length, 27)
  assert.equal(explanations.flatMap(entry => entry.terms).length, 90)
  const uniqueIds = new Set<string>()
  for (const entry of explanations) {
    const original = explanationVerses(entry)
    assert.equal(original[0]?.id, entry.first)
    assert.equal(original.at(-1)?.id, entry.last)
    for (const term of entry.terms) {
      assert.ok(!uniqueIds.has(term.id), term.id)
      uniqueIds.add(term.id)
      const line = original.find(verse => verse.id === term.line)
      const phrase = (text: string) =>
        ' ' + words(text.normalize('NFC').toLocaleLowerCase('vi')).join(' ') + ' '
      assert.ok(line && phrase(line.text).includes(phrase(term.phrase)), term.phrase)
    }
  }
  assert.equal(explanationVerses(explanations[0], true)[0]?.id, verses[0].id)
  assert.equal(explanationVerses(explanations[0], true).at(-1)?.id, 6)
  assert.match(explanationText(explanations[0]), /Nguyễn Du.*dòng 1–4/)
})

test('separates passage, word and allusion searches and uses edition line IDs', () => {
  const defaults = { query: '', filter: 'all', part: '' } as const
  const allusions = searchExplanations({ ...defaults, query: 'trang chu', filter: 'allusion' })
  assert.deepEqual(
    allusions.map(result => result.entry.first),
    [3203]
  )
  assert.deepEqual(
    allusions[0].terms.map(term => term.phrase),
    ['hồ điệp']
  )
  const phrase = searchExplanations({ ...defaults, query: 'cay em', filter: 'word' })
  assert.deepEqual(
    phrase[0]?.terms.map(term => term.line),
    [726]
  )
  assert.ok(
    !searchExplanations({ ...defaults, filter: 'passage', part: '0' }).some(
      result => result.entry.first === 726
    )
  )
  assert.equal(searchExplanations({ ...defaults, line: 727 })[0]?.entry.first, 726)
  assert.equal(searchExplanations({ ...defaults, filter: 'word', line: 727 }).length, 0)
  assert.equal(nearestExplanation(600)?.first, 602)
  assert.ok(appVersesById.has(3254))
})
