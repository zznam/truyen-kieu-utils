import { z } from 'zod'
import { normalize } from './kieu'
import { atPosition, positionKey, sourceLine, spellings, type Location } from './lexicon-source'

export const LEXICON_KEY = 'kieu-personal-lexicon-v1'
export const ENTRY_LIMIT = 80
export const SENSE_LIMIT = 8
export const CITATION_LIMIT = 40
export const FILE_LIMIT = 8_000_000
export const kindNames = {
  open: 'Chưa phân loại',
  direct: 'Nghĩa gốc',
  figurative: 'Nghĩa chuyển',
  name: 'Tên riêng',
} as const
const termSchema = z.string().min(1).max(80)
const senseSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
  definition: z.string().max(500),
  kind: z.enum(['open', 'direct', 'figurative', 'name']),
  reviewed: z.boolean(),
})
const citationSchema = z.object({
  line: z.number().int(),
  first: z.number().int().nonnegative(),
  sense: z.string().max(64),
  gloss: z.string().max(240),
})
function distinct<T>(values: T[]) {
  return new Set(values).size === values.length
}
const entrySchema = z
  .object({
    term: termSchema,
    senses: z.array(senseSchema).max(SENSE_LIMIT),
    citations: z.array(citationSchema).max(CITATION_LIMIT),
    links: z.array(termSchema).max(ENTRY_LIMIT - 1),
  })
  .refine(entry => {
    if (
      !spellings(entry.term).has(entry.term) ||
      !distinct(entry.links) ||
      !distinct(entry.senses.map(sense => sense.id)) ||
      !distinct(entry.citations.map(positionKey))
    )
      return false
    const ids = new Set(entry.senses.map(sense => sense.id))
    return (
      entry.citations.every(c => atPosition(entry.term, c) && (!c.sense || ids.has(c.sense))) &&
      entry.senses.every(
        s => !s.reviewed || (s.definition.trim() && entry.citations.some(c => c.sense === s.id))
      )
    )
  })
const notebookSchema = z
  .object({
    version: z.literal(1),
    entries: z.array(entrySchema).max(ENTRY_LIMIT),
  })
  .refine(book => {
    const terms = new Set(book.entries.map(e => e.term))
    return (
      terms.size === book.entries.length &&
      book.entries.every(e => e.links.every(link => link !== e.term && terms.has(link)))
    )
  })

export type Sense = z.infer<typeof senseSchema>
export type Citation = z.infer<typeof citationSchema>
export type Entry = z.infer<typeof entrySchema>
export type Lexicon = z.infer<typeof notebookSchema>
export type EditEntry = (recipe: (entry: Entry) => Entry) => boolean
export const emptyLexicon = (): Lexicon => ({ version: 1, entries: [] })
export function parseLexicon(value: unknown): Lexicon | null {
  return notebookSchema.safeParse(value).data ?? null
}
export function addTerm(book: Lexicon, term: string) {
  if (
    book.entries.length >= ENTRY_LIMIT ||
    term.length > 80 ||
    book.entries.some(e => e.term === term) ||
    !spellings(term).has(term)
  )
    return book
  return { ...book, entries: [...book.entries, { term, senses: [], citations: [], links: [] }] }
}
export function editTerm(book: Lexicon, term: string, recipe: (entry: Entry) => Entry): Lexicon {
  const index = book.entries.findIndex(e => e.term === term)
  if (index < 0) return book
  const next = recipe(book.entries[index])
  if (next === book.entries[index]) return book
  return { ...book, entries: book.entries.map((entry, i) => (i === index ? next : entry)) }
}
export function deleteTerm(book: Lexicon, term: string) {
  return {
    ...book,
    entries: book.entries
      .filter(e => e.term !== term)
      .map(e =>
        e.links.includes(term) ? { ...e, links: e.links.filter(link => link !== term) } : e
      ),
  }
}
export function addSense(entry: Entry, id: string, definition: string) {
  const sense: Sense = { id, definition: definition.trim(), kind: 'open', reviewed: false }
  if (
    !sense.definition ||
    !senseSchema.safeParse(sense).success ||
    entry.senses.length >= SENSE_LIMIT ||
    entry.senses.some(s => s.id === id)
  )
    return entry
  return { ...entry, senses: [...entry.senses, sense] }
}
export function amendSense(
  entry: Entry,
  id: string,
  change: Partial<Pick<Sense, 'kind' | 'definition' | 'reviewed'>>
) {
  const senses = entry.senses.map(s => {
    if (s.id !== id) return s
    const next = { ...s, ...change }
    if (next.definition !== s.definition || next.kind !== s.kind) next.reviewed = false
    if (next.reviewed && (!next.definition.trim() || !entry.citations.some(c => c.sense === id)))
      return s
    return senseSchema.safeParse(next).success ? next : s
  })
  return { ...entry, senses }
}
// Approval or removal concerns the exact reading the user inspected. Another tab
// may already have changed its definition or the words attached to its examples.
export function sameReading(latest: Entry, displayed: Entry, id: string) {
  const sense = latest.senses.find(item => item.id === id)
  const before = displayed.senses.find(item => item.id === id)
  return (
    !!sense &&
    !!before &&
    sense.definition === before.definition &&
    sense.kind === before.kind &&
    sense.reviewed === before.reviewed &&
    JSON.stringify(
      latest.citations.filter(c => c.sense === id).map(c => [c.line, c.first, c.gloss])
    ) ===
      JSON.stringify(
        displayed.citations.filter(c => c.sense === id).map(c => [c.line, c.first, c.gloss])
      )
  )
}
export function removeSense(entry: Entry, id: string) {
  return {
    ...entry,
    senses: entry.senses.filter(s => s.id !== id),
    citations: entry.citations.map(c => (c.sense === id ? { ...c, sense: '' } : c)),
  }
}
export function promoteSense(entry: Entry, id: string) {
  const first = entry.senses.find(s => s.id === id)
  return first ? { ...entry, senses: [first, ...entry.senses.filter(s => s.id !== id)] } : entry
}
export function collect(entry: Entry, position: Location) {
  if (
    !atPosition(entry.term, position) ||
    entry.citations.length >= CITATION_LIMIT ||
    entry.citations.some(c => positionKey(c) === positionKey(position))
  )
    return entry
  return { ...entry, citations: [...entry.citations, { ...position, sense: '', gloss: '' }] }
}
export function changeCitation(
  entry: Entry,
  key: string,
  change: Partial<Pick<Citation, 'sense' | 'gloss'>> | null
) {
  const prior = entry.citations.find(c => positionKey(c) === key)
  if (
    !prior ||
    (change?.gloss && change.gloss.length > 240) ||
    (change?.sense && !entry.senses.some(s => s.id === change.sense))
  )
    return entry
  const citations = entry.citations.flatMap(c =>
    positionKey(c) !== key ? [c] : change ? [{ ...c, ...change }] : []
  )
  const senses = entry.senses.map(s =>
    s.reviewed && !citations.some(c => c.sense === s.id) ? { ...s, reviewed: false } : s
  )
  return { ...entry, citations, senses }
}
export type IndexMode = 'all' | 'draft' | 'basket' | 'multiple'
// Tone changes do not create new alphabet sections; â, ă, ô, ơ, ư, ê and đ do.
export function alphabetInitial(term: string) {
  return (term[0] ?? '')
    .normalize('NFD')
    .replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '')
    .normalize('NFC')
}
export function indexEntries(book: Lexicon, query: string, mode: IndexMode, initial = '') {
  const q = normalize(query.trim())
  return book.entries
    .filter(
      e =>
        (!initial || alphabetInitial(e.term) === initial) &&
        (normalize(e.term).includes(q) ||
          e.senses.some(s => normalize(s.definition).includes(q))) &&
        (mode !== 'draft' || !e.senses.length || e.senses.some(s => !s.reviewed)) &&
        (mode !== 'basket' || e.citations.some(c => !c.sense)) &&
        (mode !== 'multiple' || e.senses.length > 1)
    )
    .sort((a, b) => a.term.localeCompare(b.term, 'vi'))
}
export function glossaryText(entries: Entry[], reviewedOnly: boolean, includeGlosses = false) {
  const parts = [
    'Sổ tay từ Kiều',
    'Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng. Lời giải nghĩa do người đọc biên soạn.',
  ]
  const included = new Set(
    entries.filter(e => !reviewedOnly || e.senses.some(s => s.reviewed)).map(e => e.term)
  )
  for (const entry of [...entries].sort((a, b) => a.term.localeCompare(b.term, 'vi'))) {
    const senses = entry.senses.filter(s => !reviewedOnly || s.reviewed)
    if (reviewedOnly && !senses.length) continue
    parts.push('', entry.term.toLocaleUpperCase('vi'))
    if (!senses.length) parts.push('Chưa viết nghĩa.')
    senses.forEach((s, i) => {
      parts.push(
        i +
          1 +
          '. ' +
          (s.definition || '(Chưa viết nghĩa)') +
          ' · ' +
          kindNames[s.kind] +
          ' · ' +
          (s.reviewed ? 'Đã đối chứng' : 'Tạm giải')
      )
      for (const c of entry.citations.filter(c => c.sense === s.id)) {
        parts.push(
          '  “' + sourceLine(c.line) + '” (dòng ' + c.line + ', tiếng ' + (c.first + 1) + ')'
        )
        if (includeGlosses && c.gloss) parts.push('  Dùng trong câu: ' + c.gloss)
      }
    })
    const links = entry.links.filter(term => included.has(term))
    if (links.length) parts.push('Xem thêm: ' + links.join(', '))
  }
  return parts.join('\n')
}

export function backupText(book: Lexicon) {
  return JSON.stringify({ format: 'kieu-personal-lexicon', book })
}
export function readBackup(text: string): Lexicon | null {
  if (text.length > FILE_LIMIT) return null
  try {
    const raw: unknown = JSON.parse(text)
    if (
      !raw ||
      typeof raw !== 'object' ||
      !('format' in raw) ||
      raw.format !== 'kieu-personal-lexicon' ||
      !('book' in raw)
    )
      return null
    return parseLexicon(raw.book)
  } catch {
    return null
  }
}
export function mergeTerms(book: Lexicon, incoming: Lexicon) {
  const existing = new Set(book.entries.map(e => e.term))
  const additions = incoming.entries.filter(e => !existing.has(e.term))
  if (!additions.length || book.entries.length + additions.length > ENTRY_LIMIT) return book
  return { ...book, entries: [...book.entries, ...additions] }
}
