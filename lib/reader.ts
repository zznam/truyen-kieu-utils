import { PAGE_SIZE, searchMode, verses, type SearchMode, type Verse } from './kieu'
import type { ReadingRange } from './reading-room'

export type ReaderLocation = {
  query: string
  mode: SearchMode
  range: ReadingRange | null
  page: number
  highlight: number | null
}

const positions = new Map(verses.map((verse, index) => [verse.id, index]))

export function readerRange(from: string, to: string): ReadingRange | null {
  if (!/^\d+$/.test(from) || !/^\d+$/.test(to)) return null
  const start = Number(from)
  const end = Number(to)
  const first = positions.get(start)
  const last = positions.get(end)
  if (first === undefined || last === undefined || first > last) return null
  return { start, end }
}

/** Unlike a reading-room excerpt, a reader range can span several pages. */
export function readerSource(range: ReadingRange | null): Verse[] {
  if (!range) return verses
  const first = positions.get(range.start)
  const last = positions.get(range.end)
  if (first === undefined || last === undefined || first > last) return []
  return verses.slice(first, last + 1)
}

export function readerAtLine(id: number, mode: SearchMode = 'loose'): ReaderLocation {
  const index = positions.get(id) ?? 0
  return {
    query: '',
    mode,
    range: null,
    page: Math.floor(index / PAGE_SIZE),
    highlight: verses[index].id,
  }
}

export function readReaderLocation(params: URLSearchParams, progress: number): ReaderLocation {
  const query = params.get('q') ?? ''
  const mode = searchMode(params.get('match'))
  const range =
    params.getAll('from').length === 1 && params.getAll('to').length === 1
      ? readerRange(params.get('from')!, params.get('to')!)
      : null
  if (range || query.trim()) {
    const requested = Number(params.get('page'))
    const page = Number.isSafeInteger(requested) && requested > 0 ? requested - 1 : 0
    return { range, query, mode, page, highlight: null }
  }

  const requested = Number(params.get('line'))
  const location = readerAtLine(positions.has(requested) ? requested : progress, mode)
  if (!params.has('line') && progress === verses[0].id) location.highlight = null
  return location
}

/** Share only the active reader settings. Drafts from the quotation finder stay private. */
export function readerHref({ range, query, mode, page, highlight }: ReaderLocation) {
  const params = new URLSearchParams()
  if (range) {
    params.set('from', String(range.start))
    params.set('to', String(range.end))
  }
  if (query.trim()) params.set('q', query)
  if (mode !== 'loose') params.set('match', mode)
  if (range || query.trim()) {
    if (page > 0) params.set('page', String(page + 1))
  } else {
    params.set('line', String(highlight ?? verses[page * PAGE_SIZE].id))
  }
  return '/full?' + params
}

export function readerRangeText(range: ReadingRange) {
  const label = range.start === range.end ? String(range.start) : range.start + '–' + range.end
  return [
    ...readerSource(range).map(verse => verse.text),
    '— Nguyễn Du, Truyện Kiều (dòng ' + label + ', bản văn trong ứng dụng)',
  ].join('\n')
}
