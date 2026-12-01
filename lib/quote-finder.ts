import { normalize, verses, type Verse } from './kieu'
import { sourceWords } from './marginalia'

export type QuoteOptions = { accents: 'exact' | 'folded'; allowSubstitution: boolean }
export type QuoteHit = {
  first: number
  last: number
  skipped: number
  substitution: { written: string; source: string } | null
}

function wordKey(text: string) {
  return text.normalize('NFC').toLocaleLowerCase('vi')
}

export function indexQuotationText(lines: Verse[]) {
  const tokens = lines.flatMap((line, row) => {
    const words = sourceWords(line.text)
    return words.map((word, i) => {
      const exact = wordKey(word.text)
      return {
        ...word,
        exact,
        folded: normalize(exact),
        row,
        firstInLine: i === 0,
        lastInLine: i === words.length - 1,
      }
    })
  })
  return { lines, tokens }
}

export const editionQuotes = indexQuotationText(verses)
type Index = ReturnType<typeof indexQuotationText>

export function findQuotation(text: string, options: QuoteOptions, index: Index = editionQuotes) {
  const hits: QuoteHit[] = []
  const close: QuoteHit[] = []
  const parts = text.trim().split(/…|\.{3}/u)
  const left = sourceWords(parts[0])
  const right = parts.length > 1 ? sourceWords(parts[1]) : []
  const count = left.length + right.length
  if (text.length > 1500 || count > 64 || count < 2)
    return { hits, error: 'Nhập từ 2 đến 64 tiếng thơ, tối đa 1.500 ký tự.' }
  if (parts.length > 2 || (parts.length === 2 && (left.length < 2 || right.length < 2)))
    return { hits, error: 'Đặt một dấu … giữa hai cụm, mỗi cụm có ít nhất hai tiếng.' }
  if (options.allowSubstitution && (count < 4 || right.length))
    return { hits, error: 'Để tìm một tiếng chép khác, hãy nhập ít nhất bốn tiếng liền nhau.' }

  const originals = [...left, ...right]
  const keys = originals.map(word => {
    const key = wordKey(word.text)
    return options.accents === 'folded' ? normalize(key) : key
  })
  const { tokens } = index
  const minGap = right.length ? 1 : 0
  const maxGap = right.length ? 12 : 0
  for (let start = 0; start <= tokens.length - count; start++) {
    if (!options.allowSubstitution && tokens[start][options.accents] !== keys[0]) continue
    // A gap is a deliberate omission of 1–12 words. Contiguous searches use gap zero.
    for (let gap = minGap; gap <= maxGap; gap++) {
      const end = start + count + gap - 1
      if (end >= tokens.length) break
      let substitution: QuoteHit['substitution'] = null
      let matched = true
      for (let i = 0; i < count; i++) {
        const token = tokens[start + i + (i >= left.length ? gap : 0)]
        if (token[options.accents] === keys[i]) continue
        if (!options.allowSubstitution || substitution) {
          matched = false
          break
        }
        substitution = { written: originals[i].text, source: token.text }
      }
      if (matched) {
        const hit = { first: start, last: end, skipped: gap, substitution }
        if (substitution) close.push(hit)
        else hits.push(hit)
      }
    }
  }
  return { hits: hits.concat(close), error: '' }
}

export function quoteExcerpt(hit: QuoteHit, index: Index = editionQuotes) {
  const first = index.tokens[hit.first]
  const last = index.tokens[hit.last]
  return index.lines.slice(first.row, last.row + 1).map((line, i) => {
    const row = first.row + i
    const start = row === first.row && !first.firstInLine ? first.offset : 0
    const end = row === last.row && !last.lastInLine ? last.end : line.text.length
    return {
      id: line.id,
      before: line.text.slice(0, start),
      quote: line.text.slice(start, end),
      after: line.text.slice(end),
    }
  })
}

export function citeQuotation(hit: QuoteHit, index: Index = editionQuotes) {
  const excerpt = quoteExcerpt(hit, index)
  const first = excerpt[0].id
  const last = excerpt[excerpt.length - 1].id
  const range = first === last ? String(first) : first + '–' + last
  return (
    excerpt.map(line => line.quote).join('\n') +
    '\n— Nguyễn Du, Truyện Kiều (dòng ' +
    range +
    ', bản văn trong ứng dụng)'
  )
}
