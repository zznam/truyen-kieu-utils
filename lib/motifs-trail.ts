import { passageText } from './kieu'
import { anchoredText } from './marginalia'
import { excerpt } from './reading-room'
import {
  LIMITS,
  pairKey,
  relations,
  sourceKey,
  sourceOrder,
  validEvidence,
  type Connection,
  type Evidence,
  type Motif,
  type Sighting,
} from './motifs'

export type Trail = { stops: Evidence[]; links: Pick<Connection, 'from' | 'to' | 'type'>[] }
const codes = { repeat: 'r', contrast: 'c', transform: 't' } as const
const decodeCode: Record<string, Connection['type']> = {
  r: 'repeat',
  c: 'contrast',
  t: 'transform',
}
export function publicTrail(m: Motif, items: Sighting[]): Trail {
  const stops = [...items]
    .sort(sourceOrder)
    .map(({ start, end, line, first, last }) => ({ start, end, line, first, last }))
  const keys = new Set(stops.map(sourceKey))
  return {
    stops,
    links: m.links
      .filter(l => keys.has(l.from) && keys.has(l.to))
      .map(({ from, to, type }) => ({ from, to, type })),
  }
}
export function trailPath(trail: Trail) {
  const at = new Map(trail.stops.map((s, i) => [sourceKey(s), i]))
  const stops = trail.stops.map(s => [s.start, s.end, s.line, s.first, s.last].join('.')).join('~')
  const arcs = trail.links
    .map(l => [at.get(l.from), at.get(l.to), codes[l.type]].join('.'))
    .join('~')
  return '/motifs?trail=' + stops + (arcs ? '&arcs=' + arcs : '')
}
export function decodeTrail(raw: string, arcs: string): Trail | null {
  if (!raw || raw.length > 1800 || arcs.length > 1100) return null
  const tokens = raw.split('~')
  if (tokens.length > LIMITS.sightings) return null
  const stops: Evidence[] = []
  const keys = new Set<string>()
  for (const t of tokens) {
    if (!/^\d{1,5}(?:\.\d{1,5}){4}$/.test(t)) return null
    const [start, end, line, first, last] = t.split('.').map(Number)
    const s = { start, end, line, first, last }
    if (
      !validEvidence(s) ||
      keys.has(sourceKey(s)) ||
      (stops.length && sourceOrder(stops.at(-1)!, s) >= 0)
    )
      return null
    keys.add(sourceKey(s))
    stops.push(s)
  }
  const links: Trail['links'] = []
  const pairs = new Set<string>()
  const segments = arcs ? arcs.split('~') : []
  if (segments.length > LIMITS.links) return null
  for (const segment of segments) {
    const match = /^(\d{1,2})\.(\d{1,2})\.([rct])$/.exec(segment)
    if (!match) return null
    const a = Number(match[1]),
      b = Number(match[2])
    if (!stops[a] || !stops[b] || a >= b) return null
    const link = { from: sourceKey(stops[a]), to: sourceKey(stops[b]), type: decodeCode[match[3]] }
    if (pairs.has(pairKey(link))) return null
    pairs.add(pairKey(link))
    links.push(link)
  }
  return { stops, links }
}
export function trailText(trail: Trail) {
  const rows = ['Đường mô-típ trong Truyện Kiều', 'Nguyễn Du · số dòng theo bản văn trong ứng dụng']
  const at = new Map(trail.stops.map((s, i) => [sourceKey(s), i + 1]))
  trail.stops.forEach((s, i) => {
    rows.push(
      '',
      i +
        1 +
        '. «' +
        anchoredText(s) +
        '» · dòng ' +
        s.line +
        ', tiếng ' +
        (s.first + 1) +
        '–' +
        (s.last + 1),
      passageText(excerpt(s))
    )
    for (const l of trail.links.filter(l => l.from === sourceKey(s)))
      rows.push(relations[l.type] + ' → dấu ' + at.get(l.to))
  })
  return rows.join('\n')
}
