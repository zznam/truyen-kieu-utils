import { normalize, type Verse } from './kieu'

export type Profile = 'diplomatic' | 'spelling' | 'loose'
export type Anchor = { line: number; row: number }
export type Witness = {
  id: string
  siglum: string
  citation: string
  lines: string[]
  anchors: Anchor[]
}
export type Reading = { text: string | null; row: number | null }
export type Locus = {
  key: string
  label: string
  source: number
  base: string | null
  readings: Record<string, Reading>
}
export const GAP = '∅'

function terms(text: string) {
  return (
    text
      .normalize('NFC')
      .toLocaleLowerCase('vi')
      .match(/[\p{L}\p{N}]+/gu) ?? []
  )
}
export function compareText(text: string | null, profile: Profile): string | null {
  if (text === null) return null
  if (profile === 'diplomatic') return text.normalize('NFC')
  const compact = terms(text).join(' ')
  return profile === 'loose' ? normalize(compact) : compact
}

type Unit = { base: number | null; row: number | null }
function similarity(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0
  const remaining = new Map<string, number>()
  for (const word of b) remaining.set(word, (remaining.get(word) ?? 0) + 1)
  let common = 0
  for (const word of a) {
    const count = remaining.get(word) ?? 0
    if (count) {
      common++
      remaining.set(word, count - 1)
    }
  }
  return (2 * common) / (a.length + b.length)
}

// Needleman–Wunsch alignment uses lexical overlap to place full-line gaps.
// Manual anchors divide the matrix into independent ordered intervals.
function interval(
  bases: string[][],
  rows: string[][],
  left: number,
  top: number,
  end: number,
  bottom: number
): Unit[] {
  const n = end - left,
    m = bottom - top
  const costs = Array.from({ length: n + 1 }, () => new Float64Array(m + 1))
  const moves = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1))
  for (let i = 1; i <= n; i++) {
    costs[i][0] = i
    moves[i][0] = 1
  }
  for (let j = 1; j <= m; j++) {
    costs[0][j] = j
    moves[0][j] = 2
  }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const match =
        costs[i - 1][j - 1] + 1.8 * (1 - similarity(bases[left + i - 1], rows[top + j - 1]))
      const omit = costs[i - 1][j] + 1
      const insert = costs[i][j - 1] + 1
      if (match <= omit && match <= insert) {
        costs[i][j] = match
        moves[i][j] = 0
      } else if (omit <= insert) {
        costs[i][j] = omit
        moves[i][j] = 1
      } else {
        costs[i][j] = insert
        moves[i][j] = 2
      }
    }
  }
  let i = n,
    j = m
  const reversed: Unit[] = []
  while (i || j) {
    const move = moves[i][j]
    if (move === 1) reversed.push({ base: left + --i, row: null })
    else if (move === 2) reversed.push({ base: null, row: top + --j })
    else reversed.push({ base: left + --i, row: top + --j })
  }
  return reversed.reverse()
}

export function validAnchors(base: Verse[], rows: number, anchors: Anchor[]) {
  let lastBase = -1,
    lastRow = 0
  for (const anchor of anchors) {
    const index = base.findIndex(v => v.id === anchor.line)
    if (
      index <= lastBase ||
      !Number.isInteger(anchor.row) ||
      anchor.row <= lastRow ||
      anchor.row > rows
    )
      return false
    lastBase = index
    lastRow = anchor.row
  }
  return true
}
export function addAnchor(base: Verse[], witness: Witness, anchor: Anchor): Anchor[] | null {
  const next = [...witness.anchors, anchor].sort(
    (a, b) => base.findIndex(v => v.id === a.line) - base.findIndex(v => v.id === b.line)
  )
  return validAnchors(base, witness.lines.length, next) ? next : null
}
export function alignLines(base: Verse[], witness: Witness): Unit[] {
  const bases = base.map(v => terms(v.text).map(normalize))
  const rows = witness.lines.map(line => terms(line).map(normalize))
  const result: Unit[] = []
  let left = 0,
    top = 0
  for (const anchor of witness.anchors) {
    const i = base.findIndex(v => v.id === anchor.line),
      j = anchor.row - 1
    result.push(...interval(bases, rows, left, top, i, j), { base: i, row: j })
    left = i + 1
    top = j + 1
  }
  return [...result, ...interval(bases, rows, left, top, base.length, rows.length)]
}

export function buildLoci(base: Verse[], witnesses: Witness[]): Locus[] {
  const baseRows = base.map(v => ({
    key: 'b' + v.id,
    label: 'Dòng ' + v.id,
    source: v.id,
    base: v.text,
    readings: {} as Record<string, Reading>,
  }))
  const gaps = Array.from({ length: base.length + 1 }, () => [] as Locus[])
  for (const witness of witnesses) {
    let slot = 0,
      ordinal = 0
    for (const point of alignLines(base, witness)) {
      let locus: Locus
      if (point.base !== null) {
        locus = baseRows[point.base]
        slot = point.base + 1
        ordinal = 0
      } else {
        const neighbor = base[slot === 0 ? 0 : slot - 1].id
        locus = gaps[slot][ordinal] ?? {
          key: 'i' + slot + '-' + ordinal,
          label: (slot === 0 ? 'Trước dòng ' : 'Sau dòng ') + neighbor + ' · thêm ' + (ordinal + 1),
          source: neighbor,
          base: null,
          readings: {},
        }
        gaps[slot][ordinal++] = locus
      }
      locus.readings[witness.id] = {
        text: point.row === null ? null : witness.lines[point.row],
        row: point.row === null ? null : point.row + 1,
      }
    }
  }
  const result = baseRows.flatMap((line, i) => [...gaps[i], line]).concat(gaps[base.length])
  for (const locus of result) {
    for (const witness of witnesses) locus.readings[witness.id] ??= { text: null, row: null }
  }
  return result
}
export type VariantKind = 'equal' | 'added' | 'omitted' | 'layout' | 'diacritics' | 'wording'
export const kindNames: Record<VariantKind, string> = {
  equal: 'Trùng',
  added: 'Dòng thêm',
  omitted: 'Dòng khuyết',
  layout: 'Trình bày',
  diacritics: 'Dấu chữ',
  wording: 'Khác lời',
}
export function variantKind(base: string | null, reading: string | null): VariantKind {
  if (compareText(base, 'diplomatic') === compareText(reading, 'diplomatic')) return 'equal'
  if (base === null) return 'added'
  if (reading === null) return 'omitted'
  if (compareText(base, 'spelling') === compareText(reading, 'spelling')) return 'layout'
  if (compareText(base, 'loose') === compareText(reading, 'loose')) return 'diacritics'
  return 'wording'
}
export function groups(locus: Locus, witnesses: Witness[], profile: Profile) {
  const result = new Map<string | null, { text: string | null; sigla: string[] }>()
  for (const witness of witnesses) {
    const text = locus.readings[witness.id].text
    const key = compareText(text, profile)
    const group = result.get(key) ?? { text, sigla: [] }
    group.sigla.push(witness.siglum)
    result.set(key, group)
  }
  return [...result.values()]
}
export function isVariant(locus: Locus, profile: Profile) {
  const base = compareText(locus.base, profile)
  return Object.values(locus.readings).some(r => compareText(r.text, profile) !== base)
}
export function agreement(loci: Locus[], a: string | null, b: string, profile: Profile) {
  let same = 0,
    total = 0
  for (const locus of loci) {
    const x = a === null ? locus.base : locus.readings[a].text
    const y = locus.readings[b].text
    if (x === null && y === null) continue
    total++
    if (compareText(x, profile) === compareText(y, profile)) same++
  }
  return { same, total }
}

export function tokenDiff(base: string | null, reading: string | null) {
  const tokenize = (s: string | null) =>
    s?.normalize('NFC').match(/[\p{L}\p{M}\p{N}]+|\s+|[^\p{L}\p{M}\p{N}\s]/gu) ?? []
  const a = tokenize(base),
    b = tokenize(reading)
  const lcs = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? 1 + lcs[i + 1][j + 1] : Math.max(lcs[i + 1][j], lcs[i][j + 1])
    }
  const parts: { kind: 'same' | 'del' | 'add'; text: string }[] = []
  let i = 0,
    j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      parts.push({ kind: 'same', text: a[i++] })
      j++
    } else if (i < a.length && (j === b.length || lcs[i + 1][j] >= lcs[i][j + 1]))
      parts.push({ kind: 'del', text: a[i++] })
    else parts.push({ kind: 'add', text: b[j++] })
  }
  return parts
}
