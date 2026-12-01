import test from 'node:test'
import assert from 'node:assert/strict'
import {
  catalogue,
  defaultFilters,
  fillerWords,
  indexPatternLines,
  neighbourEvidence,
  neighbours,
  patternCsv,
  patternLines,
  patternRange,
  perThousand,
  positionProfile,
  quotation,
  rankPatterns,
  recurrence,
  relativeGap,
  span,
  validateSettings,
  type Settings,
} from '../lib/word-patterns'

const source = indexPatternLines([
  { id: 10, text: 'Hoa, hoa hoa đào trắng.' },
  { id: 80, text: 'Hoa đào hoa rụng hoa.' },
  { id: 81, text: 'Hòa đào trên lá.' },
  { id: 91, text: 'Đào trắng.' },
])
const both: Settings = { a: { start: 10, end: 80 }, b: { start: 81, end: 91 }, size: 2, hole: 0 }

test('counts overlapping n-grams in individual source lines, with independent corpus windows', () => {
  const report = catalogue(both, source)
  assert.deepEqual(report.windows, { a: 8, b: 4 })
  const repeats = report.rows.find(row => row.phrase === 'hoa hoa')!
  assert.deepEqual(
    repeats.a.hits.map(hit => hit.first),
    [0, 1]
  )
  assert.equal(repeats.a.covered, 1)
  assert.deepEqual(repeats.b.hits, [])
  assert.deepEqual(
    report.rows.find(row => row.phrase === 'hoa đào')?.a.hits.map(h => h.line.id),
    [10, 80]
  )
  assert.ok(report.rows.find(row => row.phrase === 'hòa đào'))
  assert.ok(!report.rows.find(row => row.phrase === 'lá đào'))
  assert.deepEqual(catalogue({ ...both, size: 5 }, source).windows, { a: 2, b: 0 })
  assert.equal(perThousand(4, 0), null)
  assert.equal(relativeGap(repeats, report.windows), 250)
})
test('verifies source ordering, legal hole and length, and measured windows of the combined line', () => {
  for (const bad of [
    { a: { start: 80, end: 10 } },
    { b: { start: 80, end: 999 } },
    { hole: 1 },
    { hole: 2 },
    { size: 1 },
    { size: 6 },
    { size: 3.5 },
  ])
    assert.ok(validateSettings({ ...both, ...bad }, source))
  for (const size of [2, 3, 4, 5]) {
    const actual = catalogue({ a: { start: 129, end: 129 }, b: null, size, hole: 0 })
    assert.equal(actual.windows.a, 14 - size + 1)
    assert.ok(actual.rows.every(row => row.a.hits.every(hit => hit.line.id === 129)))
  }
  assert.equal(validateSettings({ ...both, hole: 2, size: 3 }, source), '')
  assert.ok(patternLines.length > 3000)
})
test('ranks repeated phrases by coverage or source span and measures a same-line return at zero', () => {
  const report = catalogue(both, source)
  const repeated = rankPatterns(report, defaultFilters)
  assert.deepEqual(
    repeated.map(row => row.phrase),
    ['hoa đào', 'hoa hoa'].sort((a, b) => a.localeCompare(b, 'vi'))
  )
  assert.equal(rankPatterns(report, { ...defaultFilters, rank: 'span' })[0].phrase, 'hoa đào')
  assert.equal(
    rankPatterns(report, { ...defaultFilters, lines: 2, rank: 'coverage' })[0].phrase,
    'hoa đào'
  )
  const shared = rankPatterns(report, { ...defaultFilters, count: 1, scope: 'shared' })
  assert.deepEqual(
    shared.map(row => row.phrase),
    ['đào trắng']
  )
  const term = rankPatterns(report, {
    ...defaultFilters,
    count: 1,
    contains: 'HOÀ'.normalize('NFD'),
  })
  assert.deepEqual(term, [])
  assert.deepEqual(
    rankPatterns(report, { ...defaultFilters, count: 1, contains: 'HÒA'.normalize('NFD') }).map(
      row => row.phrase
    ),
    ['hòa đào']
  )
  const oneRange = catalogue({ ...both, b: both.a }, source)
  assert.ok(
    rankPatterns(oneRange, { ...defaultFilters, count: 3 }).every(row => row.a.hits.length >= 3)
  )
  const phrase = repeated.find(row => row.phrase === 'hoa hoa')!
  assert.equal(span(phrase.a), 0)
  assert.equal(recurrence(phrase.a)?.nearest.distance, 0)
  const across = repeated.find(row => row.phrase === 'hoa đào')!
  assert.equal(span(across.a), 1)
  assert.equal(recurrence(across.a)?.widest.to.line.id, 80)
  assert.equal(recurrence(phrase.b), null)
})
test('normalizes comparative ranking by genuine available windows, including unequal lengths', () => {
  const report = catalogue(both, source)
  const a = rankPatterns(report, { ...defaultFilters, count: 1, rank: 'gain' })
  const b = rankPatterns(report, { ...defaultFilters, count: 1, rank: 'loss' })
  assert.ok(relativeGap(a[0], report.windows)! > 0)
  assert.ok(relativeGap(b[0], report.windows)! < 0)
  const onlyB = rankPatterns(report, { ...defaultFilters, count: 1, scope: 'b' })
  assert.ok(onlyB.length && onlyB.every(row => row.b.covered && !row.a.covered))
  const onlyA = rankPatterns(report, { ...defaultFilters, count: 1, scope: 'a' })
  assert.ok(onlyA.length && onlyA.every(row => row.a.covered && !row.b.covered))
  assert.equal(relativeGap(a[0], { a: 9, b: 0 }), null)
})
test('groups frames by chosen slot and separates original fillers plus boundary position profiles', () => {
  const report = catalogue({ ...both, size: 3, hole: 2 }, source)
  const frame = report.rows.find(r => r.phrase === 'hoa □ hoa')!
  assert.deepEqual(fillerWords(frame.a, 2), [
    ['đào', 1],
    ['hoa', 1],
    ['rụng', 1],
  ])
  assert.deepEqual(positionProfile(frame.a), { opening: 2, inside: 0, ending: 1, whole: 0 })
  const exact = catalogue(both, source).rows.find(r => r.phrase === 'đào trắng')!
  assert.deepEqual(positionProfile(exact.b), { opening: 0, inside: 0, ending: 0, whole: 1 })
})
test('occurrence support counts each collocate once per anchor while slots and distances count repeats', () => {
  const line = indexPatternLines([{ id: 19, text: 'Hoa hoa, lá biếc hoa hoa.' }])
  const report = catalogue({ ...both, a: { start: 19, end: 19 }, b: null }, line)
  const anchor = report.rows.find(r => r.phrase === 'lá biếc')!.a
  const nearby = neighbours(anchor, 4, 'both')
  assert.equal(nearby.slots, 4)
  assert.deepEqual(nearby.words[0], { word: 'hoa', support: 1, count: 4, distanceSum: 6 })
  assert.deepEqual(neighbourEvidence(anchor, 'hoa', 2, 'left')[0].offsets, [-1, -2])
  assert.deepEqual(neighbourEvidence(anchor, 'hoa', 1, 'right')[0].offsets, [1])
  assert.deepEqual(neighbourEvidence(anchor, 'lá', 3, 'both'), [])
  assert.deepEqual(quotation(anchor.hits[0], 1), { left: 'hoa, ', match: 'lá biếc', right: ' hoa' })
  const complete = quotation(anchor.hits[0], 8)
  assert.equal(complete.left + complete.match + complete.right, line[0].text)
  const joined = indexPatternLines([{ id: 1, text: 'Mắt, môi hồng' }])
  assert.equal(quotation({ line: joined[0], first: 0, size: 2 }, 2).match, 'Mắt, môi')
})
test('exports every ranked row with exact range, comparative denominator, attribution and Vietnamese characters', () => {
  const report = catalogue(both, source)
  const rows = rankPatterns(report, { ...defaultFilters, count: 1 })
  const csv = patternCsv(rows, report)
  assert.ok(csv.startsWith('\uFEFF'))
  assert.equal(csv.split('\r\n').length, rows.length + 1)
  assert.ok(csv.includes('"Nguyễn Du, Truyện Kiều","Bản văn trong ứng dụng","10–80","81–91"'))
  assert.ok(csv.includes('"hoa hoa","2","1","8","0","0","4","250.000"'))
})

test('catalogue links accept arbitrary edition spans and resolve open ends in edition order', () => {
  assert.deepEqual(patternRange('120', '240'), { start: 120, end: 240 })
  assert.deepEqual(patternRange('120', null), { start: 120, end: 3257 })
  assert.deepEqual(patternRange('', '240'), { start: 1, end: 240 })
  assert.deepEqual(patternRange(null, null), { start: 1, end: 3257 })
  for (const [from, to] of [
    ['40', '39'],
    ['1e2', '240'],
    ['0', '40'],
    ['129', '9999'],
  ]) {
    assert.equal(patternRange(from, to), null)
  }
})
