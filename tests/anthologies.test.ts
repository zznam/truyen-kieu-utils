import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_BOOKS,
  MAX_ENTRIES,
  addEntries,
  anthologyPassage,
  anthologyText,
  appendBook,
  blankEntry,
  bookArchive,
  changeBook,
  editEntry,
  emptyShelf,
  makeBook,
  parseShelf,
  readArchive,
  removeEntry,
  selectBooks,
  selectEntries,
  shiftEntry,
  sourceIndex,
  sourceMatches,
} from '../lib/anthologies'
import { couplets, getPassage, verses } from '../lib/kieu'

test('either source line selects one entry and the combined imported line can stand alone', () => {
  const book = addEntries(makeBook('my-book', '  Gió  '), [2, 1, 129, 3257, -1].map(blankEntry))
  assert.equal(book.title, 'Gió')
  assert.deepEqual(
    book.entries.map(entry => entry.source),
    [1, 129, 3256]
  )
  assert.equal(addEntries(book, [blankEntry(2)]), book)
  assert.deepEqual(sourceMatches('3257'), [3256])
  assert.ok(sourceMatches('tram nam').includes(1))
  assert.deepEqual(sourceMatches('  '), [])
})

test('library size limits prevent overflow and stale transitions preserve unrelated shelf work', () => {
  const book = addEntries(
    makeBook('b', 'B'),
    couplets.slice(0, MAX_ENTRIES + 2).map(pair => blankEntry(pair[0].id))
  )
  assert.equal(book.entries.length, MAX_ENTRIES)
  const shelf = appendBook(emptyShelf(), book)
  assert.equal(appendBook(shelf, book), shelf)
  assert.equal(
    changeBook(shelf, 'missing', original => ({ ...original, pinned: true })),
    shelf
  )
  const fullShelf = Array.from({ length: MAX_BOOKS }).reduce<ReturnType<typeof emptyShelf>>(
    (state, _, i) => appendBook(state, makeBook(String(i), 'Thơ')),
    emptyShelf()
  )
  assert.equal(appendBook(fullShelf, book), fullShelf)
})

test('annotations, highlights and label filters compose with searches over either source line', () => {
  let book = addEntries(makeBook('b', 'B'), [1, 3].map(blankEntry))
  book = editEntry(book, 1, { title: 'Mở đầu', note: 'Ấn tượng', tag: 'Thời gian', starred: true })
  assert.deepEqual(selectEntries(book.entries, 'an tuong', 'starred', 'Thời gian'), [
    book.entries[0],
  ])
  assert.deepEqual(selectEntries(book.entries, '2', 'all', ''), [book.entries[0]])
  assert.deepEqual(selectEntries(book.entries, '', 'unannotated', ''), [book.entries[1]])
  assert.deepEqual(selectEntries(book.entries, '', 'starred', 'Khác'), [])
  const pinned = { ...makeBook('p', 'Mây'), pinned: true }
  const unpinned = makeBook('q', 'Mây trắng')
  assert.deepEqual(selectBooks([unpinned, pinned], 'may'), [pinned, unpinned])
})

test('reading positions follow the passage during reordering and move to the nearest remaining entry on deletion', () => {
  const book = { ...addEntries(makeBook('b', 'B'), [1, 3, 5].map(blankEntry)), position: 3 }
  assert.equal(shiftEntry(book, 1, -1), book)
  const moved = shiftEntry(book, 3, 1)
  assert.deepEqual(
    moved.entries.map(entry => entry.source),
    [1, 5, 3]
  )
  assert.equal(moved.position, 3)
  assert.equal(removeEntry(moved, 3).position, 5)
  const withoutFirst = removeEntry(book, 1)
  assert.equal(withoutFirst.position, 3)
  const one = removeEntry(withoutFirst, 5)
  assert.equal(removeEntry(one, 3).position, null)
})

test('portable archives preserve notes, reading position and tags while public outputs include attributed content only', () => {
  let book = addEntries(makeBook('b', 'Mây'), [3, 1].map(blankEntry))
  book = {
    ...editEntry(book, 1, { title: 'Mở đầu', note: 'riêng tư', tag: 'nhãn kín', starred: true }),
    preface: 'Lời dẫn',
    position: 1,
  }
  const archive = bookArchive(book)
  assert.deepEqual(readArchive(archive, 'imported'), { ...book, id: 'imported' })
  const text = anthologyText(book)
  assert.ok(text.indexOf('Trải qua') < text.indexOf('Trăm năm'))
  for (const output of [text, sourceIndex(book)]) {
    assert.match(output, /Nguyễn Du, Truyện Kiều/)
    assert.match(output, /bản văn trong ứng dụng/)
    assert.match(output, /Mở đầu/)
    assert.doesNotMatch(output, /riêng tư|nhãn kín/)
  }
})

test('archives and persisted shelves reject corrupt ids, duplicate entries, invalid cursors, oversized notes and unsupported versions', () => {
  const book = addEntries(makeBook('b', 'B'), [1, 129].map(blankEntry))
  const shelf = appendBook(emptyShelf(), book)
  assert.deepEqual(parseShelf(shelf), shelf)
  assert.equal(parseShelf({ ...shelf, books: [book, book] }), null)
  for (const invalid of [
    { ...book, entries: [blankEntry(2)] },
    { ...book, entries: [blankEntry(9999)] },
    { ...book, entries: [blankEntry(1), blankEntry(1)] },
    { ...book, position: 5 },
    { ...book, title: ' ' },
    { ...book, entries: [{ ...blankEntry(1), note: 'n'.repeat(1001) }] },
  ]) {
    assert.equal(
      readArchive(JSON.stringify({ format: 'kieu-anthology', version: 1, book: invalid }), 'new'),
      null
    )
    assert.equal(parseShelf({ ...shelf, books: [invalid] }), null)
  }
  assert.equal(readArchive('bad json', 'new'), null)
  assert.equal(
    readArchive(JSON.stringify({ format: 'kieu-anthology', version: 2, book }), 'new'),
    null
  )
})

test('indexed anthology lookup agrees with the edition for every source line including singletons', () => {
  for (const verse of verses) {
    assert.deepEqual(anthologyPassage(verse.id), getPassage(verse.id))
  }
  assert.deepEqual(anthologyPassage(-1), [])
})
