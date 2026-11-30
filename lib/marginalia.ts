import { normalize, verses, type Verse } from './kieu'

export const MARGIN_KEY = 'kieu-marginalia-v1'
export const MARK_LIMIT = 500
export const categories = {
  image: 'Hình ảnh',
  voice: 'Giọng kể',
  rhythm: 'Nhịp điệu',
  diction: 'Từ ngữ',
  figure: 'Phép tu từ',
  question: 'Câu hỏi',
} as const
export type Category = keyof typeof categories
export type Layer = 'A' | 'B'
export type Anchor = { line: number; first: number; last: number }
export type Mark = Anchor & { layer: Layer; category: Category; note: string; reviewed: boolean }
export type Notebook = { version: 1; marks: Mark[] }
export type Agreement = 'alone' | 'shared' | 'different' | 'overlap'
export const agreements: Record<Agreement, string> = {
  alone: 'Một lớp',
  shared: 'Trùng cụm và nhãn',
  different: 'Trùng cụm, khác nhãn',
  overlap: 'Giao một phần',
}
const source = new Map(verses.map(line => [line.id, line]))
export function emptyNotebook(): Notebook {
  return { version: 1, marks: [] }
}

/** Word positions are stable even when the same word occurs twice in a source line. */
export function sourceWords(text: string) {
  return Array.from(text.matchAll(/[\p{L}\p{M}]+/gu), match => ({
    text: match[0],
    offset: match.index!,
    end: match.index! + match[0].length,
  }))
}
export function anchoredText(anchor: Anchor) {
  const line = source.get(anchor.line)
  if (
    !line ||
    !Number.isInteger(anchor.first) ||
    !Number.isInteger(anchor.last) ||
    anchor.first < 0 ||
    anchor.last < anchor.first
  )
    return ''
  const tokens = sourceWords(line.text)
  if (!tokens[anchor.last]) return ''
  return line.text.slice(tokens[anchor.first].offset, tokens[anchor.last].end)
}
export function markKey(m: Mark) {
  return [m.layer, m.line, m.first, m.last, m.category].join('/')
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function validMark(value: unknown): value is Mark {
  if (
    !isRecord(value) ||
    typeof value.line !== 'number' ||
    typeof value.first !== 'number' ||
    typeof value.last !== 'number' ||
    typeof value.category !== 'string' ||
    !Object.hasOwn(categories, value.category)
  )
    return false
  return (
    (value.layer === 'A' || value.layer === 'B') &&
    typeof value.note === 'string' &&
    value.note.length <= 1200 &&
    typeof value.reviewed === 'boolean' &&
    !!anchoredText({ line: value.line, first: value.first, last: value.last })
  )
}
export function parseNotebook(value: unknown): Notebook | null {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !Array.isArray(value.marks) ||
    value.marks.length > MARK_LIMIT ||
    !value.marks.every(validMark)
  )
    return null
  const marks = value.marks
  return new Set(marks.map(markKey)).size === marks.length ? { version: 1, marks } : null
}
export function addMark(book: Notebook, mark: Mark): Notebook {
  if (
    !validMark(mark) ||
    book.marks.length >= MARK_LIMIT ||
    book.marks.some(m => markKey(m) === markKey(mark))
  )
    return book
  return { ...book, marks: [...book.marks, mark] }
}
export function reviseMark(book: Notebook, original: Mark, next: Mark | null): Notebook {
  const key = markKey(original)
  if (
    !book.marks.some(
      m => markKey(m) === key && m.note === original.note && m.reviewed === original.reviewed
    )
  )
    return book
  if (
    next &&
    (!validMark(next) ||
      (key !== markKey(next) && book.marks.some(m => markKey(m) === markKey(next))))
  )
    return book
  return {
    ...book,
    marks: book.marks.flatMap(m => (markKey(m) !== key ? [m] : next ? [next] : [])),
  }
}
export function compareMark(mark: Mark, marks: Mark[]): Agreement {
  const opposing = marks.filter(m => m.line === mark.line && m.layer !== mark.layer)
  const exact = opposing.filter(m => m.first === mark.first && m.last === mark.last)
  if (exact.some(m => m.category === mark.category)) return 'shared'
  if (exact.length) return 'different'
  if (opposing.some(m => m.first <= mark.last && mark.first <= m.last)) return 'overlap'
  return 'alone'
}
export function matchingMarks(
  marks: Mark[],
  query: string,
  category: Category | '',
  review: 'all' | 'open' | 'reviewed'
) {
  const q = normalize(query.trim())
  return marks
    .filter(
      m =>
        (!category || m.category === category) &&
        (review === 'all' || m.reviewed === (review === 'reviewed')) &&
        (String(m.line) === q || normalize(anchoredText(m) + ' ' + m.note).includes(q))
    )
    .sort((a, b) => a.line - b.line || a.first - b.first || a.last - b.last)
}
/** Find the exact sequence of Vietnamese words, retaining tones and ignoring punctuation. */
export function parallelOccurrences(anchor: Anchor): Anchor[] {
  const phrase = sourceWords(anchoredText(anchor)).map(w =>
    w.text.toLocaleLowerCase('vi').normalize('NFC')
  )
  if (!phrase.length) return []
  return verses.flatMap(line => {
    const terms = sourceWords(line.text).map(w => w.text.toLocaleLowerCase('vi').normalize('NFC'))
    return terms.flatMap((_, first) =>
      phrase.every((w, i) => w === terms[first + i])
        ? [{ line: line.id, first, last: first + phrase.length - 1 }]
        : []
    )
  })
}
export function markedCoverage(lines: Verse[], marks: Mark[]) {
  let all = 0,
    covered = 0
  for (const line of lines) {
    const row = marks.filter(m => m.line === line.id)
    const tokens = sourceWords(line.text)
    all += tokens.length
    covered += tokens.filter((_, i) => row.some(m => m.first <= i && i <= m.last)).length
  }
  return { covered, all }
}
export function marginHandout(marks: Mark[], withNotes: boolean) {
  return [
    'Nguyễn Du · Truyện Kiều · bản văn trong ứng dụng',
    ...marks.map(
      m =>
        'Dòng ' +
        m.line +
        ' · tiếng ' +
        (m.first + 1) +
        '–' +
        (m.last + 1) +
        ' · lớp ' +
        m.layer +
        ' · ' +
        categories[m.category] +
        '\n' +
        source.get(m.line)!.text +
        '\n«' +
        anchoredText(m) +
        '»' +
        (withNotes && m.note ? '\n' + m.note : '')
    ),
  ].join('\n\n')
}
export function packLayer(marks: Mark[], layer: Layer) {
  return JSON.stringify(
    {
      format: 'kieu-margin-layer',
      version: 1,
      layer,
      marks: marks.filter(m => m.layer === layer).map(m => ({ ...m, quote: anchoredText(m) })),
    },
    null,
    2
  )
}
export function readLayer(text: string): Mark[] | null {
  if (text.length > 5_000_000) return null
  try {
    const value: unknown = JSON.parse(text)
    if (
      !isRecord(value) ||
      value.format !== 'kieu-margin-layer' ||
      (value.layer !== 'A' && value.layer !== 'B')
    )
      return null
    const book = parseNotebook(value)
    if (
      !book ||
      !book.marks.every(m => m.layer === value.layer && 'quote' in m && m.quote === anchoredText(m))
    )
      return null
    return book.marks.map(({ line, first, last, category, layer, note, reviewed }) => ({
      line,
      first,
      last,
      category,
      layer,
      note,
      reviewed,
    }))
  } catch {
    return null
  }
}
export function mergeLayer(book: Notebook, imported: Mark[], layer: Layer) {
  const keys = new Set(book.marks.map(markKey))
  const fresh = imported.map(m => ({ ...m, layer })).filter(m => !keys.has(markKey(m)))
  if (!fresh.length || book.marks.length + fresh.length > MARK_LIMIT) return book
  return { ...book, marks: [...book.marks, ...fresh] }
}

/** Group recurrences by the written words and their tones; multiple tags on one line count once. */
export function recurringPhrases(marks: Mark[]) {
  const phrases = new Map<string, Mark[]>()
  for (const m of marks) {
    const phrase = sourceWords(anchoredText(m))
      .map(t => t.text.normalize('NFC').toLocaleLowerCase('vi'))
      .join(' ')
    const group = phrases.get(phrase) ?? []
    if (!group.some(other => other.line === m.line)) group.push(m)
    phrases.set(phrase, group)
  }
  return Array.from(phrases.entries())
    .filter(([, items]) => items.length > 1)
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'vi'))
}
