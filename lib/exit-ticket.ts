import { z } from 'zod'
import { excerpt, type ReadingRange } from './reading-room'

export const MAX_ISSUES = 8
export const MAX_RETURNS = 60
export const RETURN_BYTES = 16 * 1024
export const BACKUP_BYTES = 5 * 1024 * 1024
export const EDITION = 'truyen-kieu-utils-v1'
export const levels = ['help', 'practising', 'ready'] as const
export const levelLabels = {
  help: 'Cần được hướng dẫn',
  practising: 'Đang tự luyện',
  ready: 'Có thể giải thích cho bạn',
}
export const starters = [
  'Chọn một hình ảnh trong đoạn thơ. Hình ảnh ấy giúp em hiểu điều gì?',
  'Chỉ ra một từ ngữ đã làm thay đổi cảm nhận của em. Giải thích bằng dẫn chứng.',
  'Nêu một điều em còn băn khoăn về lời kể hoặc nhân vật ở dòng đã chọn.',
]
const id = z.string().regex(/^[0-9a-f]{32}$/)
const rangeSchema = z
  .object({ start: z.number().int(), end: z.number().int() })
  .refine(r => excerpt(r).length > 0)
const designSchema = z.object({
  title: z.string().trim().min(1).max(80),
  range: rangeSchema,
  prompts: z.array(z.string().trim().min(1).max(180)).min(1).max(3),
})
export type Design = z.infer<typeof designSchema>
const draftSchema = z.object({
  title: z.string().max(80),
  from: z.string().max(6),
  to: z.string().max(6),
  prompts: z.array(z.string().max(180)).min(1).max(3),
})
export type Draft = z.infer<typeof draftSchema>
const issuedSchema = designSchema.extend({
  ticketId: id,
  issueId: id,
  revision: z.number().int().min(1).max(MAX_ISSUES),
})
export type Issued = z.infer<typeof issuedSchema>
const answerSchema = z.object({
  line: z.number().int(),
  answer: z.string().trim().min(1).max(280),
  level: z.enum(levels),
})
const responseSchema = z.object({
  format: z.literal('kieu-exit-return-v1'),
  edition: z.literal(EDITION),
  ticketId: id,
  issueId: id,
  revision: z.number().int().min(1).max(MAX_ISSUES),
  submissionId: id,
  answers: z.array(answerSchema).min(1).max(3),
  question: z.string().trim().max(200),
})
export type ResponseFile = z.infer<typeof responseSchema>
const returnSchema = responseSchema.extend({ design: designSchema })
export type Level = (typeof levels)[number]

function matches(response: ResponseFile, ticket: Issued) {
  if (
    response.ticketId !== ticket.ticketId ||
    response.issueId !== ticket.issueId ||
    response.revision !== ticket.revision ||
    response.answers.length !== ticket.prompts.length
  )
    return false
  const lines = excerpt(ticket.range)
  return response.answers.every(answer => lines.some(l => l.id === answer.line))
}

const issueSchema = z
  .object({
    ticket: issuedSchema,
    open: z.boolean(),
    responses: z.array(responseSchema).max(MAX_RETURNS),
    followUp: z.string().max(600),
    followedUp: z.boolean(),
  })
  .refine(
    issue =>
      new Set(issue.responses.map(r => r.submissionId)).size === issue.responses.length &&
      issue.responses.every(r => matches(r, issue.ticket)) &&
      (!issue.followedUp || !!issue.followUp.trim())
  )
export type Issue = z.infer<typeof issueSchema>
const projectSchema = z
  .object({
    format: z.literal('kieu-exit-teacher-v1'),
    edition: z.literal(EDITION),
    ticketId: id,
    draft: draftSchema,
    issues: z.array(issueSchema).max(MAX_ISSUES),
  })
  .refine(
    p =>
      p.issues.every((s, i) => s.ticket.ticketId === p.ticketId && s.ticket.revision === i + 1) &&
      new Set(p.issues.map(s => s.ticket.issueId)).size === p.issues.length
  )
export type ExitProject = z.infer<typeof projectSchema>

export function newProject(ticketId: string, range: ReadingRange): ExitProject {
  return {
    format: 'kieu-exit-teacher-v1',
    edition: EDITION,
    ticketId,
    draft: {
      title: 'Cuối giờ đọc Kiều',
      from: String(range.start),
      to: String(range.end),
      prompts: [starters[0]],
    },
    issues: [],
  }
}
export const restoreProject = (raw: unknown) => projectSchema.safeParse(raw).data ?? null
export function draftDesign(draft: Draft): Design | null {
  if (!/^\d+$/.test(draft.from) || !/^\d+$/.test(draft.to)) return null
  const result = designSchema.safeParse({
    title: draft.title,
    prompts: draft.prompts,
    range: { start: Number(draft.from), end: Number(draft.to) },
  })
  return result.data ?? null
}
function sameDesign(a: Design, b: Design) {
  return (
    a.title === b.title &&
    a.range.start === b.range.start &&
    a.range.end === b.range.end &&
    a.prompts.length === b.prompts.length &&
    a.prompts.every((p, i) => p === b.prompts[i])
  )
}
export function publishableDesign(project: ExitProject) {
  const design = draftDesign(project.draft)
  const previous = project.issues.at(-1)
  if (
    !design ||
    project.issues.length >= MAX_ISSUES ||
    (previous && sameDesign(design, previous.ticket))
  )
    return null
  return design
}
export function publish(project: ExitProject, issueId: string): ExitProject | null {
  const design = publishableDesign(project)
  if (
    !design ||
    !id.safeParse(issueId).success ||
    project.issues.some(i => i.ticket.issueId === issueId)
  )
    return null
  const ticket = {
    ...design,
    ticketId: project.ticketId,
    issueId,
    revision: project.issues.length + 1,
  }
  return {
    ...project,
    issues: [
      ...project.issues,
      { ticket, open: true, responses: [], followUp: '', followedUp: false },
    ],
  }
}
export const intakeLabels = {
  accepted: 'Đã nhận',
  duplicate: 'Trùng bản đã nhận',
  conflict: 'Trùng mã nhưng khác nội dung',
  invalid: 'Sai định dạng hoặc dẫn chứng',
  foreign: 'Khác phiếu hoặc lần phát',
  closed: 'Đã khóa nhận',
  full: 'Đã đủ 60 phiếu',
  unreadable: 'Không đọc được hoặc quá dung lượng',
}
export type IntakeReason = keyof typeof intakeLabels
export function acceptReturn(
  project: ExitProject,
  raw: unknown
): { project: ExitProject; reason: IntakeReason } {
  const file = returnSchema.safeParse(raw).data
  if (!file) return { project, reason: 'invalid' }
  const { design, ...response } = file
  const issue = project.issues.find(i => i.ticket.issueId === response.issueId)
  if (
    response.ticketId !== project.ticketId ||
    !issue ||
    issue.ticket.revision !== response.revision ||
    !sameDesign(design, issue.ticket)
  )
    return { project, reason: 'foreign' }
  if (!matches(response, issue.ticket)) return { project, reason: 'invalid' }
  const old = issue.responses.find(r => r.submissionId === response.submissionId)
  if (old) {
    const equal =
      old.question === response.question &&
      old.answers.every((a, i) => {
        const b = response.answers[i]
        return a.line === b.line && a.level === b.level && a.answer === b.answer
      })
    return { project, reason: equal ? 'duplicate' : 'conflict' }
  }
  if (!issue.open) return { project, reason: 'closed' }
  if (issue.responses.length >= MAX_RETURNS) return { project, reason: 'full' }
  return {
    project: {
      ...project,
      issues: project.issues.map(i =>
        i === issue ? { ...i, responses: [...i.responses, response] } : i
      ),
    },
    reason: 'accepted',
  }
}
export function promptTrends(issue: Issue, prompt: number) {
  const counts: Record<Level, number> = { help: 0, practising: 0, ready: 0 }
  const citations = new Map<number, number>()
  for (const response of issue.responses) {
    const a = response.answers[prompt]
    counts[a.level]++
    citations.set(a.line, (citations.get(a.line) ?? 0) + 1)
  }
  return {
    counts,
    total: issue.responses.length,
    citations: [...citations].sort((a, b) => b[1] - a[1] || a[0] - b[0]),
  }
}
export function aggregateReport(issue: Issue) {
  return [
    issue.ticket.title + ' · lần phát ' + issue.ticket.revision,
    'Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng · dòng ' +
      issue.ticket.range.start +
      '–' +
      issue.ticket.range.end,
    'Số phiếu ẩn danh đã nhận: ' + issue.responses.length,
    ...issue.ticket.prompts.map((p, i) => {
      const { counts, total, citations } = promptTrends(issue, i)
      return [
        'Câu ' + (i + 1) + '. ' + p,
        ...levels.map(l => levelLabels[l] + ': ' + counts[l] + '/' + total),
        'Dòng được dẫn: ' +
          (citations.map(([n, count]) => n + ' (' + count + ')').join(', ') || 'chưa có'),
      ].join('\n')
    }),
  ].join('\n\n')
}
