import { z } from 'zod'
import { couplets, normalize, passageText, searchVerses, verses, type Verse } from './kieu'

export const ANTHOLOGY_KEY = 'kieu-anthologies-v1'
export const MAX_BOOKS = 24
export const MAX_ENTRIES = 100
export const MAX_TITLE = 80
export const MAX_NOTE = 1000
export const MAX_TAG = 30
export const MAX_FILE_BYTES = 1024 * 1024

// Start with every physical source line so unpaired lines remain selectable.
// The edition's existing couplet index then links both members to the same passage.
const passageByLine = new Map<number, Verse[]>(verses.map(verse => [verse.id, [verse]]))
for (const pair of couplets) {
  for (const verse of pair) passageByLine.set(verse.id, pair)
}

export function anthologyPassage(source: number): Verse[] {
  return passageByLine.get(source) ?? []
}

function passageStart(line: number) {
  return passageByLine.get(line)?.[0].id
}

const entrySchema = z.object({
  source: z
    .number()
    .int()
    .refine(id => passageStart(id) === id),
  title: z.string().max(MAX_TITLE),
  note: z.string().max(MAX_NOTE),
  tag: z.string().max(MAX_TAG),
  starred: z.boolean(),
})
const bookSchema = z
  .object({
    id: z
      .string()
      .min(1)
      .max(64)
      .regex(/^[\w-]+$/),
    title: z.string().trim().min(1).max(MAX_TITLE),
    preface: z.string().max(MAX_NOTE),
    pinned: z.boolean(),
    entries: z
      .array(entrySchema)
      .max(MAX_ENTRIES)
      .refine(entries => new Set(entries.map(entry => entry.source)).size === entries.length),
    position: z.number().int().nullable(),
  })
  .refine(
    book => book.position === null || book.entries.some(entry => entry.source === book.position)
  )
const shelfSchema = z.object({
  version: z.literal(1),
  books: z
    .array(bookSchema)
    .max(MAX_BOOKS)
    .refine(books => new Set(books.map(book => book.id)).size === books.length),
})

export type AnthologyEntry = z.infer<typeof entrySchema>
export type Anthology = z.infer<typeof bookSchema>
export type AnthologyShelf = z.infer<typeof shelfSchema>
export type BookChange = (book: Anthology) => Anthology

export function emptyShelf(): AnthologyShelf {
  return { version: 1, books: [] }
}

export function parseShelf(value: unknown): AnthologyShelf | null {
  return shelfSchema.safeParse(value).data ?? null
}

export function makeBook(id: string, title: string): Anthology {
  return { id, title: title.trim(), preface: '', pinned: false, entries: [], position: null }
}

export function appendBook(shelf: AnthologyShelf, book: Anthology): AnthologyShelf {
  if (
    shelf.books.length >= MAX_BOOKS ||
    shelf.books.some(existing => existing.id === book.id) ||
    !bookSchema.safeParse(book).success
  )
    return shelf
  return { ...shelf, books: [...shelf.books, book] }
}

export function changeBook(shelf: AnthologyShelf, id: string, change: BookChange): AnthologyShelf {
  const original = shelf.books.find(book => book.id === id)
  if (!original) return shelf
  const next = change(original)
  if (next === original) return shelf
  return { ...shelf, books: shelf.books.map(book => (book.id === id ? next : book)) }
}

export function selectBooks(books: Anthology[], query: string) {
  const term = normalize(query.trim())
  return books
    .filter(book => normalize(book.title).includes(term))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
}

export function blankEntry(source: number): AnthologyEntry {
  return { source, title: '', tag: '', note: '', starred: false }
}

export function addEntries(book: Anthology, candidates: AnthologyEntry[]): Anthology {
  const entries = [...book.entries]
  const included = new Set(entries.map(entry => entry.source))
  for (const candidate of candidates) {
    if (entries.length >= MAX_ENTRIES) break
    const source = passageStart(candidate.source)
    if (source !== undefined && !included.has(source)) {
      entries.push({ ...candidate, source })
      included.add(source)
    }
  }
  return entries.length === book.entries.length ? book : { ...book, entries }
}

export function editEntry(
  book: Anthology,
  source: number,
  patch: Partial<Omit<AnthologyEntry, 'source'>>
): Anthology {
  if (!book.entries.some(entry => entry.source === source)) return book
  return {
    ...book,
    entries: book.entries.map(entry => (entry.source === source ? { ...entry, ...patch } : entry)),
  }
}

export function removeEntry(book: Anthology, source: number): Anthology {
  const index = book.entries.findIndex(entry => entry.source === source)
  if (index < 0) return book
  const entries = book.entries.filter(entry => entry.source !== source)
  const fallback = entries[Math.min(index, entries.length - 1)]?.source ?? null
  return { ...book, entries, position: book.position === source ? fallback : book.position }
}

export function shiftEntry(book: Anthology, source: number, direction: 1 | -1): Anthology {
  const index = book.entries.findIndex(entry => entry.source === source)
  const target = index + direction
  if (index < 0 || target < 0 || target >= book.entries.length) return book
  const entries = [...book.entries]
  ;[entries[index], entries[target]] = [entries[target], entries[index]]
  return { ...book, entries }
}

export function sourceMatches(query: string) {
  if (!query.trim()) return []
  const ids = new Set<number>()
  for (const verse of searchVerses(query)) {
    const source = passageStart(verse.id)
    if (source !== undefined) ids.add(source)
  }
  return [...ids]
}

export type EntryFilter = 'all' | 'starred' | 'unannotated'
export function selectEntries(
  entries: AnthologyEntry[],
  query: string,
  filter: EntryFilter,
  tag: string
) {
  const term = normalize(query.trim())
  return entries.filter(entry => {
    if (filter === 'starred' && !entry.starred) return false
    if (filter === 'unannotated' && entry.note.trim()) return false
    if (tag && entry.tag !== tag) return false
    if (!term) return true
    const passage = anthologyPassage(entry.source)
    return (
      [entry.title, entry.note, entry.tag, ...passage.map(verse => verse.text)].some(value =>
        normalize(value).includes(term)
      ) || passage.some(verse => String(verse.id) === term)
    )
  })
}

export function sourceRange(source: number) {
  return anthologyPassage(source)
    .map(verse => verse.id)
    .join('–')
}

export function anthologyText(book: Anthology) {
  return [
    book.title,
    book.preface,
    ...book.entries.map(entry =>
      [entry.title, passageText(anthologyPassage(entry.source))].filter(Boolean).join('\n')
    ),
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function sourceIndex(book: Anthology) {
  return [
    book.title,
    'Nguyễn Du, Truyện Kiều (bản văn trong ứng dụng)',
    ...book.entries.map((entry, index) => {
      const label = entry.title || anthologyPassage(entry.source)[0].text
      return `${index + 1}. ${label} — dòng ${sourceRange(entry.source)}`
    }),
  ].join('\n')
}

export function bookArchive(book: Anthology) {
  return JSON.stringify({ format: 'kieu-anthology', version: 1, book }, null, 2)
}

const archiveSchema = z.object({
  format: z.literal('kieu-anthology'),
  version: z.literal(1),
  book: bookSchema,
})
export function readArchive(raw: string, id: string): Anthology | null {
  if (raw.length > MAX_FILE_BYTES) return null
  try {
    const result = archiveSchema.safeParse(JSON.parse(raw))
    if (result.success) return { ...result.data.book, id }
  } catch {
    /* An invalid file must leave the shelf intact. */
  }
  return null
}
