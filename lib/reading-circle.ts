import { z } from 'zod'
import { excerpt, type ReadingRange } from './reading-room'

export const CIRCLE_KEY = 'kieu-reading-circle-v1'
export const limits = {
  members: 20,
  stops: 12,
  rounds: 12,
  topics: 40,
  name: 40,
  title: 100,
  prompt: 300,
  note: 1500,
  minutes: 60,
} as const
export const roleNames = {
  reader: 'Người đọc thơ',
  questioner: 'Người đặt câu hỏi',
  recorder: 'Người ghi ý',
  keeper: 'Người giữ giờ',
} as const
export const lensNames = { image: 'Hình ảnh', voice: 'Giọng thơ', sound: 'Nhịp đọc' } as const
const role = z.enum(['reader', 'questioner', 'recorder', 'keeper'])
const lens = z.enum(['image', 'voice', 'sound'])
const name = z.string().trim().min(1).max(limits.name)
const id = z.string().min(1).max(80)
const member = z.object({ name, role: role.nullable() })
const turn = z.object({ name, result: z.enum(['waiting', 'spoke', 'passed']) })
const stop = z
  .object({
    id,
    start: z.number().int(),
    end: z.number().int(),
    minutes: z.number().int().min(1).max(limits.minutes),
    lens,
    custom: z.string().max(limits.prompt),
    note: z.string().max(limits.note),
    outcome: z.string().max(limits.note),
    rounds: z.array(z.array(turn).min(1).max(limits.members)).max(limits.rounds),
  })
  .refine(item => excerpt(item).length > 0)
const topic = z.object({
  id,
  stopId: id,
  text: z.string().trim().min(1).max(limits.prompt),
  resolved: z.boolean(),
})
const schema = z.object({
  version: z.literal(1),
  meeting: id,
  title: z.string().trim().min(1).max(limits.title),
  phase: z.enum(['plan', 'live', 'closed']),
  members: z.array(member).max(limits.members),
  stops: z.array(stop).max(limits.stops),
  active: z.number().int().min(0),
  topics: z.array(topic).max(limits.topics),
  leftMs: z
    .number()
    .int()
    .min(0)
    .max(limits.minutes * 60000),
  deadline: z.number().int().positive().nullable(),
})
export type Circle = z.infer<typeof schema>
export type CircleStop = z.infer<typeof stop>
export type CircleRole = keyof typeof roleNames
export type CircleLens = keyof typeof lensNames
export type StopInput = ReadingRange & Pick<CircleStop, 'minutes' | 'lens' | 'custom'>
export type CircleChange = (recipe: (circle: Circle) => Circle) => boolean

export function newCircle(meeting = 'first'): Circle {
  return {
    version: 1,
    meeting,
    title: 'Buổi đọc Kiều',
    phase: 'plan',
    members: [],
    stops: [],
    active: 0,
    topics: [],
    leftMs: 0,
    deadline: null,
  }
}
function unique(values: string[]) {
  return values.length === new Set(values).size
}
export function parseCircle(value: unknown): Circle | null {
  const result = schema.safeParse(value)
  if (!result.success) return null
  const circle = result.data
  const names = circle.members.map(person => person.name)
  const stopIds = circle.stops.map(item => item.id)
  if (
    !unique(names) ||
    !unique(stopIds) ||
    !unique(circle.members.flatMap(person => (person.role ? [person.role] : [])))
  )
    return null
  if (
    !unique(circle.topics.map(item => item.id)) ||
    circle.topics.some(item => !stopIds.slice(0, circle.active + 1).includes(item.stopId))
  )
    return null
  if (circle.phase === 'plan') {
    if (
      circle.active !== 0 ||
      circle.leftMs ||
      circle.deadline ||
      circle.topics.length ||
      circle.stops.some(item => item.rounds.length)
    )
      return null
  } else if (
    !names.length ||
    !circle.stops[circle.active] ||
    (circle.phase === 'closed' && (circle.deadline !== null || circle.leftMs !== 0))
  )
    return null
  for (const [index, item] of circle.stops.entries()) {
    const visited = circle.phase !== 'plan' && index <= circle.active
    if (visited !== Boolean(item.rounds.length) || (!visited && (item.note || item.outcome)))
      return null
    for (const [i, round] of item.rounds.entries()) {
      const people = round.map(slot => slot.name)
      if (
        people.length !== names.length ||
        !unique(people) ||
        people.some(person => !names.includes(person))
      )
        return null
      const waiting = round.findIndex(slot => slot.result === 'waiting')
      if (
        waiting >= 0 &&
        (round.slice(waiting).some(slot => slot.result !== 'waiting') || i < item.rounds.length - 1)
      )
        return null
    }
  }
  return circle
}
export function addMember(circle: Circle, input: string): Circle {
  const value = input.trim().normalize('NFC')
  if (
    circle.phase !== 'plan' ||
    !value ||
    value.length > limits.name ||
    circle.members.length >= limits.members ||
    circle.members.some(person => person.name === value)
  )
    return circle
  return { ...circle, members: [...circle.members, { name: value, role: null }] }
}
export function setRole(circle: Circle, name: string, role: CircleRole | null): Circle {
  if (circle.phase === 'closed' || !circle.members.some(person => person.name === name))
    return circle
  return {
    ...circle,
    members: circle.members.map(person => {
      if (person.name === name) return { ...person, role }
      if (role && person.role === role) return { ...person, role: null }
      return person
    }),
  }
}
export function rotateRoles(circle: Circle): Circle {
  if (
    circle.phase === 'closed' ||
    circle.members.length < 2 ||
    !circle.members.some(person => person.role)
  )
    return circle
  const seats = circle.members
  return {
    ...circle,
    members: seats.map((person, i) => ({
      ...person,
      role: seats[(i + seats.length - 1) % seats.length].role,
    })),
  }
}
export function addStop(circle: Circle, id: string, input: StopInput): Circle {
  const item = { ...input, id, custom: input.custom.trim(), note: '', outcome: '', rounds: [] }
  if (
    circle.phase !== 'plan' ||
    circle.stops.length >= limits.stops ||
    circle.stops.some(s => s.id === id) ||
    !stop.safeParse(item).success
  )
    return circle
  return { ...circle, stops: [...circle.stops, item] }
}
export function moveStop(circle: Circle, id: string, direction: 1 | -1): Circle {
  const index = circle.stops.findIndex(s => s.id === id)
  const dest = index + direction
  if (circle.phase !== 'plan' || index < 0 || dest < 0 || dest >= circle.stops.length) return circle
  const stops = [...circle.stops]
  stops[index] = circle.stops[dest]
  stops[dest] = circle.stops[index]
  return { ...circle, stops }
}
export function tally(circle: Circle, name: string) {
  let spoke = 0,
    passed = 0
  for (const item of circle.stops)
    for (const round of item.rounds)
      for (const slot of round) {
        if (slot.name !== name) continue
        if (slot.result === 'spoke') spoke++
        if (slot.result === 'passed') passed++
      }
  return { spoke, passed }
}
function freshRound(circle: Circle) {
  const offset =
    circle.stops.reduce((total, s) => total + s.rounds.length, 0) % circle.members.length
  const seats = [...circle.members.slice(offset), ...circle.members.slice(0, offset)]
  return seats
    .map(person => ({ name: person.name, spoke: tally(circle, person.name).spoke }))
    .sort((a, b) => a.spoke - b.spoke)
    .map(person => ({ name: person.name, result: 'waiting' as const }))
}
function reviseStop(
  circle: Circle,
  index: number,
  recipe: (item: CircleStop) => CircleStop
): Circle {
  return { ...circle, stops: circle.stops.map((item, i) => (i === index ? recipe(item) : item)) }
}
export function beginStop(circle: Circle, id: string, now: number): Circle {
  if (circle.phase === 'closed' || !circle.members.length) return circle
  const active = circle.phase === 'plan' ? 0 : circle.active + 1
  const item = circle.stops[active]
  if (!item || item.id !== id) return circle
  const started = reviseStop(circle, active, s => ({ ...s, rounds: [freshRound(circle)] }))
  return {
    ...started,
    active,
    phase: 'live',
    leftMs: item.minutes * 60000,
    deadline: now + item.minutes * 60000,
  }
}
export function additionalRound(circle: Circle, stopId: string, expected: number): Circle {
  const item = circle.stops[circle.active]
  if (
    circle.phase !== 'live' ||
    item.id !== stopId ||
    item.rounds.length !== expected ||
    expected >= limits.rounds ||
    item.rounds.at(-1)?.some(slot => slot.result === 'waiting')
  )
    return circle
  return reviseStop(circle, circle.active, s => ({
    ...s,
    rounds: [...s.rounds, freshRound(circle)],
  }))
}
export function recordTurn(
  circle: Circle,
  stopId: string,
  roundNumber: number,
  name: string,
  result: 'spoke' | 'passed' | 'undo'
): Circle {
  const item = circle.stops[circle.active]
  if (circle.phase !== 'live' || item.id !== stopId || item.rounds.length !== roundNumber)
    return circle
  const round = item.rounds[roundNumber - 1]
  const next = round.findIndex(slot => slot.result === 'waiting')
  const index = result === 'undo' ? (next === -1 ? round.length : next) - 1 : next
  if (!round[index] || round[index].name !== name) return circle
  const updated = round.map((slot, i) =>
    i === index ? { ...slot, result: result === 'undo' ? ('waiting' as const) : result } : slot
  )
  return reviseStop(circle, circle.active, s => ({
    ...s,
    rounds: [...s.rounds.slice(0, -1), updated],
  }))
}
export function timeLeft(circle: Circle, now: number) {
  return circle.deadline === null
    ? circle.leftMs
    : Math.max(0, Math.min(circle.leftMs, circle.deadline - now))
}
export function adjustClock(
  circle: Circle,
  stopId: string,
  action: 'pause' | 'resume' | 'extend',
  now: number
): Circle {
  if (circle.phase !== 'live' || circle.stops[circle.active]?.id !== stopId) return circle
  const left = timeLeft(circle, now)
  if (action === 'pause' && circle.deadline !== null)
    return { ...circle, deadline: null, leftMs: left }
  if (action === 'resume' && circle.deadline === null && left > 0)
    return { ...circle, deadline: now + left }
  if (action === 'extend' && left < limits.minutes * 60000) {
    const leftMs = Math.min(left + 60000, limits.minutes * 60000)
    return { ...circle, leftMs, deadline: circle.deadline === null ? null : now + leftMs }
  }
  return circle
}
export function writeRecord(
  circle: Circle,
  stopId: string,
  field: 'note' | 'outcome',
  value: string
): Circle {
  const index = circle.stops.findIndex(item => item.id === stopId)
  if (circle.phase !== 'live' || index < 0 || index > circle.active || value.length > limits.note)
    return circle
  return reviseStop(circle, index, s => ({ ...s, [field]: value.trim() }))
}
export function parkTopic(circle: Circle, stopId: string, id: string, text: string): Circle {
  const item = { id, stopId, text: text.trim(), resolved: false }
  if (
    circle.phase !== 'live' ||
    circle.stops[circle.active]?.id !== stopId ||
    circle.topics.length >= limits.topics ||
    circle.topics.some(t => t.id === id) ||
    !topic.safeParse(item).success
  )
    return circle
  return { ...circle, topics: [...circle.topics, item] }
}
export function closeCircle(circle: Circle, stopId: string): Circle {
  if (circle.phase !== 'live' || circle.stops[circle.active]?.id !== stopId) return circle
  return { ...circle, phase: 'closed', deadline: null, leftMs: 0 }
}
