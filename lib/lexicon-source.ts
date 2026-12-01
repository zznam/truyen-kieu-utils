import { normalize, verses } from './kieu'
import { sourceWords } from './marginalia'

export type Location = { line: number; first: number }
const source = new Map(verses.map(line => [line.id, line.text]))
const tokens = new Map(
  verses.map(line => [
    line.id,
    sourceWords(line.text).map(word => word.text.normalize('NFC').toLocaleLowerCase('vi')),
  ])
)
const starts = new Map<string, Location[]>()
for (const [line, sequence] of tokens) {
  sequence.forEach((word, first) => {
    const key = normalize(word)
    const positions = starts.get(key) ?? []
    positions.push({ line, first })
    starts.set(key, positions)
  })
}

export function sourceLine(line: number) {
  return source.get(line) ?? ''
}
export function positionKey(position: Location) {
  return position.line + '/' + position.first
}

export function spellings(input: string) {
  const query = input.trim().normalize('NFC').toLocaleLowerCase('vi').split(/\s+/u)
  const groups = new Map<string, Location[]>()
  if (query.length > 4 || query.some(part => !/^\p{L}+$/u.test(part))) return groups
  const folded = query.map(normalize)
  for (const position of starts.get(folded[0]) ?? []) {
    const text = tokens.get(position.line)!
    const terms = text.slice(position.first, position.first + query.length)
    if (folded.every((value, i) => terms[i] !== undefined && normalize(terms[i]) === value)) {
      const form = terms.join(' ')
      const hits = groups.get(form) ?? []
      hits.push(position)
      groups.set(form, hits)
    }
  }
  return groups
}
export function atPosition(term: string, position: Location) {
  const words = tokens.get(position.line)
  const phrase = term.split(' ')
  return (
    !!words &&
    Number.isInteger(position.first) &&
    position.first >= 0 &&
    phrase.every((word, i) => words[position.first + i] === word)
  )
}

export function displayOccurrence(term: string, position: Location) {
  const text = sourceLine(position.line)
  const sequence = sourceWords(text)
  const first = sequence[position.first]
  const last = sequence[position.first + term.split(' ').length - 1]
  if (!first || !last) return { before: text, term: '', after: '' }
  return {
    before: text.slice(0, first.offset),
    term: text.slice(first.offset, last.end),
    after: text.slice(last.end),
  }
}
