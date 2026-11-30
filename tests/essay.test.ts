import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addArgument,
  addEssay,
  attachQuote,
  blockGaps,
  changeLink,
  discardQuote,
  dropArgument,
  editEssay,
  essayFile,
  initialEssays,
  keepQuote,
  MAX_ARGUMENTS,
  moveArgument,
  newEssay,
  parseEssays,
  quoteWords,
  readEssay,
  removeEssay,
  reviewArgument,
  setArgumentField,
} from '../lib/essay'
import { argumentOutline, essayReview, manuscript, proseLength } from '../lib/essay-review'
import { excerpt } from '../lib/reading-room'

test('source evidence retains imported edition order and verifies verbatim fragments', () => {
  const original = initialEssays().essays[0]
  const source = { start: 128, end: 130 }
  let essay = keepQuote(original, 'whole', source, '')
  assert.equal(
    quoteWords(essay.quotes[0]),
    excerpt(source)
      .map(line => line.text)
      .join('\n')
  )
  assert.equal(keepQuote(essay, 'dup', source, ''), essay)
  assert.equal(keepQuote(essay, 'bad', { start: 1, end: 41 }, ''), essay)
  assert.equal(keepQuote(essay, 'bad', { start: 1, end: 2 }, 'Tram nam'), essay)
  essay = keepQuote(essay, 'short', { start: 1, end: 2 }, ' Trăm năm '.normalize('NFD'))
  assert.equal(quoteWords(essay.quotes[1]), 'Trăm năm')
  assert.equal(keepQuote(essay, 'another', { start: 1, end: 2 }, 'Trăm năm'), essay)
})

test('review needs a grounded argument, responds to changes and rejects stale approval', () => {
  let essay = initialEssays().essays[0]
  const block = essay.active
  assert.ok(blockGaps(essay.blocks[0]).length)
  essay = setArgumentField(essay, block, 'claim', 'Câu nêu luận điểm')
  essay = setArgumentField(essay, block, 'reason', 'Lý do')
  essay = keepQuote(essay, 'q', { start: 1, end: 1 }, '')
  essay = attachQuote(essay, block, 'q', 'support')
  assert.equal(attachQuote(essay, block, 'q', 'challenge'), essay)
  assert.equal(discardQuote(essay, 'q'), essay)
  essay = changeLink(essay, block, 'q', { comment: 'Giải thích' })
  const before = essay.blocks[0]
  assert.deepEqual(blockGaps(before), [])
  essay = reviewArgument(essay, before, true)
  assert.equal(essay.blocks[0].reviewed, true)
  essay = setArgumentField(essay, block, 'task', 'Tra lại cách diễn đạt')
  assert.equal(essay.blocks[0].reviewed, true)
  essay = setArgumentField(essay, block, 'counter', 'Một cách đọc khác')
  assert.equal(essay.blocks[0].reviewed, false)
  assert.ok(blockGaps(essay.blocks[0]).includes('Ý kiến đối lập chưa có hồi đáp'))
  essay = setArgumentField(essay, block, 'reply', 'Hồi đáp')
  assert.equal(reviewArgument(essay, before, true), essay)
  essay = changeLink(essay, block, 'q', { role: 'challenge' })
  assert.ok(blockGaps(essay.blocks[0]).includes('Thiếu dẫn chứng cho luận điểm'))
})

test('a reused source gets one endnote and its location follows argument order', () => {
  let essay = {
    ...newEssay('e', 'Lập luận', 'close'),
    question: 'Đề riêng',
    thesis: 'Luận đề',
    closing: 'Kết bài',
  }
  const [one, two] = essay.blocks.map(b => b.id)
  essay = keepQuote(essay, 'q', { start: 1, end: 1 }, 'Trăm năm')
  essay = keepQuote(essay, 'r', { start: 2, end: 2 }, 'Chữ tài')
  essay = attachQuote(essay, one, 'q', 'support')
  essay = attachQuote(essay, two, 'r', 'support')
  essay = attachQuote(essay, two, 'q', 'challenge')
  essay = setArgumentField(essay, two, 'task', 'Việc riêng')
  essay = setArgumentField(essay, two, 'counter', 'Phản đề')
  essay = setArgumentField(essay, two, 'reply', 'Hồi đáp')
  const paper = manuscript(essay, 'end')
  assert.equal(paper.match(/“Trăm năm” \[1\]/g)?.length, 2)
  assert.match(paper, /\[1\] dòng 1\n\[2\] dòng 2/)
  assert.match(paper, /Nguyễn Du, Truyện Kiều/)
  assert.doesNotMatch(paper, /Đề riêng|Việc riêng/)
  assert.match(argumentOutline(essay), /Việc riêng/)
  assert.ok(essayReview(essay).some(gap => gap.source === 'q' && gap.text.includes('2 luận đoạn')))
  const moved = moveArgument(essay, two, -1)
  assert.match(manuscript(moved, 'end'), /\[1\] dòng 2\n\[2\] dòng 1/)
  assert.match(manuscript(moved, 'inline'), /“Chữ tài” \(dòng 2\)/)
  assert.deepEqual(proseLength(essay), { authored: 8, quoted: 6 })
})

test('outline moves, argument deletion and unused sources respect capacity and keep evidence', () => {
  let essay = newEssay('e', 'Đối chiếu', 'compare')
  assert.equal(essay.blocks.length, 3)
  const original = essay.active
  assert.equal(moveArgument(essay, original, -1), essay)
  essay = keepQuote(essay, 'q', { start: 2, end: 2 }, '')
  essay = attachQuote(essay, original, 'q', 'support')
  essay = dropArgument(essay, original)
  assert.ok(essayReview(essay).some(gap => gap.source === 'q' && gap.text.includes('chưa gắn')))
  essay = discardQuote(essay, 'q')
  assert.equal(essay.quotes.length, 0)
  for (let i = essay.blocks.length; i < MAX_ARGUMENTS; i++) essay = addArgument(essay, 'b' + i)
  assert.equal(addArgument(essay, 'extra'), essay)
})

test('invalid ranges, altered source quotations, duplicated IDs and dangling links cannot enter a restored essay', () => {
  let essay = initialEssays().essays[0]
  essay = keepQuote(essay, 'q', { start: 1, end: 2 }, 'Trăm năm')
  essay = attachQuote(essay, essay.active, 'q', 'support')
  const file = JSON.parse(essayFile(essay))
  assert.deepEqual(readEssay(file, 'copy'), { ...essay, id: 'copy' })
  file.essay.quotes[0].fragment = 'Trăm người'
  assert.equal(readEssay(file, 'copy'), null)
  file.essay.quotes[0].fragment = ''
  file.essay.quotes[0].end = 10000
  assert.equal(readEssay(file, 'copy'), null)
  file.essay.quotes[0].end = 2
  file.essay.blocks[0].links[0].sourceId = 'gone'
  assert.equal(readEssay(file, 'copy'), null)
  file.essay.blocks[0].links = []
  file.essay.blocks[0].reviewed = true
  assert.equal(readEssay(file, 'copy'), null)
  file.essay.blocks[0].reviewed = false
  file.essay.blocks[1].id = file.essay.blocks[0].id
  assert.equal(readEssay(file, 'copy'), null)
})

test('essay files open as independent drafts with safe deletion and empty collection recovery', () => {
  const shelf = initialEssays()
  const original = shelf.essays[0]
  const duplicate = readEssay(JSON.parse(essayFile(original)), 'additional')!
  const next = addEssay(shelf, duplicate)
  assert.equal(addEssay(next, duplicate), next)
  const changed = editEssay(next, duplicate.id, e => ({ ...e, thesis: 'New' }))
  assert.equal(changed.essays[0].thesis, '')
  assert.ok(parseEssays(changed))
  const removed = removeEssay(changed, duplicate.id)
  assert.equal(removed.active, 'first')
  assert.equal(
    editEssay(removed, 'additional', e => ({ ...e, title: 'Late' })),
    removed
  )
  assert.deepEqual(parseEssays(removeEssay(removed, 'first')), {
    version: 1,
    active: null,
    essays: [],
  })
  assert.equal(parseEssays({ ...removed, active: 'missing' }), null)
})
