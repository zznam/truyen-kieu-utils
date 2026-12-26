import { truyenKieuVerses } from '../app/data/truyen-kieu'

export type Verse = { id: number; text: string }
export const verses: Verse[] = truyenKieuVerses.map(verse => ({
  ...verse,
  text: verse.text
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim(),
}))
// A source ID is a reference into this edition, not a rule for pairing lines.
export const versePositions: ReadonlyMap<number, number> = new Map(
  verses.map((verse, index) => [verse.id, index])
)
export function verseById(id: number) {
  const index = versePositions.get(id)
  return index === undefined ? undefined : verses[index]
}

export const PAGE_SIZE = 40
export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
export const words = (text: string): string[] => text.match(/[\p{L}]+/gu) ?? []
export type SearchMode = 'loose' | 'word' | 'exact'
export function searchMode(value: string | null): SearchMode {
  return value === 'word' || value === 'exact' ? value : 'loose'
}

// Use the same matching rules for the result set and the highlighted text.
// NFC keeps Vietnamese letters aligned with their accent-folded positions.
export function verseMatcher(query: string, mode: SearchMode = 'loose') {
  const fold =
    mode === 'exact' ? (text: string) => text.normalize('NFC').toLocaleLowerCase('vi') : normalize
  const term = fold(query.trim().replace(/\s+/g, ' '))
  const letter = /[\p{L}\p{M}\p{N}]/u
  function matches(text: string) {
    const spans: { start: number; end: number }[] = []
    if (!term) return spans
    const source = fold(text.normalize('NFC'))
    let start = source.indexOf(term)
    while (start >= 0) {
      const end = start + term.length
      const whole = !letter.test(source[start - 1] ?? '') && !letter.test(source[end] ?? '')
      if (mode === 'loose' || whole) {
        spans.push({ start, end })
        start = source.indexOf(term, end)
      } else start = source.indexOf(term, start + 1)
    }
    return spans
  }
  return { term, matches }
}

export function searchVerses(query: string, mode: SearchMode = 'loose', source: Verse[] = verses) {
  const { term, matches } = verseMatcher(query, mode)
  if (!term) return source
  if (/^\d+$/.test(term)) {
    if (source !== verses) return source.filter(verse => String(verse.id) === term)
    const verse = verseById(Number(term))
    return verse && String(verse.id) === term ? [verse] : []
  }
  return source.filter(verse => matches(verse.text).length > 0)
}

// A combined line breaks the usual odd/even pattern. Measure each line once,
// then use the same boundaries for bookmarks, games and the daily passage.
const counts = verses.map(verse => words(verse.text).length)
function startsCouplet(index: number) {
  return counts[index] === 6 && counts[index + 1] === 8
}

export function getPassage(id: number): Verse[] {
  const index = versePositions.get(id)
  if (index === undefined) return []
  if (startsCouplet(index - 1)) return verses.slice(index - 1, index + 1)
  if (startsCouplet(index)) return verses.slice(index, index + 2)
  return [verses[index]]
}

export const couplets = verses.flatMap((verse, index) =>
  startsCouplet(index) ? [[verse, verses[index + 1]]] : []
)
export const topics = [
  { id: 'all', label: 'Tất cả', terms: [] },
  { id: 'love', label: 'Tình yêu', terms: ['tình', 'yêu', 'duyên', 'thương', 'nhớ'] },
  { id: 'life', label: 'Nhân sinh', terms: ['đời', 'người', 'tâm', 'phận', 'tài'] },
  { id: 'nature', label: 'Thiên nhiên', terms: ['hoa', 'trăng', 'mây', 'gió', 'xuân'] },
  { id: 'family', label: 'Gia đình', terms: ['cha', 'mẹ', 'hiếu', 'nhà', 'con'] },
] as const
export function topicPassages(topic: string) {
  const selected = topics.find(item => item.id === topic)
  if (!selected || selected.id === 'all') return couplets
  return couplets.filter(pair =>
    selected.terms.some(term =>
      pair.some(verse => words(verse.text.toLocaleLowerCase('vi').normalize('NFC')).includes(term))
    )
  )
}
export function dailyPassage(date: Date) {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
  let hash = 0
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return couplets[hash % couplets.length]
}
export function passageText(passage: Verse[]) {
  return `${passage.map(verse => verse.text).join('\n')}\n— Nguyễn Du, Truyện Kiều (dòng ${passage.map(verse => verse.id).join('–')}, bản văn trong ứng dụng)`
}
