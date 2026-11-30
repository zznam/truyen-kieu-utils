import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  activityNames,
  defaultRecipe,
  eligiblePairs,
  generateWorksheet,
  reorderQuestion,
  worksheetText,
  type Activity,
} from '../lib/classroom'
import { couplets, normalize, topicPassages, words } from '../lib/kieu'

const kinds = Object.keys(activityNames) as Activity[]
const all = { ...defaultRecipe, kinds, count: kinds.length }
test('a worksheet has unique, reproducible sources, cycles chosen activities and respects caps', () => {
  const sample = generateWorksheet(all, couplets)!
  assert.deepEqual(sample, generateWorksheet(all, couplets))
  assert.notDeepEqual(
    sample.questions,
    generateWorksheet({ ...all, seed: 'khác' }, couplets)!.questions
  )
  assert.deepEqual(
    sample.questions.map(q => q.name),
    Object.values(activityNames)
  )
  assert.equal(new Set(sample.questions.map(q => q.id)).size, kinds.length)
  assert.equal(generateWorksheet(all, couplets.slice(0, 1))!.questions.length, 1)
  for (const count of [0, 1.5, 17, NaN])
    assert.equal(generateWorksheet({ ...all, count }, couplets), null)
  assert.equal(generateWorksheet({ ...all, kinds: [] }, couplets), null)
  assert.equal(generateWorksheet(all, []), null)
})

test('pool intersects inclusive bounds, accent-insensitive search, exact topic and bookmarks', () => {
  const pair = topicPassages('nature')[1]
  const recipe = {
    ...all,
    topic: 'nature',
    savedOnly: true,
    keyword: normalize(pair[1].text),
    range: [pair[0].id, pair[1].id] as [number, number],
  }
  assert.deepEqual(eligiblePairs(recipe, [pair[1].id]), [pair])
  assert.deepEqual(eligiblePairs(recipe, []), [])
  assert.deepEqual(eligiblePairs({ ...recipe, range: [pair[0].id, pair[0].id] }, [pair[0].id]), [])
  const ordered = generateWorksheet({ ...all, sourceOrder: true }, couplets)!.questions.map(
    q => q.source[0].id
  )
  assert.deepEqual(
    ordered,
    ordered.slice().sort((a, b) => a - b)
  )
})

test('objective prompts can be recovered from the printed key, open responses get rubrics', () => {
  for (const seed of ['sen', 'tre', 'trúc']) {
    const [blank, continuation, order, accents, rhyme, ...open] = generateWorksheet(
      { ...all, seed },
      couplets
    )!.questions
    assert.equal(
      blank.stimulus.replace('______', blank.answer),
      blank.source.map(v => v.text).join('\n')
    )
    assert.equal(continuation.answer, continuation.source[1].text)
    assert.equal(continuation.stimulus, continuation.source[0].text)
    assert.notDeepEqual(order.stimulus.split(' · '), words(order.source[0].text))
    assert.deepEqual(order.stimulus.split(' · ').sort(), words(order.answer).sort())
    assert.equal(normalize(accents.stimulus), normalize(accents.answer))
    assert.deepEqual(
      rhyme.answer.split(' · '),
      rhyme.source.map(v => words(v.text)[5])
    )
    assert.ok(open.every(q => q.open && q.answer.length > 0))
  }
})

test('edited question order is shared by screen, student handout and teacher key', () => {
  const sheet = generateWorksheet(all, couplets)!
  const moved = reorderQuestion(sheet, 1, -1)
  assert.equal(moved.questions[0], sheet.questions[1])
  assert.equal(reorderQuestion(sheet, 0, -1), sheet)
  const paper = worksheetText(moved, false, true)
  const key = worksheetText(moved, true, false)
  assert.ok(paper.includes('1. Nhớ câu bát'))
  assert.ok(paper.includes('_____'))
  assert.ok(!paper.includes('Tiêu chí:'))
  assert.ok(!paper.includes(moved.questions.at(-1)!.answer))
  assert.ok(key.includes(moved.questions.at(-1)!.answer))
  assert.ok(key.includes('Nguyễn Du, Truyện Kiều'))
})
