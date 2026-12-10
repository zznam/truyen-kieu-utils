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

type CitationComparison = {
  expected?: string
  actual?: string
  result: 'exact' | 'spacing' | 'different'
}

function comparableLine(line: string) {
  return line
    .trim()
    .normalize('NFC')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
}

export function inspectCitation(parts: ReadingRange[], raw: string): CitationComparison[] {
  const source = citationLines(parts)
  const pasted = raw.split(/\r\n|[\r\n]/).filter(line => line.trim())
  const sourceKeys = source.map(comparableLine)
  const pastedKeys = pasted.map(comparableLine)

  // Find the longest ordered sequence of matching lines. An inserted or
  // omitted line must not shift the comparison for the rest of the citation.
  const matches = Array.from(
    { length: source.length + 1 },
    () => new Uint16Array(pasted.length + 1)
  )
  for (let i = source.length - 1; i >= 0; i--) {
    for (let j = pasted.length - 1; j >= 0; j--) {
      matches[i][j] =
        sourceKeys[i] === pastedKeys[j]
          ? 1 + matches[i + 1][j + 1]
          : Math.max(matches[i + 1][j], matches[i][j + 1])
    }
  }

  const rows: CitationComparison[] = []
  let i = 0
  let j = 0
  while (i < source.length || j < pasted.length) {
    if (i < source.length && j < pasted.length) {
      const expected = source[i]
      const actual = pasted[j]
      if (sourceKeys[i] === pastedKeys[j]) {
        rows.push({ expected, actual, result: expected === actual ? 'exact' : 'spacing' })
        i++
        j++
        continue
      }
      // Pair differing lines when doing so leaves all later matches available.
      if (matches[i + 1][j + 1] === matches[i][j]) {
        rows.push({ expected, actual, result: 'different' })
        i++
        j++
        continue
      }
    }
    if (i < source.length && (j === pasted.length || matches[i + 1][j] === matches[i][j])) {
      rows.push({ expected: source[i++], actual: undefined, result: 'different' })
    } else {
      rows.push({ expected: undefined, actual: pasted[j++], result: 'different' })
    }
  }
  return rows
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
