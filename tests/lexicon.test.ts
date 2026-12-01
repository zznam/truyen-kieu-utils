import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addSense,
  addTerm,
  amendSense,
  alphabetInitial,
  sameReading,
  backupText,
  changeCitation,
  collect,
  deleteTerm,
  editTerm,
  emptyLexicon,
  glossaryText,
  indexEntries,
  mergeTerms,
  parseLexicon,
  promoteSense,
  readBackup,
  removeSense,
  type Lexicon,
} from '../lib/lexicon'
import { displayOccurrence, positionKey, sourceLine, spellings } from '../lib/lexicon-source'

test('lookup separates attested written forms, keeps accents in evidence and anchors repeated uses', () => {
  const forms = spellings(' TAI ')
  assert.ok(forms.has('tài') && forms.has('tai'))
  const hits = spellings(' CHỮ ').get('chữ')!
  assert.deepEqual(
    hits.filter(c => c.line === 2).map(c => c.first),
    [0, 2]
  )
  assert.equal(displayOccurrence('chữ tài', { line: 2, first: 0 }).term, 'Chữ tài')
  assert.equal(displayOccurrence('chữ', { line: 2, first: 2 }).term, 'chữ')
  assert.equal(sourceLine(2), 'Chữ tài chữ mệnh khéo là ghét nhau')
  for (const query of ['!', 'vượt quá giới hạn tiếng', '123'])
    assert.equal(spellings(query).size, 0)
  assert.ok(spellings('HONG NHAN').has('hồng nhan'))
})
test('a writer can distinguish two uses on one line, reassign evidence and reopen a tentative sense', () => {
  let entry = addTerm(emptyLexicon(), 'chữ').entries[0]
  const a = { line: 2, first: 0 }
  const b = { line: 2, first: 2 }
  assert.equal(collect(entry, { line: 2, first: 1 }), entry)
  entry = collect(collect(entry, a), b)
  assert.equal(collect(entry, b), entry)
  entry = addSense(addSense(entry, 'one', 'Ý thứ nhất'), 'two', 'Ý thứ hai')
  assert.equal(amendSense(entry, 'one', { reviewed: true }).senses[0].reviewed, false)
  entry = changeCitation(entry, positionKey(a), { sense: 'one', gloss: 'Lời đọc trong câu' })
  entry = changeCitation(entry, positionKey(b), { sense: 'two' })
  entry = amendSense(amendSense(entry, 'one', { reviewed: true }), 'two', { reviewed: true })
  entry = amendSense(entry, 'one', { kind: 'direct' })
  assert.deepEqual(
    entry.senses.map(s => s.reviewed),
    [false, true]
  )
  entry = promoteSense(entry, 'two')
  assert.equal(entry.senses[0].id, 'two')
  const edition = glossaryText([entry], true)
  assert.match(edition, /Nguyễn Du/)
  assert.match(edition, /Ý thứ hai/)
  assert.match(edition, /dòng 2, tiếng 3/)
  assert.doesNotMatch(edition, /Ý thứ nhất|Lời đọc trong câu/)
  entry = changeCitation(entry, positionKey(b), { sense: 'one' })
  assert.equal(entry.senses[0].reviewed, false)
  entry = removeSense(entry, 'one')
  assert.deepEqual(
    entry.citations.map(c => c.sense),
    ['', '']
  )
  assert.equal(entry.citations[0].gloss, 'Lời đọc trong câu')
})
test('index is accent-insensitive; entry deletion cleans links and imports preserve existing definitions', () => {
  let book = addTerm(addTerm(emptyLexicon(), 'tài'), 'mệnh')
  book = editTerm(book, 'tài', e => ({ ...addSense(e, 'one', 'Năng lực'), links: ['mệnh'] }))
  assert.deepEqual(
    indexEntries(book, 'nang luc', 'draft').map(e => e.term),
    ['tài']
  )
  assert.deepEqual(
    indexEntries(book, '', 'all', 'm').map(e => e.term),
    ['mệnh']
  )
  assert.deepEqual(indexEntries(book, '', 'basket'), [])
  const file = backupText(book)
  assert.deepEqual(readBackup(file), book)
  const imported = mergeTerms(addTerm(emptyLexicon(), 'tài'), readBackup(file)!)
  assert.equal(imported.entries.length, 2)
  assert.equal(imported.entries[0].senses.length, 0)
  assert.equal(mergeTerms(imported, book), imported)
  assert.deepEqual(deleteTerm(book, 'mệnh').entries[0].links, [])
  assert.equal(addTerm(book, 'từ giả ngoài truyện'), book)
})
test('validate storage and exchange files against the edition and the internal sense graph', () => {
  const base = addTerm(emptyLexicon(), 'tài')
  const entry = addSense(base.entries[0], 'sense', 'Lời giải')
  const valid = changeCitation(collect(entry, { line: 2, first: 1 }), '2/1', { sense: 'sense' })
  const good = { version: 1, entries: [valid] } as Lexicon
  assert.deepEqual(parseLexicon(good), good)
  for (const bad of [
    { version: 2, entries: [] },
    { version: 1, entries: [valid, valid] },
    { version: 1, entries: [{ ...valid, term: 'tai' }] },
    { version: 1, entries: [{ ...valid, links: ['tài'] }] },
    { version: 1, entries: [{ ...valid, links: ['vắng'] }] },
    { version: 1, entries: [{ ...valid, citations: [...valid.citations, ...valid.citations] }] },
    {
      version: 1,
      entries: [{ ...valid, citations: [{ ...valid.citations[0], sense: 'missing' }] }],
    },
    {
      version: 1,
      entries: [{ ...valid, citations: [], senses: [{ ...valid.senses[0], reviewed: true }] }],
    },
    { version: 1, entries: [{ ...valid, citations: [{ ...valid.citations[0], line: -1 }] }] },
  ])
    assert.equal(parseLexicon(bad), null)
  for (const invalid of ['x', 'null', JSON.stringify(good)]) assert.equal(readBackup(invalid), null)
})

test('edition privacy keeps notes opt-in and hides cross-references to omitted entries', () => {
  let author = addTerm(addTerm(emptyLexicon(), 'chữ'), 'tài')
  author = editTerm(author, 'chữ', e => ({ ...addSense(e, 's', 'Giải nghĩa'), links: ['tài'] }))
  author = editTerm(author, 'chữ', e =>
    changeCitation(collect(e, { line: 2, first: 0 }), '2/0', { sense: 's', gloss: 'Ghi riêng' })
  )
  author = editTerm(author, 'chữ', e => amendSense(e, 's', { reviewed: true }))
  assert.doesNotMatch(glossaryText(author.entries, true), /Ghi riêng|Xem thêm/)
  assert.match(glossaryText(author.entries, true, true), /Ghi riêng/)
  assert.match(glossaryText(author.entries, false), /Xem thêm: tài/)
})

test('stale readings cannot verify a newly revised definition, meaning or example', () => {
  const base = addSense(addTerm(emptyLexicon(), 'chữ').entries[0], 's', 'Giải nghĩa')
  const seen = changeCitation(collect(base, { line: 2, first: 0 }), '2/0', { sense: 's' })
  assert.equal(sameReading(addSense(seen, 't', 'Nghĩa khác'), seen, 's'), true)
  assert.equal(sameReading(amendSense(seen, 's', { definition: 'Đã sửa' }), seen, 's'), false)
  assert.equal(
    sameReading(changeCitation(seen, '2/0', { gloss: 'Đã chú thích thêm' }), seen, 's'),
    false
  )
  assert.equal(sameReading(removeSense(seen, 's'), seen, 's'), false)
  assert.equal(alphabetInitial('ấm'), 'â')
  assert.equal(alphabetInitial('ảo'), 'a')
  assert.equal(alphabetInitial('điều'), 'đ')
})
