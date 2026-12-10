import assert from 'node:assert/strict'
import test from 'node:test'
import { citationLines, inspectCitation } from '../lib/citation-ledger'

const parts = [{ start: 1, end: 5 }]
const [a, b, c, d, e] = citationLines(parts)

test('one omitted citation line leaves subsequent wording aligned', () => {
  const result = inspectCitation(parts, [a, c.normalize('NFD'), d, e].join('\n'))
  assert.deepEqual(
    result.map(row => row.result),
    ['exact', 'different', 'spacing', 'exact', 'exact']
  )
  assert.equal(result[1].expected, b)
  assert.equal(result[1].actual, undefined)
})

test('a pasted addition and a changed tone retain their separate source positions', () => {
  const inserted = 'Một câu thêm riêng'
  const changed = b.replace('tài', 'tai')
  const result = inspectCitation(parts, [a, changed, c, inserted, d, e].join('\n'))
  assert.deepEqual(
    result.map(row => row.result),
    ['exact', 'different', 'exact', 'different', 'exact', 'exact']
  )
  assert.deepEqual(result[1], { expected: b, actual: changed, result: 'different' })
  assert.deepEqual(result[3], { expected: undefined, actual: inserted, result: 'different' })
})

test('typographical spacing remains visible in the comparison', () => {
  const actual = ' ' + a + ' '
  assert.deepEqual(inspectCitation([{ start: 1, end: 1 }], actual), [
    { expected: a, actual, result: 'spacing' },
  ])
})
