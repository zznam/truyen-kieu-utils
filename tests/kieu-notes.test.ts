import assert from 'node:assert/strict'
import { test } from 'node:test'
import { verses } from '@/lib/kieu'
import {
  historicalArchiveJSON,
  historicalCitation,
  historicalNote,
  historicalNotes,
  notesForLine,
  searchHistoricalNotes,
} from '@/lib/kieu-notes'

test('the pinned edition has sequential source note numbers and an attributed download', () => {
  const data = JSON.parse(historicalArchiveJSON())
  assert.equal(data.version, 1)
  assert.equal(data.notes.length, 698)
  assert.deepEqual(
    data.notes.map((row: { number: number }) => row.number),
    Array.from({ length: 698 }, (_, i) => i + 1)
  )
  assert.match(data.source.url, /oldid=206466$/)
  assert.match(historicalCitation(3), /oldid=206466#cite_note-3$/)
  assert.equal(historicalNote(699), undefined)
})

test('alignment tolerates punctuation and old hyphens while preserving real variants', () => {
  assert.deepEqual(
    notesForLine(1).map(note => note.number),
    [1]
  )
  assert.deepEqual(
    notesForLine(15).map(note => note.number),
    [7]
  )
  assert.equal(historicalNote(2)?.line, null) // mạng / mệnh
  assert.equal(historicalNote(5)?.line, null) // Kiểu / Cảo
  assert.equal(historicalNotes.filter(note => note.line !== null).length, 246)
  const ids = new Set(verses.map(verse => verse.id))
  assert.ok(historicalNotes.every(note => note.line === null || ids.has(note.line)))
})

test('accent-free search respects the requested field, line and alignment', () => {
  const defaults = { field: 'all', alignment: 'all', line: null } as const
  assert.ok(
    searchHistoricalNotes({ ...defaults, query: 'be dau', field: 'verse' }).some(
      note => note.number === 3
    )
  )
  assert.ok(
    searchHistoricalNotes({ ...defaults, query: 'vuc hoa con', field: 'note' }).some(
      note => note.number === 3
    )
  )
  assert.equal(
    searchHistoricalNotes({ ...defaults, query: 'vuc hoa con', field: 'verse' }).length,
    0
  )
  assert.deepEqual(searchHistoricalNotes({ ...defaults, query: '#3', line: 3 }), [
    historicalNote(3),
  ])
  assert.equal(searchHistoricalNotes({ ...defaults, query: '3', alignment: 'unlinked' }).length, 0)
  assert.equal(searchHistoricalNotes({ ...defaults, query: '???' }).length, 0)
})
