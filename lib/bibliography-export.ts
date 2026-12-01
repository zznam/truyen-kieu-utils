import { editionLabels, venueLabels, type Source, type SourceCard } from './bibliography'
import { passageText } from './kieu'
import { excerpt } from './reading-room'

export function referenceLine(s: Source) {
  const m = s.meta
  const parts = [
    m.author,
    '(' + (m.year || 'chưa rõ năm') + ')',
    m.title,
    m.venue,
    m.edition,
    m.url,
  ].filter(Boolean)
  return parts.join('. ')
}
export function shortReference(s: Source, locator: string) {
  return (
    '(' +
    [s.meta.author || s.meta.title, s.meta.year || 'chưa rõ năm', locator.trim()]
      .filter(Boolean)
      .join(', ') +
    ')'
  )
}
export function evidenceSlip(s: Source, card: SourceCard) {
  const body = ['“' + card.quotation + '” ' + shortReference(s, card.locator), referenceLine(s)]
  if (card.range) body.push('', passageText(excerpt(card.range)))
  return body.join('\n')
}
export function risLibrary(sources: Source[]) {
  const types = { book: 'BOOK', article: 'JOUR', web: 'ELEC' }
  return (
    sources
      .map(s => {
        const m = s.meta
        const lines = [
          ['TY', types[m.kind]],
          ['TI', m.title],
          ...m.author.split('; ').map(author => ['AU', author]),
          ['PY', m.year],
          [m.kind === 'article' ? 'JO' : 'PB', m.venue],
          [m.kind === 'article' ? 'M1' : 'ET', m.edition],
          ['UR', m.url],
        ]
        return lines
          .filter(([, v]) => v)
          .map(([tag, v]) => tag + '  - ' + v)
          .concat('ER  - ')
          .join('\r\n')
      })
      .join('\r\n\r\n') + '\r\n'
  )
}
export function comparisonRows(a: Source, b: Source): [string, string, string][] {
  return [
    ['Tác giả', a.meta.author, b.meta.author],
    ['Nhan đề', a.meta.title, b.meta.title],
    ['Năm xuất bản', a.meta.year, b.meta.year],
    [
      a.meta.kind === b.meta.kind ? venueLabels[a.meta.kind] : 'Nơi công bố',
      a.meta.venue,
      b.meta.venue,
    ],
    [
      a.meta.kind === b.meta.kind ? editionLabels[a.meta.kind] : 'Phiên bản',
      a.meta.edition,
      b.meta.edition,
    ],
    ['Địa chỉ mạng', a.meta.url, b.meta.url],
  ]
}
