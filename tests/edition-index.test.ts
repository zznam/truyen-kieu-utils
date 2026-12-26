import assert from 'node:assert/strict'
import test from 'node:test'
import {
  couplets,
  getPassage,
  searchVerses,
  verseById,
  versePositions,
  verses,
  words,
} from '../lib/kieu'
import { parseReview } from '../lib/game-journey'
import { createReviewQuestion, gameModes, type GameMode } from '../lib/games'

test('every line resolves to the same edition passage as a sequential syllable count', () => {
  assert.equal(versePositions.size, verses.length)
  let pairs = 0
  for (let index = 0; index < verses.length; ) {
    const six = words(verses[index].text).length === 6
    const paired = six && words(verses[index + 1]?.text ?? '').length === 8
    const passage = verses.slice(index, index + (paired ? 2 : 1))
    if (paired) assert.deepEqual(couplets[pairs++], passage)
    for (const [offset, verse] of passage.entries()) {
      assert.equal(versePositions.get(verse.id), index + offset)
      assert.deepEqual(getPassage(verse.id), passage)
    }
    index += passage.length
  }
  assert.equal(pairs, couplets.length)
  const modified = getPassage(2)
  modified.pop()
  assert.equal(getPassage(1).length, 2)
  assert.deepEqual(getPassage(NaN), [])
})

test('review validation and play agree on isolated lines and the ends of the edition', () => {
  for (const mode of Object.keys(gameModes) as GameMode[]) {
    for (const verseId of [-1, 1, 2, 127, 129, 130, 3254, 3256, 3257, 3258]) {
      const item = { mode, verseId }
      const question = createReviewQuestion(item)
      assert.deepEqual(parseReview([item]), question ? [item] : [])
      if (question) assert.equal(question.passage[0].id, verseId)
    }
  }
})

test('indexed numeric lookup preserves the reader’s exact match and scope', () => {
  assert.equal(verseById(3257), verses.at(-1))
  assert.equal(verseById(0), undefined)
  assert.deepEqual(searchVerses('001'), [])
  assert.deepEqual(searchVerses('129'), [verseById(129)])
  assert.deepEqual(searchVerses('129', 'exact', verses.slice(0, 128)), [])
  assert.deepEqual(searchVerses('129', 'exact', verses.slice(128, 130)), [verseById(129)])
})
