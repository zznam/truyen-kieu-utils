import { findRhymingVerses, rhymeKey } from '../app/services/lay_kieu'
import { words } from './kieu'

type Tone = 'bằng' | 'trắc'

function tone(word: string): Tone {
  return /[\u0301\u0303\u0309\u0323]/u.test(word.normalize('NFD')) ? 'trắc' : 'bằng'
}

export function poemLines(body: string) {
  return body
    .split(/\r\n?|\n/)
    .map(line => line.trim())
    .filter(Boolean)
}

export function analyzePoem(body: string) {
  const lines = poemLines(body).map((text, index) => {
    const tokens = words(text.normalize('NFC'))
    const expected = index % 2 === 0 ? 6 : 8
    const tones = tokens.slice(0, expected).flatMap((token, position) => {
      if (position % 2 === 0) return []
      const expectedTone: Tone = position === 3 ? 'trắc' : 'bằng'
      return [{ token, position: position + 1, tone: tone(token), expectedTone }]
    })
    return { text, tokens, expected, tones, number: index + 1 }
  })
  const rhymes = lines.slice(1).map((line, index) => {
    const previous = lines[index]
    const left = previous.tokens[previous.expected - 1]
    const right = line.tokens[5]
    const key = left ? rhymeKey(left) : ''
    let matches: boolean | null = null
    if (key && right && rhymeKey(right)) matches = key === rhymeKey(right)
    return { from: previous.number, to: line.number, left, right, matches }
  })
  const counts = new Map<string, number>()
  for (const line of lines) {
    for (const token of line.tokens) {
      const key = token.toLocaleLowerCase('vi')
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  }
  const repeats = [...counts]
    .filter(([, count]) => count > 1)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'))
  const balancedPairs = lines.filter(
    (line, index) =>
      index % 2 === 1 && lines[index - 1].tokens.length === 6 && line.tokens.length === 8
  ).length
  return { lines, rhymes, repeats, balancedPairs }
}

// Examples are source pointers for a writer checking a word, never inserted into a draft.
export function rhymeExamples(input: string, count: 6 | 8) {
  const tokens = words(input.normalize('NFC'))
  if (tokens.length !== 1 || !rhymeKey(tokens[0])) return []
  const seen = new Set([tokens[0].toLocaleLowerCase('vi')])
  const examples = []
  for (const verse of findRhymingVerses(tokens[0], count)) {
    const word = words(verse.content)[5]
    if (seen.has(word.toLocaleLowerCase('vi'))) continue
    seen.add(word.toLocaleLowerCase('vi'))
    examples.push({ word, id: verse.number, text: verse.content })
    if (examples.length === 8) break
  }
  return examples
}

export function changedLines(before: string, after: string) {
  const oldLines = before.split(/\r\n?|\n/)
  const newLines = after.split(/\r\n?|\n/)
  return Array.from({ length: Math.max(oldLines.length, newLines.length) }, (_, index) => ({
    number: index + 1,
    before: oldLines[index],
    after: newLines[index],
  })).filter(line => line.before !== line.after)
}
