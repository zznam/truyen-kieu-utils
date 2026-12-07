import archive from '@/app/data/kieu-notes-1911.json'
import { normalize, verses, words } from '@/lib/kieu'

export const historicalEdition = {
  title: 'Kim, Vân, Kiều truyện',
  credit: 'Trương Vĩnh Ký · bản in 1911',
  url: 'https://vi.wikisource.org/w/index.php?oldid=206466',
  scan: 'https://vi.wikisource.org/wiki/Tập_tin:Kim_Van_Kieu_truyen_Truong_Vinh_Ky.pdf',
  license: 'Phạm vi công cộng',
}

export type HistoricalNote = (typeof archive)[number] & { line: number | null }
export type ArchiveField = 'all' | 'verse' | 'note'
export type ArchiveAlignment = 'all' | 'linked' | 'unlinked'

function spelling(text: string) {
  return words(text.normalize('NFC').toLocaleLowerCase('vi')).join(' ')
}

// Punctuation and historic hyphenation can differ. Preserve Vietnamese tones
// and leave textual variants and non-unique matches in the source edition.
const lineBySpelling = new Map<string, number | null>()
for (const verse of verses) {
  const key = spelling(verse.text)
  lineBySpelling.set(key, lineBySpelling.has(key) ? null : verse.id)
}

export const historicalNotes: HistoricalNote[] = archive.map(row => ({
  ...row,
  line: lineBySpelling.get(spelling(row.verse)) ?? null,
}))
const noteIndex = historicalNotes.map(row => ({
  row,
  verse: normalize(spelling(row.verse)),
  note: normalize(spelling(row.note)),
}))
const notesByLine = new Map<number, HistoricalNote[]>()
for (const row of historicalNotes) {
  if (row.line === null) continue
  const notes = notesByLine.get(row.line) ?? []
  notesByLine.set(row.line, [...notes, row])
}

export function notesForLine(line: number): readonly HistoricalNote[] {
  return notesByLine.get(line) ?? []
}

export function historicalNote(number: number) {
  return historicalNotes[number - 1]
}

export function searchHistoricalNotes({
  query,
  field,
  alignment,
  line,
}: {
  query: string
  field: ArchiveField
  alignment: ArchiveAlignment
  line: number | null
}) {
  const input = query.trim()
  const phrase = normalize(spelling(input))
  const number = /^#?\d+$/.test(input) ? Number(input.replace('#', '')) : null
  if (input && !phrase && number === null) return []
  return noteIndex
    .filter(entry => {
      if (line !== null && entry.row.line !== line) return false
      if (alignment === 'linked' && entry.row.line === null) return false
      if (alignment === 'unlinked' && entry.row.line !== null) return false
      if (number !== null) return entry.row.number === number
      if (!phrase) return true
      return (
        (field !== 'note' && entry.verse.includes(phrase)) ||
        (field !== 'verse' && entry.note.includes(phrase))
      )
    })
    .map(entry => entry.row)
}

export function historicalCitation(number: number) {
  return `${historicalEdition.title}, ${historicalEdition.credit}, chú thích ${number}. ${historicalEdition.url}#cite_note-${number}`
}

export function historicalArchiveJSON() {
  return JSON.stringify({ version: 1, source: historicalEdition, notes: archive }, null, 2) + '\n'
}
