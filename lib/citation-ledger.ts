import { z } from 'zod'
import { normalize, verses } from './kieu'
import { excerpt, excerptContext, type ReadingRange } from './reading-room'

export const CITATION_KEY = 'kieu-citation-ledger-v1'
export const MAX_CITATIONS = 100
export const MAX_CITATION_PARTS = 8
export const citationSections = ['Tiểu luận', 'Bài giảng', 'Đọc riêng'] as const
const rangeSchema = z
  .object({ start: z.number().int(), end: z.number().int() })
  .refine(range => excerpt(range).length > 0)
export function validCitationParts(parts: ReadingRange[]): boolean {
  const ids = parts.flatMap(part => excerpt(part).map(line => line.id))
  return new Set(ids).size === ids.length
}
const citationParts = z.array(rangeSchema).min(1).max(MAX_CITATION_PARTS).refine(validCitationParts)
const recordSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1).max(100),
  section: z.enum(citationSections),
  tags: z.array(z.string().trim().min(1).max(32)).max(8),
  note: z.string().max(1500),
  checked: z.boolean(),
  parts: citationParts,
})
const ledgerSchema = z
  .object({
    version: z.literal(1),
    entries: z.array(recordSchema).max(MAX_CITATIONS),
  })
  .refine(ledger => new Set(ledger.entries.map(entry => entry.id)).size === ledger.entries.length)

export type Citation = z.infer<typeof recordSchema>
export type CitationLedger = z.infer<typeof ledgerSchema>
export type CitationFormat = 'block' | 'inline' | 'markdown' | 'note'
export const emptyCitations = (): CitationLedger => ({ version: 1, entries: [] })
export function parseCitations(value: unknown): CitationLedger | null {
  return ledgerSchema.safeParse(value).data ?? null
}

export function saveCitation(ledger: CitationLedger, entry: Citation): CitationLedger {
  const old = ledger.entries.find(item => item.id === entry.id)
  const entries = old
    ? ledger.entries.map(item => (item.id === entry.id ? entry : item))
    : [...ledger.entries, entry]
  return parseCitations({ ...ledger, entries }) ?? ledger
}

export function citationMatches(entry: Citation, query: string): boolean {
  const term = normalize(query.trim())
  if (/^\d+$/.test(term)) {
    return entry.parts.some(part => excerpt(part).some(line => line.id === Number(term)))
  }
  const verse = entry.parts
    .flatMap(excerpt)
    .map(line => line.text)
    .join(' ')
  return normalize(
    [entry.title, entry.section, ...entry.tags, entry.note, verse].join(' ')
  ).includes(term)
}

export function citationLocator(parts: ReadingRange[]): string {
  return parts
    .map(part => (part.start === part.end ? String(part.start) : `${part.start}–${part.end}`))
    .join('; ')
}

const sourcePositions = new Map(verses.map((verse, index) => [verse.id, index]))

export function citationLines(parts: ReadingRange[]): string[] {
  return parts.flatMap((part, index) => {
    const gap: string[] = []
    if (index > 0) {
      const previous = sourcePositions.get(parts[index - 1].end)
      const start = sourcePositions.get(part.start)
      if (previous !== undefined && start !== undefined && start !== previous + 1)
        gap.push(start > previous ? '[…]' : '[đổi thứ tự đoạn]')
    }
    return [...gap, ...excerpt(part).map(line => line.text)]
  })
}

export function citationContext(part: ReadingRange) {
  return excerptContext(part, 2)
}

export function inspectCitation(parts: ReadingRange[], raw: string) {
  const source = citationLines(parts)
  const pasted = raw
    .trim()
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
  const length = Math.max(source.length, pasted.length)
  const comparable = (line: string) =>
    line
      .normalize('NFC')
      .replace(/\s+([,.;:!?])/g, '$1')
      .replace(/\s+/g, ' ')
  return Array.from(
    { length },
    (
      _,
      index
    ): { expected?: string; actual?: string; result: 'exact' | 'spacing' | 'different' } => {
      const expected = source[index]
      const actual = pasted[index]
      const result =
        actual === expected
          ? 'exact'
          : actual !== undefined &&
              expected !== undefined &&
              comparable(actual) === comparable(expected)
            ? 'spacing'
            : 'different'
      return { expected, actual, result }
    }
  )
}

export function sourceRangeHref(route: string, range: ReadingRange): string {
  return `${route}?from=${range.start}&to=${range.end}`
}

export function formatCitation(entry: Citation, format: CitationFormat): string {
  const lines = citationLines(entry.parts)
  const credit = `Nguyễn Du, Truyện Kiều (dòng ${citationLocator(entry.parts)}, bản văn trong ứng dụng)`
  if (format === 'note') return `${credit}.`
  if (format === 'inline') return `“${lines.join(' / ')}” — ${credit}.`
  if (format === 'markdown') {
    // Escape Markdown syntax in the imported wording while keeping verse breaks.
    const quote = lines.map(line => `> ${line.replace(/[\\`*_\[\]<>~&]/g, '\\$&')}  `).join('\n')
    return `${quote}\n\n— ${credit}.`
  }
  return `${lines.join('\n')}\n— ${credit}.`
}
