import assert from 'node:assert/strict'
import test from 'node:test'
import {
  citeQuotation,
  findQuotation,
  indexQuotationText,
  quoteExcerpt,
  type QuoteOptions,
} from '../lib/quote-finder'

const exact: QuoteOptions = { accents: 'exact', allowSubstitution: false }
const fixture = indexQuotationText([
  { id: 120, text: '“Gió qua, mưa rơi!”' },
  { id: 129, text: 'Đèn sáng bên song.' },
  { id: 137, text: 'Gió qua mưa tới.' },
])

test('a continuous quotation crosses real edition rows and preserves original spelling, punctuation and IDs', () => {
  const { hits, error } = findQuotation('MƯA rơi đèn sáng'.normalize('NFD'), exact, fixture)
  assert.equal(error, '')
  assert.equal(hits.length, 1)
  assert.deepEqual(quoteExcerpt(hits[0], fixture), [
    { id: 120, before: '“Gió qua, ', quote: 'mưa rơi!”', after: '' },
    { id: 129, before: '', quote: 'Đèn sáng', after: ' bên song.' },
  ])
  assert.equal(
    citeQuotation(hits[0], fixture),
    'mưa rơi!”\nĐèn sáng\n— Nguyễn Du, Truyện Kiều (dòng 120–129, bản văn trong ứng dụng)'
  )
})

test('folded input can recover the accented source while exact mode distinguishes vowels and tones', () => {
  assert.equal(findQuotation('den sang', exact, fixture).hits.length, 0)
  const result = findQuotation('den sang', { ...exact, accents: 'folded' }, fixture)
  assert.match(citeQuotation(result.hits[0], fixture), /^Đèn sáng\n/)
})

test('a transcription difference must be one substitution, and a fully matching occurrence ranks first', () => {
  const result = findQuotation('Gió qua mưa TỚI', { ...exact, allowSubstitution: true }, fixture)
  assert.equal(result.hits.length, 2)
  assert.equal(result.hits[0].substitution, null)
  assert.deepEqual(result.hits[1].substitution, { written: 'TỚI', source: 'rơi' })
  assert.match(citeQuotation(result.hits[1], fixture), /mưa rơi/)
  assert.equal(
    findQuotation('Gió trong mưa xuống', { ...exact, allowSubstitution: true }, fixture).hits
      .length,
    0
  )
})

test('omitted passages require two anchored fragments and the stated number of intervening words', () => {
  const result = findQuotation('Gió qua… bên song', exact, fixture)
  assert.equal(result.hits.length, 1)
  assert.equal(result.hits[0].skipped, 4)
  assert.match(citeQuotation(result.hits[0], fixture), /mưa rơi!”\nĐèn sáng/)
  assert.equal(findQuotation('Gió qua... mưa rơi', exact, fixture).hits.length, 0)
  for (const omitted of [1, 12, 13]) {
    const text = 'Đầu bài ' + 'mây '.repeat(omitted) + 'cuối bài'
    const index = indexQuotationText([{ id: 1, text }])
    const matches = findQuotation('Đầu bài… cuối bài', exact, index)
    assert.deepEqual(
      matches.hits.map(h => h.skipped),
      omitted === 13 ? [] : [omitted]
    )
  }
})

test('invalid and ambiguous queries have explicit outcomes without changing reading state', () => {
  for (const text of [
    '…',
    'đèn',
    'đèn … bên song',
    'gió qua … bên song … cuối bài',
    'mưa '.repeat(65),
  ]) {
    assert.ok(findQuotation(text, exact, fixture).error)
  }
  assert.ok(findQuotation('gió qua', { ...exact, allowSubstitution: true }, fixture).error)
  assert.ok(
    findQuotation('gió qua … bên song', { ...exact, allowSubstitution: true }, fixture).error
  )
  assert.equal(findQuotation('gió qua', exact, fixture).hits.length, 2)
  const atStart = findQuotation('cõi người ta chữ tài', exact)
  assert.deepEqual(
    quoteExcerpt(atStart.hits[0]).map(l => l.id),
    [1, 2]
  )
})
