import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addDesk,
  addSample,
  changeDesk,
  changeMark,
  changeSample,
  initialRubrics,
  loadRubricCopy,
  parseRubrics,
  removeConfirmedCriterion,
  removeConfirmedDesk,
  removeConfirmedSample,
  scoreFor,
  scoreSummary,
} from '../lib/rubric'
import { blankSheet, feedbackSheet } from '../lib/rubric-report'

const shelf = initialRubrics()
const sheet = shelf.desks[0]
const desk = addSample(
  { ...sheet, criteria: sheet.criteria.map((c, i) => ({ ...c, weight: i + 1 })) },
  'sample-1',
  'M01'
)
const sample = desk.samples[0]
test('samples freeze weights and level descriptors and require an anonymous unique code', () => {
  const revised = {
    ...desk,
    criteria: desk.criteria.map(c => ({ ...c, weight: 4, label: 'Sửa tiêu chí' })),
  }
  assert.equal(revised.samples[0].criteria[0].label, 'Diễn giải')
  const second = addSample(revised, 'two', 'M02').samples[1]
  assert.equal(second.criteria[1].weight, 4)
  assert.equal(second.marks[0].a, null)
  assert.equal(addSample(revised, 'copy', ' M01 '), revised)
  const incomplete = { ...desk, criteria: desk.criteria.map(c => ({ ...c, label: ' ' })) }
  assert.equal(addSample(incomplete, 'new', 'new'), incomplete)
  const modified = changeDesk(shelf, sheet.id, d => ({ ...d, title: 'Bảng mới' }))
  assert.equal(shelf.desks[0].title, sheet.title)
  assert.equal(modified.desks[0].title, 'Bảng mới')
  assert.equal(
    changeSample(desk, 'gone', s => ({ ...s, privateNote: 'x' })),
    desk
  )
})

test('a scored zero counts as assessed, and incomplete work receives no final percentage', () => {
  const partial = changeMark(sample, 'reading', m => ({ ...m, a: 0 }))
  assert.deepEqual(scoreSummary(partial, 'a'), {
    rated: 1,
    total: 2,
    earned: 0,
    maximum: 9,
    percent: null,
  })
  const marked = changeMark(partial, 'evidence', m => ({ ...m, a: 3 }))
  assert.equal(scoreSummary(marked, 'a').percent, 67)
  assert.equal(scoreSummary(marked, 'b').rated, 0)
  const undone = changeMark(marked, 'evidence', m => ({ ...m, a: null }))
  assert.equal(scoreSummary(undone, 'a').percent, null)
})

test('agreements carry equal levels automatically and reopen when a different base mark changes', () => {
  const equal = changeMark(sample, 'reading', m => ({ ...m, a: 0, b: 0 }))
  assert.equal(scoreFor(equal.marks[0], 'agreed'), 0)
  assert.equal(
    changeMark(equal, 'reading', m => ({ ...m, agreed: 2 })),
    equal
  )
  const difference = changeMark(equal, 'reading', m => ({ ...m, b: 2 }))
  assert.equal(scoreFor(difference.marks[0], 'agreed'), null)
  const moderated = changeMark(difference, 'reading', m => ({ ...m, agreed: 1 }))
  assert.equal(scoreFor(moderated.marks[0], 'agreed'), 1)
  const revised = changeMark(moderated, 'reading', m => ({ ...m, a: 1 }))
  assert.equal(revised.marks[0].agreed, null)
  const pending = changeMark(moderated, 'reading', m => ({ ...m, b: null }))
  assert.equal(scoreFor(pending.marks[0], 'agreed'), null)
})

test('backup import validates all nested score links, ranges and sample codes and forks the desk', () => {
  assert.equal(loadRubricCopy({ format: 'kieu-reading-rubric-v1', desk }, 'copy')?.id, 'copy')
  assert.deepEqual(parseRubrics({ version: 1, desks: [desk] }), { version: 1, desks: [desk] })
  assert.equal(
    parseRubrics({
      version: 1,
      desks: [{ ...desk, samples: [sample, { ...sample, id: 'different' }] }],
    }),
    null
  )
  for (const patch of [
    { id: 'other' },
    { a: 4 },
    { b: 1.5 },
    { agreed: 1 },
    { range: { start: 1, end: 41 } },
  ]) {
    const damaged = { ...sample, marks: [{ ...sample.marks[0], ...patch }, sample.marks[1]] }
    const bad = { ...desk, samples: [damaged] }
    assert.equal(parseRubrics({ version: 1, desks: [bad] }), null)
    assert.equal(loadRubricCopy({ format: 'kieu-reading-rubric-v1', desk: bad }, 'copy'), null)
  }
  assert.equal(addDesk(shelf, sheet), shelf)
  assert.equal(parseRubrics({ version: 2, desks: [sheet] }), null)
})

test('feedback isolates shared comments, validated verse and selected pass from the teacher workspace', () => {
  const marked = changeMark(
    {
      ...sample,
      privateNote: 'PRIVATE MODERATION',
      work: 'PRIVATE COPY',
      response: 'Phân tích hình ảnh.',
    },
    'evidence',
    m => ({ ...m, a: 2, comment: 'Chọn chi tiết rõ.', range: { start: 1, end: 2 } })
  )
  const report = feedbackSheet(marked, 'a')
  assert.match(report, /Chọn chi tiết rõ/)
  assert.match(report, /Phân tích hình ảnh/)
  assert.match(report, /Nguyễn Du, Truyện Kiều \(dòng 1–2/)
  assert.match(report, /Chưa có điểm tổng/)
  assert.doesNotMatch(report, /PRIVATE|Lượt B/)
  const blank = blankSheet(desk.title, desk.criteria)
  assert.match(blank, /Mức đạt: ____/)
  assert.match(blank, /3 — Phân tích/)
  assert.doesNotMatch(blank, /M01|Chọn chi tiết rõ/)
})

test('confirmation protects only the displayed record and its nested data', () => {
  const otherSheet = { ...sheet, id: 'other', title: 'Bảng thứ hai' }
  const current = { version: 1 as const, desks: [structuredClone(desk), otherSheet] }
  const changedSample = { ...sample, privateNote: 'Vừa thêm ở thẻ khác' }
  const revisedDesk = { ...desk, samples: [changedSample] }
  const revisedShelf = { ...current, desks: [revisedDesk, otherSheet] }
  assert.equal(removeConfirmedDesk(revisedShelf, desk), revisedShelf)
  assert.deepEqual(removeConfirmedDesk(current, desk).desks, [otherSheet])
  assert.deepEqual(removeConfirmedDesk(revisedShelf, otherSheet).desks, [revisedDesk])
  assert.equal(removeConfirmedDesk(shelf, sheet), shelf)
  assert.equal(removeConfirmedSample(revisedDesk, sample), revisedDesk)
  const withSibling = {
    ...revisedDesk,
    samples: [changedSample, { ...sample, id: 'second', code: 'M2' }],
  }
  assert.deepEqual(
    removeConfirmedSample(withSibling, structuredClone(withSibling.samples[1])).samples,
    [changedSample]
  )
  const revisedCriterion = {
    ...desk.criteria[0],
    levels: [...desk.criteria[0].levels] as (typeof desk.criteria)[0]['levels'],
  }
  revisedCriterion.levels[2] = 'Mô tả mới'
  const edited = { ...desk, criteria: [revisedCriterion, desk.criteria[1]] }
  assert.equal(removeConfirmedCriterion(edited, desk.criteria[0]), edited)
  const remaining = removeConfirmedCriterion(edited, structuredClone(desk.criteria[1]))
  assert.deepEqual(remaining.criteria, [revisedCriterion])
  assert.deepEqual(remaining.samples, desk.samples)
  assert.equal(removeConfirmedCriterion(remaining, revisedCriterion), remaining)
})
