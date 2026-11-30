import { normalize, verses, words, type Verse } from './kieu'

export type ResearchQuery = {
  a: string
  b: string
  exclude: string
  accents: 'exact' | 'loose'
  match: 'phrase' | 'prefix'
  position: 'any' | 'start' | 'end'
  length: 'all' | '6' | '8' | 'other'
  relation: 'either' | 'both' | 'a-only' | 'b-only'
  from: string
  to: string
}

export const defaultQuery: ResearchQuery = {
  a: 'trăng',
  b: '',
  exclude: '',
  accents: 'exact',
  match: 'phrase',
  position: 'any',
  length: 'all',
  relation: 'either',
  from: '',
  to: '',
}

const options = {
  accents: ['exact', 'loose'],
  match: ['phrase', 'prefix'],
  position: ['any', 'start', 'end'],
  length: ['all', '6', '8', 'other'],
  relation: ['either', 'both', 'a-only', 'b-only'],
} as const

export function readQuery(params: URLSearchParams): ResearchQuery {
  const query = { ...defaultQuery }
  for (const key of ['a', 'b', 'exclude', 'from', 'to'] as const) {
    if (params.has(key)) query[key] = (params.get(key) ?? '').slice(0, 100)
  }
  function readOption<K extends keyof typeof options>(key: K) {
    const value = params.get(key)
    const allowed: readonly string[] = options[key]
    if (value && allowed.includes(value)) query[key] = value as ResearchQuery[K]
  }
  for (const key of Object.keys(options) as (keyof typeof options)[]) readOption(key)
  return query
}

export function researchPath(query: ResearchQuery) {
  const params = new URLSearchParams()
  for (const key of Object.keys(defaultQuery) as (keyof ResearchQuery)[]) {
    if (query[key] !== defaultQuery[key]) params.set(key, query[key])
  }
  return params.size ? '/research?' + params.toString() : '/research'
}

type ResearchLine = {
  verse: Verse
  index: number
  exact: string[]
  loose: string[]
  offsets: number[]
}
type Occurrence = { start: number; end: number }
export type ResearchHit = { line: ResearchLine; a: Occurrence[]; b: Occurrence[] }
export type ResearchSort = 'source' | 'reverse' | 'repeats'
export type DistributionBin = {
  from: number
  to: number
  eligible: number
  a: number
  b: number
  both: number
}

function indexLine(verse: Verse, index: number): ResearchLine {
  const text = verse.text.normalize('NFC')
  const tokens = words(text)
  let cursor = 0
  const offsets = tokens.map(token => {
    const offset = text.indexOf(token, cursor)
    cursor = offset + token.length
    return offset
  })
  const exact = tokens.map(token => token.toLocaleLowerCase('vi'))
  return { verse: { ...verse, text }, index, exact, loose: exact.map(normalize), offsets }
}
const corpus = verses.map(indexLine)
const byId = new Map(corpus.map(line => [line.verse.id, line]))

function queryWords(text: string, accents: ResearchQuery['accents']) {
  const tokens = words(text.normalize('NFC').toLocaleLowerCase('vi'))
  return accents === 'loose' ? tokens.map(normalize) : tokens
}

export function queryIssue(query: ResearchQuery): string {
  for (const field of ['a', 'b', 'exclude'] as const) {
    const text = query[field].trim()
    if ((!text && field === 'a') || (text && !queryWords(text, query.accents).length))
      return 'Nhập ít nhất một tiếng có chữ cái cho mỗi cụm cần tra.'
    if (text.length > 100) return 'Mỗi cụm được dài tối đa 100 ký tự.'
  }
  for (const value of [query.from, query.to]) {
    if (value && (!/^\d+$/.test(value) || !byId.has(Number(value))))
      return 'Số dòng phải có trong bản văn.'
  }
  if (
    query.from &&
    query.to &&
    byId.get(Number(query.from))!.index > byId.get(Number(query.to))!.index
  )
    return 'Dòng đầu phải đứng trước hoặc trùng dòng cuối.'
  return ''
}

function findOccurrences(
  tokens: string[],
  term: string[],
  position: ResearchQuery['position'],
  prefix: boolean
): Occurrence[] {
  const matches: Occurrence[] = []
  if (!term.length) return matches
  const last = tokens.length - term.length
  for (let start = 0; start <= last; start++) {
    if (position === 'start' && start !== 0) break
    if (position === 'end' && start !== last) continue
    const found = term.every((word, offset) =>
      prefix && offset === term.length - 1
        ? tokens[start + offset].startsWith(word)
        : tokens[start + offset] === word
    )
    if (found) matches.push({ start, end: start + term.length })
  }
  return matches
}

function related(a: number, b: number, mode: ResearchQuery['relation']) {
  switch (mode) {
    case 'both':
      return a > 0 && b > 0
    case 'a-only':
      return a > 0 && b === 0
    case 'b-only':
      return b > 0 && a === 0
    case 'either':
      return a + b > 0
  }
}

export function searchCorpus(query: ResearchQuery) {
  const hits: ResearchHit[] = []
  const bins: DistributionBin[] = []
  const totals = { eligible: 0, aLines: 0, bLines: 0, both: 0, aHits: 0, bHits: 0 }
  const result = { hits, bins, totals }
  if (queryIssue(query)) return result
  const start = byId.get(Number(query.from))?.index ?? 0
  const end = byId.get(Number(query.to))?.index ?? corpus.length - 1
  const a = queryWords(query.a, query.accents)
  const b = queryWords(query.b, query.accents)
  const exclude = queryWords(query.exclude, query.accents)
  // Divide the selected source span by edition order, independently of which lines match.
  const size = end - start + 1
  const binCount = Math.min(8, size)
  for (let bin = 0; bin < binCount; bin++) {
    const first = start + Math.ceil((bin * size) / binCount)
    const last = start + Math.ceil(((bin + 1) * size) / binCount) - 1
    bins.push({
      from: corpus[first].verse.id,
      to: corpus[last].verse.id,
      eligible: 0,
      a: 0,
      b: 0,
      both: 0,
    })
  }
  for (let index = start; index <= end; index++) {
    const line = corpus[index]
    const n = line.exact.length
    if (query.length === 'other' && (n === 6 || n === 8)) continue
    if ((query.length === '6' || query.length === '8') && n !== Number(query.length)) continue
    const tokens = query.accents === 'exact' ? line.exact : line.loose
    if (exclude.length && findOccurrences(tokens, exclude, 'any', false).length) continue
    const bin = bins[Math.floor(((index - start) * binCount) / size)]
    totals.eligible++
    bin.eligible++
    const first = findOccurrences(tokens, a, query.position, query.match === 'prefix')
    const second = findOccurrences(tokens, b, query.position, query.match === 'prefix')
    totals.aHits += first.length
    totals.bHits += second.length
    if (first.length) {
      totals.aLines++
      bin.a++
    }
    if (second.length) {
      totals.bLines++
      bin.b++
    }
    if (first.length && second.length) {
      totals.both++
      bin.both++
    }
    if (related(first.length, second.length, b.length ? query.relation : 'either'))
      hits.push({ line, a: first, b: second })
  }
  return result
}

export type CorpusResult = ReturnType<typeof searchCorpus>

export function sortedHits(hits: ResearchHit[], sort: ResearchSort) {
  if (sort === 'source') return hits
  if (sort === 'reverse') return [...hits].reverse()
  return [...hits].sort(
    (x, y) => y.a.length + y.b.length - x.a.length - x.b.length || x.line.index - y.line.index
  )
}

export function matchParts(hit: ResearchHit) {
  const { line } = hit
  const parts: { text: string; group: string }[] = []
  let cursor = 0
  for (let i = 0; i < line.exact.length; i++) {
    const offset = line.offsets[i]
    if (offset > cursor) parts.push({ text: line.verse.text.slice(cursor, offset), group: '' })
    const isA = hit.a.some(span => span.start <= i && span.end > i)
    const isB = hit.b.some(span => span.start <= i && span.end > i)
    cursor = offset + line.exact[i].length
    parts.push({
      text: line.verse.text.slice(offset, cursor),
      group: (isA ? 'A' : '') + (isB ? 'B' : ''),
    })
  }
  if (cursor < line.verse.text.length)
    parts.push({ text: line.verse.text.slice(cursor), group: '' })
  return parts
}

export function vocabularyProfile(
  hits: ResearchHit[],
  group: 'a' | 'b',
  kind: 'before' | 'after' | 'forms'
) {
  const counts = new Map<string, number>()
  for (const hit of hits) {
    for (const { start, end } of hit[group]) {
      const tokens = hit.line.exact
      let term: string | undefined
      if (kind === 'before') term = tokens[start - 1]
      else if (kind === 'after') term = tokens[end]
      else term = tokens.slice(start, end).join(' ')
      if (term) counts.set(term, (counts.get(term) ?? 0) + 1)
    }
  }
  return [...counts].sort(([a, n], [b, m]) => m - n || a.localeCompare(b, 'vi')).slice(0, 12)
}

export function researchCsv(hits: ResearchHit[], query: ResearchQuery) {
  const queryPath = researchPath(query)
  const rows = [['Tác phẩm', 'Bản văn', 'Truy vấn', 'Dòng', 'Văn bản', 'Số lượt A', 'Số lượt B']]
  for (const { line, a, b } of hits) {
    rows.push([
      'Nguyễn Du, Truyện Kiều',
      'Bản văn trong ứng dụng',
      queryPath,
      String(line.verse.id),
      line.verse.text,
      String(a.length),
      String(b.length),
    ])
  }
  return (
    '\uFEFF' +
    rows
      .map(row => row.map(value => '"' + value.replaceAll('"', '""') + '"').join(','))
      .join('\r\n')
  )
}

export type ConcordanceOrder = 'source' | 'left' | 'right'
type ConcordanceRow = {
  id: number
  left: string
  match: string
  right: string
  nearestLeft: string
  nearestRight: string
}

export function concordanceRows(hits: ResearchHit[], group: 'a' | 'b', order: ConcordanceOrder) {
  const rows: ConcordanceRow[] = []
  for (const hit of hits) {
    const { line } = hit
    for (const { start, end } of hit[group]) {
      const begin = line.offsets[start]
      const last = end - 1
      const finish = line.offsets[last] + line.exact[last].length
      rows.push({
        id: line.verse.id,
        left: line.verse.text.slice(0, begin),
        match: line.verse.text.slice(begin, finish),
        right: line.verse.text.slice(finish),
        nearestLeft: line.exact[start - 1] ?? '',
        nearestRight: line.exact[end] ?? '',
      })
    }
  }
  if (order === 'source') return rows
  const key = order === 'left' ? 'nearestLeft' : 'nearestRight'
  return rows.sort((a, b) => a[key].localeCompare(b[key], 'vi'))
}
