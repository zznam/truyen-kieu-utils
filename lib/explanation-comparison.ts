import { z } from 'zod'
import { notebookItem, notebookKinds } from './explanation-notebook'
import { normalize, words } from './kieu'
import { appVersesById, explanations, explanationVerses } from './kieu-explanations'
import { historicalNote, notesForLine } from './kieu-notes'
import { dayIsValid } from './reading-plan'
import { excerpt, type ReadingRange } from './reading-room'

export const COMPARISON_KEY = 'kieu-explanation-comparison-v1'
export const MAX_DOSSIERS = 12
export const MAX_EVIDENCE = 32
export const MAX_FINDINGS = 12
export const TITLE_LIMIT = 100
export const NOTE_LIMIT = 600
export const COMPARISON_FILE_BYTES = 300_000
export const DEFAULT_COMPARISON_RANGE: ReadingRange = { start: 1, end: 6 }

export const evidenceRoles = {
  context: 'Bối cảnh',
  support: 'Ủng hộ cách đọc',
  question: 'Gợi nghi vấn',
} as const
export const findingStates = {
  open: 'Đang xem xét',
  supported: 'Có căn cứ',
  contested: 'Cần đối chứng',
} as const

export type ComparisonSource = {
  id: string
  kind: 'verse' | keyof typeof notebookKinds
  title: string
  quote?: string
  text: string
  href: string
  credit: string
  unaligned?: boolean
}

export function comparisonSource(id: string): ComparisonSource | null {
  if (id.startsWith('verse:')) {
    const verse = appVersesById.get(Number(id.slice(6)))
    if (!verse || id !== `verse:${verse.id}`) return null
    return {
      id,
      kind: 'verse',
      title: `Dòng ${verse.id}`,
      text: verse.text,
      href: `/full?line=${verse.id}`,
      credit: `Nguyễn Du, Truyện Kiều · dòng ${verse.id} · bản văn trong ứng dụng`,
    }
  }
  const item = notebookItem(id)
  if (!item) return null
  return {
    id,
    kind: item.kind,
    title: item.title,
    quote: item.kind === 'historical' ? item.prompt : undefined,
    text: item.answer,
    href: item.href,
    credit: item.credit,
    unaligned: item.kind === 'historical' && item.line === null,
  }
}

export function coverageRows(range: ReadingRange) {
  const modernByLine = new Map<number, string[]>()
  for (const entry of explanations) {
    for (const verse of explanationVerses(entry)) {
      const terms = entry.terms.filter(term => term.line === verse.id)
      modernByLine.set(verse.id, [
        ...(modernByLine.get(verse.id) ?? []),
        `passage:${entry.first}`,
        ...terms.map(term => `term:${term.id}`),
      ])
    }
  }
  return excerpt(range).map(verse => ({
    verse,
    modern: modernByLine.get(verse.id) ?? [],
    historical: notesForLine(verse.id).map(note => `historical:${note.number}`),
  }))
}

export function comparisonHref(range?: ReadingRange, note?: number) {
  const params = new URLSearchParams({ view: 'compare' })
  if (range) {
    params.set('from', String(range.start))
    params.set('to', String(range.end))
  }
  if (note !== undefined) params.set('historical', String(note))
  return `/explanations?${params}`
}

function editionNumber(value: string | null) {
  return value && /^\d+$/.test(value) ? Number(value) : 0
}

export function comparisonRange(start: string | null, end: string | null): ReadingRange | null {
  const range = { start: editionNumber(start), end: editionNumber(end) }
  return excerpt(range).length ? range : null
}

export function comparisonLanding(
  from: string | null,
  to: string | null,
  historical: string | null
) {
  const note = historicalNote(editionNumber(historical))
  const requested = comparisonRange(from, to)
  const noteRange = note?.line ? { start: note.line, end: note.line } : null
  return {
    range: requested ?? noteRange ?? DEFAULT_COMPARISON_RANGE,
    note: note?.number,
    explicit: from !== null || to !== null || historical !== null,
    invalid: ((from !== null || to !== null) && !requested) || (historical !== null && !note),
  }
}

export function compareWording(
  left: ComparisonSource,
  right: ComparisonSource,
  keepMarks: boolean
) {
  function tokens(source: ComparisonSource) {
    const value = source.quote ?? source.text
    const text = keepMarks ? value.normalize('NFC').toLocaleLowerCase('vi') : normalize(value)
    return new Set(words(text))
  }
  const first = tokens(left)
  const second = tokens(right)
  return {
    shared: [...first].filter(word => second.has(word)),
    leftOnly: [...first].filter(word => !second.has(word)),
    rightOnly: [...second].filter(word => !first.has(word)),
  }
}

const idSchema = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/)
const sourceSchema = z
  .string()
  .max(80)
  .refine(id => comparisonSource(id) !== null)
const rangeSchema = z
  .object({ start: z.number().int(), end: z.number().int() })
  .refine(range => excerpt(range).length > 0)
const evidenceSchema = z.object({
  source: sourceSchema,
  role: z.enum(['context', 'support', 'question']),
  note: z.string().max(NOTE_LIMIT),
})
const findingSchema = z.object({
  id: idSchema,
  text: z.string().max(NOTE_LIMIT),
  state: z.enum(['open', 'supported', 'contested']),
  sources: z.array(sourceSchema).max(MAX_EVIDENCE),
})
const dossierSchema = z
  .object({
    id: idSchema,
    title: z.string().max(TITLE_LIMIT),
    createdOn: z.string().refine(dayIsValid),
    range: rangeSchema,
    evidence: z.array(evidenceSchema).max(MAX_EVIDENCE),
    findings: z.array(findingSchema).max(MAX_FINDINGS),
  })
  .refine(dossier => {
    const sources = new Set(dossier.evidence.map(item => item.source))
    const findings = new Set(dossier.findings.map(finding => finding.id))
    return (
      sources.size === dossier.evidence.length &&
      findings.size === dossier.findings.length &&
      dossier.findings.every(
        finding =>
          new Set(finding.sources).size === finding.sources.length &&
          finding.sources.every(source => sources.has(source))
      )
    )
  })

const shelfSchema = z
  .object({
    version: z.literal(1),
    active: idSchema.nullable(),
    dossiers: z.array(dossierSchema).max(MAX_DOSSIERS),
  })
  .refine(
    ({ active, dossiers }) =>
      new Set(dossiers.map(item => item.id)).size === dossiers.length &&
      (active === null ? dossiers.length === 0 : dossiers.some(item => item.id === active))
  )
const fileSchema = z.object({
  format: z.literal('kieu-explanation-comparison'),
  version: z.literal(1),
  dossier: dossierSchema,
})

export type ComparisonDossier = z.infer<typeof dossierSchema>
export type ComparisonShelf = z.infer<typeof shelfSchema>
export type ComparisonEvidence = z.infer<typeof evidenceSchema>
export type ComparisonFinding = z.infer<typeof findingSchema>
export type EditDossier = (recipe: (dossier: ComparisonDossier) => ComparisonDossier) => boolean

export function emptyComparison(): ComparisonShelf {
  return { version: 1, active: null, dossiers: [] }
}

export function parseComparison(value: unknown): ComparisonShelf | null {
  const result = shelfSchema.safeParse(value)
  return result.success ? result.data : null
}

export function readComparisonFile(value: unknown): ComparisonDossier | null {
  const result = fileSchema.safeParse(value)
  return result.success ? result.data.dossier : null
}

export function comparisonFile(dossier: ComparisonDossier) {
  return JSON.stringify({ format: 'kieu-explanation-comparison', version: 1, dossier }, null, 2)
}

export function dossierTitle(dossier: ComparisonDossier) {
  return dossier.title.trim() || `Đối chiếu dòng ${dossier.range.start}–${dossier.range.end}`
}

export function addDossier(shelf: ComparisonShelf, dossier: ComparisonDossier): ComparisonShelf {
  if (shelf.dossiers.length >= MAX_DOSSIERS || shelf.dossiers.some(item => item.id === dossier.id))
    return shelf
  return { ...shelf, active: dossier.id, dossiers: [...shelf.dossiers, dossier] }
}

export function editDossier(shelf: ComparisonShelf, id: string, edit: Parameters<EditDossier>[0]) {
  const target = shelf.dossiers.find(item => item.id === id)
  if (!target) return shelf
  const next = edit(target)
  if (target === next) return shelf
  return { ...shelf, dossiers: shelf.dossiers.map(item => (item === target ? next : item)) }
}

export function removeDossier(shelf: ComparisonShelf, id: string): ComparisonShelf {
  const dossiers = shelf.dossiers.filter(item => item.id !== id)
  if (dossiers.length === shelf.dossiers.length) return shelf
  return {
    ...shelf,
    dossiers,
    active: shelf.active === id ? (dossiers.at(-1)?.id ?? null) : shelf.active,
  }
}

export function pinSource(dossier: ComparisonDossier, source: string): ComparisonDossier {
  if (
    dossier.evidence.length >= MAX_EVIDENCE ||
    dossier.evidence.some(item => item.source === source) ||
    !comparisonSource(source)
  )
    return dossier
  return { ...dossier, evidence: [...dossier.evidence, { source, role: 'context', note: '' }] }
}

export function unpinSource(dossier: ComparisonDossier, source: string): ComparisonDossier {
  if (!dossier.evidence.some(item => item.source === source)) return dossier
  return {
    ...dossier,
    evidence: dossier.evidence.filter(item => item.source !== source),
    findings: dossier.findings.map(finding => ({
      ...finding,
      sources: finding.sources.filter(id => id !== source),
    })),
  }
}

export function moveSource(dossier: ComparisonDossier, source: string, delta: -1 | 1) {
  const index = dossier.evidence.findIndex(item => item.source === source)
  const target = index + delta
  if (index < 0 || target < 0 || target >= dossier.evidence.length) return dossier
  const evidence = [...dossier.evidence]
  const [moved] = evidence.splice(index, 1)
  evidence.splice(target, 0, moved)
  return { ...dossier, evidence }
}

export function editEvidence(
  dossier: ComparisonDossier,
  source: string,
  patch: Partial<Pick<ComparisonEvidence, 'role' | 'note'>>
) {
  if (!dossier.evidence.some(item => item.source === source)) return dossier
  return {
    ...dossier,
    evidence: dossier.evidence.map(item => (item.source === source ? { ...item, ...patch } : item)),
  }
}

export function addFinding(dossier: ComparisonDossier, id: string): ComparisonDossier {
  if (dossier.findings.length >= MAX_FINDINGS || dossier.findings.some(item => item.id === id))
    return dossier
  return {
    ...dossier,
    findings: [...dossier.findings, { id, text: '', state: 'open', sources: [] }],
  }
}

export function editFinding(
  dossier: ComparisonDossier,
  id: string,
  edit: (finding: ComparisonFinding) => ComparisonFinding
) {
  if (!dossier.findings.some(item => item.id === id)) return dossier
  return {
    ...dossier,
    findings: dossier.findings.map(item => (item.id === id ? edit(item) : item)),
  }
}

export function linkFinding(
  dossier: ComparisonDossier,
  id: string,
  source: string,
  linked: boolean
) {
  if (!dossier.evidence.some(item => item.source === source)) return dossier
  return editFinding(dossier, id, finding => ({
    ...finding,
    sources: linked
      ? [...new Set([...finding.sources, source])]
      : finding.sources.filter(item => item !== source),
  }))
}

export function auditComparison(dossier: ComparisonDossier) {
  const pinned = new Set(dossier.findings.flatMap(item => item.sources))
  return {
    blank: dossier.findings.filter(item => !item.text.trim()).length,
    uncited: dossier.findings.filter(item => item.text.trim() && !item.sources.length).length,
    unused: dossier.evidence.filter(item => !pinned.has(item.source)).length,
    unaligned: dossier.evidence.filter(item => comparisonSource(item.source)?.unaligned).length,
  }
}
