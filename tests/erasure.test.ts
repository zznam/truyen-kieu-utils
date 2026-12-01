import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ERASURE_LIMITS,
  changeVariant,
  comparison,
  editableFile,
  emptyShelf,
  newErasure,
  occurrences,
  poemText,
  readEditable,
  readerFile,
  readPoem,
  readShelf,
  removeEntry,
  retainedStats,
  selectWords,
  sourceRows,
  storeProject,
  toggleBreak,
  travel,
  verseLines,
  workspace,
} from '../lib/erasure'

const range = { start: 1, end: 2 }
const p = newErasure(range)
const kept = selectWords(p.B, ['2:2', '1:5', '2:0', '1:0'], 'keep')

test('positional selections preserve accents, capitalization and source order even with repeated words', () => {
  assert.deepEqual(verseLines(range, kept), ['Trăm ta', 'Chữ chữ'])
  assert.deepEqual(occurrences(range, ' CHỮ '.normalize('NFD')), ['2:0', '2:2'])
  assert.deepEqual(occurrences(range, 'CHU'), [])
  assert.deepEqual(occurrences(range, 'tài mệnh'), [])
  const joined = sourceRows({ start: 129, end: 129 })
  assert.equal(joined.length, 1)
  assert.ok(joined[0].words.length > 8)
  assert.ok(
    joined[0].words.every(
      (word, i) =>
        word.id === '129:' + i && word.text === joined[0].text.slice(word.offset, word.end)
    )
  )
})

test('three layouts keep edition order, discard removed ends and never introduce empty lines', () => {
  const marked = toggleBreak(toggleBreak(kept, '1:0'), '2:0')
  assert.deepEqual(verseLines(range, { ...marked, layout: 'manual' }), ['Trăm', 'ta Chữ', 'chữ'])
  assert.deepEqual(verseLines(range, { ...marked, layout: 'flow' }), ['Trăm ta Chữ chữ'])
  assert.deepEqual(verseLines(range, marked), ['Trăm ta', 'Chữ chữ'])
  assert.equal(toggleBreak(marked, '1:1'), marked)
  const erased = selectWords(marked, ['2:0'], 'erase')
  assert.deepEqual(erased.breaks, ['1:0'])
  assert.deepEqual(verseLines(range, { ...erased, layout: 'manual' }), ['Trăm', 'ta chữ'])
  assert.deepEqual(verseLines(range, p.B), [])
  assert.equal(poemText(p, p.B), '')
})

test('coverage and the four comparison groups count occurrences instead of surface spelling', () => {
  const project = {
    ...p,
    A: selectWords(p.B, ['1:0', '2:0'], 'keep'),
    B: selectWords(p.B, ['2:0', '2:2'], 'keep'),
  }
  const groups = comparison(project)
  assert.deepEqual(
    ['A', 'both', 'B'].map(g => groups.filter(x => x.group === g).map(x => x.id)),
    [['1:0'], ['2:0'], ['2:2']]
  )
  assert.equal(groups.filter(x => x.group === 'neither').length, 11)
  assert.deepEqual(retainedStats(range, project.B), {
    total: 14,
    count: 2,
    percent: 14,
    retained: [
      { line: 1, all: 6, count: 0 },
      { line: 2, all: 8, count: 2 },
    ],
  })
})

test('only the chosen variant, public credit and source identifiers enter a portable reader edition', () => {
  const project = {
    ...p,
    title: 'Hai chữ',
    byline: 'Người biên soạn',
    note: 'private words',
    B: kept,
  }
  const file = readerFile(project, 'B')
  assert.deepEqual(readPoem(JSON.parse(JSON.stringify(file))), file)
  assert.deepEqual(file.variant.kept, ['1:0', '1:5', '2:0', '2:2'])
  const dormant = { ...project, B: toggleBreak(kept, '2:0') }
  assert.deepEqual(readerFile(dormant, 'B').variant.breaks, [])
  assert.deepEqual(readEditable(editableFile(dormant))?.B.breaks, ['2:0'])
  assert.equal(JSON.stringify(file).includes('private words'), false)
  assert.deepEqual(
    Object.keys(file).sort(),
    ['format', 'edition', 'range', 'title', 'byline', 'variant'].sort()
  )
  assert.deepEqual(readEditable(editableFile(project)), project)
  assert.equal(readEditable(file), null)
  assert.equal(readPoem(editableFile(project)), null)
  assert.equal(
    poemText(file, file.variant),
    'Hai chữ\n\nNgười lược chữ: Người biên soạn\n\nTrăm ta\nChữ chữ\n\nLược chữ từ Nguyễn Du, Truyện Kiều · dòng 1–2 của bản văn trong ứng dụng.'
  )
})

test('reader and private project validation reject ungrounded, duplicate or unretained positions and incompatible editions', () => {
  const file = readerFile(p, 'A')
  for (const variant of [
    { ...p.B, kept: ['1:0', '1:0'] },
    { ...p.B, kept: ['1:100'] },
    { ...p.B, kept: ['3:0'] },
    { ...p.B, kept: ['1:0'], breaks: ['2:0'] },
    { ...p.B, kept: ['1:0'], breaks: ['1:0', '1:0'] },
    { ...p.B, layout: 'other' },
  ]) {
    assert.equal(readPoem({ ...file, variant }), null)
    assert.equal(readEditable(editableFile({ ...p, A: variant as typeof p.A })), null)
  }
  for (const extra of [
    { range: { start: 2, end: 1 } },
    { range: { start: 1, end: 41 } },
    { edition: 'other' },
    { format: 'unknown' },
    { variant: p.B },
  ]) {
    assert.equal(readPoem({ ...file, ...extra }), null)
  }
  assert.deepEqual(readEditable(editableFile({ ...p, A: p.B })), { ...p, A: p.B })
})

test('shelf writes and confirmations preserve changed records while allowing unrelated updates and independent copies', () => {
  const s = storeProject(storeProject(emptyShelf(), 'one', p, null), 'two', p, null)
  const later = { ...p, note: 'new note' }
  const edits = storeProject(s, 'one', later, p)
  assert.equal(storeProject(edits, 'one', { ...p, title: 'stale' }, p), edits)
  assert.equal(removeEntry(edits, s.entries[0]), edits)
  const copied = storeProject(edits, 'three', { ...p, title: 'fork' }, null)
  const removed = removeEntry(copied, s.entries[1])
  assert.deepEqual(
    removed.entries.map(e => e.project.note),
    ['new note', '']
  )
  assert.equal(storeProject(removed, 'two', p, p), removed)
  assert.equal(storeProject(removed, 'one', p, null), removed)
  assert.equal(storeProject(removed, '!', p, null), removed)
  assert.deepEqual(readShelf(removed), removed)
  assert.equal(readShelf({ ...removed, entries: [removed.entries[0], removed.entries[0]] }), null)
  let full = emptyShelf()
  for (let i = 0; i < ERASURE_LIMITS.projects; i++) full = storeProject(full, 'p-' + i, p, null)
  assert.equal(storeProject(full, 'another', p, null), full)
})

test('independent variant history restores selection and lineation, bounds memory and invalidates abandoned redo', () => {
  let work = changeVariant(workspace(p), 'B', kept)
  work = changeVariant(work, 'A', work.project.B)
  work = changeVariant(work, 'B', { ...kept, layout: 'manual', breaks: ['2:0'] })
  const back = travel(work, 'A', 'undo')
  assert.deepEqual(back.project.A, p.A)
  assert.deepEqual(back.project.B, work.project.B)
  assert.deepEqual(travel(back, 'A', 'redo').project, work.project)
  const revised = changeVariant(back, 'A', { ...p.A, layout: 'flow' })
  assert.equal(travel(revised, 'A', 'redo'), revised)
  assert.deepEqual(travel(work, 'B', 'undo').project.B, kept)
  for (let i = 0; i < 33; i++)
    work = changeVariant(work, 'A', selectWords(work.project.A, ['1:0'], 'invert'))
  assert.equal(work.histories.A.past.length, 30)
})
