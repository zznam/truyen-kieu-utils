import { z } from 'zod'
import { versePositions, verses } from './kieu'
import { shiftDay } from './gamification'
import { MAX_EXCERPT_LINES } from './reading-room'

export const PLAN_KEY = 'kieu-reading-plans-v1'
export const limits = {
  plans: 8,
  sessions: 400,
  daysOff: 40,
  title: 80,
  note: 500,
  lines: MAX_EXCERPT_LINES,
} as const
export const firstLine = verses[0].id
export const lastLine = verses[verses.length - 1].id
export const dayLabels = [
  'Chủ nhật',
  'Thứ hai',
  'Thứ ba',
  'Thứ tư',
  'Thứ năm',
  'Thứ sáu',
  'Thứ bảy',
] as const
export const mondayFirst = [1, 2, 3, 4, 5, 6, 0]
export function dayIsValid(value: string) {
  return (
    /^(19\d{2}|[2-9]\d{3})-\d\d-\d\d$/.test(value) && value < '9999' && shiftDay(value, 0) === value
  )
}
function distinct<T>(values: T[]) {
  return new Set(values).size === values.length
}
const date = z.string().refine(dayIsValid)
const source = z
  .number()
  .int()
  .refine(n => versePositions.has(n))
const title = z.string().trim().min(1).max(limits.title)
const week = z.array(z.number().int().min(0).max(6)).min(1).max(7).refine(distinct)
const off = z.array(date).max(limits.daysOff).refine(distinct)
const sessionSchema = z.object({
  start: source,
  end: source,
  date,
  through: source.nullable(),
  completed: date.nullable(),
  note: z.string().max(limits.note),
})
const planSchema = z.object({
  id: z.string().regex(/^[\w-]{1,64}$/),
  title,
  weekdays: week,
  daysOff: off,
  sessions: z.array(sessionSchema).min(1).max(limits.sessions),
})
const storeSchema = z.object({
  version: z.literal(1),
  active: z.string().nullable(),
  plans: z.array(planSchema).max(limits.plans),
})
export type Session = z.infer<typeof sessionSchema>
export type Plan = z.infer<typeof planSchema>
export type Plans = z.infer<typeof storeSchema>
export type PlanChange = (recipe: (plan: Plan) => Plan) => boolean
export type Recipe = {
  title: string
  start: number
  end: number
  firstDay: string
  weekdays: number[]
  daysOff: string[]
  method: 'pace' | 'finish'
  perDay: number
  finish: string
}
export type Preview = { sessions: Session[]; error: string }
export function emptyPlans(): Plans {
  return { version: 1, active: null, plans: [] }
}
export function rangeLength(start: number, end: number) {
  const a = versePositions.get(start),
    b = versePositions.get(end)
  return a === undefined || b === undefined || a > b ? 0 : b - a + 1
}
export function doneLines(s: Session) {
  return s.through === null ? 0 : rangeLength(s.start, s.through)
}
export function nextLine(s: Session) {
  return s.through !== null && s.through !== s.end
    ? verses[versePositions.get(s.through)! + 1].id
    : s.start
}
export function readingDay(day: string, rules: Pick<Plan, 'weekdays' | 'daysOff'>) {
  return (
    dayIsValid(day) &&
    rules.weekdays.includes(new Date(day + 'T12:00:00Z').getUTCDay()) &&
    !rules.daysOff.includes(day)
  )
}
function validPlan(plan: Plan) {
  if (!distinct(plan.sessions.map(s => s.date))) return false
  let priorEnd: number | undefined
  for (const s of plan.sessions) {
    const count = rangeLength(s.start, s.end)
    if (!count || count > limits.lines || !readingDay(s.date, plan)) return false
    if (s.through !== null && (!rangeLength(s.start, s.through) || !rangeLength(s.through, s.end)))
      return false
    if ((s.through === s.end) !== (s.completed !== null)) return false
    if (priorEnd !== undefined && versePositions.get(s.start) !== priorEnd + 1) return false
    priorEnd = versePositions.get(s.end)
  }
  return true
}
export function parsePlans(value: unknown): Plans | null {
  const parsed = storeSchema.safeParse(value)
  if (!parsed.success) return null
  const shelf = parsed.data
  if (!distinct(shelf.plans.map(p => p.id)) || !shelf.plans.every(validPlan)) return null
  if (shelf.plans.length ? !shelf.plans.some(p => p.id === shelf.active) : shelf.active !== null)
    return null
  return shelf
}
function slots(
  start: string,
  weekdays: number[],
  daysOff: string[],
  needed: number,
  until?: string
) {
  const out: string[] = []
  // One weekly reading day plus forty excluded dates fits within this span for 400 sessions.
  for (
    let offset = 0, day = start;
    offset <= 3650 && dayIsValid(day);
    offset++, day = shiftDay(day, 1)
  ) {
    if (until && day > until) break
    if (readingDay(day, { weekdays, daysOff })) out.push(day)
    if (out.length === needed) break
  }
  return out
}
export function previewPlan(recipe: Recipe): Preview {
  const fail = (error: string) => ({ sessions: [], error })
  if (!title.safeParse(recipe.title).success) return fail('Nhập tên lịch đọc, tối đa 80 ký tự.')
  const count = rangeLength(recipe.start, recipe.end)
  if (!count) return fail('Chọn khoảng dòng có trong bản văn theo thứ tự đọc.')
  if (
    !dayIsValid(recipe.firstDay) ||
    !week.safeParse(recipe.weekdays).success ||
    !off.safeParse(recipe.daysOff).success
  )
    return fail('Kiểm tra ngày bắt đầu, ngày nghỉ và thứ đọc trong tuần.')
  let dates: string[]
  let sessionCount: number
  if (recipe.method === 'pace') {
    if (!Number.isInteger(recipe.perDay) || recipe.perDay < 1 || recipe.perDay > limits.lines)
      return fail('Mỗi buổi đọc từ 1 đến 40 dòng.')
    sessionCount = Math.ceil(count / recipe.perDay)
    if (sessionCount > limits.sessions)
      return fail('Lịch vượt 400 buổi. Hãy tăng số dòng mỗi buổi hoặc rút ngắn khoảng thơ.')
    dates = slots(recipe.firstDay, recipe.weekdays, recipe.daysOff, sessionCount)
    if (dates.length !== sessionCount) return fail('Không đủ ngày hợp lệ để xếp lịch.')
  } else {
    if (
      !dayIsValid(recipe.finish) ||
      recipe.finish < recipe.firstDay ||
      (Date.parse(recipe.finish) - Date.parse(recipe.firstDay)) / 86_400_000 > 3650
    )
      return fail('Chọn hạn đọc trong vòng 10 năm kể từ ngày bắt đầu.')
    const eligible = slots(recipe.firstDay, recipe.weekdays, recipe.daysOff, 3651, recipe.finish)
    sessionCount = Math.min(count, eligible.length, limits.sessions)
    if (!sessionCount || Math.ceil(count / sessionCount) > limits.lines)
      return fail('Không đủ ngày đọc trước hạn. Hãy dời hạn hoặc chọn thêm thứ đọc.')
    // Keep the first and final usable dates when the range has fewer lines than days.
    dates = Array.from(
      { length: sessionCount },
      (_, i) =>
        eligible[
          sessionCount === 1 ? 0 : Math.round((i * (eligible.length - 1)) / (sessionCount - 1))
        ]
    )
  }
  const sessions: Session[] = []
  let cursor = versePositions.get(recipe.start)!
  for (const [i, date] of dates.entries()) {
    const balanced = Math.floor(count / sessionCount) + (i < count % sessionCount ? 1 : 0)
    const size =
      recipe.method === 'pace' ? Math.min(recipe.perDay, count - i * recipe.perDay) : balanced
    sessions.push({
      start: verses[cursor].id,
      end: verses[cursor + size - 1].id,
      date,
      through: null,
      completed: null,
      note: '',
    })
    cursor += size
  }
  return { sessions, error: '' }
}
export function createPlan(shelf: Plans, id: string, recipe: Recipe): Plans {
  if (
    shelf.plans.length >= limits.plans ||
    shelf.plans.some(p => p.id === id) ||
    !/^[-\w]{1,64}$/.test(id)
  )
    return shelf
  const { sessions, error } = previewPlan(recipe)
  if (error) return shelf
  const plan = {
    id,
    title: recipe.title.trim(),
    weekdays: [...recipe.weekdays],
    daysOff: [...recipe.daysOff],
    sessions,
  }
  return { ...shelf, active: id, plans: [...shelf.plans, plan] }
}
export function updatePlan(shelf: Plans, id: string, change: (plan: Plan) => Plan): Plans {
  const p = shelf.plans.find(p => p.id === id)
  if (!p) return shelf
  const next = change(p)
  if (p === next) return shelf
  return { ...shelf, plans: shelf.plans.map(p => (p.id === id ? next : p)) }
}
function revise(plan: Plan, start: number, change: (s: Session) => Session): Plan {
  const session = plan.sessions.find(s => s.start === start)
  if (!session) return plan
  const next = change(session)
  if (next === session) return plan
  return { ...plan, sessions: plan.sessions.map(s => (s.start === start ? next : s)) }
}
export function recordProgress(
  plan: Plan,
  start: number,
  through: number | null,
  today: string
): Plan {
  if (!dayIsValid(today)) return plan
  return revise(plan, start, s => {
    if (
      s.through === through ||
      (through !== null && (!rangeLength(s.start, through) || !rangeLength(through, s.end)))
    )
      return s
    return { ...s, through, completed: through === s.end ? today : null }
  })
}
export function annotate(plan: Plan, start: number, note: string, expectedNote: string): Plan {
  if (note.length > limits.note) return plan
  return revise(plan, start, s => (s.note === expectedNote ? { ...s, note: note.trim() } : s))
}
export function reschedule(plan: Plan, start: number, date: string): Plan {
  if (!readingDay(date, plan) || plan.sessions.some(s => s.start !== start && s.date === date))
    return plan
  return revise(plan, start, s => (s.completed || s.date === date ? s : { ...s, date }))
}
export function rebuildFrom(plan: Plan, from: string): Plan {
  if (!dayIsValid(from)) return plan
  const unfinished = plan.sessions.filter(s => !s.completed)
  if (!unfinished.length) return plan
  const reserved = plan.sessions.filter(s => s.completed).map(s => s.date)
  const dates = slots(from, plan.weekdays, [...plan.daysOff, ...reserved], unfinished.length)
  if (dates.length !== unfinished.length || unfinished.every((s, i) => s.date === dates[i]))
    return plan
  let i = 0
  return {
    ...plan,
    sessions: plan.sessions.map(s => (s.completed ? s : { ...s, date: dates[i++] })),
  }
}
export type Filter = 'all' | 'today' | 'overdue' | 'upcoming' | 'partial' | 'done'
export function listSessions(plan: Plan, filter: Filter, today: string, line: string) {
  const text = line.trim()
  return plan.sessions
    .filter(s => {
      if (
        text &&
        (!/^\d+$/.test(text) ||
          !rangeLength(s.start, Number(text)) ||
          !rangeLength(Number(text), s.end))
      )
        return false
      if (filter === 'today') return s.date === today
      if (filter === 'overdue') return !s.completed && s.date < today
      if (filter === 'upcoming') return !s.completed && s.date > today
      if (filter === 'partial') return !s.completed && s.through !== null
      if (filter === 'done') return Boolean(s.completed)
      return true
    })
    .sort((a, b) => a.date.localeCompare(b.date))
}
export function planStats(plan: Plan, today: string) {
  const total = plan.sessions.reduce((n, s) => n + rangeLength(s.start, s.end), 0)
  const read = plan.sessions.reduce((n, s) => n + doneLines(s), 0)
  const completed = plan.sessions.filter(s => s.completed).length
  const due = listSessions(plan, 'overdue', today, '')
  const backlog = due.reduce((n, s) => n + rangeLength(s.start, s.end) - doneLines(s), 0)
  const current = listSessions(plan, 'all', today, '').find(s => !s.completed)
  return { total, read, completed, backlog, current }
}

// Large enough for 400 sessions with the maximum escaped note length.
export const PLAN_FILE_BYTES = 2 * 1024 * 1024
const planFileSchema = z.object({
  format: z.literal('kieu-reading-plan'),
  version: z.literal(1),
  edition: z.literal('truyen-kieu-utils-v1'),
  plan: planSchema,
})

export function planFile(plan: Plan, includeNotes = false) {
  const sessions = plan.sessions.map(session => ({
    ...session,
    note: includeNotes ? session.note : '',
  }))
  return JSON.stringify({
    format: 'kieu-reading-plan',
    version: 1,
    edition: 'truyen-kieu-utils-v1',
    plan: { ...plan, sessions },
  })
}

export function readPlanFile(text: string): Plan | null {
  if (new TextEncoder().encode(text).byteLength > PLAN_FILE_BYTES) return null
  try {
    const parsed = planFileSchema.safeParse(JSON.parse(text))
    if (!parsed.success || !validPlan(parsed.data.plan)) return null
    return parsed.data.plan
  } catch {
    return null
  }
}

export function importPlan(shelf: Plans, plan: Plan, id: string): Plans {
  if (shelf.plans.length >= limits.plans || shelf.plans.some(item => item.id === id)) return shelf
  const titles = new Set(shelf.plans.map(item => item.title))
  let name = plan.title
  for (let i = 2; titles.has(name); i++) {
    const suffix = ' (' + i + ')'
    name = plan.title.slice(0, limits.title - suffix.length).trimEnd() + suffix
  }
  const copy = planSchema.safeParse({ ...plan, id, title: name })
  if (!copy.success || !validPlan(copy.data)) return shelf
  return { ...shelf, active: shelf.active ?? id, plans: [...shelf.plans, copy.data] }
}
