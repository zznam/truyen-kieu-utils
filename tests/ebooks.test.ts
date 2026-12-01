import test from 'node:test'
import assert from 'node:assert/strict'
import { crc32 } from 'node:zlib'
import { addEntries, blankEntry, makeBook } from '../lib/anthologies'
import { verses } from '../lib/kieu'
import { lineIndex, prepareEbook } from '../lib/ebook'
import { createEpub, ebookFiles, offlineHtml } from '../lib/ebook-publication'

const options = { numbers: true, large: false, index: true }
const uuid = '6ee5918d-cce1-445e-9c21-c1da9edb80d3'
const date = new Date('2026-12-01T08:00:00Z')
test('the full edition and arbitrary long ranges preserve every physical entry and avoid breaking an internal couplet', () => {
  for (const size of [20, 40, 80] as const) {
    const full = prepareEbook({ kind: 'complete' }, 'Kiều', size)
    assert.deepEqual(
      full.chapters.flatMap(c => c.lines),
      verses
    )
    assert.equal(full.lineCount, 3257)
    const ranged = prepareEbook({ kind: 'range', range: { start: 2, end: 250 } }, '', size)
    assert.equal(ranged.title, 'Truyện Kiều')
    assert.deepEqual(
      ranged.chapters.flatMap(c => c.lines),
      verses.filter(v => v.id >= 2 && v.id <= 250)
    )
    const pairs = ranged.chapters.map(c => c.lines.map(l => l.id))
    for (const ids of pairs.slice(0, -1)) assert.ok(ids.length === size || ids.length === size + 1)
    assert.ok(ranged.chapters.some(c => c.lines.some(l => l.id === 129)))
  }
  for (const [start, end] of [
    [3, 2],
    [0, 5],
    [10, 40000],
    [3.5, 5],
  ])
    assert.equal(prepareEbook({ kind: 'range', range: { start, end } }, '', 40).lineCount, 0)
})

test('a bookmark selection canonicalizes duplicate couplet references and sorts by actual edition order', () => {
  const book = prepareEbook({ kind: 'saved', ids: [3257, 129, 2, 1, 0, 129] }, '', 40)
  assert.deepEqual(
    book.chapters.flatMap(c => c.lines.map(l => l.id)),
    [1, 2, 129, 3256, 3257]
  )
  assert.equal(book.chapters[0].title, 'Dấu trang · phần 1')
  assert.equal(prepareEbook({ kind: 'saved', ids: [] }, '', 40).chapters.length, 0)
})

test('anthology order, publication permissions and an optional highlighted edition are independent', () => {
  const source = addEntries(
    { ...makeBook('local-id', 'Private shelf name'), preface: 'Public <preface>' },
    [
      {
        ...blankEntry(129),
        title: 'A & B',
        note: 'PRIVATE annotation',
        tag: 'PRIVATE tag',
        starred: true,
      },
      blankEntry(1),
    ]
  )
  const request = { kind: 'anthology' as const, book: source, highlights: false, editorial: false }
  const bare = prepareEbook(request, 'Xuất bản', 40)
  assert.deepEqual(
    bare.chapters.map(c => c.lines[0].id),
    [129, 1]
  )
  assert.deepEqual(
    lineIndex(bare).map(i => i.id),
    [1, 2, 129]
  )
  const publicHtml = offlineHtml(bare, options)
  assert.doesNotMatch(publicHtml, /Private shelf|preface&gt;|A &amp; B|PRIVATE/)
  const selected = prepareEbook(
    { ...request, editorial: true, highlights: true },
    'Sách <Kiều>',
    40
  )
  assert.equal(selected.lineCount, 1)
  const contents = ebookFiles(selected, options, uuid, date)
    .map(f => f.text)
    .join('\n')
  assert.match(contents, /A &amp; B/)
  assert.match(contents, /Public &lt;preface&gt;/)
  assert.match(contents, /Sách &lt;Kiều&gt;/)
  assert.doesNotMatch(contents, /PRIVATE|Private shelf|local-id/)
  const compact = offlineHtml(selected, { numbers: false, large: false, index: false })
  assert.doesNotMatch(compact, /class="lineno"|id="line-index"/)
})

test('the EPUB container stores a first uncompressed mimetype and valid CRC, names, sizes and local offsets', () => {
  const book = prepareEbook({ kind: 'range', range: { start: 128, end: 132 } }, 'Kiều', 20)
  const bytes = Buffer.from(createEpub(book, options, uuid, date))
  const files = ebookFiles(book, options, uuid, date)
  let local = 0
  const offsets: number[] = []
  for (const entry of files) {
    offsets.push(local)
    assert.equal(bytes.readUInt32LE(local), 0x04034b50)
    assert.equal(bytes.readUInt16LE(local + 8), 0)
    assert.equal(bytes.readUInt16LE(local + 28), 0)
    const size = bytes.readUInt32LE(local + 18),
      namesize = bytes.readUInt16LE(local + 26)
    const data = local + 30 + namesize,
      body = bytes.subarray(data, data + size)
    assert.equal(bytes.subarray(local + 30, data).toString(), entry.name)
    assert.equal(bytes.readUInt32LE(local + 14), crc32(body))
    assert.equal(body.toString(), entry.text)
    local = data + size
  }
  assert.equal(files[0].name, 'mimetype')
  assert.equal(files[0].text, 'application/epub+zip')
  let pos = local
  for (const [i, file] of files.entries()) {
    assert.equal(bytes.readUInt32LE(pos), 0x02014b50)
    assert.equal(bytes.readUInt32LE(pos + 42), offsets[i])
    pos += 46 + Buffer.byteLength(file.name)
  }
  assert.equal(bytes.readUInt32LE(pos), 0x06054b50)
  assert.equal(bytes.readUInt16LE(pos + 10), files.length)
  assert.equal(bytes.readUInt32LE(pos + 12), pos - local)
  assert.equal(bytes.readUInt32LE(pos + 16), local)
  assert.equal(pos + 22, bytes.length)
})

test('source index links to twentieth lines and private-use control-only headings get printable fallbacks', () => {
  const range = prepareEbook({ kind: 'range', range: { start: 1, end: 40 } }, 'Truyện Kiều', 40)
  assert.deepEqual(
    lineIndex(range).map(e => e.id),
    [1, 20, 40]
  )
  const title = String.fromCharCode(1, 2, 3)
  const book = addEntries(makeBook('control', 'Private'), [{ ...blankEntry(1), title }])
  const cleaned = prepareEbook(
    { kind: 'anthology', book, editorial: true, highlights: false },
    title,
    40
  )
  assert.equal(cleaned.title, 'Truyện Kiều')
  assert.equal(cleaned.chapters[0].title, 'Dòng 1–2')
})
