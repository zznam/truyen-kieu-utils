import { plainReading } from '@/app/data/kieu-plain-reading'
import { normalize, verses, words } from '@/lib/kieu'

export const readingParts = ['Gặp gỡ và đính ước', 'Gia biến và lưu lạc', 'Ngày trở về'] as const
export type ExplanationFilter = 'all' | 'word' | 'passage' | 'allusion'

export const appVersesById = new Map(verses.map(verse => [verse.id, verse]))
const positions = new Map(verses.map((verse, index) => [verse.id, index]))

export const explanations = plainReading.map(([first, last, title, plain, terms]) => ({
  first,
  last,
  title,
  plain,
  part: first < 573 ? 0 : first < 2739 ? 1 : 2,
  terms: terms.map(([line, phrase, meaning, allusion]) => ({
    id: `${line}-${words(phrase.normalize('NFC').toLocaleLowerCase('vi')).join('-')}`,
    line,
    phrase,
    meaning,
    allusion,
  })),
}))
export type PassageExplanation = (typeof explanations)[number]
export type TermExplanation = PassageExplanation['terms'][number]

function searchable(text: string) {
  return words(normalize(text)).join(' ')
}

export function searchExplanations({
  query,
  line,
  part,
  filter,
}: {
  query: string
  line?: number
  part: string
  filter: ExplanationFilter
}) {
  const phrase = searchable(query)
  if (query.trim() && !phrase) return []
  return explanations.flatMap(entry => {
    if (line !== undefined && (line < entry.first || line > entry.last)) return []
    if (part !== '' && String(entry.part) !== part) return []
    const original = explanationVerses(entry)
      .map(verse => verse.text)
      .join(' ')
    const hasPassage =
      searchable(`${entry.title} ${entry.plain}`).includes(phrase) ||
      searchable(original).includes(phrase)
    const terms = entry.terms.filter(term => {
      if (filter === 'allusion' && !term.allusion) return false
      if (line !== undefined && term.line !== line && ['word', 'allusion'].includes(filter))
        return false
      return searchable(`${term.phrase} ${term.meaning} ${term.allusion ?? ''}`).includes(phrase)
    })
    if (filter === 'passage') return hasPassage ? [{ entry, terms: [] }] : []
    if (filter === 'all' && hasPassage)
      return [{ entry, terms: line === undefined ? entry.terms : terms }]
    return terms.length ? [{ entry, terms }] : []
  })
}

export function explanationVerses(entry: PassageExplanation, context = false) {
  const first = positions.get(entry.first)
  const last = positions.get(entry.last)
  if (first === undefined || last === undefined) return []
  return verses.slice(Math.max(0, first - (context ? 2 : 0)), last + (context ? 3 : 1))
}

export function explanationsForLines(lines: readonly number[]) {
  return explanations.filter(entry => lines.some(line => entry.first <= line && line <= entry.last))
}

export function nearestExplanation(line: number) {
  const next = explanations.findIndex(entry => entry.first > line)
  if (next < 0) return explanations.at(-1)
  const following = explanations[next]
  const previous = explanations[next - 1]
  return previous && line - previous.last < following.first - line ? previous : following
}

export function explanationText(entry: PassageExplanation) {
  return [
    entry.title,
    `Nguyễn Du, Truyện Kiều · dòng ${entry.first}–${entry.last} · bản trong ứng dụng`,
    explanationVerses(entry)
      .map(verse => verse.text)
      .join('\n'),
    `Diễn nghĩa biên soạn: ${entry.plain}`,
    ...entry.terms.map(
      term =>
        `${term.phrase} (dòng ${term.line}): ${term.meaning}${term.allusion ? ` ${term.allusion}` : ''}`
    ),
  ].join('\n\n')
}
