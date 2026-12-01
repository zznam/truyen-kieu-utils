import { z } from 'zod'
import { excerpt, type ReadingRange } from './reading-room'

export const EDITION = 'truyen-kieu-utils-v1'
export const DEFAULT_PROMPT =
  'Hãy trình bày một cách hiểu về đoạn thơ và giải thích bằng một dòng dẫn chứng.'
export const MAX_WRITERS = 24
export const RETURN_BYTES = 20 * 1024
export const BACKUP_BYTES = 600 * 1024
const token = z.string().regex(/^[0-9a-f]{32}$/)
const range = z
  .object({ start: z.number().int(), end: z.number().int() })
  .refine(r => excerpt(r).length > 0)
const briefText = z.string().trim().min(1).max(240)
const readingSchema = z.object({ line: z.number().int(), body: z.string().trim().min(1).max(500) })
export type Reading = z.infer<typeof readingSchema>
const feedbackSchema = z.object({
  line: z.number().int(),
  strength: z.string().trim().min(1).max(240),
  suggestion: z.string().trim().min(1).max(240),
  question: z.string().trim().max(160),
})
export type Feedback = z.infer<typeof feedbackSchema>
const writerSchema = z.object({
  token,
  active: z.boolean(),
  line: z.number().int().nullable(),
  body: z.string().max(500),
})
export type Writer = z.infer<typeof writerSchema>
const assignmentSchema = z.object({
  token,
  reviewer: z.number().int().min(1).max(MAX_WRITERS),
  author: z.number().int().min(1).max(MAX_WRITERS),
  feedback: feedbackSchema.nullable(),
  approved: z.boolean(),
})
export type Assignment = z.infer<typeof assignmentSchema>
export function readingOf(w: Writer): Reading | null {
  return w.line !== null && w.body.trim() ? { line: w.line, body: w.body.trim() } : null
}
const roundSchema = z
  .object({
    format: z.literal('kieu-peer-teacher-v1'),
    edition: z.literal(EDITION),
    round: token,
    range,
    instruction: briefText,
    note: z.string().max(600),
    writers: z.array(writerSchema).min(2).max(MAX_WRITERS),
    perWriter: z.union([z.literal(0), z.literal(1), z.literal(2)]),
    assignments: z.array(assignmentSchema).max(2 * MAX_WRITERS),
  })
  .refine(p => {
    const lines = new Set(excerpt(p.range).map(l => l.id))
    const tokens = [p.round, ...p.writers.map(w => w.token), ...p.assignments.map(a => a.token)]
    if (
      new Set(tokens).size !== tokens.length ||
      p.writers.some(w => w.line !== null && !lines.has(w.line))
    )
      return false
    if (!p.perWriter) return p.assignments.length === 0
    const eligible = new Set(eligibleWriters(p))
    if (eligible.size <= p.perWriter || p.assignments.length !== eligible.size * p.perWriter)
      return false
    const reviewers = new Map<number, Set<number>>()
    for (const a of p.assignments) {
      if (
        !eligible.has(a.reviewer) ||
        !eligible.has(a.author) ||
        a.reviewer === a.author ||
        (a.feedback && !lines.has(a.feedback.line)) ||
        (a.approved && !a.feedback)
      )
        return false
      const seen = reviewers.get(a.author) ?? new Set<number>()
      if (seen.has(a.reviewer)) return false
      seen.add(a.reviewer)
      reviewers.set(a.author, seen)
    }
    return [...eligible].every(n => reviewers.get(n)?.size === p.perWriter)
  })
export type Round = z.infer<typeof roundSchema>
export const restoreRound = (raw: unknown) => roundSchema.safeParse(raw).data ?? null
export function newRound(
  id: string,
  writerTokens: string[],
  source: ReadingRange,
  instruction: string
): Round | null {
  return restoreRound({
    format: 'kieu-peer-teacher-v1',
    edition: EDITION,
    round: id,
    range: source,
    instruction,
    note: '',
    perWriter: 0,
    assignments: [],
    writers: writerTokens.map(t => ({ token: t, active: true, line: null, body: '' })),
  })
}
export function eligibleWriters(p: { writers: Writer[] }) {
  return p.writers.flatMap((w, i) => (w.active && readingOf(w) ? [i + 1] : []))
}
export function assign(p: Round, order: number[], count: 1 | 2, ids: string[]): Round | null {
  const eligible = eligibleWriters(p)
  if (
    p.perWriter ||
    eligible.length <= count ||
    order.length !== eligible.length ||
    new Set(order).size !== order.length ||
    order.some(n => !eligible.includes(n)) ||
    ids.length !== order.length * count
  )
    return null
  // Rotating a shuffled circle gives every participant k different readings and k independent reviewers.
  const assignments: Assignment[] = []
  order.forEach((reviewer, i) => {
    for (let step = 1; step <= count; step++)
      assignments.push({
        reviewer,
        author: order[(i + step) % order.length],
        token: ids[assignments.length],
        feedback: null,
        approved: false,
      })
  })
  return restoreRound({ ...p, perWriter: count, assignments })
}
export function replacements(p: Round, a: Assignment) {
  const excluded = new Set([
    a.author,
    ...p.assignments.filter(other => other.author === a.author).map(other => other.reviewer),
  ])
  return eligibleWriters(p)
    .filter(n => !excluded.has(n))
    .map(reviewer => ({
      reviewer,
      load: p.assignments.filter(other => other.reviewer === reviewer).length,
    }))
    .sort((x, y) => x.load - y.load || x.reviewer - y.reviewer)
}
export function reissue(p: Round, id: string, reviewer: number, newId: string): Round | null {
  const a = p.assignments.find(a => a.token === id)
  if (
    !a ||
    !token.safeParse(newId).success ||
    [p.round, ...p.writers.map(w => w.token), ...p.assignments.map(a => a.token)].includes(newId)
  )
    return null
  if (
    reviewer !== a.reviewer &&
    (a.feedback || !replacements(p, a).some(r => r.reviewer === reviewer))
  )
    return null
  return {
    ...p,
    assignments: p.assignments.map(old =>
      old === a ? { ...a, token: newId, reviewer, feedback: null, approved: false } : old
    ),
  }
}
const sharedBrief = {
  edition: z.literal(EDITION),
  round: token,
  token,
  range,
  instruction: briefText,
}
const writeBrief = z.object({ ...sharedBrief, kind: z.literal('kieu-peer-write-v1') })
const reviewBrief = z.object({
  ...sharedBrief,
  kind: z.literal('kieu-peer-review-v1'),
  reading: readingSchema,
})
export const publicBriefSchema = z.discriminatedUnion('kind', [writeBrief, reviewBrief])
export type PublicBrief = z.infer<typeof publicBriefSchema>
export function writerBrief(p: Round, seat: number): PublicBrief {
  return {
    kind: 'kieu-peer-write-v1',
    edition: EDITION,
    round: p.round,
    token: p.writers[seat - 1].token,
    range: { ...p.range },
    instruction: p.instruction,
  }
}
export function reviewerBrief(p: Round, a: Assignment): PublicBrief {
  return {
    kind: 'kieu-peer-review-v1',
    edition: EDITION,
    round: p.round,
    token: a.token,
    range: { ...p.range },
    instruction: p.instruction,
    reading: readingOf(p.writers[a.author - 1])!,
  }
}
const delivery = z.discriminatedUnion('format', [
  z.object({
    format: z.literal('kieu-peer-reading-v1'),
    brief: writeBrief,
    reading: readingSchema,
  }),
  z.object({
    format: z.literal('kieu-peer-feedback-v1'),
    brief: reviewBrief,
    feedback: feedbackSchema,
  }),
])
export const reasons = {
  accepted: 'Đã nhận',
  duplicate: 'Trùng bản đã nhận',
  conflict: 'Đã có nội dung khác',
  foreign: 'Khác vòng hoặc thẻ đã đổi',
  invalid: 'Nội dung hoặc dẫn chứng không hợp lệ',
  closed: 'Đã chốt bài hoặc bút không tham gia',
  unreadable: 'Tệp quá lớn hoặc không đọc được',
}
export type Reason = keyof typeof reasons
function sameReading(a: Reading, b: Reading) {
  return a.line === b.line && a.body === b.body
}
function sameFeedback(a: Feedback, b: Feedback) {
  return (
    a.line === b.line &&
    a.strength === b.strength &&
    a.suggestion === b.suggestion &&
    a.question === b.question
  )
}
export function intake(p: Round, raw: unknown): { project: Round; reason: Reason } {
  const result = delivery.safeParse(raw)
  if (!result.success) return { project: p, reason: 'invalid' }
  const file = result.data
  const b = file.brief
  if (
    b.round !== p.round ||
    b.range.start !== p.range.start ||
    b.range.end !== p.range.end ||
    b.instruction !== p.instruction
  )
    return { project: p, reason: 'foreign' }
  const cited = file.format === 'kieu-peer-reading-v1' ? file.reading.line : file.feedback.line
  if (!excerpt(p.range).some(l => l.id === cited)) return { project: p, reason: 'invalid' }
  if (file.format === 'kieu-peer-reading-v1') {
    const w = p.writers.find(w => w.token === b.token)
    if (!w) return { project: p, reason: 'foreign' }
    const reading = readingOf(w)
    if (reading && sameReading(reading, file.reading)) return { project: p, reason: 'duplicate' }
    if (p.perWriter || !w.active) return { project: p, reason: 'closed' }
    if (w.body.trim() || w.line !== null) return { project: p, reason: 'conflict' }
    return {
      project: {
        ...p,
        writers: p.writers.map(old => (old === w ? { ...w, ...file.reading } : old)),
      },
      reason: 'accepted',
    }
  }
  const a = p.assignments.find(a => a.token === b.token)
  if (!a || !sameReading(readingOf(p.writers[a.author - 1])!, file.brief.reading))
    return { project: p, reason: 'foreign' }
  if (a.feedback)
    return {
      project: p,
      reason: sameFeedback(a.feedback, file.feedback) ? 'duplicate' : 'conflict',
    }
  return {
    project: {
      ...p,
      assignments: p.assignments.map(old => (old === a ? { ...a, feedback: file.feedback } : old)),
    },
    reason: 'accepted',
  }
}
export function release(p: Round, author: number) {
  const approved = p.assignments.filter(a => a.author === author && a.approved && a.feedback)
  if (!approved.length) return null
  const lines = excerpt(p.range)
  const reading = readingOf(p.writers[author - 1])!
  const cite = (id: number) => 'Dòng ' + id + ' · ' + lines.find(l => l.id === id)!.text
  return [
    'Góp ý cho bài đọc',
    p.instruction,
    cite(reading.line),
    reading.body,
    ...approved.map((a, i) => {
      const f = a.feedback!
      return [
        'Góp ý ' + (i + 1),
        cite(f.line),
        'Điểm thuyết phục · ' + f.strength,
        'Gợi ý sửa · ' + f.suggestion,
        ...(f.question ? ['Câu hỏi · ' + f.question] : []),
      ].join('\n')
    }),
    'Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng.',
  ].join('\n\n')
}
