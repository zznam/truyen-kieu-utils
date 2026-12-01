import { z } from 'zod'
import { sourceWords } from './marginalia'
import { excerpt, type ReadingRange } from './reading-room'

export const ERASURE_KEY = 'kieu-erasure-shelf-v1'
export const ERASURE_LIMITS = { projects: 12, history: 30, fileBytes: 240_000 }
export type Slot = 'A' | 'B'
const rangeSchema = z
  .object({ start: z.number().int(), end: z.number().int() })
  .refine(r => excerpt(r).length > 0)
const position = z.string().regex(/^\d{1,5}:\d{1,3}$/)
const positions = z
  .array(position)
  .max(800)
  .refine(a => new Set(a).size === a.length)
const sheetSchema = z.object({
  kept: positions,
  breaks: positions,
  layout: z.enum(['source', 'flow', 'manual']),
})
export type Variant = z.infer<typeof sheetSchema>
const publicFields = { range: rangeSchema, title: z.string().max(100), byline: z.string().max(100) }
export function sourceRows(range: ReadingRange) {
  return excerpt(range).map(line => ({
    line: line.id,
    text: line.text,
    words: sourceWords(line.text).map((w, i) => ({ ...w, id: line.id + ':' + i, index: i })),
  }))
}
function validSheet(v: Variant, keys: Set<string>) {
  const kept = new Set(v.kept)
  return v.kept.every(k => keys.has(k)) && v.breaks.every(k => kept.has(k))
}
function sourceKeys(r: ReadingRange) {
  return new Set(sourceRows(r).flatMap(row => row.words.map(w => w.id)))
}
const projectSchema = z
  .object({ ...publicFields, note: z.string().max(1200), A: sheetSchema, B: sheetSchema })
  .refine(p => {
    const keys = sourceKeys(p.range)
    return validSheet(p.A, keys) && validSheet(p.B, keys)
  })
export type Erasure = z.infer<typeof projectSchema>
const entrySchema = z.object({ id: z.string().regex(/^[\w-]{1,80}$/), project: projectSchema })
export type ErasureEntry = z.infer<typeof entrySchema>
const shelfSchema = z.object({
  version: z.literal(1),
  entries: z
    .array(entrySchema)
    .max(ERASURE_LIMITS.projects)
    .refine(e => new Set(e.map(x => x.id)).size === e.length),
})
export type Shelf = z.infer<typeof shelfSchema>
export function emptyShelf(): Shelf {
  return { version: 1, entries: [] }
}
export function readShelf(value: unknown): Shelf | null {
  return shelfSchema.safeParse(value).data ?? null
}
export function newErasure(range: ReadingRange): Erasure {
  return {
    range: { ...range },
    title: '',
    byline: '',
    note: '',
    A: { kept: [...sourceKeys(range)], breaks: [], layout: 'source' },
    B: { kept: [], breaks: [], layout: 'source' },
  }
}
export function storeProject(
  s: Shelf,
  id: string,
  project: Erasure,
  expected: Erasure | null
): Shelf {
  const existing = s.entries.find(e => e.id === id)
  if (
    expected === null
      ? existing || s.entries.length >= ERASURE_LIMITS.projects
      : !existing || JSON.stringify(existing.project) !== JSON.stringify(expected)
  )
    return s
  const entry = entrySchema.safeParse({ id, project }).data
  if (!entry) return s
  return {
    ...s,
    entries: existing ? s.entries.map(e => (e.id === id ? entry : e)) : [...s.entries, entry],
  }
}
export function removeEntry(s: Shelf, shown: ErasureEntry): Shelf {
  const entry = s.entries.find(e => e.id === shown.id)
  return entry && JSON.stringify(entry.project) === JSON.stringify(shown.project)
    ? { ...s, entries: s.entries.filter(e => e.id !== shown.id) }
    : s
}
export function selectWords(
  v: Variant,
  ids: string[],
  operation: 'keep' | 'erase' | 'invert'
): Variant {
  const kept = new Set(v.kept)
  for (const id of ids) {
    if (operation === 'erase' || (operation === 'invert' && kept.has(id))) kept.delete(id)
    else kept.add(id)
  }
  return { ...v, kept: [...kept], breaks: v.breaks.filter(k => kept.has(k)) }
}
export function toggleBreak(v: Variant, key: string): Variant {
  if (!v.kept.includes(key)) return v
  return {
    ...v,
    breaks: v.breaks.includes(key) ? v.breaks.filter(k => k !== key) : [...v.breaks, key],
  }
}
export function verseLines(range: ReadingRange, v: Variant) {
  const kept = new Set(v.kept),
    ends = new Set(v.breaks)
  const lines: string[] = []
  let words: string[] = []
  function flush() {
    if (words.length) lines.push(words.join(' '))
    words = []
  }
  for (const row of sourceRows(range)) {
    for (const w of row.words)
      if (kept.has(w.id)) {
        words.push(w.text)
        if (v.layout === 'manual' && ends.has(w.id)) flush()
      }
    if (v.layout === 'source') flush()
  }
  flush()
  return lines
}
export function comparison(p: Erasure) {
  const a = new Set(p.A.kept),
    b = new Set(p.B.kept)
  return sourceRows(p.range).flatMap(r =>
    r.words.map(w => ({
      ...w,
      line: r.line,
      group: a.has(w.id) ? (b.has(w.id) ? 'both' : 'A') : b.has(w.id) ? 'B' : 'neither',
    }))
  )
}
export function retainedStats(range: ReadingRange, v: Variant) {
  const rows = sourceRows(range),
    keep = new Set(v.kept)
  const retained = rows.map(row => ({
    line: row.line,
    all: row.words.length,
    count: row.words.filter(w => keep.has(w.id)).length,
  }))
  const total = retained.reduce((n, r) => n + r.all, 0),
    count = retained.reduce((n, r) => n + r.count, 0)
  return { total, count, percent: total ? Math.round((count * 100) / total) : 0, retained }
}
export function occurrences(range: ReadingRange, word: string) {
  const target = word.trim().normalize('NFC').toLocaleLowerCase('vi')
  return sourceRows(range).flatMap(r =>
    r.words.filter(w => w.text.normalize('NFC').toLocaleLowerCase('vi') === target).map(w => w.id)
  )
}
export function poemText(p: Pick<Erasure, 'range' | 'title' | 'byline'>, v: Variant) {
  const lines = verseLines(p.range, v)
  if (!lines.length) return ''
  const credit =
    'Lược chữ từ Nguyễn Du, Truyện Kiều · dòng ' +
    p.range.start +
    '–' +
    p.range.end +
    ' của bản văn trong ứng dụng.'
  return [
    p.title.trim() || 'Bài thơ lược chữ',
    p.byline.trim() && 'Người lược chữ: ' + p.byline.trim(),
    lines.join('\n'),
    credit,
  ]
    .filter(Boolean)
    .join('\n\n')
}
export function readerFile(project: Erasure, slot: Slot) {
  const variant = project[slot]
  const selected = new Set(variant.kept)
  const ends = new Set(variant.breaks)
  // The reader gets the visible layout in edition order without the writer's edit sequence.
  const kept = [...sourceKeys(project.range)].filter(id => selected.has(id))
  const breaks = variant.layout === 'manual' ? kept.filter(id => ends.has(id)) : []
  return {
    format: 'kieu-erasure-reader-v1',
    edition: 'truyen-kieu-utils-v1',
    title: project.title,
    byline: project.byline,
    range: project.range,
    variant: { kept, breaks, layout: variant.layout },
  }
}
const readerSchema = z
  .object({
    format: z.literal('kieu-erasure-reader-v1'),
    edition: z.literal('truyen-kieu-utils-v1'),
    ...publicFields,
    variant: sheetSchema,
  })
  .refine(p => p.variant.kept.length > 0 && validSheet(p.variant, sourceKeys(p.range)))
export type ReaderFile = z.infer<typeof readerSchema>
export function readPoem(value: unknown): ReaderFile | null {
  return readerSchema.safeParse(value).data ?? null
}
export function editableFile(project: Erasure) {
  return { format: 'kieu-erasure-project-v1', edition: 'truyen-kieu-utils-v1', project }
}
export function readEditable(value: unknown): Erasure | null {
  return (
    z
      .object({
        format: z.literal('kieu-erasure-project-v1'),
        edition: z.literal('truyen-kieu-utils-v1'),
        project: projectSchema,
      })
      .safeParse(value).data?.project ?? null
  )
}

export type Work = {
  project: Erasure
  histories: Record<Slot, { past: Variant[]; future: Variant[] }>
}
export function workspace(project: Erasure): Work {
  return { project, histories: { A: { past: [], future: [] }, B: { past: [], future: [] } } }
}
export function changeVariant(work: Work, slot: Slot, next: Variant): Work {
  const old = work.project[slot]
  if (JSON.stringify(next) === JSON.stringify(old)) return work
  const h = work.histories[slot]
  return {
    project: { ...work.project, [slot]: next },
    histories: {
      ...work.histories,
      [slot]: { past: [...h.past, old].slice(-ERASURE_LIMITS.history), future: [] },
    },
  }
}
export function travel(work: Work, slot: Slot, direction: 'undo' | 'redo'): Work {
  const h = work.histories[slot],
    list = direction === 'undo' ? h.past : h.future
  const next = list.at(-1)
  if (!next) return work
  const old = work.project[slot]
  const history =
    direction === 'undo'
      ? { past: h.past.slice(0, -1), future: [...h.future, old] }
      : { past: [...h.past, old], future: h.future.slice(0, -1) }
  return {
    project: { ...work.project, [slot]: next },
    histories: { ...work.histories, [slot]: history },
  }
}
