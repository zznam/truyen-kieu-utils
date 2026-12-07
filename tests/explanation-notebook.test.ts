import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  changeNotebookCard,
  emptyExplanationNotebook,
  gradeNotebookCard,
  mergeExplanationNotebook,
  notebookItem,
  notebookSearch,
  parseExplanationNotebook,
  saveExplanation,
} from '@/lib/explanation-notebook'
import { explanations } from '@/lib/kieu-explanations'

const today = '2026-12-31'
const oldNote = 'historical:2'
const passage = 'passage:1'
const term = `term:${explanations[0].terms[1].id}`

test('saves three kinds of sourced card, deduplicates and protects the existing notebook during import', () => {
  const local = saveExplanation(emptyExplanationNotebook(), oldNote, today)
  const annotated = changeNotebookCard(local, oldNote, card => ({
    ...card,
    memo: 'Giữ ghi chú cũ',
  }))
  assert.equal(saveExplanation(annotated, oldNote, today), annotated)
  assert.equal(saveExplanation(annotated, 'historical:900', today), annotated)
  const backup = saveExplanation(saveExplanation(local, passage, today), term, today)
  const parsed = parseExplanationNotebook(JSON.parse(JSON.stringify(backup)))
  assert.ok(parsed)
  const result = mergeExplanationNotebook(annotated, parsed)
  assert.deepEqual(
    result.cards.map(card => card.id),
    [oldNote, passage, term]
  )
  assert.equal(result.cards[0].memo, 'Giữ ghi chú cũ')
  assert.equal(notebookItem(oldNote)?.line, null)
  assert.match(notebookItem(oldNote)?.credit ?? '', /206466#cite_note-2/)
  assert.equal(notebookItem(term)?.line, 3)
  assert.equal(mergeExplanationNotebook(result, parsed), result)
})

test('rejects nonexistent entries, duplicate cards, invalid days and oversized private notes', () => {
  const saved = saveExplanation(emptyExplanationNotebook(), passage, today)
  const card = saved.cards[0]
  assert.equal(parseExplanationNotebook({ version: 2, cards: [card] }), null)
  assert.equal(parseExplanationNotebook({ version: 1, cards: [card, card] }), null)
  assert.equal(parseExplanationNotebook({ version: 1, cards: [{ ...card, id: 'invalid' }] }), null)
  assert.equal(
    parseExplanationNotebook({ version: 1, cards: [{ ...card, reviewOn: '2027-02-29' }] }),
    null
  )
  assert.equal(
    parseExplanationNotebook({ version: 1, cards: [{ ...card, memo: 'x'.repeat(501) }] }),
    null
  )
})

test('schedules local study intervals and filters memo text, favorites, due date and source kind', () => {
  const state = saveExplanation(
    saveExplanation(emptyExplanationNotebook(), term, today),
    passage,
    today
  )
  const reviewed = changeNotebookCard(state, term, card => ({
    ...gradeNotebookCard(card, 'remembered', today),
    favorite: true,
    memo: 'Phân biệt với đổi đời',
  }))
  assert.equal(reviewed.cards[0].reviewOn, '2027-01-01')
  assert.equal(
    gradeNotebookCard(reviewed.cards[0], 'remembered', '2027-01-01').reviewOn,
    '2027-01-04'
  )
  const defaults = {
    query: '',
    due: false,
    favorites: false,
    kind: '',
    today,
    order: 'source',
  } as const
  assert.deepEqual(
    notebookSearch(reviewed, { ...defaults, due: true }).map(row => row.card.id),
    [passage]
  )
  assert.deepEqual(
    notebookSearch(reviewed, { ...defaults, query: 'doi doi', favorites: true, kind: 'term' }).map(
      row => row.card.id
    ),
    [term]
  )
  const retry = gradeNotebookCard(reviewed.cards[0], 'again', today)
  assert.equal(retry.remembered, 0)
  assert.equal(retry.reviewOn, today)
})
