import assert from 'node:assert/strict'
import test from 'node:test'
import { prepareEbook } from '../lib/ebook'
import { verses } from '../lib/kieu'
import { cardFace, cardSheet, defaultCardSettings, verseCards } from '../lib/verse-cards'
import { verseCardHtml } from '../lib/verse-cards-print'

const range = (start: number, end: number) =>
  prepareEbook({ kind: 'range', range: { start, end } }, 'Ấn bản', 20)

test('card cutting keeps selected source order, partial couplets and the combined line', () => {
  const all = verseCards(prepareEbook({ kind: 'complete' }, 'Kiều', 20))
  assert.deepEqual(
    all.flatMap(card => card.lines),
    verses
  )
  assert.deepEqual(
    verseCards(range(2, 5)).map(c => c.lines.map(v => v.id)),
    [[2], [3, 4], [5]]
  )
  const combined = verseCards(range(129, 129))[0]
  assert.equal(combined.lines.length, 1)
  assert.ok(cardFace(combined, 'recall', false).text[0].endsWith('…'))
  assert.deepEqual(
    cardFace(combined, 'recall', true).text,
    combined.lines.map(v => v.text)
  )
  const [pair] = verseCards(range(1, 2))
  assert.deepEqual(cardFace(pair, 'recall', false).text, [verses[0].text])
  assert.deepEqual(
    cardFace(pair, 'locate', false).text,
    pair.lines.map(v => v.text)
  )
  assert.equal(cardFace(pair, 'locate', true).label, 'Dòng 1–2')
  assert.equal(cardFace(pair, 'reflect', true).ruled, true)
})

test('every duplex slot on every partly populated sheet matches after a physical turn', () => {
  const cards = verseCards(range(1, 80))
  for (const perSheet of [4, 8] as const) {
    for (const flip of ['long', 'short'] as const) {
      const settings = { ...defaultCardSettings, perSheet, flip }
      for (let count = 1; count <= perSheet * 3; count++) {
        const selected = cards.slice(0, count)
        for (let sheet = 0; sheet < Math.ceil(count / perSheet); sheet++) {
          const front = cardSheet(selected, sheet, settings, false)
          const back = cardSheet(selected, sheet, settings, true)
          const rows = []
          for (let i = 0; i < back.length; i += 2) rows.push(back.slice(i, i + 2))
          const turned = flip === 'short' ? rows.reverse() : rows.map(row => row.reverse())
          assert.deepEqual(turned.flat(), front)
        }
      }
    }
  }
})

test('single-sheet and separate-side editions preserve identifiers and contain public material only', () => {
  const options = { ...defaultCardSettings, perSheet: 4 as const }
  const book = range(1, 14)
  book.preface = 'PRIVATE PREFACE'
  book.chapters[0].title = 'PRIVATE HEADING'
  const cards = verseCards(book)
  const single = verseCardHtml('<img src=x>', cards, options, 1)
  assert.doesNotMatch(single, /PRIVATE|<img|<script|data-card="4"/)
  assert.match(single, /&lt;img src=x&gt;/)
  assert.match(single, /Tờ 2 · Mặt trước/)
  assert.match(single, /Tờ 2 · Mặt sau/)
  assert.equal(single.match(/data-card="7"/g)?.length, 2)
  const backs = verseCardHtml(book.title, cards, { ...options, sides: 'back' })
  assert.doesNotMatch(backs, /Mặt trước/)
  assert.equal(backs.match(/<section /g)?.length, 2)
})
