import assert from 'node:assert/strict'
import test from 'node:test'
import { excerpt } from '../lib/reading-room'
import {
  addAnchor,
  agreement,
  alignLines,
  buildLoci,
  compareText,
  groups,
  isVariant,
  tokenDiff,
  validAnchors,
  variantKind,
  type Witness,
} from '../lib/collation-align'
import {
  acceptedText,
  addDossier,
  apparatus,
  CASE_LIMIT,
  decide,
  decisionState,
  editDossier,
  editedEdition,
  emptyCollation,
  filterLoci,
  locusList,
  newDossier,
  parallelCsv,
  parseCollation,
  transcript,
  writeWitness,
} from '../lib/collation'

const d = newDossier('Bốn dòng đầu', { start: 1, end: 4 }, 'a1')!
const base = excerpt(d)
const text = base.map(v => v.text)
function witness(id: string, siglum: string, lines: string[]): Witness {
  return { id, siglum, lines, citation: 'Bản thử ' + siglum, anchors: [] }
}
test('line alignment preserves insertions, omissions, trailing text and all attested source IDs', () => {
  const a = witness('a', 'A', ['Lời mở thêm', text[0], text[2], text[3], 'Lời kết thêm'])
  const loci = buildLoci(base, [a])
  assert.deepEqual(
    loci.map(l => [l.key, l.readings.a.row]),
    [
      ['i0-0', 1],
      ['b1', 2],
      ['b2', null],
      ['b3', 3],
      ['b4', 4],
      ['i4-0', 5],
    ]
  )
  assert.equal(loci[0].label, 'Trước dòng 1 · thêm 1')
  assert.equal(loci.at(-1)?.label, 'Sau dòng 4 · thêm 1')
  assert.equal(loci[2].base, text[1])
  assert.equal(
    tokenDiff(null, 'Lời mở')
      .map(p => p.text)
      .join(''),
    'Lời mở'
  )
  const combined = newDossier('Dòng gộp', { start: 128, end: 130 }, 'a2')!
  assert.deepEqual(
    locusList(combined).map(l => l.source),
    [128, 129, 130]
  )
})
test('ordered manual anchors are enforced in both sources and can override an automatic pairing', () => {
  const a = witness('a', 'A', [...text])
  assert.equal(addAnchor(base, a, { line: 100, row: 1 }), null)
  a.anchors = addAnchor(base, a, { line: 1, row: 2 })!
  assert.ok(alignLines(base, a).some(u => u.base === 0 && u.row === 1))
  assert.equal(addAnchor(base, a, { line: 2, row: 1 }), null)
  assert.equal(addAnchor(base, a, { line: 1, row: 2 }), null)
  assert.equal(validAnchors(base, 4, [{ line: 1, row: 5 }]), false)
})
test('diplomatic, typographic and accent-insensitive collation preserve the original witnesses and count actual agreement', () => {
  const a = witness('a', 'A', [text[0].toLocaleUpperCase('vi'), text[1], text[2], text[3]])
  const b = witness('b', 'B', ['Trăm năm trong coi ngươi ta,', text[1], text[2], text[3]])
  const rows = buildLoci(base, [a, b])
  assert.equal(groups(rows[0], [a, b], 'diplomatic').length, 2)
  assert.equal(groups(rows[0], [a, b], 'loose').length, 1)
  assert.equal(isVariant(rows[0], 'spelling'), true)
  assert.deepEqual(agreement(rows, 'a', 'b', 'loose'), { same: 4, total: 4 })
  assert.equal(variantKind(text[0], a.lines[0]), 'layout')
  assert.equal(variantKind(text[0], b.lines[0]), 'diacritics')
  assert.equal(compareText('lệ'.normalize('NFD'), 'diplomatic'), 'lệ')
  assert.equal(variantKind(null, 'Thêm'), 'added')
  assert.equal(variantKind('Lời', null), 'omitted')
  const parts = tokenDiff('Kìa, hoa nở!', 'Kìa, lá nở.')
  assert.equal(
    parts
      .filter(p => p.kind !== 'add')
      .map(p => p.text)
      .join(''),
    'Kìa, hoa nở!'
  )
  assert.equal(
    parts
      .filter(p => p.kind !== 'del')
      .map(p => p.text)
      .join(''),
    'Kìa, lá nở.'
  )
})
test('editorial decisions support explicit gaps, conjectures and pending questions; changed evidence reopens the decision without losing its note', () => {
  const a = witness('a', 'A', [text[1], text[2], text[3]])
  let current = writeWitness(d, a)!
  const l = locusList(current)[0]
  current = decide(current, l, 'a', '', 'Bản A khuyết dòng mở đầu')!
  assert.equal(acceptedText(l, current.decisions[0]), null)
  assert.ok(!editedEdition(current, locusList(current)).includes('[Dòng 1]'))
  assert.equal(decide(current, l, 'conjecture', '  ', 'ý'), null)
  const custom = decide(current, l, 'conjecture', 'Một lời thử', 'Ý kiến')!
  assert.equal(acceptedText(l, custom.decisions[0]), 'Một lời thử')
  const open = decide(current, l, 'question', '', 'Để kiểm tra')!
  assert.equal(decisionState(l, open.decisions[0]), 'question')
  current = writeWitness(current, { ...a, lines: text })!
  const updated = locusList(current)
  assert.equal(decisionState(updated[0], current.decisions[0]), 'stale')
  assert.equal(acceptedText(updated[0], current.decisions[0]), text[0])
  assert.equal(filterLoci(current, updated, 'diplomatic', 'stale', 'khuyet dong').length, 1)
  assert.match(apparatus(current, updated, 'diplomatic'), /Cần xét lại · Bản A khuyết/)
})
test('apparatus groups sigla, attributes the edition and keeps machine-readable alignment distinct from the reading text', () => {
  const a = witness('a', 'A', [text[0], '=2+2', text[2], text[3]])
  const b = witness('b', 'B', [text[0], '=2+2', text[2], text[3]])
  const current = writeWitness(writeWitness(d, a)!, b)!
  const rows = locusList(current)
  assert.ok(apparatus(current, rows, 'diplomatic').includes('=2+2 [A, B]'))
  assert.match(editedEdition(current, rows), /Nguyễn Du, Truyện Kiều/)
  assert.ok(parallelCsv(current, rows).includes('"\'=2+2"'))
  assert.equal(filterLoci(current, rows, 'diplomatic', 'divided', '').length, 0)
  assert.equal(filterLoci(current, rows, 'diplomatic', 'open', '').length, 1)
})
test('bounded saved dossiers validate source ranges, unique sigla, anchor order, text limits and version', () => {
  assert.deepEqual(transcript('a\r\n\r\n b '), ['a', ' b '])
  assert.equal(transcript('a'.repeat(241)), null)
  assert.equal(transcript(Array(61).fill('a').join('\n')), null)
  assert.equal(newDossier('T', { start: 1, end: 41 }, 'a'), null)
  const a = witness('a', 'A', text)
  const current = writeWitness(d, a)!
  assert.equal(writeWitness(current, witness('b', 'a', text)), null)
  const store = addDossier(emptyCollation(), current)
  assert.deepEqual(parseCollation(store), store)
  assert.equal(
    editDossier(store, d.id, old => old),
    store
  )
  for (const corrupted of [
    { ...store, version: 2 },
    { ...store, cases: [current, current] },
    { ...store, cases: [{ ...current, witnesses: [{ ...a, anchors: [{ line: 1, row: 5 }] }] }] },
  ])
    assert.equal(parseCollation(corrupted), null)
  let full = emptyCollation()
  for (let n = 1; n <= CASE_LIMIT; n++) full = addDossier(full, { ...d, id: 'f' + n })
  assert.equal(addDossier(full, d), full)
})

test('the full reading-room range supports all forty source lines plus interpolations', () => {
  const d = newDossier('Cả đoạn', { start: 1, end: 40 }, 'ace')!
  const rows = excerpt(d).map(v => v.text)
  const w = witness('a', 'A', ['Câu thêm', ...rows])
  const dossier = writeWitness(d, w)!
  const loci = locusList(dossier)
  assert.equal(loci.length, 41)
  assert.equal(loci[0].base, null)
  assert.equal(loci.at(-1)?.source, 40)
  assert.ok(parseCollation(addDossier(emptyCollation(), dossier)))
})
