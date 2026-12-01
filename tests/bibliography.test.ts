import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addSource,
  editRecord,
  emptyBibliography,
  externalAddress,
  findSources,
  makeRecord,
  MAX_SOURCES,
  mergeBackup,
  mergeMetadata,
  parseBibliography,
  sourceGaps,
  type Metadata,
} from '../lib/bibliography'
import {
  comparisonRows,
  evidenceSlip,
  referenceLine,
  risLibrary,
  shortReference,
} from '../lib/bibliography-export'

const meta: Metadata = {
  kind: 'book',
  title: 'Bản chú giải',
  author: 'Đồng An',
  year: '1990',
  venue: 'Văn học',
  edition: 'Lần đầu',
  url: '',
}
const source = {
  ...makeRecord('book-1', meta),
  shelfmark: 'Kệ đỏ',
  evaluation: 'Chỉ đọc ở nhà',
  cards: [
    {
      id: 'card-1',
      locator: 'tr. 7',
      quotation: 'Cách dùng điển tích',
      range: { start: 1, end: 2 },
    },
  ],
}
const shelf = addSource(emptyBibliography(), source)

test('book records retain original edition ranges, distinguish duplicates by id, and survive backups', () => {
  assert.deepEqual(parseBibliography(JSON.parse(JSON.stringify(shelf))), shelf)
  assert.equal(addSource(shelf, source), shelf)
  for (const bad of [
    { ...source, meta: { ...meta, title: ' ' } },
    { ...source, meta: { ...meta, year: '99' } },
    { ...source, meta: { ...meta, url: 'javascript:alert(1)' } },
    { ...source, meta: { ...meta, author: 'ok\nER  - injected' } },
    { ...source, cards: [{ ...source.cards[0], range: { start: 8000, end: 9000 } }] },
    { ...source, cards: [...source.cards, ...source.cards] },
    { ...source, cards: [{ ...source.cards[0], range: { start: 1, end: 41 } }] },
    { ...source, cards: [{ ...source.cards[0], locator: '  ' }] },
  ])
    assert.equal(parseBibliography({ version: 1, sources: [bad] }), null)
  assert.equal(parseBibliography({ ...shelf, version: 2 }), null)
  assert.equal(parseBibliography({ ...shelf, sources: [source, source] }), null)
  assert.equal(externalAddress('https://name:pass@example.com'), false)
  assert.equal(externalAddress('https://example.com/edition'), true)
  for (const input of ['https:other.example', 'http:///other.example', 'https://example.com\\path'])
    assert.equal(externalAddress(input), false)
  assert.equal(
    addSource(emptyBibliography(), { ...source, meta: { ...meta, title: 'title\u2028TY  - JOUR' } })
      .sources.length,
    0
  )
})

test('merging is idempotent and leaves local work and source limits intact', () => {
  const incoming = {
    version: 1 as const,
    sources: [
      { ...source, evaluation: 'Bản cũ' },
      makeRecord('new', { ...meta, edition: 'Lần hai' }),
    ],
  }
  const merged = mergeBackup(shelf, incoming)
  assert.equal(merged.sources.length, 2)
  assert.equal(merged.sources[0].evaluation, source.evaluation)
  assert.equal(mergeBackup(merged, incoming), merged)
  const filled = {
    version: 1 as const,
    sources: Array.from({ length: MAX_SOURCES }, (_, i) => makeRecord('s' + i, meta)),
  }
  assert.equal(mergeBackup(filled, shelf), filled)
  assert.equal(
    editRecord(shelf, 'missing', s => ({ ...s, status: 'read' })),
    shelf
  )
  assert.equal(
    editRecord(shelf, source.id, s => ({ ...s, id: 'wrong' })),
    shelf
  )
  const updated = editRecord(shelf, source.id, s => ({ ...s, status: 'read' }))
  assert.equal(updated.sources[0].status, 'read')
})

test('retrieval searches folded Vietnamese across quotation, shelfmark and bibliographic fields', () => {
  const web = makeRecord('web', {
    ...meta,
    kind: 'web',
    title: 'Ấn phẩm số',
    author: '',
    venue: '',
    year: '',
  })
  const sources = [web, { ...source, verdict: 'verify' as const }]
  for (const query of ['dong an', 'ke do', 'dien tich', 'tr. 7'])
    assert.deepEqual(
      findSources(sources, query, 'book', 'cited').map(s => s.id),
      ['book-1']
    )
  assert.deepEqual(findSources(sources, '', 'all', 'incomplete'), [web])
  assert.deepEqual(sourceGaps(web), ['tác giả', 'năm xuất bản', 'Tên website', 'địa chỉ mạng'])
  assert.equal(findSources(sources, '', 'all', 'verify')[0].id, source.id)
  assert.equal(findSources(sources, '', 'all', 'read').length, 0)
})

test('public bibliographies omit private material and evidence slips distinguish both sources', () => {
  assert.match(referenceLine(source), /Đồng An. \(1990\). Bản chú giải/)
  const ris = risLibrary([source])
  assert.match(ris, /TY  - BOOK\r\n/)
  assert.match(ris, /ET  - Lần đầu/)
  const journal = { ...source, meta: { ...meta, kind: 'article' as const } }
  assert.match(risLibrary([journal]), /JO  - Văn học/)
  assert.match(risLibrary([journal]), /TY  - JOUR/)
  assert.match(
    risLibrary([{ ...source, meta: { ...meta, kind: 'web', url: 'https://example.com' } }]),
    /UR  - https:\/\/example.com/
  )
  assert.equal(shortReference(source, 'tr. 7'), '(Đồng An, 1990, tr. 7)')
  const slip = evidenceSlip(source, source.cards[0])
  assert.match(slip, /Cách dùng điển tích/)
  assert.match(slip, /Nguyễn Du, Truyện Kiều \(dòng 1–2/)
  for (const published of [slip, ris, referenceLine(source)])
    assert.doesNotMatch(published, /Chỉ đọc ở nhà|Kệ đỏ/)
  assert.doesNotMatch(ris, /điển tích/)
  assert.deepEqual(
    comparisonRows(source, { ...source, meta: { ...meta, edition: 'Tái bản' } }).filter(
      ([, a, b]) => a !== b
    ),
    [['Ấn bản', 'Lần đầu', 'Tái bản']]
  )
})

test('catalog edits merge disjoint fields and reject changes to a reinterpreted venue or changed author', () => {
  assert.deepEqual(mergeMetadata(meta, { ...meta, year: '2000' }, { ...meta, author: 'An' }), {
    ...meta,
    year: '2000',
    author: 'An',
  })
  assert.equal(mergeMetadata(meta, { ...meta, author: 'B' }, { ...meta, author: 'C' }), null)
  assert.equal(mergeMetadata(meta, { ...meta, venue: 'An' }, { ...meta, kind: 'article' }), null)
  assert.equal(mergeMetadata(meta, { ...meta, kind: 'article' }, { ...meta, edition: '2' }), null)
})
