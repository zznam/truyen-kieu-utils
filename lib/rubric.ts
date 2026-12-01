import { z } from 'zod'
import { excerpt } from './reading-room'

export const RUBRIC_KEY = 'kieu-reading-rubrics-v1'
export const RUBRIC_LIMITS = { desks: 8, criteria: 8, samples: 12, fileBytes: 2_000_000 } as const
export const SCORE_LEVELS = [0, 1, 2, 3] as const
const id = z.string().regex(/^[\w-]{1,80}$/)
const text = (max: number) => z.string().max(max)
const unique = (items: { id: string }[]) => new Set(items.map(i => i.id)).size === items.length
const score = z.number().int().min(0).max(3).nullable()
const criterion = z.object({
  id,
  label: text(100),
  weight: z.number().int().min(1).max(10),
  levels: z.tuple([text(140), text(140), text(140), text(140)]),
})
const criteria = z.array(criterion).min(1).max(RUBRIC_LIMITS.criteria).refine(unique)
export type Criterion = z.infer<typeof criterion>
const mark = z
  .object({
    id,
    a: score,
    b: score,
    agreed: score,
    comment: text(600),
    range: z
      .object({ start: z.number().int(), end: z.number().int() })
      .refine(r => excerpt(r).length > 0)
      .nullable(),
  })
  .refine(m => m.agreed === null || (m.a !== null && m.b !== null && m.a !== m.b))
export type Mark = z.infer<typeof mark>
const sample = z
  .object({
    id,
    code: text(80).trim().min(1),
    assignment: text(200),
    work: text(2400),
    response: text(800),
    privateNote: text(800),
    criteria: criteria.refine(items =>
      items.every(c => c.label.trim() && c.levels.every(l => l.trim()))
    ),
    marks: z.array(mark).max(RUBRIC_LIMITS.criteria).refine(unique),
  })
  .refine(
    s =>
      s.criteria.length === s.marks.length &&
      s.criteria.every(c => s.marks.some(m => m.id === c.id))
  )
export type Sample = z.infer<typeof sample>
const desk = z.object({
  id,
  title: text(100),
  criteria,
  samples: z
    .array(sample)
    .max(RUBRIC_LIMITS.samples)
    .refine(unique)
    .refine(items => new Set(items.map(s => s.code)).size === items.length),
})
export type RubricDesk = z.infer<typeof desk>
const library = z.object({
  version: z.literal(1),
  desks: z.array(desk).min(1).max(RUBRIC_LIMITS.desks).refine(unique),
})
export type RubricLibrary = z.infer<typeof library>
export type EditDesk = (change: (d: RubricDesk) => RubricDesk) => boolean
export type EditSample = (change: (s: Sample) => Sample) => boolean
export function makeCriterion(id: string, label = 'Tiêu chí mới'): Criterion {
  return {
    id,
    label,
    weight: 1,
    levels: ['Chưa thể hiện', 'Bước đầu', 'Đạt yêu cầu', 'Thuyết phục'],
  }
}
export function newDesk(id: string, title: string): RubricDesk {
  return {
    id,
    title,
    criteria: [
      {
        ...makeCriterion('reading', 'Diễn giải'),
        levels: [
          'Chưa đưa ra cách hiểu',
          'Nêu ý nhưng còn mơ hồ',
          'Diễn giải rõ ý thơ',
          'Giải thích có sắc thái và nhất quán',
        ],
      },
      {
        ...makeCriterion('evidence', 'Dẫn chứng'),
        levels: [
          'Chưa dẫn thơ',
          'Nêu dẫn chứng rời rạc',
          'Chọn dẫn chứng phù hợp',
          'Phân tích được chi tiết trong dẫn chứng',
        ],
      },
    ],
    samples: [],
  }
}
export function initialRubrics(): RubricLibrary {
  return { version: 1, desks: [newDesk('first', 'Đọc gần một đoạn Kiều')] }
}
export function parseRubrics(value: unknown): RubricLibrary | null {
  const r = library.safeParse(value)
  return r.success ? r.data : null
}
export function loadRubricCopy(value: unknown, newId: string): RubricDesk | null {
  const r = z.object({ format: z.literal('kieu-reading-rubric-v1'), desk }).safeParse(value)
  return r.success && id.safeParse(newId).success ? { ...r.data.desk, id: newId } : null
}
export function addDesk(s: RubricLibrary, d: RubricDesk): RubricLibrary {
  const parsed = desk.safeParse(d)
  if (!parsed.success || s.desks.length >= RUBRIC_LIMITS.desks || s.desks.some(v => v.id === d.id))
    return s
  return { ...s, desks: [...s.desks, parsed.data] }
}
export function changeDesk(
  s: RubricLibrary,
  deskId: string,
  recipe: (old: RubricDesk) => RubricDesk
): RubricLibrary {
  const current = s.desks.find(d => d.id === deskId)
  if (!current) return s
  const changed = recipe(current)
  if (changed === current || changed.id !== current.id) return s
  const result = desk.safeParse(changed)
  return result.success ? { ...s, desks: s.desks.map(d => (d.id === deskId ? result.data : d)) } : s
}

// The dialog describes the displayed record. Compare just that record with the
// latest parsed storage so an unrelated edit never blocks its removal.
function stillConfirmed<T extends { id: string }>(records: T[], shown: T) {
  const current = records.find(record => record.id === shown.id)
  return (
    current !== undefined &&
    (current === shown || JSON.stringify(current) === JSON.stringify(shown))
  )
}
export function removeConfirmedDesk(current: RubricLibrary, shown: RubricDesk): RubricLibrary {
  if (current.desks.length < 2 || !stillConfirmed(current.desks, shown)) return current
  return { ...current, desks: current.desks.filter(d => d.id !== shown.id) }
}
export function removeConfirmedSample(current: RubricDesk, shown: Sample): RubricDesk {
  if (!stillConfirmed(current.samples, shown)) return current
  return { ...current, samples: current.samples.filter(s => s.id !== shown.id) }
}
export function removeConfirmedCriterion(current: RubricDesk, shown: Criterion): RubricDesk {
  if (current.criteria.length < 2 || !stillConfirmed(current.criteria, shown)) return current
  return { ...current, criteria: current.criteria.filter(c => c.id !== shown.id) }
}

export function changeSample(
  d: RubricDesk,
  sampleId: string,
  edit: (s: Sample) => Sample
): RubricDesk {
  const current = d.samples.find(s => s.id === sampleId)
  if (!current) return d
  const next = edit(current)
  return next.id === sampleId && next !== current
    ? { ...d, samples: d.samples.map(s => (s.id === sampleId ? next : s)) }
    : d
}
export function addSample(d: RubricDesk, sampleId: string, code: string): RubricDesk {
  if (
    !code.trim() ||
    code.trim().length > 80 ||
    !id.safeParse(sampleId).success ||
    d.samples.length >= RUBRIC_LIMITS.samples ||
    d.samples.some(s => s.id === sampleId || s.code === code.trim()) ||
    !d.criteria.every(c => c.label.trim() && c.levels.every(l => l.trim()))
  )
    return d
  const frozenCriteria = d.criteria.map(c => ({
    ...c,
    levels: [...c.levels] as Criterion['levels'],
  }))
  return {
    ...d,
    samples: [
      ...d.samples,
      {
        id: sampleId,
        code: code.trim(),
        assignment: d.title,
        work: '',
        privateNote: '',
        response: '',
        criteria: frozenCriteria,
        marks: frozenCriteria.map(c => ({
          id: c.id,
          a: null,
          b: null,
          agreed: null,
          comment: '',
          range: null,
        })),
      },
    ],
  }
}
export function changeMark(s: Sample, id: string, edit: (mark: Mark) => Mark): Sample {
  const original = s.marks.find(m => m.id === id)
  if (!original) return s
  const next = edit(original)
  if (next === original) return s
  const revised = next.a !== original.a || next.b !== original.b ? { ...next, agreed: null } : next
  const parsed = mark.safeParse(revised)
  return parsed.success && parsed.data.id === id
    ? { ...s, marks: s.marks.map(m => (m.id === id ? parsed.data : m)) }
    : s
}
export const reviewNames = { a: 'Lượt A', b: 'Lượt B', agreed: 'Sau điều hòa' } as const
export type Review = keyof typeof reviewNames
export function scoreFor(m: Mark, review: Review): number | null {
  if (review !== 'agreed') return m[review]
  return m.a !== null && m.a === m.b ? m.a : m.agreed
}
export function scoreSummary(s: Sample, review: Review) {
  let earned = 0,
    rated = 0
  const maximum = s.criteria.reduce((n, c) => n + 3 * c.weight, 0)
  for (const c of s.criteria) {
    const m = s.marks.find(m => m.id === c.id)!
    const result = scoreFor(m, review)
    if (result !== null) {
      earned += result * c.weight
      rated++
    }
  }
  return {
    rated,
    total: s.criteria.length,
    earned,
    maximum,
    percent: rated === s.criteria.length ? Math.round((earned * 100) / maximum) : null,
  }
}
