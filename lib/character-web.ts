import { z } from 'zod'
import { excerpt } from './reading-room'
import { normalize, verses, words } from './kieu'

export const WEB_KEY = 'kieu-character-web-v1'
export const WEB_BYTES = 1_000_000
export const MAX_FIGURES = 48
export const MAX_TIES = 96
export const MAX_CITATIONS = 8
export const tieTypes = {
  protect: 'Che chở',
  help: 'Giúp đỡ',
  seek: 'Tìm gặp',
  confide: 'Giãi bày với',
  promise: 'Hứa hẹn với',
  command: 'Sai khiến',
  deceive: 'Lừa dối',
  oppose: 'Chống lại',
} as const
export const readings = { proposed: 'Còn cân nhắc', supported: 'Đã đối chiếu' } as const
const id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)
const name = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[^\r\n\u2028\u2029]+$/u)
const distinct = (items: string[]) => new Set(items).size === items.length
const identity = (value: string) => value.normalize('NFC').toLocaleLowerCase('vi').trim()
const figureSchema = z
  .object({
    id,
    name,
    aliases: z.array(name).max(8),
    note: z.string().max(600),
  })
  .refine(f => distinct([f.name, ...f.aliases].map(identity)))
const citationSchema = z
  .object({
    start: z.number().int(),
    end: z.number().int(),
    line: z.number().int(),
  })
  .refine(c => excerpt(c).some(v => v.id === c.line))
const tieSchema = z
  .object({
    id,
    from: id,
    to: id,
    kind: z.enum(['protect', 'help', 'seek', 'confide', 'promise', 'command', 'deceive', 'oppose']),
    reading: z.enum(['proposed', 'supported']),
    citations: z.array(citationSchema).min(1).max(MAX_CITATIONS),
    note: z.string().max(800),
  })
  .refine(t => t.from !== t.to && distinct(t.citations.map(c => String(c.line))))
const webSchema = z
  .object({
    version: z.literal(1),
    figures: z.array(figureSchema).max(MAX_FIGURES),
    ties: z.array(tieSchema).max(MAX_TIES),
  })
  .refine(w => {
    const ids = new Set(w.figures.map(f => f.id))
    return (
      ids.size === w.figures.length &&
      distinct(w.figures.map(f => identity(f.name))) &&
      distinct(w.ties.map(t => t.id)) &&
      distinct(w.ties.map(t => [t.from, t.to, t.kind].join('/'))) &&
      w.ties.every(t => ids.has(t.from) && ids.has(t.to))
    )
  })
export type Figure = z.infer<typeof figureSchema>
export type Citation = z.infer<typeof citationSchema>
export type Tie = z.infer<typeof tieSchema>
export type CharacterWeb = z.infer<typeof webSchema>
export type EditWeb = (fn: (latest: CharacterWeb) => CharacterWeb) => boolean
export const emptyWeb = (): CharacterWeb => ({ version: 1, figures: [], ties: [] })
export const parseWeb = (input: unknown) => webSchema.safeParse(input).data ?? null
export const sameRecord = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export function putFigure(w: CharacterWeb, shown: Figure | null, next: Figure) {
  const current = w.figures.find(f => f.id === next.id) ?? null
  if (!sameRecord(current, shown)) return w
  const figures = current ? w.figures.map(f => (f.id === next.id ? next : f)) : [...w.figures, next]
  return parseWeb({ ...w, figures }) ?? w
}
export function putTie(w: CharacterWeb, shown: Tie | null, next: Tie) {
  const current = w.ties.find(t => t.id === next.id) ?? null
  if (!sameRecord(current, shown)) return w
  const ties = current ? w.ties.map(t => (t.id === next.id ? next : t)) : [...w.ties, next]
  return parseWeb({ ...w, ties }) ?? w
}
export function dropTie(w: CharacterWeb, shown: Tie) {
  const current = w.ties.find(t => t.id === shown.id)
  return sameRecord(current, shown) ? { ...w, ties: w.ties.filter(t => t !== current) } : w
}
export function dropFigure(w: CharacterWeb, shown: CharacterWeb, id: string) {
  const current = w.figures.find(f => f.id === id)
  const incident = (t: Tie) => t.from === id || t.to === id
  if (
    !current ||
    !sameRecord(
      current,
      shown.figures.find(f => f.id === id)
    ) ||
    !sameRecord(w.ties.filter(incident), shown.ties.filter(incident))
  )
    return w
  return {
    ...w,
    figures: w.figures.filter(f => f !== current),
    ties: w.ties.filter(t => !incident(t)),
  }
}
export const webBackup = (w: CharacterWeb) =>
  JSON.stringify({ format: 'kieu-character-web', web: w })
export function readWebBackup(raw: string) {
  if (raw.length > WEB_BYTES) return null
  try {
    const value = JSON.parse(raw)
    return value?.format === 'kieu-character-web' ? parseWeb(value.web) : null
  } catch {
    return null
  }
}
const verseIndex = new Map(verses.map((v, i) => [v.id, i]))
export const versePosition = (id: number) => verseIndex.get(id) ?? -1
export const sourceQuote = (line: number) => verses[versePosition(line)]?.text ?? ''
const searchableLines = verses.map(v => ' ' + words(normalize(v.text)).join(' ') + ' ')
export function nameMentions(f: Figure) {
  const terms = [f.name, ...f.aliases]
    .map(alias => words(normalize(alias)).join(' '))
    .filter(Boolean)
  return verses.filter((_, i) => terms.some(term => searchableLines[i].includes(' ' + term + ' ')))
}
