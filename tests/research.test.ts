import assert from 'node:assert/strict'
import test from 'node:test'
import { verses } from '../lib/kieu'
import {
  defaultQuery,
  matchParts,
  queryIssue,
  readQuery,
  researchCsv,
  researchPath,
  searchCorpus,
  sortedHits,
  vocabularyProfile,
  type ResearchQuery,
} from '../lib/research'
import {
  emptyShelf,
  evidenceMatches,
  evidenceText,
  NOTE_LIMIT,
  parseShelf,
  pinEvidence,
  saveEvidenceNote,
  SHELF_LIMIT,
} from '../lib/research-shelf'

function search(changes: Partial<ResearchQuery>) {
  return searchCorpus({ ...defaultQuery, ...changes })
}
test('phrase spans preserve punctuation, accents and source order', () => {
  const hit = search({ a: 'TRĂM, NĂM'.normalize('NFD'), b: 'năm', from: '1', to: '1' }).hits[0]
  assert.deepEqual(hit.a, [{ start: 0, end: 2 }])
  assert.deepEqual(hit.b, [{ start: 1, end: 2 }])
  assert.equal(
    matchParts(hit)
      .map(part => part.text)
      .join(''),
    verses[0].text
  )
  assert.equal(matchParts(hit).find(part => part.group === 'AB')?.text, 'năm')
  assert.equal(search({ a: 'tram nam', from: '1', to: '1' }).hits.length, 0)
  assert.equal(search({ a: 'tram nam', accents: 'loose', from: '1', to: '1' }).hits.length, 1)
  assert.equal(
    search({ a: 'tră', match: 'prefix', position: 'start', from: '1', to: '1' }).hits.length,
    1
  )
  assert.equal(search({ a: 'trăm', position: 'end', from: '1', to: '1' }).hits.length, 0)
  assert.equal(search({ a: 'người ta', position: 'end', from: '1', to: '1' }).hits.length, 1)
})

test('comparison partitions, exclusions, editorial length and frequency denominators are consistent', () => {
  const q = { a: 'chữ', b: 'tài', from: '1', to: '4' }
  const all = search(q)
  assert.equal(all.totals.eligible, 4)
  assert.equal(all.totals.aHits, 2)
  assert.equal(all.totals.aLines, 1)
  assert.equal(all.totals.both, 1)
  assert.deepEqual(
    search({ ...q, relation: 'both' }).hits.map(hit => hit.line.verse.id),
    [2]
  )
  assert.equal(search({ ...q, relation: 'b-only' }).hits.length, 0)
  assert.equal(search({ ...q, exclude: 'ghét nhau' }).totals.eligible, 3)
  assert.equal(search({ ...q, length: '6' }).hits.length, 0)
  assert.equal(search({ ...q, length: '8' }).hits.length, 1)
  assert.equal(search({ a: 'a', from: '129', to: '129', length: 'other' }).totals.eligible, 1)
  const broader = { a: 'hoa', b: 'trăng' } as const
  assert.equal(
    search(broader).hits.length,
    ['both', 'a-only', 'b-only'].reduce(
      (sum, relation) =>
        sum + search({ ...broader, relation: relation as ResearchQuery['relation'] }).hits.length,
      0
    )
  )
})
test('source bins cover each selected line once; zoom reproduces each marginal count', () => {
  for (const size of [1, 3, 8, 9, 37, 121]) {
    const q = { a: 'người', b: 'ta', from: '1', to: String(size), length: '6' as const }
    const { bins, totals } = search(q)
    assert.equal(
      bins.reduce((sum, bin) => sum + bin.eligible, 0),
      totals.eligible
    )
    assert.equal(bins[0].from, 1)
    assert.equal(bins.at(-1)!.to, size)
    bins.forEach((bin, i) => {
      if (i) assert.equal(bins[i - 1].to + 1, bin.from)
      const zoom = search({ ...q, from: String(bin.from), to: String(bin.to) })
      assert.deepEqual(
        [bin.a, bin.b, bin.both],
        [zoom.totals.aLines, zoom.totals.bLines, zoom.totals.both]
      )
    })
  }
})
test('profiles count adjacent tokens per occurrence without crossing a source line', () => {
  const { hits } = search({ a: 'chữ', from: '2', to: '2' })
  assert.deepEqual(vocabularyProfile(hits, 'a', 'forms'), [['chữ', 2]])
  assert.deepEqual(vocabularyProfile(hits, 'a', 'before'), [['tài', 1]])
  assert.deepEqual(
    new Map(vocabularyProfile(hits, 'a', 'after')),
    new Map([
      ['tài', 1],
      ['mệnh', 1],
    ])
  )
  const many = search({ a: 'chữ' }).hits
  assert.deepEqual(
    sortedHits(many, 'reverse').map(hit => hit.line.verse.id),
    many.map(hit => hit.line.verse.id).reverse()
  )
  assert.ok(sortedHits(many, 'repeats')[0].a.length >= 2)
})
test('query links round trip, invalid ranges fail closed and CSV retains source and conditions', () => {
  const query: ResearchQuery = {
    ...defaultQuery,
    a: 'chữ',
    b: 'mệnh',
    relation: 'both',
    from: '1',
    to: '4',
    match: 'prefix',
  }
  assert.deepEqual(readQuery(new URL(researchPath(query), 'http://localhost').searchParams), query)
  assert.equal(readQuery(new URLSearchParams('position=bad')).position, 'any')
  for (const bad of [{ from: '4', to: '3' }, { to: '999999' }, { a: '()' }, { b: '?' }]) {
    assert.ok(queryIssue({ ...query, ...bad }))
    assert.equal(search({ ...query, ...bad }).hits.length, 0)
  }
  const csv = researchCsv(searchCorpus(query).hits, query)
  assert.match(csv, /Nguyễn Du, Truyện Kiều/)
  assert.ok(csv.includes(researchPath(query)))
  assert.ok(csv.includes(verses[1].text))
})
test('evidence retains notes, rejects stale and duplicate source IDs, and exports attribution', () => {
  const shelf = pinEvidence(emptyShelf(), 2)
  assert.equal(pinEvidence(shelf, 2), shelf)
  assert.equal(pinEvidence(shelf, -1), shelf)
  const annotated = saveEvidenceNote(shelf, 2, 'Định mệnh')
  assert.deepEqual(parseShelf(JSON.parse(JSON.stringify(annotated))), annotated)
  assert.equal(evidenceMatches(annotated, 'dinh menh').length, 1)
  assert.equal(evidenceMatches(annotated, '2').length, 1)
  assert.equal(evidenceMatches(annotated, 'không thấy').length, 0)
  assert.match(evidenceText(annotated), /Nguyễn Du, Truyện Kiều.*dòng 2.*\nGhi chú: Định mệnh/)
  assert.equal(parseShelf({ ...annotated, items: [...annotated.items, ...annotated.items] }), null)
  assert.equal(parseShelf({ version: 1, items: [{ id: -1, note: '' }] }), null)
  assert.equal(saveEvidenceNote(annotated, 2, 'x'.repeat(NOTE_LIMIT + 1)), annotated)
  let full = emptyShelf()
  for (const verse of verses.slice(0, SHELF_LIMIT)) full = pinEvidence(full, verse.id)
  assert.equal(pinEvidence(full, verses[SHELF_LIMIT].id), full)
})

test('keyword-in-context rows preserve punctuation and show each repeated phrase', async () => {
  const { concordanceRows } = await import('../lib/research')
  const hits = search({ a: 'chữ', from: '2', to: '2' }).hits
  const rows = concordanceRows(hits, 'a', 'source')
  assert.equal(rows.length, 2)
  assert.ok(rows.every(row => row.left + row.match + row.right === verses[1].text))
  const ordered = concordanceRows(hits, 'a', 'right')
  assert.deepEqual(
    ordered.map(row => row.nearestRight),
    ['mệnh', 'tài']
  )
})
