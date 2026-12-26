import assert from 'node:assert/strict'
import test from 'node:test'
import { searchVerses, verses } from '../lib/kieu'
import {
  readerAtLine,
  readerHref,
  readerRange,
  readerRangeText,
  readerSource,
  readReaderLocation,
} from '../lib/reader'

test('reader ranges address edition entries inclusively, even across a combined line', () => {
  const range = readerRange('128', '130')
  assert.deepEqual(range, { start: 128, end: 130 })
  const lines = readerSource(range)
  assert.deepEqual(
    lines.map(line => line.id),
    [128, 129, 130]
  )
  assert.equal(readerSource(readerRange('129', '129'))[0].text, verses[128].text)
  assert.deepEqual(readerSource(readerRange('3256', '3257')), verses.slice(-2))
  assert.equal(readerSource(readerRange('1', '3257')).length, verses.length)
  assert.deepEqual(searchVerses('129', 'exact', lines), [verses[128]])
  assert.deepEqual(searchVerses('127', 'word', lines), [])
  assert.deepEqual(searchVerses('long', 'word', lines), verses.slice(128, 130))
  assert.deepEqual(searchVerses('long', 'exact', lines), [])
  assert.equal(
    readerRangeText(range!),
    lines.map(line => line.text).join('\n') +
      '\n— Nguyễn Du, Truyện Kiều (dòng 128–130, bản văn trong ứng dụng)'
  )
  assert.match(readerRangeText({ start: 129, end: 129 }), /dòng 129, bản văn trong ứng dụng/)
})

test('reader links reject ambiguous or malformed ranges and keep legitimate search settings', () => {
  for (const fragment of [
    'from=0&to=40',
    'from=41&to=40',
    'from=1&to=3258',
    'from=1.5&to=20',
    'from=1&to=2e2',
    'from=1',
    'to=2',
    'from=1&from=3&to=4',
    'from=1&to=4&to=5',
  ]) {
    const search = readReaderLocation(new URLSearchParams(fragment + '&q=abc&match=exact'), 129)
    assert.equal(search.range, null)
    assert.equal(readerHref(search), '/full?q=abc&match=exact')
    const plain = readReaderLocation(new URLSearchParams(fragment), 129)
    assert.deepEqual(plain, readerAtLine(129))
  }
})

test('links round-trip scoped pages, accented terms and exact line positions without unknown fields', () => {
  for (const fragment of [
    'from=40&to=120&page=2',
    'from=1&to=3257&q=người&match=exact&page=4',
    'from=128&to=130&q=129',
    'from=2&to=3&match=word',
    'q=trăm+năm&match=exact',
    'line=3257',
    'match=exact&line=129',
  ]) {
    const location = readReaderLocation(new URLSearchParams(fragment + '&draft=omit'), 42)
    const link = readerHref(location)
    assert.equal(link.includes('draft'), false)
    const restored = readReaderLocation(new URL(link, 'https://example.org').searchParams, 301)
    assert.deepEqual(restored, location)
  }
  assert.equal(readReaderLocation(new URLSearchParams('from=1&to=41&page=-4'), 721).page, 0)
  assert.equal(readReaderLocation(new URLSearchParams('from=1&to=41&line=41'), 721).highlight, null)
  assert.equal(readerAtLine(3257).page, 81)
})
