import test from 'node:test'
import assert from 'node:assert/strict'
import {
  allLines,
  byId,
  compareScans,
  emptyPins,
  findScans,
  joinVerses,
  octaveCadence,
  outgoing,
  parsePins,
  PIN_LIMIT,
  queryError,
  scanReport,
  scans,
  scanStats,
  scanVerse,
  syllableTone,
  togglePin,
  tones,
} from '../lib/prosody'
import { buildDrill } from '../lib/prosody-practice'

test('reads six lexical tones from composed and decomposed vowels, retaining vowel quality', () => {
  const forms = ['đưa', 'đừa', 'đứa', 'đửa', 'đữa', 'đựa']
  assert.deepEqual(forms.map(syllableTone), tones)
  assert.deepEqual(
    forms.map(word => syllableTone(word.normalize('NFD'))),
    tones
  )
  const scan = scanVerse({ id: 80001, text: forms.join(', ').normalize('NFD') })
  assert.equal(scan.pattern, 'BBTTTT')
  assert.equal(scan.sounds.length, 6)
  assert.ok(scan.sounds.every(sound => sound.ending === 'ưa'))
  assert.deepEqual(
    scan.deviations.map(s => s.position),
    [6]
  )
})

test('meter follows word counts, including the unsplit source line and an odd-numbered octave', () => {
  const irregular = scans[byId.get(129)!]
  assert.equal(irregular.sounds.length, 14)
  assert.equal(irregular.deviations.length, 0)
  assert.equal(octaveCadence(irregular), null)
  assert.equal(outgoing[byId.get(129)! - 1], null)
  assert.equal(outgoing[byId.get(129)!], null)
  assert.equal(scans.at(-1)?.sounds.length, 8)
  assert.equal(outgoing.at(-1), null)
  assert.equal(octaveCadence(scans[1]), 'khác thanh bằng')
  assert.equal(
    octaveCadence(scanVerse({ id: 9, text: 'Gió đưa hương cỏ về nhà qua đồi' })),
    'cùng thanh bằng'
  )
  assert.equal(
    octaveCadence(scanVerse({ id: 8, text: 'ta ta ta ta ta tạ ta tà' })),
    'có thanh trắc'
  )
})

test('joins only adjacent compatible lengths and retains differing written keys', () => {
  const first = joinVerses(scans[0], scans[1])!
  assert.deepEqual(
    [first.kind, first.left.word, first.right.word, first.matches],
    ['Vần lưng', 'ta', 'là', true]
  )
  const bridge = joinVerses(scans[1], scans[2])!
  assert.deepEqual(
    [bridge.kind, bridge.left.position, bridge.left.ending, bridge.right.ending, bridge.matches],
    ['Vần chân nối cặp', 8, 'au', 'âu', false]
  )
  assert.equal(joinVerses(scans[0], scans[2]), null)
})

test('combines scope, length, full wildcard mask, exact positional tone and written ending', () => {
  const q = { ...allLines, start: 1, end: 4 }
  assert.deepEqual(
    findScans({ ...q, shape: '6', mask: 'bb?t??', position: 5, tone: 'huyền', ending: 'nhà' }).map(
      l => l.id
    ),
    [1]
  )
  assert.deepEqual(
    findScans({ ...q, shape: '8', observation: 'different' }).map(l => l.id),
    [2]
  )
  assert.deepEqual(
    findScans({ ...q, end: 1, observation: 'same' }).map(l => l.id),
    [1]
  )
  assert.deepEqual(findScans({ ...q, mask: 'BT' }), [])
  assert.deepEqual(
    findScans({ ...allLines, shape: 'other' }).map(l => l.id),
    [129]
  )
  assert.deepEqual(
    findScans({ ...allLines, start: 127, end: 130, observation: 'unlinked' }).map(l => l.id),
    [128, 129]
  )
  assert.ok(
    findScans({ ...allLines, observation: 'deviation' }).every(
      line => line.regular && line.deviations.length
    )
  )
  for (const invalid of [
    { mask: 'BB*' },
    { mask: '?'.repeat(33) },
    { start: 0 },
    { end: -4 },
    { start: 4, end: 1 },
    { position: 33 },
    { ending: 'bờ hồ' },
    { ending: '!!!' },
  ]) {
    assert.ok(queryError({ ...q, ...invalid }))
    assert.deepEqual(findScans({ ...q, ...invalid }), [])
  }
})

test('distribution and comparison distinguish unavailable slots from different tones', () => {
  const subset = scans.slice(0, 2)
  const stats = scanStats(subset, 8)
  assert.equal(stats.total, 14)
  assert.equal(stats.counts.ngang, 5)
  assert.equal(stats.counts.ngã, 3)
  assert.deepEqual([stats.level, stats.eligible], [1, 1])
  assert.deepEqual(stats.frequent, [
    ['a', 1],
    ['au', 1],
  ])
  const compared = compareScans(scans[0], scans[1])
  assert.deepEqual(
    compared.map(row => row.relation),
    [
      'khác nhóm',
      'cùng nhóm',
      'khác nhóm',
      'cùng nhóm',
      'khác nhóm',
      'cùng nhóm',
      'thiếu đối phần',
      'thiếu đối phần',
    ]
  )
  assert.ok(compareScans(scans[0], scans[0]).every(row => row.relation === 'trùng thanh'))
  assert.deepEqual(scanStats([], 2).frequent, [])
})

test('pin store accepts only existing unique edition IDs within capacity', () => {
  const original = emptyPins()
  const one = togglePin(original, 1)
  assert.deepEqual(parsePins(one), one)
  assert.deepEqual(togglePin(one, 1), original)
  assert.equal(togglePin(one, -2), one)
  const full = { version: 1 as const, ids: scans.slice(0, PIN_LIMIT).map(line => line.id) }
  assert.equal(togglePin(full, scans[PIN_LIMIT].id), full)
  for (const value of [
    null,
    { version: 2, ids: [] },
    { version: 1, ids: [1, 1] },
    { version: 1, ids: ['1'] },
    { version: 1, ids: [-1] },
    { version: 1, ids: scans.slice(0, PIN_LIMIT + 1).map(line => line.id) },
  ])
    assert.equal(parsePins(value), null)
  assert.match(scanReport(scans[0]), /Nguyễn Du, Truyện Kiều \(dòng 1, bản văn trong ứng dụng\)/)
  assert.match(scanReport(scans[0]), /Vần lưng sang dòng 2: ta \/ là · trùng đuôi chữ/)
})

test('drills draw from the filtered source set and give distinct choices, feedback and source references', () => {
  for (const kind of ['family', 'tone', 'rhyme'] as const) {
    const source = scans.slice(0, 8)
    const questions = buildDrill(source, kind, 'test')
    assert.deepEqual(questions, buildDrill(source, kind, 'test'))
    assert.equal(questions.length, 5)
    assert.equal(new Set(questions.map(q => q.id)).size, 5)
    for (const q of questions) {
      assert.ok(q.id >= (kind === 'rhyme' ? 2 : 1) && q.id <= (kind === 'rhyme' ? 9 : 8))
      assert.equal(new Set(q.options).size, q.options.length)
      assert.ok(q.options.includes(q.answer))
      assert.ok(q.reason && q.context && q.prompt)
    }
  }
  assert.deepEqual(buildDrill(findScans({ ...allLines, shape: 'other' }), 'rhyme', 'none'), [])
  assert.equal(buildDrill([scans[0]], 'tone', 'one').length, 1)
})
