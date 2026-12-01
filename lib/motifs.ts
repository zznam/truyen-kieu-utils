import { z } from 'zod'
import { normalize, verses } from './kieu'
import { anchoredText } from './marginalia'
import { excerpt } from './reading-room'

export const MOTIF_KEY = 'kieu-motif-trails-v1'
export const LIMITS = { motifs: 12, sightings: 32, links: 64, bytes: 600_000 }
export const functions = {
  open: 'Chưa phân loại',
  place: 'Dựng cảnh',
  emotion: 'Bộc lộ tâm trạng',
  signal: 'Báo trước',
  memory: 'Gợi hồi ức',
  tension: 'Tạo xung đột',
  resolve: 'Khép tình huống',
} as const
export const relations = {
  repeat: 'Lặp lại',
  contrast: 'Tương phản',
  transform: 'Biến đổi',
} as const
const editionIndex = new Map(verses.map((v, i) => [v.id, i]))
const refSchema = z.object({
  start: z.number().int(),
  end: z.number().int(),
  line: z.number().int(),
  first: z.number().int(),
  last: z.number().int(),
})
export type Evidence = z.infer<typeof refSchema>
export function sourceKey(s: Pick<Evidence, 'line' | 'first' | 'last'>) {
  return [s.line, s.first, s.last].join('.')
}
export function validEvidence(s: Evidence) {
  return excerpt(s).some(v => v.id === s.line) && !!anchoredText(s)
}
export function sourceOrder(a: Evidence, b: Evidence) {
  return (
    editionIndex.get(a.line)! - editionIndex.get(b.line)! || a.first - b.first || a.last - b.last
  )
}
const sightingSchema = refSchema
  .extend({
    form: z.string().max(80),
    function: z.enum(['open', 'place', 'emotion', 'signal', 'memory', 'tension', 'resolve']),
    note: z.string().max(600),
  })
  .refine(validEvidence)
const linkSchema = z.object({
  from: z.string().max(30),
  to: z.string().max(30),
  type: z.enum(['repeat', 'contrast', 'transform']),
  reason: z.string().max(500),
})
export type Sighting = z.infer<typeof sightingSchema>
export type Connection = z.infer<typeof linkSchema>
export const pairKey = (link: Pick<Connection, 'from' | 'to'>) => link.from + '/' + link.to
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/)
const motifSchema = z
  .object({
    id,
    name: z.string().min(1).max(80),
    question: z.string().max(400),
    sightings: z.array(sightingSchema).max(LIMITS.sightings),
    links: z.array(linkSchema).max(LIMITS.links),
  })
  .refine(m => {
    const byKey = new Map(m.sightings.map(s => [sourceKey(s), s]))
    return (
      !!m.name.trim() &&
      byKey.size === m.sightings.length &&
      new Set(m.links.map(pairKey)).size === m.links.length &&
      m.links.every(l => {
        const from = byKey.get(l.from)
        const to = byKey.get(l.to)
        return !!from && !!to && sourceOrder(from, to) < 0
      })
    )
  })
export type Motif = z.infer<typeof motifSchema>
const shelfSchema = z
  .object({ version: z.literal(1), motifs: z.array(motifSchema).max(LIMITS.motifs) })
  .refine(s => new Set(s.motifs.map(m => m.id)).size === s.motifs.length)
export type MotifShelf = z.infer<typeof shelfSchema>
export type EditMotif = (recipe: (current: Motif) => Motif) => boolean
export const emptyShelf = (): MotifShelf => ({ version: 1, motifs: [] })
export const parseShelf = (value: unknown) => shelfSchema.safeParse(value).data ?? null
export function newMotif(id: string, name: string): Motif | null {
  return (
    motifSchema.safeParse({ id, name: name.trim(), question: '', sightings: [], links: [] }).data ??
    null
  )
}
export function keepMotif(shelf: MotifShelf, m: Motif): MotifShelf {
  return shelf.motifs.length >= LIMITS.motifs || shelf.motifs.some(x => x.id === m.id)
    ? shelf
    : { ...shelf, motifs: [...shelf.motifs, m] }
}
export function editMotif(shelf: MotifShelf, id: string, fn: (m: Motif) => Motif) {
  const current = shelf.motifs.find(m => m.id === id)
  if (!current) return shelf
  const next = fn(current)
  return current === next
    ? shelf
    : { ...shelf, motifs: shelf.motifs.map(m => (m.id === id ? next : m)) }
}
export function deleteMotif(shelf: MotifShelf, displayed: Motif) {
  const latest = shelf.motifs.find(m => m.id === displayed.id)
  return JSON.stringify(latest) === JSON.stringify(displayed)
    ? { ...shelf, motifs: shelf.motifs.filter(m => m.id !== displayed.id) }
    : shelf
}
export function addSighting(m: Motif, e: Evidence) {
  if (
    !validEvidence(e) ||
    m.sightings.length >= LIMITS.sightings ||
    m.sightings.some(s => sourceKey(s) === sourceKey(e))
  )
    return m
  const entry: Sighting = { ...e, form: '', function: 'open', note: '' }
  return { ...m, sightings: [...m.sightings, entry] }
}
export function updateSighting(
  m: Motif,
  key: string,
  patch: Partial<Pick<Sighting, 'form' | 'function' | 'note'>>
) {
  const before = m.sightings.find(s => sourceKey(s) === key)
  if (!before) return m
  const next = { ...before, ...patch }
  if (!sightingSchema.safeParse(next).success) return m
  return { ...m, sightings: m.sightings.map(s => (s === before ? next : s)) }
}
export function removeSighting(m: Motif, displayed: Motif, key: string) {
  const entry = (p: Motif) => p.sightings.find(s => sourceKey(s) === key)
  const linked = (l: Connection) => l.from === key || l.to === key
  if (
    !entry(m) ||
    JSON.stringify(entry(m)) !== JSON.stringify(entry(displayed)) ||
    JSON.stringify(m.links.filter(linked)) !== JSON.stringify(displayed.links.filter(linked))
  )
    return m
  return {
    ...m,
    sightings: m.sightings.filter(s => sourceKey(s) !== key),
    links: m.links.filter(l => !linked(l)),
  }
}
export function attach(m: Motif, a: string, b: string, type: Connection['type']) {
  const left = m.sightings.find(s => sourceKey(s) === a)
  const right = m.sightings.find(s => sourceKey(s) === b)
  if (!left || !right || left === right || m.links.length >= LIMITS.links) return m
  const [from, to] = sourceOrder(left, right) < 0 ? [a, b] : [b, a]
  if (m.links.some(l => l.from === from && l.to === to)) return m
  return { ...m, links: [...m.links, { from, to, type, reason: '' }] }
}
export function changeConnection(
  m: Motif,
  displayed: Connection,
  patch: Partial<Pick<Connection, 'reason' | 'type'>> | null
) {
  const current = m.links.find(l => pairKey(l) === pairKey(displayed))
  if (!current || (!patch && JSON.stringify(current) !== JSON.stringify(displayed))) return m
  if (patch && !linkSchema.safeParse({ ...current, ...patch }).success) return m
  return {
    ...m,
    links: m.links.flatMap(l => (l === current ? (patch ? [{ ...l, ...patch }] : []) : [l])),
  }
}
export function trajectory(m: Motif, query: string, fn: string, isolated: boolean) {
  const q = normalize(query.trim())
  const linked = new Set(m.links.flatMap(l => [l.from, l.to]))
  return m.sightings
    .filter(
      s =>
        (!fn || fn === s.function) &&
        (!isolated || !linked.has(sourceKey(s))) &&
        normalize([anchoredText(s), s.form, s.note].join(' ')).includes(q)
    )
    .sort(sourceOrder)
}
export function lineGap(a: Evidence, b: Evidence) {
  return Math.abs(editionIndex.get(a.line)! - editionIndex.get(b.line)!)
}
export function motifCoverage(items: Sighting[]) {
  const context = new Set(items.flatMap(s => excerpt(s).map(v => v.id)))
  const ordered = [...items].sort(sourceOrder)
  let widest: { from: Sighting; to: Sighting; gap: number } | null = null
  for (let i = 1; i < ordered.length; i++) {
    const gap = lineGap(ordered[i - 1], ordered[i])
    if (!widest || gap > widest.gap) widest = { from: ordered[i - 1], to: ordered[i], gap }
  }
  return { contexts: context.size, lines: new Set(items.map(s => s.line)).size, widest }
}
export function backup(m: Motif) {
  return JSON.stringify({ format: 'kieu-motif-notebook', version: 1, motif: m })
}
export function readBackup(text: string, newId: string): Motif | null {
  if (text.length > LIMITS.bytes || !id.safeParse(newId).success) return null
  try {
    const f = z
      .object({
        format: z.literal('kieu-motif-notebook'),
        version: z.literal(1),
        motif: motifSchema,
      })
      .safeParse(JSON.parse(text))
    return f.success ? { ...f.data.motif, id: newId } : null
  } catch {
    return null
  }
}
