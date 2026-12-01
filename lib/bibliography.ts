import { z } from 'zod'
import { normalize } from './kieu'
import { excerpt } from './reading-room'

export const BIBLIOGRAPHY_KEY = 'kieu-bibliography-v1'
export const MAX_SOURCES = 60
export const MAX_CARDS = 12
export const BACKUP_BYTES = 5_000_000
export const sourceKinds = { book: 'Sách', article: 'Bài tạp chí', web: 'Trang mạng' } as const
export const stages = { queued: 'Chờ đọc', reading: 'Đang đọc', read: 'Đã đọc' } as const
export const verdicts = {
  unchecked: 'Chưa đánh giá',
  usable: 'Có thể sử dụng',
  verify: 'Cần kiểm chứng',
} as const
const idSchema = z.string().regex(/^[\w-]{1,80}$/)
// RIS records are line-oriented. Catalog text must fit on one printable line.
const lineSchema = z.string().regex(/^[^\p{Cc}\p{Zl}\p{Zp}]*$/u)
const rangeSchema = z
  .object({ start: z.number().int(), end: z.number().int() })
  .refine(r => excerpt(r).length > 0)

export function externalAddress(value: string): boolean {
  try {
    if (!/^https?:\/\/[^/\\]/i.test(value) || /[\s\\\p{Cc}]/u.test(value)) return false
    const url = new URL(value)
    return Boolean(url.hostname) && !url.username && !url.password
  } catch {
    return false
  }
}
export const metadataSchema = z.object({
  kind: z.enum(['book', 'article', 'web']),
  title: lineSchema.trim().min(1).max(160),
  author: lineSchema.trim().max(120),
  year: z.string().regex(/^(?:[1-9]\d{3})?$/),
  venue: lineSchema.trim().max(160),
  edition: lineSchema.trim().max(100),
  url: lineSchema
    .trim()
    .max(500)
    .refine(url => !url || externalAddress(url)),
})
const cardSchema = z.object({
  id: idSchema,
  locator: lineSchema.trim().min(1).max(80),
  quotation: z.string().trim().min(1).max(600),
  range: rangeSchema.nullable(),
})
export type SourceCard = z.infer<typeof cardSchema>
function uniqueIds(entries: { id: string }[]) {
  return new Set(entries.map(entry => entry.id)).size === entries.length
}
const recordSchema = z.object({
  id: idSchema,
  meta: metadataSchema,
  status: z.enum(['queued', 'reading', 'read']),
  verdict: z.enum(['unchecked', 'usable', 'verify']),
  evaluation: z.string().max(800),
  shelfmark: z.string().max(180),
  cards: z.array(cardSchema).max(MAX_CARDS).refine(uniqueIds),
})
const librarySchema = z.object({
  version: z.literal(1),
  sources: z.array(recordSchema).max(MAX_SOURCES).refine(uniqueIds),
})
export type Metadata = z.infer<typeof metadataSchema>
export type Source = z.infer<typeof recordSchema>
export type Bibliography = z.infer<typeof librarySchema>
export type EditSource = (recipe: (record: Source) => Source) => boolean

export function emptyBibliography(): Bibliography {
  return { version: 1, sources: [] }
}
export function parseBibliography(input: unknown): Bibliography | null {
  const parsed = librarySchema.safeParse(input)
  return parsed.success ? parsed.data : null
}
export function makeRecord(id: string, meta: Metadata): Source {
  return {
    id,
    meta,
    status: 'queued',
    verdict: 'unchecked',
    evaluation: '',
    shelfmark: '',
    cards: [],
  }
}
// Apply only fields the writer changed. A concurrent edit to the same field needs review.
export function mergeMetadata(
  original: Metadata,
  draft: Metadata,
  latest: Metadata
): Metadata | null {
  const kindChangedInDraft = draft.kind !== original.kind
  const kindChangedInLatest = latest.kind !== original.kind
  if (
    draft.kind !== latest.kind &&
    ((kindChangedInDraft &&
      (latest.venue !== original.venue || latest.edition !== original.edition)) ||
      (kindChangedInLatest &&
        (draft.venue !== original.venue || draft.edition !== original.edition)))
  )
    return null
  const merged = { ...latest }
  for (const field of Object.keys(original) as (keyof Metadata)[]) {
    if (original[field] === draft[field]) continue
    if (latest[field] !== original[field] && latest[field] !== draft[field]) return null
    if (field === 'kind') merged.kind = draft.kind
    else merged[field] = draft[field]
  }
  return merged
}
export function addSource(library: Bibliography, source: Source): Bibliography {
  if (library.sources.length >= MAX_SOURCES || library.sources.some(r => r.id === source.id))
    return library
  const parsed = recordSchema.safeParse(source)
  return parsed.success ? { ...library, sources: [...library.sources, parsed.data] } : library
}
export function editRecord(
  library: Bibliography,
  id: string,
  recipe: (source: Source) => Source
): Bibliography {
  const old = library.sources.find(s => s.id === id)
  if (!old) return library
  const changed = recipe(old)
  if (old === changed || changed.id !== id) return library
  const parsed = recordSchema.safeParse(changed)
  return parsed.success
    ? { ...library, sources: library.sources.map(s => (s.id === id ? parsed.data : s)) }
    : library
}
export function mergeBackup(current: Bibliography, incoming: Bibliography): Bibliography {
  const known = new Set(current.sources.map(s => s.id))
  const additions = incoming.sources.filter(s => !known.has(s.id))
  if (!additions.length || current.sources.length + additions.length > MAX_SOURCES) return current
  return { ...current, sources: [...current.sources, ...additions] }
}
export function sourceGaps(s: Source) {
  const gaps: string[] = []
  if (!s.meta.author) gaps.push('tác giả')
  if (!s.meta.year) gaps.push('năm xuất bản')
  if (!s.meta.venue) gaps.push(venueLabels[s.meta.kind])
  if (s.meta.kind === 'web' && !s.meta.url) gaps.push('địa chỉ mạng')
  return gaps
}
export const venueLabels = {
  book: 'Nhà xuất bản',
  article: 'Tên tạp chí',
  web: 'Tên website',
} as const
export const editionLabels = { book: 'Ấn bản', article: 'Tập hoặc số', web: 'Phiên bản' } as const
export type ShelfFilter = 'all' | 'incomplete' | 'verify' | 'cited' | Source['status']
export function findSources(
  sources: Source[],
  query: string,
  kind: Metadata['kind'] | 'all',
  filter: ShelfFilter
) {
  const term = normalize(query.trim())
  return sources
    .filter(s => {
      if (kind !== 'all' && s.meta.kind !== kind) return false
      if (filter === 'incomplete' && !sourceGaps(s).length) return false
      if (filter === 'verify' && s.verdict !== 'verify') return false
      if (filter === 'cited' && !s.cards.length) return false
      if ((filter === 'queued' || filter === 'reading' || filter === 'read') && s.status !== filter)
        return false
      const fields = [
        s.meta.title,
        s.meta.author,
        s.meta.venue,
        s.meta.year,
        s.meta.edition,
        s.shelfmark,
        ...s.cards.flatMap(c => [c.quotation, c.locator]),
      ]
      return !term || fields.some(f => normalize(f).includes(term))
    })
    .sort(
      (a, b) =>
        (a.meta.author || a.meta.title).localeCompare(b.meta.author || b.meta.title, 'vi') ||
        a.meta.title.localeCompare(b.meta.title, 'vi') ||
        a.meta.year.localeCompare(b.meta.year)
    )
}
