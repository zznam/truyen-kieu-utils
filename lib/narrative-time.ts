import { z } from 'zod'
import { anchoredText } from './marginalia'
import { excerpt } from './reading-room'
import { verses } from './kieu'

export const TIME_KEY = 'kieu-narrative-time-v1'
export const MAX_EVENTS = 36
export const MAX_CLAIMS = 96
export const FILE_BYTES = 700_000
export const devices = {
  open: 'Chưa phân loại',
  present: 'Kể hiện tại',
  memory: 'Hồi cố',
  anticipation: 'Dự báo',
} as const
export const orders = {
  before: 'Xảy ra trước',
  after: 'Xảy ra sau',
  same: 'Cùng mốc thời gian',
  unknown: 'Chưa rõ thứ tự',
} as const
const id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)
const eventSchema = z
  .object({
    id,
    title: z.string().max(80),
    start: z.number().int(),
    end: z.number().int(),
    line: z.number().int(),
    first: z.number().int(),
    last: z.number().int(),
    device: z.enum(['open', 'present', 'memory', 'anticipation']),
    note: z.string().max(600),
  })
  .refine(e => excerpt(e).some(v => v.id === e.line) && !!anchoredText(e))
const claimSchema = z.object({
  a: id,
  b: id,
  order: z.enum(['before', 'after', 'same', 'unknown']),
  line: z.number().int(),
  reason: z.string().max(500),
})
export type TimeEvent = z.infer<typeof eventSchema>
export type Claim = z.infer<typeof claimSchema>
export function claimKey(a: string, b: string) {
  return [a, b].sort().join('/')
}
export function evidenceLines(a: TimeEvent, b: TimeEvent) {
  return [...new Map([...excerpt(a), ...excerpt(b)].map(v => [v.id, v])).values()]
}
const schema = z
  .object({
    version: z.literal(1),
    title: z.string().max(80),
    events: z.array(eventSchema).max(MAX_EVENTS),
    claims: z.array(claimSchema).max(MAX_CLAIMS),
  })
  .refine(w => {
    const entries = new Map(w.events.map(e => [e.id, e]))
    return (
      entries.size === w.events.length &&
      new Set(w.claims.map(c => claimKey(c.a, c.b))).size === w.claims.length &&
      w.claims.every(c => {
        const a = entries.get(c.a),
          b = entries.get(c.b)
        return a && b && a !== b && evidenceLines(a, b).some(v => v.id === c.line)
      })
    )
  })
export type Timeline = z.infer<typeof schema>
export type Edit = (fn: (latest: Timeline) => Timeline) => boolean
export const emptyTimeline = (): Timeline => ({ version: 1, title: '', events: [], claims: [] })
export const parseTimeline = (raw: unknown) => schema.safeParse(raw).data ?? null
export function addEvent(w: Timeline, e: TimeEvent): Timeline {
  return !e.title.trim() ||
    !eventSchema.safeParse(e).success ||
    w.events.length >= MAX_EVENTS ||
    w.events.some(v => v.id === e.id)
    ? w
    : { ...w, events: [...w.events, e] }
}
export function reviseEvent(
  w: Timeline,
  id: string,
  patch: Partial<Pick<TimeEvent, 'title' | 'device' | 'note'>>
) {
  const e = w.events.find(e => e.id === id)
  if (!e || !eventSchema.safeParse({ ...e, ...patch }).success) return w
  return { ...w, events: w.events.map(v => (v === e ? { ...v, ...patch } : v)) }
}
export function removeEvent(w: Timeline, shown: Timeline, id: string) {
  const current = w.events.find(e => e.id === id)
  const touched = (c: Claim) => c.a === id || c.b === id
  if (
    !current ||
    JSON.stringify(current) !== JSON.stringify(shown.events.find(e => e.id === id)) ||
    JSON.stringify(w.claims.filter(touched)) !== JSON.stringify(shown.claims.filter(touched))
  )
    return w
  return {
    ...w,
    events: w.events.filter(e => e.id !== id),
    claims: w.claims.filter(c => !touched(c)),
  }
}
export function saveClaim(w: Timeline, shown: Claim | null, next: Claim | null): Timeline {
  const target = next ?? shown
  if (!target) return w
  const key = claimKey(target.a, target.b)
  const prev = w.claims.find(c => claimKey(c.a, c.b) === key) ?? null
  if (JSON.stringify(shown) !== JSON.stringify(prev)) return w
  if (!next) return prev ? { ...w, claims: w.claims.filter(c => c !== prev) } : w
  const a = w.events.find(e => e.id === next.a),
    b = w.events.find(e => e.id === next.b)
  if (
    !claimSchema.safeParse(next).success ||
    !a ||
    !b ||
    a === b ||
    !evidenceLines(a, b).some(v => v.id === next.line) ||
    (!prev && w.claims.length >= MAX_CLAIMS)
  )
    return w
  return { ...w, claims: prev ? w.claims.map(c => (c === prev ? next : c)) : [...w.claims, next] }
}
export const eventTitle = (e: TimeEvent) => e.title.trim() || 'Sự kiện chưa đặt tên'
const linePositions = new Map(verses.map((v, i) => [v.id, i]))
export function discourseCompare(a: TimeEvent, b: TimeEvent) {
  return linePositions.get(a.line)! - linePositions.get(b.line)! || a.first - b.first
}
export const discourse = (w: Timeline) => [...w.events].sort(discourseCompare)
export const lineDistance = (a: TimeEvent, b: TimeEvent) =>
  Math.abs(linePositions.get(a.line)! - linePositions.get(b.line)!)
export const backup = (w: Timeline) =>
  JSON.stringify({ format: 'kieu-narrative-time', timeline: w })
export function readBackup(text: string) {
  if (text.length > FILE_BYTES) return null
  try {
    const raw = JSON.parse(text)
    return raw?.format === 'kieu-narrative-time' ? parseTimeline(raw.timeline) : null
  } catch {
    return null
  }
}
