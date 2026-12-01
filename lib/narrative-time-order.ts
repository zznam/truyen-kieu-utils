import { anchoredText } from './marginalia'
import { excerpt } from './reading-room'
import {
  devices,
  discourse,
  eventTitle,
  orders,
  type Timeline,
  type TimeEvent,
  type Claim,
} from './narrative-time'

// Events at the same instant form an equivalence class. Strict precedence
// applies between those classes. An explicit unknown adds no ordering edge.
export function chronology(w: Timeline) {
  const events = discourse(w)
  const groupOf = new Map(events.map((e, i) => [e.id, i]))
  for (const c of w.claims.filter(c => c.order === 'same')) {
    const a = groupOf.get(c.a)!,
      b = groupOf.get(c.b)!
    if (a !== b) for (const [id, group] of groupOf) if (group === b) groupOf.set(id, a)
  }
  const groups: TimeEvent[][] = []
  const indices = new Map<number, number>()
  const index = new Map<string, number>()
  for (const e of events) {
    const key = groupOf.get(e.id)!
    if (!indices.has(key)) {
      indices.set(key, groups.length)
      groups.push([])
    }
    const group = indices.get(key)!
    groups[group].push(e)
    index.set(e.id, group)
  }
  const before = groups.map(() => groups.map(() => false))
  for (const c of w.claims) {
    const a = index.get(c.a)!,
      b = index.get(c.b)!
    if (c.order === 'before') before[a][b] = true
    if (c.order === 'after') before[b][a] = true
  }
  for (let k = 0; k < groups.length; k++)
    for (let i = 0; i < groups.length; i++)
      if (before[i][k])
        for (let j = 0; j < groups.length; j++) if (before[k][j]) before[i][j] = true
  const conflicting = new Set<number>(groups.map((_, i) => i).filter(i => before[i][i]))
  const conflictEvents = groups.flatMap((g, i) => (conflicting.has(i) ? g : []))
  const conflictClaims = w.claims.filter(c => {
    const a = index.get(c.a)!,
      b = index.get(c.b)!
    return (
      c.order !== 'unknown' &&
      conflicting.has(a) &&
      conflicting.has(b) &&
      (a === b || (before[a][b] && before[b][a]))
    )
  })
  function relation(a: string, b: string): Claim['order'] | 'conflict' {
    if (conflicting.size) return 'conflict'
    const left = index.get(a),
      right = index.get(b)
    if (left === undefined || right === undefined) return 'unknown'
    if (left === right) return 'same'
    if (before[left][right]) return 'before'
    return before[right][left] ? 'after' : 'unknown'
  }
  const levels: TimeEvent[][][] = []
  if (!conflicting.size) {
    const remaining = new Set(groups.map((_, i) => i))
    while (remaining.size) {
      const layer = [...remaining].filter(i => ![...remaining].some(other => before[other][i]))
      levels.push(layer.map(i => groups[i]))
      for (const i of layer) remaining.delete(i)
    }
  }
  const openPairs: { a: TimeEvent; b: TimeEvent }[] = []
  for (const [i, a] of events.entries())
    for (const b of events.slice(i + 1))
      if (relation(a.id, b.id) === 'unknown') openPairs.push({ a, b })
  return { relation, levels, openPairs, conflictEvents, conflictClaims }
}
export function oriented(c: Claim, a: string): Claim['order'] {
  if (c.a === a) return c.order
  return c.order === 'before' ? 'after' : c.order === 'after' ? 'before' : c.order
}
export function publicTimeline(w: Timeline, withNames = false) {
  const events = discourse(w)
  const order = chronology(w)
  const labels = new Map(
    events.map((e, i) => [e.id, 'M' + (i + 1) + (withNames ? ' · ' + eventTitle(e) : '')])
  )
  const lines = [
    'Thời gian tự sự trong Kiều',
    'Nguyễn Du · Truyện Kiều · bản văn trong ứng dụng',
    '',
    'Thứ tự kể trong bản văn',
  ]
  for (const e of events) {
    lines.push(
      labels.get(e.id) +
        ' · ' +
        devices[e.device] +
        ' · dòng ' +
        e.line +
        ', tiếng ' +
        (e.first + 1) +
        '–' +
        (e.last + 1) +
        ' · «' +
        anchoredText(e) +
        '»',
      excerpt(e).find(v => v.id === e.line)!.text
    )
  }
  lines.push('', 'Quan hệ do người đọc đặt')
  for (const c of w.claims)
    lines.push(
      labels.get(c.a) +
        ' — ' +
        orders[c.order].toLocaleLowerCase('vi') +
        ' — ' +
        labels.get(c.b) +
        ' (dòng ' +
        c.line +
        ')'
    )
  lines.push('', 'Các tầng thời gian theo giả thuyết')
  if (order.conflictEvents.length)
    lines.push(
      'Có mâu thuẫn giữa các mốc: ' +
        order.conflictEvents.map(e => labels.get(e.id)).join(', ') +
        '. Chưa thể xếp tầng.'
    )
  else {
    lines.push(
      'Mỗi tầng chứa các mốc sớm nhất còn lại; dấu = chỉ những sự kiện cùng mốc. Các nhóm cùng tầng chưa có thứ tự với nhau; các nhóm khác tầng cũng có thể chưa đủ căn cứ để so trước, sau.'
    )
    order.levels.forEach((level, i) =>
      lines.push(
        i + 1 + '. ' + level.map(group => group.map(e => labels.get(e.id)).join(' = ')).join(' | ')
      )
    )
  }
  return lines.join('\n')
}
