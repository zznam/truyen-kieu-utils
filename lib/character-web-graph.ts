import {
  readings,
  sourceQuote,
  tieTypes,
  versePosition,
  type CharacterWeb,
  type Tie,
} from './character-web'

export type Filter = { kind: Tie['kind'] | ''; reading: Tie['reading'] | '' }
export const filteredTies = (w: CharacterWeb, f: Filter) =>
  w.ties.filter(t => (!f.kind || t.kind === f.kind) && (!f.reading || t.reading === f.reading))
export function neighbors(ties: Tie[], id: string) {
  return new Set(
    ties.filter(t => t.from === id || t.to === id).map(t => (t.from === id ? t.to : t.from))
  )
}
export function compareFigures(ties: Tie[], a: string, b: string) {
  const left = neighbors(ties, a),
    right = neighbors(ties, b)
  return {
    direct: ties.filter(t => (t.from === a && t.to === b) || (t.from === b && t.to === a)),
    shared: [...left].filter(id => right.has(id)),
    onlyA: [...left].filter(id => id !== b && !right.has(id)),
    onlyB: [...right].filter(id => id !== a && !left.has(id)),
  }
}
export type Step = { from: string; to: string; tie: Tie }
export function shortestPath(ties: Tie[], from: string, to: string, followDirection: boolean) {
  if (from === to) return []
  const seen = new Set([from]),
    via = new Map<string, Step>()
  // A Set preserves insertion order, giving breadth-first traversal and a stable tie-break.
  for (const id of seen) {
    for (const tie of ties) {
      const next = tie.from === id ? tie.to : !followDirection && tie.to === id ? tie.from : null
      if (!next || seen.has(next)) continue
      seen.add(next)
      via.set(next, { from: id, to: next, tie })
      if (next === to) {
        const result: Step[] = []
        let at = to
        while (at !== from) {
          const step = via.get(at)!
          result.push(step)
          at = step.from
        }
        return result.reverse()
      }
    }
  }
  return null
}
export function groups(w: CharacterWeb, ties: Tie[]) {
  const seen = new Set<string>(),
    clusters: string[][] = []
  for (const f of w.figures) {
    if (seen.has(f.id)) continue
    const group = new Set([f.id])
    for (const id of group) {
      seen.add(id)
      for (const other of neighbors(ties, id)) group.add(other)
    }
    clusters.push([...group])
  }
  return clusters
}
export function evidenceSequence(ties: Tie[]) {
  return ties
    .flatMap(tie => tie.citations.map(c => ({ tie, c })))
    .sort((a, b) => versePosition(a.c.line) - versePosition(b.c.line))
}
export function publicWeb(w: CharacterWeb, ties: Tie[], includeNames: boolean, path?: Step[]) {
  const names = new Map(
    w.figures.map((f, i) => [f.id, includeNames ? f.name : 'Nhân vật ' + (i + 1)])
  )
  const lines = [
    'MẠNG NHÂN VẬT KIỀU',
    'Nguyễn Du · Truyện Kiều · số dòng theo bản văn trong ứng dụng',
    'Các quan hệ dưới đây do người đọc xác lập.',
  ]
  if (path)
    lines.push(
      'Hành trình: ' +
        [path[0]?.from, ...path.map(s => s.to)]
          .filter(Boolean)
          .map(id => names.get(id!))
          .join(' → ')
    )
  else lines.push('Quan hệ đã chọn: ' + ties.length)
  for (const tie of path ? path.map(s => s.tie) : ties) {
    lines.push(
      '',
      names.get(tie.from) +
        ' → ' +
        tieTypes[tie.kind] +
        ' → ' +
        names.get(tie.to) +
        ' · ' +
        readings[tie.reading]
    )
    for (const c of tie.citations)
      lines.push(
        'Dòng ' + c.line + ' (đoạn ' + c.start + '–' + c.end + ') · ' + sourceQuote(c.line)
      )
  }
  return lines.join('\n')
}
