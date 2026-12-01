import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  assessment,
  creatorFile,
  emptyPlayer,
  emptyPuzzle,
  enterCell,
  learnerFile,
  parsePlayer,
  parsePuzzle,
  publish,
  readCrossword,
  removeWord,
  saveWord,
  startLesson,
} from '../lib/crossword'
import {
  cellKey,
  cellsFor,
  fit,
  layoutError,
  maskedSource,
  numbered,
  populate,
  positions,
  wordsFor,
  type Word,
} from '../lib/crossword-grid'
import { printCrossword } from '../lib/crossword-print'
const root: Word = {
  id: 'PRIVATE_ID',
  line: 1,
  first: 0,
  last: 1,
  clue: 'Khoảng thời gian?',
  place: { row: 5, col: 4, dir: 'across' },
}
const vertical: Word = {
  id: 'middle',
  line: 1,
  first: 1,
  last: 3,
  clue: 'Từ nào qua ô giao?',
  place: { row: 5, col: 5, dir: 'down' },
}
const tail: Word = {
  id: 'end',
  line: 1,
  first: 3,
  last: 5,
  clue: 'Cụm cuối câu?',
  place: { row: 7, col: 5, dir: 'across' },
}
const bank: Word = { id: 'secret', line: 2, first: 0, last: 1, clue: 'CLUE_WITHHELD', place: null }
const project = {
  ...emptyPuzzle(),
  title: 'Bài <x>',
  note: 'PRIVATE_NOTE',
  entries: [root, vertical, tail, bank],
}
test('source anchors are contiguous, bounded, accent preserving and masked in context', () => {
  assert.deepEqual(wordsFor(root), ['Trăm', 'năm'])
  assert.equal(maskedSource(vertical), 'Trăm [ … ] người ta,')
  assert.deepEqual(parsePuzzle(project), project)
  for (const w of [
    { ...root, last: 0 },
    { ...root, line: 333333 },
    { ...root, last: 60 },
    { ...root, first: -1 },
    { ...root, clue: ' ' },
  ])
    assert.equal(parsePuzzle({ ...project, entries: [w] }), null)
  assert.equal(
    parsePuzzle({ ...project, entries: [root, { ...root, id: 'another', place: null }] }),
    null
  )
})
test('placement rejects touching ends, parallel adjacency, disconnected clusters, mismatches and overflow', () => {
  const shift = (w: Word, row: number, col: number, dir: 'across' | 'down'): Word => ({
    ...w,
    place: { row, col, dir },
  })
  assert.equal(layoutError(project.entries), '')
  assert.match(layoutError([root, shift(vertical, 5, 6, 'across')]), /chạm cạnh/)
  assert.match(layoutError([root, shift(vertical, 6, 4, 'across')]), /chạm cạnh/)
  assert.match(layoutError([root, shift(vertical, 10, 4, 'across')]), /nối với nhau/)
  assert.match(layoutError([root, shift(vertical, 5, 4, 'down')]), /không khớp/)
  assert.match(layoutError([root, shift(vertical, 5, 5, 'across')]), /cùng một chiều/)
  assert.match(layoutError([shift(vertical, 12, 12, 'down')]), /vượt/)
  const letter = {
    ...root,
    id: 'different',
    line: 2,
    first: 0,
    last: 1,
    place: { row: 5, col: 4, dir: 'down' as const },
  }
  assert.ok(layoutError([root, letter]))
  assert.equal(removeWord(project, vertical), project)
  assert.deepEqual(removeWord(project, tail).entries, [root, vertical, bank])
})
test('auto layout retries waiting words after finding a bridge and never fabricates a word', () => {
  const pool = [root, tail, vertical, bank].map(w => ({ ...w, place: null })),
    arranged = populate(pool)
  assert.ok(arranged.slice(0, 3).every(w => w.place))
  assert.equal(arranged[3].place, null)
  assert.equal(layoutError(arranged), '')
  assert.deepEqual(
    arranged.map(w => wordsFor(w)),
    pool.map(w => wordsFor(w))
  )
  assert.equal(fit(arranged, bank), null)
  assert.deepEqual(populate(arranged), arranged)
})
test('coincident starts share a number; crossings share an accent-sensitive answer and hint history', () => {
  const down = { ...root, id: 'down', last: 2, place: { row: 5, col: 4, dir: 'down' as const } }
  assert.deepEqual(
    numbered([down, root]).map(v => [v.number, v.word.id]),
    [
      [1, root.id],
      [1, 'down'],
    ]
  )
  const lesson = publish(project)!,
    p = startLesson(lesson),
    id = cellKey(5, 5)
  const bad = enterCell(p, p, id, 'nam')
  assert.equal(assessment(root, bad).correct, 0)
  const fixed = enterCell(bad, bad, id, 'NĂM'.normalize('NFD'), true)
  assert.equal(assessment(root, fixed).correct, 1)
  assert.equal(assessment(vertical, fixed).correct, 1)
  assert.deepEqual(fixed.revealed, [id])
  assert.equal(enterCell(fixed, bad, id, 'năm'), fixed)
  const independent = enterCell(fixed, p, cellKey(5, 4), 'Trăm')
  assert.equal(assessment(root, independent).correct, 2)
  assert.deepEqual(parsePlayer(independent), independent)
  assert.equal(parsePlayer({ ...p, fills: { '12,12': 'guess' } }), null)
  assert.equal(parsePlayer({ ...emptyPlayer(), revealed: ['0,0'] }), null)
  assert.equal(cellsFor(project.entries).size, 6)
  assert.equal(positions(tail)[0].text, 'cõi')
})
test('learner editions and print sheets exclude notes, bank clues and original IDs; keys preserve cited answers', () => {
  const lesson = publish(project)!,
    raw = learnerFile(lesson),
    sheet = printCrossword(lesson, false),
    key = printCrossword(lesson, true)
  for (const text of [raw, sheet, key])
    for (const sentinel of ['PRIVATE_ID', 'PRIVATE_NOTE', 'CLUE_WITHHELD'])
      assert.ok(!text.includes(sentinel))
  assert.ok(!raw.includes('Trăm'))
  assert.ok(!sheet.includes('Trăm'))
  assert.ok(key.includes('Trăm năm'))
  assert.ok(sheet.includes('Nguyễn Du'))
  assert.ok(sheet.includes('&lt;x&gt;'))
  assert.ok(!sheet.includes('<x>'))
  assert.deepEqual(readCrossword(raw), { kind: 'pupil', lesson })
  assert.deepEqual(readCrossword(creatorFile(project)), { kind: 'author', puzzle: project })
  assert.equal(
    readCrossword(
      JSON.stringify({
        format: 'kieu-crossword-pupil',
        edition: 'truyen-kieu-utils-v1',
        lesson: { ...lesson, entries: [bank] },
      })
    ),
    null
  )
  for (const file of [raw, creatorFile(project)]) {
    const envelope = JSON.parse(file)
    assert.equal(readCrossword(JSON.stringify({ ...envelope, edition: 'other' })), null)
    delete envelope.edition
    assert.equal(readCrossword(JSON.stringify(envelope)), null)
  }
  assert.equal(readCrossword('<html>'), null)
  assert.equal(readCrossword('x'.repeat(170001)), null)
})
test('edits preserve unrelated concurrent work and reject stale word changes and deletions', () => {
  const revised = saveWord(project, root, { ...root, clue: 'Đã sửa' })
  assert.equal(revised.entries[0].clue, 'Đã sửa')
  assert.equal(saveWord(revised, root, { ...root, clue: 'Cũ' }), revised)
  assert.equal(removeWord(revised, root), revised)
  const other = saveWord(revised, bank, { ...bank, clue: 'Khác' })
  assert.equal(other.entries[0].clue, 'Đã sửa')
  assert.equal(other.entries[3].clue, 'Khác')
})

test('the instant lesson cites four edition phrases joined by three exact crossings', async () => {
  const { starterLesson } = await import('../lib/crossword-starter')
  const expected = new Map([
    [1, 'cõi người ta'],
    [162, 'Người quốc sắc'],
    [1068, 'sắc nước hương trời'],
    [2251, 'phương trời'],
  ])
  for (const word of starterLesson.entries)
    assert.equal(wordsFor(word).join(' '), expected.get(word.line))
  assert.equal(layoutError(starterLesson.entries), '')
  assert.equal(
    [...cellsFor(starterLesson.entries).values()].filter(c => c.across && c.down).length,
    3
  )
  assert.deepEqual(readCrossword(learnerFile(starterLesson)), {
    kind: 'pupil',
    lesson: starterLesson,
  })
})
