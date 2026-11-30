import { z } from 'zod'
import { normalize } from './kieu'
import { excerpt, MAX_EXCERPT_LINES, type ReadingRange } from './reading-room'
import {
  buildLoci,
  GAP,
  groups,
  isVariant,
  validAnchors,
  variantKind,
  type Locus,
  type Profile,
  type Witness,
} from './collation-align'

export const COLLATION_KEY = 'kieu-collation-v1'
export const CASE_LIMIT = 6
export const WITNESS_LIMIT = 4
export const RANGE_LIMIT = MAX_EXCERPT_LINES
export const ROW_LIMIT = 60
export const LINE_LIMIT = 240
export const TRANSCRIPT_LIMIT = 16000
export const FILE_LIMIT = 64000
export type Decision = { key: string; choice: string; custom: string; note: string; basis: string }
export type Dossier = ReadingRange & {
  id: string
  title: string
  witnesses: Witness[]
  decisions: Decision[]
}
export type CollationStore = { version: 1; cases: Dossier[] }
export type DecisionState = 'open' | 'accepted' | 'question' | 'stale'
export const profileNames: Record<Profile, string> = {
  diplomatic: 'Nguyên dạng',
  spelling: 'Bỏ qua cách trình bày',
  loose: 'Bỏ qua cách trình bày và dấu chữ',
}
export function emptyCollation(): CollationStore {
  return { version: 1, cases: [] }
}
const id = z.string().regex(/^[0-9a-f-]{1,64}$/)
const siglum = z.string().regex(/^[\p{L}\p{N}][\p{L}\p{N}.-]{0,11}$/u)
const witnessSchema = z.object({
  id,
  siglum,
  citation: z.string().max(200),
  lines: z
    .array(
      z
        .string()
        .min(1)
        .max(LINE_LIMIT)
        .refine(s => s.trim().length > 0 && !/[\r\n]/.test(s))
    )
    .min(1)
    .max(ROW_LIMIT),
  anchors: z
    .array(z.object({ line: z.number().int().positive(), row: z.number().int().positive() }))
    .max(RANGE_LIMIT),
})
const decisionSchema = z.object({
  key: z.string().regex(/^(?:b\d{1,5}|i\d{1,2}-\d{1,2})$/),
  choice: z.union([id, z.enum(['base', 'conjecture', 'question'])]),
  custom: z.string().max(LINE_LIMIT),
  note: z.string().max(500),
  basis: z.string().max(7000),
})
const dossierSchema = z.object({
  id,
  title: z.string().trim().min(1).max(80),
  start: z.number().int().positive(),
  end: z.number().int().positive(),
  witnesses: z.array(witnessSchema).max(WITNESS_LIMIT),
  decisions: z.array(decisionSchema).max(RANGE_LIMIT + (RANGE_LIMIT + 1) * ROW_LIMIT),
})
function unique(values: string[]) {
  return new Set(values).size === values.length
}
export function parseCollation(value: unknown): CollationStore | null {
  const parsed = z
    .object({ version: z.literal(1), cases: z.array(dossierSchema).max(CASE_LIMIT) })
    .safeParse(value)
  if (!parsed.success || !unique(parsed.data.cases.map(d => d.id))) return null
  for (const d of parsed.data.cases) {
    const base = excerpt(d)
    if (
      !base.length ||
      base.length > RANGE_LIMIT ||
      !unique(d.witnesses.map(w => w.id)) ||
      !unique(d.witnesses.map(w => w.siglum.toLocaleLowerCase('vi').normalize('NFC'))) ||
      !unique(d.decisions.map(r => r.key))
    )
      return null
    if (d.witnesses.some(w => !validAnchors(base, w.lines.length, w.anchors))) return null
    if (d.decisions.some(r => r.choice === 'conjecture' && !r.custom.trim())) return null
  }
  return parsed.data
}
export function newDossier(title: string, range: ReadingRange, caseId: string): Dossier | null {
  const base = excerpt(range)
  if (
    !title.trim() ||
    title.trim().length > 80 ||
    !id.safeParse(caseId).success ||
    !base.length ||
    base.length > RANGE_LIMIT
  )
    return null
  return { ...range, id: caseId, title: title.trim(), witnesses: [], decisions: [] }
}
export function addDossier(store: CollationStore, d: Dossier) {
  if (store.cases.length >= CASE_LIMIT || store.cases.some(item => item.id === d.id)) return store
  return { ...store, cases: [...store.cases, d] }
}
export function editDossier(store: CollationStore, id: string, fn: (d: Dossier) => Dossier) {
  const old = store.cases.find(d => d.id === id)
  if (!old) return store
  const next = fn(old)
  if (old === next) return store
  return { ...store, cases: store.cases.map(d => (d.id === id ? next : d)) }
}
export function transcript(input: string): string[] | null {
  if (input.length > TRANSCRIPT_LIMIT) return null
  const lines = input
    .replaceAll('\r\n', '\n')
    .replaceAll('\r', '\n')
    .split('\n')
    .filter(s => s.trim())
  return lines.length && lines.length <= ROW_LIMIT && lines.every(s => s.length <= LINE_LIMIT)
    ? lines
    : null
}
export function writeWitness(d: Dossier, witness: Witness): Dossier | null {
  if (
    !witnessSchema.safeParse(witness).success ||
    !validAnchors(excerpt(d), witness.lines.length, witness.anchors)
  )
    return null
  if (
    d.witnesses.some(
      w =>
        w.id !== witness.id &&
        w.siglum.toLocaleLowerCase('vi').normalize('NFC') ===
          witness.siglum.toLocaleLowerCase('vi').normalize('NFC')
    )
  )
    return null
  const existing = d.witnesses.some(w => w.id === witness.id)
  if (!existing && d.witnesses.length >= WITNESS_LIMIT) return null
  return {
    ...d,
    witnesses: existing
      ? d.witnesses.map(w => (w.id === witness.id ? witness : w))
      : [...d.witnesses, witness],
  }
}
function evidence(locus: Locus) {
  return JSON.stringify(
    Object.entries(locus.readings)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, r]) => [key, r.text])
  )
}
export function decisionState(locus: Locus, decision?: Decision): DecisionState {
  if (!decision) return 'open'
  if (
    evidence(locus) !== decision.basis ||
    (decision.choice !== 'base' &&
      decision.choice !== 'conjecture' &&
      decision.choice !== 'question' &&
      !(decision.choice in locus.readings))
  )
    return 'stale'
  return decision.choice === 'question' ? 'question' : 'accepted'
}
export function decide(
  d: Dossier,
  locus: Locus,
  choice: string,
  custom: string,
  note: string
): Dossier | null {
  if (
    !['base', 'conjecture', 'question'].includes(choice) &&
    !d.witnesses.some(w => w.id === choice)
  )
    return null
  if (choice === 'conjecture' && (!custom.trim() || custom.length > LINE_LIMIT)) return null
  if (note.length > 500) return null
  const decision = {
    key: locus.key,
    choice,
    custom: choice === 'conjecture' ? custom.trim() : '',
    note,
    basis: evidence(locus),
  }
  return { ...d, decisions: [...d.decisions.filter(r => r.key !== locus.key), decision] }
}
export function acceptedText(locus: Locus, d?: Decision): string | null {
  if (!d || decisionState(locus, d) !== 'accepted' || d.choice === 'base') return locus.base
  if (d.choice === 'conjecture') return d.custom
  return locus.readings[d.choice].text
}

export const filterNames = {
  all: 'Mọi vị trí',
  variant: 'Khác theo cách so',
  divided: 'Các bản chép bất đồng',
  added: 'Có dòng thêm',
  omitted: 'Có dòng khuyết',
  layout: 'Khác trình bày',
  diacritics: 'Khác dấu chữ',
  wording: 'Khác lời',
  open: 'Chờ quyết định',
  question: 'Để ngỏ',
  stale: 'Cần xét lại',
  accepted: 'Đã chọn',
} as const
export type Filter = keyof typeof filterNames
export function filterLoci(
  d: Dossier,
  loci: Locus[],
  profile: Profile,
  filter: Filter,
  query: string
) {
  const term = normalize(query.trim().normalize('NFC'))
  return loci.filter(l => {
    const r = d.decisions.find(entry => entry.key === l.key)
    const readings = Object.values(l.readings)
    if (
      term &&
      !normalize(
        [l.label, l.base, ...readings.map(v => v.text), r?.note, r?.custom]
          .join(' ')
          .normalize('NFC')
      ).includes(term)
    )
      return false
    if (filter === 'all') return true
    if (filter === 'variant') return isVariant(l, profile)
    if (filter === 'divided') return groups(l, d.witnesses, profile).length > 1
    if (['open', 'question', 'stale', 'accepted'].includes(filter))
      return decisionState(l, r) === filter && (filter !== 'open' || isVariant(l, profile))
    return readings.some(v => variantKind(l.base, v.text) === filter)
  })
}
const credit = 'Nguyễn Du, Truyện Kiều · số dòng theo bản văn trong ứng dụng'
function heading(d: Dossier) {
  return [
    d.title,
    credit,
    'Đoạn ' + d.start + '–' + d.end,
    ...d.witnesses.map(w => w.siglum + ' · ' + (w.citation || 'Chưa ghi nguồn bản chép')),
  ]
}
export function apparatus(d: Dossier, loci: Locus[], profile: Profile) {
  const rows = loci.flatMap(l => {
    const r = d.decisions.find(x => x.key === l.key)
    if (!isVariant(l, profile) && !r) return []
    const readings = groups(l, d.witnesses, profile)
      .map(g => (g.text ?? GAP) + ' [' + g.sigla.join(', ') + ']')
      .join(' | ')
    const status = decisionState(l, r)
    const selected =
      status === 'accepted'
        ? 'Chọn ' + (acceptedText(l, r) ?? GAP)
        : status === 'stale'
          ? 'Cần xét lại'
          : status === 'question'
            ? 'Để ngỏ'
            : 'Chờ quyết định'
    return [
      l.label +
        ' · ' +
        (l.base ?? GAP) +
        ' ] ' +
        readings +
        '\n' +
        selected +
        (r?.note ? ' · ' + r.note : ''),
    ]
  })
  return [...heading(d), 'Cách so · ' + profileNames[profile], '∅ = vắng dòng', '', ...rows].join(
    '\n'
  )
}
export function editedEdition(d: Dossier, loci: Locus[]) {
  const rows = loci.flatMap(l => {
    const text = acceptedText(
      l,
      d.decisions.find(x => x.key === l.key)
    )
    return text === null ? [] : ['[' + l.label + '] ' + text]
  })
  return [...heading(d), 'Bản đọc làm việc · vị trí chưa chốt dùng bản nền', '', ...rows].join('\n')
}
export function parallelCsv(d: Dossier, loci: Locus[]) {
  const fields = [
    ['Tác phẩm', 'Vị trí', 'Bản nền', ...d.witnesses.map(w => w.siglum + ' · ' + w.citation)],
  ]
  for (const l of loci)
    fields.push([
      credit,
      l.label,
      l.base ?? GAP,
      ...d.witnesses.map(w => l.readings[w.id].text ?? GAP),
    ])
  function cell(s: string) {
    // Quote separators and neutralize spreadsheet formulas in user-supplied readings.
    const safe = /^[\s]*[=+\-@]/.test(s) ? "'" + s : s
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  return '\uFEFF' + fields.map(row => row.map(cell).join(',')).join('\r\n')
}
export function locusList(d: Dossier) {
  return buildLoci(excerpt(d), d.witnesses)
}
