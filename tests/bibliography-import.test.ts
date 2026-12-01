import assert from 'node:assert/strict'
import test from 'node:test'
import { emptyBibliography, makeRecord, MAX_SOURCES, type Metadata } from '../lib/bibliography'
import { risLibrary } from '../lib/bibliography-export'
import { readRis, risChoices, importRis, MAX_RIS_BYTES } from '../lib/bibliography-import'
const meta: Metadata = {
  kind: 'book',
  title: 'Truyện Kiều',
  author: 'Nguyễn Du',
  year: '2001',
  venue: 'Nhà sách',
  edition: 'Lần hai',
  url: 'https://example.org/A',
}
test('every local catalog type round-trips public metadata without private library fields', () => {
  for (const kind of ['book', 'article', 'web'] as const) {
    const source = { ...makeRecord('sample', { ...meta, kind }), shelfmark: 'Riêng tư' }
    const rows = readRis(risLibrary([source])).rows
    assert.deepEqual(
      rows.map(r => r.meta),
      [source.meta]
    )
    assert.equal(JSON.stringify(rows).includes(source.shelfmark), false)
  }
})
test('reads Unicode, folded fields, mixed author tags, volume, issue, date and DOI', () => {
  const row = readRis(
    '\uFEFFTY  - JOUR\rT1  - Đọc\r  Kiều\rA1  - An\rAU  - Bình\rDA  - 2000/03/04\rJF  - Văn học\rVL  - 3\rIS  - 1\rDO  - 10.1234/ab.5\rN1  - Riêng tư\rER  -'
  ).rows[0]
  assert.deepEqual(row.meta, {
    kind: 'article',
    title: 'Đọc Kiều',
    author: 'An; Bình',
    year: '2000',
    venue: 'Văn học',
    edition: 'Tập 3, Số 1',
    url: 'https://doi.org/10.1234/ab.5',
  })
  assert.deepEqual(row.ignored, ['N1'])
  assert.ok(!JSON.stringify(row).includes('Riêng tư'))
})
test('individual bad records do not contaminate their neighbors', () => {
  const rows = readRis(
    'TY  - BOOK\nTI  - Dở\nTY  - BOOK\nTI  - Sách\nER  -\nTY  - JOUR\nTI  - X\nUR  - file:///tmp/old\nER  -\nTY  - CHAP\nTI  - Y\nER  -'
  ).rows
  assert.deepEqual(
    rows.map(row => row.line),
    [1, 3, 6, 10]
  )
  assert.deepEqual(
    rows.map(row => Boolean(row.meta)),
    [false, true, false, false]
  )
  assert.match(rows[0].issue, /Thiếu dòng kết/)
  assert.match(rows[2].issue, /địa chỉ/)
  assert.match(rows[3].issue, /CHAP/)
  assert.equal(readRis('A'.repeat(MAX_RIS_BYTES + 1)).rows.length, 0)
  assert.equal(readRis('TY  - BOOK\nTI  - XX\nER  -\n'.repeat(121)).rows.length, 0)
})
test('import keeps other editions, case-sensitive URLs and private shelf work and is atomic at capacity', () => {
  const current = {
    version: 1 as const,
    sources: [{ ...makeRecord('a', meta), evaluation: 'Riêng tư' }],
  }
  const nextMeta = { ...meta, edition: 'Lần ba' }
  const other = { ...meta, url: 'https://example.org/a' }
  const rows = readRis(
    risLibrary([meta, nextMeta, nextMeta, other].map((m, i) => makeRecord(String(i), m)))
  ).rows
  assert.deepEqual(risChoices(rows, current.sources), [
    'Đã có trong tủ',
    '',
    'Trùng mục trước trong tệp',
    '',
  ])
  const selected = rows.map((r, i) => ({ id: 'x' + i, meta: r.meta! }))
  const next = importRis(current, selected)
  assert.deepEqual(
    next.sources.map(s => s.meta),
    [meta, nextMeta, other]
  )
  assert.equal(next.sources[0].evaluation, 'Riêng tư')
  assert.equal(importRis(next, selected), next)
  const almost = {
    version: 1 as const,
    sources: Array.from({ length: MAX_SOURCES - 1 }, (_, i) => makeRecord(String(i), meta)),
  }
  assert.equal(importRis(almost, selected), almost)
  const empty = emptyBibliography()
  assert.equal(
    importRis(empty, [
      { id: 'duplicate', meta },
      { id: 'duplicate', meta: other },
    ]),
    empty
  )
})

test('preview reports unretained alternate fields and preserves special DOI suffixes', () => {
  const { meta, ignored } = readRis(
    'TY  - JOUR\nTI  - Tên chính\nTI  - Tên khác\nJF  - Báo\nJO  - Viết tắt\nDO  - 10.2345/X?#\nER  -'
  ).rows[0]
  assert.equal(meta?.title, 'Tên chính')
  assert.equal(meta?.url, 'https://doi.org/10.2345/X%3F%23')
  assert.deepEqual(ignored, ['TI', 'JO'])
})

test('pasted private and attachment headers retain their own continuations, away from public fields', () => {
  const { rows } = readRis(
    [
      'TY  - BOOK',
      'TI  - Bản chú',
      '   giải đầu tiên',
      '  N1  - private one',
      '     private continuation',
      'AU  - Nguyễn An',
      'n1-',
      'private two',
      'PB  - Nhà sách',
      '\tL1- file:///private/scan',
      '  private attachment continuation',
      '  c1- private custom field',
      'u5- private user metadata',
      '  zz  - private extension metadata',
      'ET  - Bản thứ hai',
      '  co-authored edition',
      'ER  -',
      'TY  - BOOK',
      'TI  - Tài liệu sau',
      'ER  -',
    ].join('\n')
  )
  assert.deepEqual(
    rows.map(r => r.meta?.title),
    ['Bản chú giải đầu tiên', 'Tài liệu sau']
  )
  const first = rows[0]
  assert.equal(first.meta?.author, 'Nguyễn An')
  assert.equal(first.meta?.venue, 'Nhà sách')
  assert.equal(first.meta?.edition, 'Bản thứ hai co-authored edition')
  assert.deepEqual(first.ignored, ['N1', 'L1', 'C1', 'U5', 'ZZ'])
  const imported = importRis(emptyBibliography(), [{ id: 'valid', meta: first.meta! }])
  assert.doesNotMatch(JSON.stringify([rows, imported, risLibrary(imported.sources)]), /private/)
})
test('multiple distinct RIS creators export in order, preserving commas and catalog author spelling', () => {
  const row = readRis(
    'TY  - JOUR\nTI  - Đọc Kiều\nA1  - Nguyễn, An\nAU  - Trung tâm Văn học\nA1  - Lê, Bình\nER  -'
  ).rows[0]
  assert.equal(row.meta?.author, 'Nguyễn, An; Trung tâm Văn học; Lê, Bình')
  const exported = risLibrary([makeRecord('a', row.meta!)])
  assert.deepEqual(
    exported.split('\r\n').filter(line => line.startsWith('AU  - ')),
    ['AU  - Nguyễn, An', 'AU  - Trung tâm Văn học', 'AU  - Lê, Bình']
  )
  assert.deepEqual(readRis(exported).rows[0].meta, row.meta)
  assert.equal(risLibrary([makeRecord('empty', { ...meta, author: '' })]).includes('AU  -'), false)
})
