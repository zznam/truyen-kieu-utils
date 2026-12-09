import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addDossier,
  addFinding,
  auditComparison,
  compareWording,
  comparisonFile,
  comparisonHref,
  comparisonLanding,
  comparisonRange,
  comparisonSource,
  coverageRows,
  editEvidence,
  editFinding,
  emptyComparison,
  linkFinding,
  MAX_DOSSIERS,
  MAX_EVIDENCE,
  moveSource,
  parseComparison,
  pinSource,
  readComparisonFile,
  removeDossier,
  unpinSource,
  type ComparisonDossier,
} from '@/lib/explanation-comparison'
import { comparisonReport, printableComparison } from '@/lib/explanation-comparison-report'

const dossier: ComparisonDossier = {
  id: 'opening',
  title: 'Lời mở đầu',
  createdOn: '2026-12-10',
  range: { start: 1, end: 6 },
  evidence: [],
  findings: [],
}

function linkedDossier() {
  let item = addFinding(dossier, 'mang')
  item = pinSource(item, 'historical:2')
  item = pinSource(item, 'verse:2')
  item = editEvidence(item, 'historical:2', { note: 'Ghi chú kín', role: 'question' })
  item = editFinding(item, 'mang', finding => ({
    ...finding,
    text: 'Cách viết “mạng” <đối chứng>',
    state: 'contested',
  }))
  return linkFinding(item, 'mang', 'historical:2', true)
}

test('only uniquely aligned historical notes enter the source table', () => {
  const rows = coverageRows({ start: 2, end: 3 })
  assert.deepEqual(
    rows.map(row => row.verse.id),
    [2, 3]
  )
  assert.deepEqual(rows[0].historical, [])
  assert.deepEqual(rows[1].historical, ['historical:3'])
  assert.ok(rows[1].modern.includes('term:3-bể-dâu'))
  assert.equal(comparisonSource('historical:2')?.unaligned, true)
  assert.equal(comparisonSource('historical:3')?.unaligned, false)
  assert.equal(comparisonSource('verse:002'), null)
})

test('public landings reject invalid ranges and only use aligned notes as line anchors', () => {
  assert.deepEqual(comparisonRange('2', '41'), { start: 2, end: 41 })
  for (const [from, to] of [
    ['2', '42'],
    ['8', '5'],
    ['1', '9999'],
    ['0x2', '8'],
    [null, '3'],
  ]) {
    assert.equal(comparisonRange(from, to), null)
  }
  assert.deepEqual(comparisonLanding(null, null, '3').range, { start: 3, end: 3 })
  assert.deepEqual(comparisonLanding(null, null, '2').range, dossier.range)
  assert.equal(comparisonLanding(null, null, '2').note, 2)
  assert.equal(comparisonLanding(null, null, '699').invalid, true)
  assert.equal(comparisonHref(dossier.range), '/explanations?view=compare&from=1&to=6')
})

test('uses the historical verse for spelling comparison and preserves tones by default', () => {
  const source = comparisonSource('verse:2')!
  const archive = comparisonSource('historical:2')!
  const written = compareWording(source, archive, true)
  const folded = compareWording(source, archive, false)
  assert.deepEqual(written.leftOnly, ['mệnh'])
  assert.deepEqual(written.rightOnly, ['mạng'])
  assert.ok(written.shared.includes('chữ'))
  assert.ok(folded.shared.includes('chu'))
  assert.ok(!written.rightOnly.includes('hữu'))
})

test('keeps source references valid through reordering, unlinking, and removal', () => {
  let item = linkedDossier()
  item = linkFinding(item, 'mang', 'historical:2', true)
  assert.deepEqual(item.findings[0].sources, ['historical:2'])
  item = linkFinding(item, 'mang', 'term:3-bể-dâu', true)
  assert.deepEqual(item.findings[0].sources, ['historical:2'])
  item = moveSource(item, 'historical:2', 1)
  assert.deepEqual(
    item.evidence.map(row => row.source),
    ['verse:2', 'historical:2']
  )
  assert.deepEqual(auditComparison(item), { blank: 0, uncited: 0, unused: 1, unaligned: 1 })
  item = unpinSource(item, 'historical:2')
  assert.deepEqual(item.findings[0].sources, [])
  assert.deepEqual(auditComparison(item), { blank: 0, uncited: 1, unused: 1, unaligned: 0 })
  assert.deepEqual(readComparisonFile(JSON.parse(comparisonFile(item))), item)
})

test('rejects unknown, duplicate, dangling, and oversized imported data', () => {
  const value = JSON.parse(comparisonFile(linkedDossier()))
  assert.deepEqual(readComparisonFile(value), value.dossier)
  assert.equal(readComparisonFile({ ...value, version: 2 }), null)
  assert.equal(readComparisonFile({ ...value, dossier: { ...value.dossier, evidence: [] } }), null)
  const evidence = value.dossier.evidence[0]
  for (const entries of [
    [evidence, evidence],
    [{ ...evidence, source: 'historical:999' }],
    [{ ...evidence, note: 'X'.repeat(601) }],
    Array.from({ length: MAX_EVIDENCE + 1 }, (_, i) => ({ ...evidence, source: `verse:${i + 1}` })),
  ]) {
    const input = { ...value, dossier: { ...value.dossier, evidence: entries, findings: [] } }
    assert.equal(readComparisonFile(input), null)
  }
})

test('preserves distinct dossiers and validates the persisted active selection', () => {
  let shelf = emptyComparison()
  for (let i = 0; i < MAX_DOSSIERS; i++) {
    shelf = addDossier(shelf, { ...dossier, id: `copy-${i}` })
  }
  assert.strictEqual(addDossier(shelf, dossier), shelf)
  assert.equal(parseComparison({ ...shelf, active: 'unknown' }), null)
  assert.deepEqual(parseComparison(shelf), shelf)
  const active = shelf.dossiers.at(-1)!
  shelf = removeDossier(shelf, active.id)
  assert.equal(shelf.active, `copy-${MAX_DOSSIERS - 2}`)
})

test('attributes exports, opts in to findings, and escapes authored HTML', () => {
  const item = linkedDossier()
  const report = comparisonReport(item, false)
  assert.match(report, /Trương Vĩnh Ký.*1911/)
  assert.match(report, /Nguyễn Du, Truyện Kiều/)
  assert.match(report, /Chưa có dòng trùng duy nhất/)
  assert.doesNotMatch(report, /Ghi chú kín|<đối chứng>/)

  const ordered = moveSource(item, 'historical:2', 1)
  assert.match(
    comparisonReport(ordered, true),
    /Cần đối chứng · Cách viết “mạng” <đối chứng> \[2\]/
  )
  const html = printableComparison({ ...ordered, title: '<script>bad</script>' }, true)
  assert.match(html, /&lt;script&gt;bad&lt;\/script&gt;/)
  assert.match(html, /&lt;đối chứng&gt;/)
  assert.doesNotMatch(html, /<script>|Ghi chú kín/)
})
