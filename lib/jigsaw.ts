import { z } from 'zod'
import { excerpt, type ReadingRange } from './reading-room'

export const FILE_LIMIT = 192_000
const planIdSchema = z.string().regex(/^[0-9a-f]{32}$/)
const integer = (lo: number, hi: number) => z.number().int().min(lo).max(hi)
const rangeSchema = z
  .object({ start: z.number().int(), end: z.number().int() })
  .refine(r => excerpt(r).length > 0)
const focusSchema = z.object({ range: rangeSchema, task: z.string().max(360) })
const slipSchema = z.object({
  line: z.number().int(),
  idea: z.string().trim().min(1).max(500),
  question: z.string().trim().min(1).max(300),
})
export type Slip = z.infer<typeof slipSchema>
const stationSchema = focusSchema
  .extend({ guide: z.string().max(600), slip: slipSchema.nullable() })
  .refine(s => !s.slip || excerpt(s.range).some(line => line.id === s.slip!.line))
const seatSchema = z.object({ home: integer(1, 12), station: integer(1, 6), absent: z.boolean() })
const options = z.object({
  expert: integer(1, 60),
  share: integer(1, 30),
  synthesis: integer(1, 60),
})
const projectSchema = z
  .object({
    version: z.literal(1),
    planId: planIdSchema,
    range: rangeSchema,
    homes: integer(1, 12),
    stations: z.array(stationSchema).min(1).max(6),
    seats: z.array(seatSchema).min(1).max(48),
    synthesis: z.string().max(360),
    minutes: options,
  })
  .refine(p => {
    if (!Number.isInteger(p.homes) || p.homes < 1 || p.homes > 12 || p.homes > p.seats.length)
      return false
    const expected = excerpt(p.range)
    const actual = p.stations.flatMap(s => excerpt(s.range))
    const homeSizes = Array<number>(p.homes).fill(0)
    for (const seat of p.seats) {
      if (seat.home > p.homes || seat.station > p.stations.length) return false
      // An absent pupil still holds a seat in the assigned home group.
      homeSizes[seat.home - 1]++
    }
    return (
      expected.length === actual.length &&
      expected.every((l, i) => l.id === actual[i].id) &&
      Math.max(...homeSizes) - Math.min(...homeSizes) <= 1
    )
  })
export type Jigsaw = z.infer<typeof projectSchema>
export type Station = Jigsaw['stations'][number]
export type Seat = Jigsaw['seats'][number]
export const parseJigsaw = (raw: unknown) => projectSchema.safeParse(raw).data ?? null
export function buildJigsaw(
  planId: string,
  range: ReadingRange,
  parts: number,
  pupils: number,
  homes: number
): Jigsaw | null {
  const lines = excerpt(range)
  if (
    !planIdSchema.safeParse(planId).success ||
    !Number.isInteger(parts) ||
    parts < 1 ||
    parts > Math.min(6, lines.length) ||
    !Number.isInteger(pupils) ||
    pupils < 1 ||
    pupils > 48 ||
    !Number.isInteger(homes) ||
    homes < 1 ||
    homes > Math.min(12, pupils)
  )
    return null
  const stations: Station[] = Array.from({ length: parts }, (_, i) => {
    const first = Math.ceil((i * lines.length) / parts)
    const last = Math.ceil(((i + 1) * lines.length) / parts) - 1
    return {
      range: { start: lines[first].id, end: lines[last].id },
      task: 'Chọn một chi tiết trong mảnh thơ và giải thích tác dụng của nó cho nhóm nhà.',
      guide: '',
      slip: null,
    }
  })
  // Contiguous seat blocks balance home sizes; the global station cycle balances the expert groups.
  const seats: Seat[] = []
  for (let home = 1; home <= homes; home++) {
    const end = Math.ceil((home * pupils) / homes)
    while (seats.length < end)
      seats.push({ home, station: (seats.length % parts) + 1, absent: false })
  }
  return {
    version: 1,
    planId,
    range: { ...range },
    homes,
    stations,
    seats,
    synthesis: 'Ghép các dẫn chứng thành một cách hiểu chung về đoạn thơ.',
    minutes: { expert: 8, share: 3, synthesis: 5 },
  }
}
export function moveBoundary(project: Jigsaw, index: number, step: -1 | 1): Jigsaw | null {
  const left = project.stations[index]
  const right = project.stations[index + 1]
  if (!left || !right) return null
  const lines = excerpt({ start: left.range.start, end: right.range.end })
  const cut = excerpt(left.range).length + step
  if (cut < 1 || cut >= lines.length) return null
  const stations = project.stations.slice()
  function resize(s: Station, range: ReadingRange): Station {
    const keep = s.slip && excerpt(range).some(line => line.id === s.slip!.line)
    return { ...s, range, slip: keep ? s.slip : null }
  }
  stations[index] = resize(left, { start: left.range.start, end: lines[cut - 1].id })
  stations[index + 1] = resize(right, { start: lines[cut].id, end: right.range.end })
  return { ...project, stations }
}
export function changeSeat(
  project: Jigsaw,
  number: number,
  patch: { station?: number; absent?: boolean }
): Jigsaw {
  const seat = project.seats[number - 1]
  if (
    !seat ||
    (patch.station !== undefined &&
      (!Number.isInteger(patch.station) ||
        patch.station < 1 ||
        patch.station > project.stations.length))
  )
    return project
  return {
    ...project,
    seats: project.seats.map((s, i) => (i === number - 1 ? { ...s, ...patch } : s)),
  }
}
export function swapHomes(project: Jigsaw, one: number, two: number): Jigsaw {
  const a = project.seats[one - 1],
    b = project.seats[two - 1]
  if (!a || !b || a.home === b.home) return project
  return {
    ...project,
    seats: project.seats.map((s, i) =>
      i === one - 1 ? { ...s, home: b.home } : i === two - 1 ? { ...s, home: a.home } : s
    ),
  }
}
export function coverage(project: Jigsaw) {
  const byHome = Array.from({ length: project.homes }, () =>
    project.stations.map(() => [] as number[])
  )
  const experts = project.stations.map(() => [] as number[])
  for (const [index, seat] of project.seats.entries()) {
    if (seat.absent) continue
    byHome[seat.home - 1][seat.station - 1].push(index + 1)
    experts[seat.station - 1].push(index + 1)
  }
  return { byHome, experts }
}
export function fillCoverage(project: Jigsaw) {
  const { byHome } = coverage(project)
  const seats = project.seats.slice()
  const moves: { number: number; from: number; to: number }[] = []
  for (const group of byHome) {
    for (const [target, holders] of group.entries()) {
      if (holders.length) continue
      const donor = group.findIndex(others => others.length > 1)
      if (donor < 0) break
      const number = group[donor].pop()!
      holders.push(number)
      seats[number - 1] = { ...seats[number - 1], station: target + 1 }
      moves.push({ number, from: donor + 1, to: target + 1 })
    }
  }
  return { project: moves.length ? { ...project, seats } : project, moves }
}
export function phases(project: Jigsaw) {
  const result = [
    { start: 0, end: project.minutes.expert, label: 'Họp nhóm chuyên gia', station: 0 },
  ]
  for (let i = 1; i <= project.stations.length; i++) {
    const start = result[result.length - 1].end
    result.push({
      start,
      end: start + project.minutes.share,
      label: 'Dạy lại mảnh ' + i,
      station: i,
    })
  }
  const start = result[result.length - 1].end
  result.push({
    start,
    end: start + project.minutes.synthesis,
    label: 'Tổng hợp ở nhóm nhà',
    station: 0,
  })
  return result
}

const publicPacket = z.object({
  format: z.literal('kieu-jigsaw-station-v1'),
  planId: planIdSchema,
  edition: z.literal('truyen-kieu-utils-v1'),
  station: integer(1, 6),
  focus: focusSchema,
  synthesis: z.string().max(360),
})
export type Packet = z.infer<typeof publicPacket>
export function packetFor(p: Jigsaw, i: number): Packet {
  const station = p.stations[i]
  return {
    format: 'kieu-jigsaw-station-v1',
    planId: p.planId,
    edition: 'truyen-kieu-utils-v1',
    station: i + 1,
    focus: { range: { ...station.range }, task: station.task },
    synthesis: p.synthesis,
  }
}
export const readPacket = (raw: unknown) => publicPacket.safeParse(raw).data ?? null
const returnSchema = z
  .object({ format: z.literal('kieu-jigsaw-return-v1'), packet: publicPacket, slip: slipSchema })
  .refine(r => excerpt(r.packet.focus.range).some(l => l.id === r.slip.line))
export function readReturn(raw: unknown, project: Jigsaw) {
  const result = returnSchema.safeParse(raw)
  if (!result.success) return null
  const { packet, slip } = result.data
  const live = project.stations[packet.station - 1]
  if (
    packet.planId !== project.planId ||
    !live ||
    live.range.start !== packet.focus.range.start ||
    live.range.end !== packet.focus.range.end ||
    live.task !== packet.focus.task ||
    project.synthesis !== packet.synthesis
  )
    return null
  return { index: packet.station - 1, slip }
}
export function returnFile(packet: Packet, slip: Slip) {
  const data = returnSchema.safeParse({ format: 'kieu-jigsaw-return-v1', packet, slip })
  return data.success ? JSON.stringify(data.data, null, 2) : null
}
export function routeText(project: Jigsaw, number: number) {
  const seat = project.seats[number - 1]
  const station = project.stations[seat.station - 1]
  return [
    `Thẻ hành trình · Ghế ${number}`,
    `Nhóm chuyên gia ${seat.station} → Nhóm nhà ${seat.home}`,
    `Lượt dạy lại ${seat.station} · phút ${phases(project)[seat.station].start}–${phases(project)[seat.station].end}`,
    `Mảnh thơ · dòng ${station.range.start}–${station.range.end}`,
    ...excerpt(station.range).map(l => `${l.id}. ${l.text}`),
    station.task,
    'Câu hỏi tổng hợp · ' + project.synthesis,
    'Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng.',
  ].join('\n')
}
export function homeSheet(project: Jigsaw, home: number) {
  const group = coverage(project).byHome[home - 1]
  return [
    `Phiếu ghép mảnh · Nhóm nhà ${home}`,
    ...project.stations.flatMap((s, i) => [
      `Lượt ${i + 1} · dòng ${s.range.start}–${s.range.end} · ${group[i].length ? 'ghế ' + group[i].join(', ') : 'cần nhận mảnh từ nhóm khác'}`,
      s.slip
        ? `Dòng ${s.slip.line} · ${s.slip.idea}\nCâu hỏi dành cho bạn học: ${s.slip.question}`
        : s.task,
    ]),
    'Cùng tổng hợp: ' + project.synthesis,
    'Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng.',
  ].join('\n\n')
}
