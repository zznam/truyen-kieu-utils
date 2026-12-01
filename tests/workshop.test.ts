import test from 'node:test'
import assert from 'node:assert/strict'
import {
  addDraft,
  blankDraft,
  checkpoint,
  exportPoem,
  forkDraft,
  initialWorkshop,
  MAX_DRAFTS,
  MAX_VERSIONS,
  parseWorkshop,
  portfolio,
  removeDraft,
  updateDraft,
} from '../lib/workshop'
import { analyzePoem, changedLines, rhymeExamples } from '../lib/workshop-analysis'

const first = 'Trăng non soi bóng bên nhà'
const second = 'Gió ru con nước hiên nhà đêm nay'
const third = 'Đầu thôn mây trắng còn bay'

test('meter ignores stanza separators, preserves tone in NFD input and checks both rhyme links', () => {
  const report = analyzePoem([first, '', second, third.normalize('NFD')].join('\r\n'))
  assert.equal(report.balancedPairs, 1)
  assert.deepEqual(
    report.lines.map(line => line.tokens.length),
    [6, 8, 6]
  )
  assert.deepEqual(
    report.rhymes.map(link => [link.left, link.right, link.matches]),
    [
      ['nhà', 'nhà', true],
      ['nay', 'bay', true],
    ]
  )
  assert.equal(report.lines[2].tones.find(item => item.position === 4)?.tone, 'trắc')
  assert.ok(report.lines.every(line => line.tones.every(item => item.tone === item.expectedTone)))
  assert.deepEqual(report.repeats, [['nhà', 2]])
})

test('rhyme links stay pending for incomplete slots and keep vowel quality', () => {
  const short = analyzePoem(`${first}\nGió ru\n${third}`)
  assert.equal(short.balancedPairs, 0)
  assert.deepEqual(
    short.rhymes.map(link => link.matches),
    [null, null]
  )
  const mismatched = analyzePoem(
    'Chiều nay tôi thấy con ma\nHương thơm lá mới cành mạ vườn tôi\nSớm mai lại nhớ một đời'
  )
  assert.deepEqual(
    mismatched.rhymes.map(link => link.matches),
    [true, false]
  )
  assert.deepEqual(analyzePoem('  ').lines, [])
})

test('rhyme lookup returns distinct words and source IDs for the selected slot', () => {
  for (const kind of [6, 8] as const) {
    const examples = rhymeExamples('hoa'.normalize('NFD'), kind)
    assert.ok(examples.length > 0)
    assert.equal(new Set(examples.map(item => item.word.toLowerCase())).size, examples.length)
    assert.ok(examples.every(item => item.id > 0 && item.word.toLowerCase() !== 'hoa'))
  }
  assert.deepEqual(rhymeExamples('hai tiếng', 8), [])
  assert.deepEqual(rhymeExamples('!!!', 6), [])
})

test('snapshots keep original wording and fork independently of current work', () => {
  let book = updateDraft(
    initialWorkshop(),
    'first',
    draft => ({ ...draft, body: first, note: 'Riêng tư', title: 'Đêm về' }),
    1
  )
  book = updateDraft(book, 'first', draft => checkpoint(draft, 'v1', 'Lần đầu', 2), 2)
  book = updateDraft(book, 'first', draft => ({ ...draft, body: second, finished: true }), 3)
  const next = forkDraft(book, 'first', 'new', 4, 'v1')
  assert.equal(next.activeId, 'new')
  assert.equal(next.drafts[0].body, second)
  assert.equal(next.drafts[1].body, first)
  assert.equal(next.drafts[1].note, 'Riêng tư')
  assert.equal(next.drafts[1].finished, false)
  assert.ok(!exportPoem(next.drafts[1]).includes('Riêng tư'))
  assert.equal(forkDraft(next, 'first', 'new2', 5, 'missing'), next)
  assert.deepEqual(changedLines(`${first}\n${second}`, first), [
    { number: 2, before: second, after: undefined },
  ])
})

test('search, filtering, active deletion and full notebook boundaries preserve state', () => {
  let book = initialWorkshop()
  book = updateDraft(book, 'first', draft => ({ ...draft, note: 'Đêm nay', favorite: true }), 1)
  book = addDraft(book, { ...blankDraft('second', 2), finished: true, title: 'Ánh trăng' })
  assert.deepEqual(
    portfolio(book.drafts, 'dem', 'favorites', 'recent').map(draft => draft.id),
    ['first']
  )
  assert.deepEqual(
    portfolio(book.drafts, 'anh', 'finished', 'title').map(draft => draft.id),
    ['second']
  )
  const removed = removeDraft(book, 'second')
  assert.equal(removed.activeId, 'first')
  assert.deepEqual(parseWorkshop(removeDraft(removed, 'first')), {
    version: 1,
    drafts: [],
    activeId: null,
  })
  for (let i = book.drafts.length; i < MAX_DRAFTS; i++)
    book = addDraft(book, blankDraft('id' + i, i))
  assert.equal(addDraft(book, blankDraft('extra', 4)), book)
  assert.equal(
    updateDraft(book, 'missing', draft => ({ ...draft, title: 'ghost' }), 5),
    book
  )
})

test('rejects inconsistent, oversized and incompatible backups before replacement', () => {
  const book = initialWorkshop()
  const draft = book.drafts[0]
  assert.deepEqual(parseWorkshop(book), book)
  assert.equal(parseWorkshop({ ...book, activeId: null }), null)
  assert.equal(parseWorkshop({ ...book, activeId: 'missing' }), null)
  assert.equal(parseWorkshop({ ...book, version: 2 }), null)
  assert.equal(parseWorkshop({ ...book, drafts: [draft, draft] }), null)
  assert.equal(parseWorkshop({ ...book, drafts: [{ ...draft, body: 'x'.repeat(6001) }] }), null)
  let versioned = { ...draft, body: first }
  for (let i = 0; i < MAX_VERSIONS; i++) versioned = checkpoint(versioned, 'v' + i, 'Lần sửa', i)
  assert.equal(checkpoint(versioned, 'extra', 'Lần mới', 8), versioned)
  assert.equal(
    parseWorkshop({
      ...book,
      drafts: [{ ...versioned, versions: [versioned.versions[0], versioned.versions[0]] }],
    }),
    null
  )
})
