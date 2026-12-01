import { verses, type Verse } from './kieu'
import { sourceWords } from './marginalia'
import type { ReadingRange } from './reading-room'

export function indexPatternLines(source: Verse[]) {
  return source.map((verse, index) => {
    const tokens = sourceWords(verse.text)
    return {
      ...verse,
      index,
      tokens,
      keys: tokens.map(token => token.text.normalize('NFC').toLocaleLowerCase('vi')),
    }
  })
}
export const patternLines = indexPatternLines(verses)
export type PatternLine = (typeof patternLines)[number]
export type Hit = { line: PatternLine; first: number; size: number }
export type Counts = { hits: Hit[]; covered: number }
export type Row = { phrase: string; a: Counts; b: Counts }
export type Settings = { a: ReadingRange; b: ReadingRange | null; size: number; hole: number }
export const wholePoem = { start: verses[0].id, end: verses[verses.length - 1].id }

function orderedRange(range: ReadingRange, lines: PatternLine[]) {
  const start = lines.findIndex(line => line.id === range.start)
  const end = lines.findIndex(line => line.id === range.end)
  return start >= 0 && end >= start
}

export function patternRange(from: string | null, to: string | null): ReadingRange | null {
  if ((from && !/^\d+$/.test(from)) || (to && !/^\d+$/.test(to))) return null
  const range = {
    start: from ? Number(from) : wholePoem.start,
    end: to ? Number(to) : wholePoem.end,
  }
  return orderedRange(range, patternLines) ? range : null
}

export function validateSettings(settings: Settings, lines = patternLines) {
  if (!Number.isInteger(settings.size) || settings.size < 2 || settings.size > 5)
    return 'Chọn cụm từ 2 đến 5 tiếng.'
  if (
    settings.hole !== 0 &&
    (!Number.isInteger(settings.hole) || settings.hole < 2 || settings.hole >= settings.size)
  )
    return 'Ô thay tiếng phải nằm giữa cụm.'
  for (const range of [settings.a, settings.b]) {
    if (!range) continue
    if (!orderedRange(range, lines))
      return 'Chọn dòng đầu và dòng cuối có trong bản văn theo đúng thứ tự.'
  }
  return ''
}
function counts(): Counts {
  return { hits: [], covered: 0 }
}

export function catalogue(settings: Settings, lines = patternLines) {
  const groups = new Map<string, Row>()
  const windows = { a: 0, b: 0 }
  const error = validateSettings(settings, lines)
  if (!error) {
    for (const side of ['a', 'b'] as const) {
      const range = settings[side]
      if (!range) continue
      const from = lines.findIndex(line => line.id === range.start)
      const to = lines.findIndex(line => line.id === range.end)
      for (const line of lines.slice(from, to + 1)) {
        for (let first = 0; first + settings.size <= line.keys.length; first++) {
          const words = line.keys.slice(first, first + settings.size)
          if (settings.hole) words[settings.hole - 1] = '□'
          const phrase = words.join(' ')
          let row = groups.get(phrase)
          if (!row) {
            row = { phrase, a: counts(), b: counts() }
            groups.set(phrase, row)
          }
          const tally = row[side]
          if (tally.hits.at(-1)?.line.id !== line.id) tally.covered++
          tally.hits.push({ line, first, size: settings.size })
          windows[side]++
        }
      }
    }
  }
  return { rows: [...groups.values()], windows, settings, error }
}

export type Catalogue = ReturnType<typeof catalogue>
export type Filters = {
  count: number
  lines: number
  contains: string
  scope: 'any' | 'shared' | 'a' | 'b'
  rank: 'count' | 'coverage' | 'span' | 'gain' | 'loss'
}
export const defaultFilters: Filters = {
  count: 2,
  lines: 1,
  contains: '',
  scope: 'any',
  rank: 'count',
}
export function span(tally: Counts) {
  return tally.hits.length
    ? tally.hits[tally.hits.length - 1].line.index - tally.hits[0].line.index
    : 0
}
export function perThousand(count: number, windows: number) {
  return windows > 0 ? (count * 1000) / windows : null
}
export function relativeGap(row: Row, windowCounts: Catalogue['windows']) {
  const a = perThousand(row.a.hits.length, windowCounts.a)
  const b = perThousand(row.b.hits.length, windowCounts.b)
  return a === null || b === null ? null : a - b
}

export function rankPatterns(report: Catalogue, filters: Filters) {
  const term = filters.contains.trim().normalize('NFC').toLocaleLowerCase('vi')
  const scores = report.rows.flatMap(row => {
    const a = row.a.hits.length
    const b = row.b.hits.length
    if (filters.scope === 'shared' && (!a || !b)) return []
    if (filters.scope === 'a' && (!a || b)) return []
    if (filters.scope === 'b' && (!b || a)) return []
    if (term && !row.phrase.split(' ').includes(term)) return []
    // At least one range must satisfy both thresholds independently; overlapping ranges never inflate the support.
    if (![row.a, row.b].some(t => t.hits.length >= filters.count && t.covered >= filters.lines))
      return []
    let score = Math.max(a, b)
    switch (filters.rank) {
      case 'coverage':
        score = Math.max(row.a.covered, row.b.covered)
        break
      case 'span':
        score = Math.max(span(row.a), span(row.b))
        break
      case 'gain':
        score = relativeGap(row, report.windows) ?? 0
        break
      case 'loss':
        score = -(relativeGap(row, report.windows) ?? 0)
        break
    }
    return [{ row, score }]
  })
  return scores
    .sort((a, b) => b.score - a.score || a.row.phrase.localeCompare(b.row.phrase, 'vi'))
    .map(item => item.row)
}

export function fillerWords(tally: Counts, hole: number) {
  const frequencies = new Map<string, number>()
  if (hole)
    for (const { line, first } of tally.hits) {
      const word = line.keys[first + hole - 1]
      if (word) frequencies.set(word, (frequencies.get(word) ?? 0) + 1)
    }
  return [...frequencies].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'))
}

export function positionProfile(tally: Counts) {
  const positions = { opening: 0, inside: 0, ending: 0, whole: 0 }
  for (const { line, first, size } of tally.hits) {
    const last = first + size === line.keys.length
    if (first === 0 && last) positions.whole++
    else if (first === 0) positions.opening++
    else if (last) positions.ending++
    else positions.inside++
  }
  return positions
}
export function recurrence(tally: Counts) {
  const distances = tally.hits.slice(1).map((hit, i) => ({
    from: tally.hits[i],
    to: hit,
    distance: hit.line.index - tally.hits[i].line.index,
  }))
  if (!distances.length) return null
  let nearest = distances[0]
  let widest = distances[0]
  for (const step of distances) {
    if (step.distance < nearest.distance) nearest = step
    if (step.distance > widest.distance) widest = step
  }
  return { nearest, widest }
}
export function quotation(hit: Hit, radius: number) {
  const { line, first, size } = hit
  const last = first + size - 1
  const left = first - radius <= 0 ? 0 : line.tokens[first - radius].offset
  const right =
    last + radius >= line.tokens.length - 1 ? line.text.length : line.tokens[last + radius].end
  const start = line.tokens[first].offset
  const end = line.tokens[last].end
  return {
    left: line.text.slice(left, start),
    match: line.text.slice(start, end),
    right: line.text.slice(end, right),
  }
}

export type Direction = 'both' | 'left' | 'right'
function visitNeighbours(
  hit: Hit,
  width: number,
  direction: Direction,
  visit: (word: string, offset: number) => void
) {
  for (let distance = 1; distance <= width; distance++) {
    const left = hit.line.keys[hit.first - distance]
    const right = hit.line.keys[hit.first + hit.size - 1 + distance]
    if (direction !== 'right' && left) visit(left, -distance)
    if (direction !== 'left' && right) visit(right, distance)
  }
}
export function neighbours(tally: Counts, width: number, direction: Direction) {
  const groups = new Map<
    string,
    { word: string; count: number; support: number; distanceSum: number }
  >()
  let slots = 0
  for (const hit of tally.hits) {
    const seen = new Set<string>()
    visitNeighbours(hit, width, direction, (word, offset) => {
      const group = groups.get(word) ?? { word, count: 0, support: 0, distanceSum: 0 }
      group.count++
      group.distanceSum += Math.abs(offset)
      if (!seen.has(word)) group.support++
      seen.add(word)
      groups.set(word, group)
      slots++
    })
  }
  return {
    slots,
    words: [...groups.values()].sort(
      (a, b) => b.support - a.support || b.count - a.count || a.word.localeCompare(b.word, 'vi')
    ),
  }
}

export function neighbourEvidence(
  tally: Counts,
  word: string,
  width: number,
  direction: Direction
) {
  return tally.hits.flatMap(hit => {
    const offsets: number[] = []
    visitNeighbours(hit, width, direction, (key, offset) => {
      if (key === word) offsets.push(offset)
    })
    return offsets.length ? [{ hit, offsets }] : []
  })
}
export function patternCsv(rows: Row[], report: Catalogue) {
  const { settings, windows } = report
  const data = [
    [
      'Tác phẩm',
      'Bản văn',
      'Đoạn A',
      'Đoạn B',
      'Độ dài',
      'Ô thay tiếng',
      'Mẫu',
      'Lượt A',
      'Dòng A',
      'Cửa sổ A',
      'Lượt B',
      'Dòng B',
      'Cửa sổ B',
      'Chênh A−B trên 1.000 cửa sổ',
    ],
    ...rows.map(row => [
      'Nguyễn Du, Truyện Kiều',
      'Bản văn trong ứng dụng',
      `${settings.a.start}–${settings.a.end}`,
      settings.b ? `${settings.b.start}–${settings.b.end}` : '',
      settings.size,
      settings.hole || '',
      row.phrase,
      row.a.hits.length,
      row.a.covered,
      windows.a,
      settings.b ? row.b.hits.length : '',
      settings.b ? row.b.covered : '',
      settings.b ? windows.b : '',
      relativeGap(row, windows)?.toFixed(3) ?? '',
    ]),
  ]
  return (
    '\uFEFF' +
    data
      .map(row => row.map(cell => '"' + String(cell).replaceAll('"', '""') + '"').join(','))
      .join('\r\n')
  )
}
