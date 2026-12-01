import assert from 'node:assert/strict'
import test from 'node:test'
import {
  activityFile,
  appendSection,
  blankKey,
  clozePaper,
  editActivityText,
  editBlankClue,
  editTeacherNote,
  grade,
  hintFor,
  initialDraft,
  lineParts,
  moveSectionUp,
  parseDraft,
  questions,
  readActivity,
  removeSection,
  selectBlank,
  wordBank,
} from '../lib/cloze'
import { excerpt } from '../lib/reading-room'

const first = { start: 1, end: 2 }
const second = { start: 129, end: 129 }
const a = appendSection(appendSection(initialDraft().activity, first), second)
const withWords = selectBlank(selectBlank(selectBlank(a, 2, 2, true), 2, 0, true), 129, 0, true)
test('words are anchored by index and paper keeps punctuation and original reference order', () => {
  const qs = questions(withWords)
  assert.deepEqual(
    qs.slice(0, 2).map(q => [q.number, q.answer, q.index]),
    [
      [1, 'Chữ', 0],
      [2, 'chữ', 2],
    ]
  )
  assert.equal(qs[2].line, 129)
  const paper = clozePaper(withWords, false)
  assert.match(paper, /Trăm năm trong cõi người ta,/)
  assert.match(paper, /\[1\] ______ tài \[2\] ______ mệnh/)
  assert.doesNotMatch(paper, /Đáp án/)
  assert.match(clozePaper(withWords, true), /1\. Chữ · dòng 2/)
  assert.equal(
    lineParts(excerpt(first)[0])
      .map(p => p.prefix + p.word + p.after)
      .join(''),
    excerpt(first)[0].text
  )
  assert.deepEqual(wordBank(qs).length, 3)
})

test('sections reject overlap, edits respect published clue changes and reordered blanks renumber', () => {
  assert.equal(appendSection(a, { start: 2, end: 4 }), a)
  assert.equal(appendSection(a, { start: 1, end: 41 }), a)
  assert.equal(selectBlank(a, 4, 0, true), a)
  assert.equal(selectBlank(a, 2, 300, true), a)
  const sorted = moveSectionUp(withWords, second)
  assert.equal(questions(sorted)[0].line, 129)
  const displayed = withWords.blanks.filter(b => b.line === 2)
  const concurrent = {
    ...withWords,
    blanks: withWords.blanks.map(b => (b.line === 2 ? { ...b, clue: 'Mới' } : b)),
  }
  assert.equal(selectBlank(concurrent, 2, 2, false, ''), concurrent)
  assert.equal(removeSection(concurrent, first, displayed), concurrent)
  assert.deepEqual(
    removeSection(withWords, first, displayed).blanks,
    withWords.blanks.filter(b => b.line === 129)
  )
})

test('strict and accent-folded marking both handle normalized Unicode, blanks and earned hints', () => {
  const qs = questions(withWords)
  const responses = { [blankKey(qs[0])]: '  chữ '.normalize('NFD'), [blankKey(qs[1])]: 'chu' }
  assert.deepEqual(
    grade(withWords, qs, responses).map(r => r.result),
    ['correct', 'wrong', 'empty']
  )
  assert.deepEqual(
    grade({ ...withWords, matching: 'loose' }, qs, responses).map(r => r.result),
    ['correct', 'correct', 'empty']
  )
  assert.equal(hintFor(qs[0], withWords), 'Chữ đầu: C')
  assert.equal(
    hintFor({ ...qs[0], clue: 'Tiếng chỉ văn tự' }, { ...withWords, hints: 'clue' }),
    'Tiếng chỉ văn tự'
  )
  assert.equal(hintFor(qs[0], { ...withWords, hints: 'off' }), '')
})

test('published activities round-trip across browsers without notes, answer strings or response state', () => {
  const draft = { ...initialDraft(), activity: withWords, teacherNote: 'Private note' }
  const file = activityFile(draft.activity)
  assert.doesNotMatch(file, /Private note|"answer"|"teacherNote"/)
  assert.deepEqual(readActivity(JSON.parse(file)), withWords)
  assert.deepEqual(parseDraft(JSON.parse(JSON.stringify(draft))), draft)
  const good = JSON.parse(file)
  for (const bad of [
    { ...good, version: 2 },
    { ...good, edition: 'another' },
    { ...good, activity: { ...withWords, blanks: [] } },
    { ...good, activity: { ...withWords, sections: [first, first] } },
    { ...good, activity: { ...withWords, blanks: [{ line: 2, index: -1, clue: '' }] } },
    { ...good, activity: { ...withWords, blanks: [{ line: 8, index: 0, clue: '' }] } },
    { ...good, activity: { ...withWords, blanks: [withWords.blanks[0], withWords.blanks[0]] } },
  ])
    assert.equal(readActivity(bad), null)
  assert.equal(parseDraft({ ...draft, teacherNote: 'X'.repeat(701) }), null)
})

test('an inline edit confirms the displayed field while merging unrelated edits from the latest draft', () => {
  const shown = withWords
  const changed = {
    ...shown,
    title: 'Nhan đề mới',
    instruction: 'Yêu cầu mới',
    blanks: shown.blanks.map((b, i) => (i === 0 ? { ...b, clue: 'Gợi ý mới' } : b)),
  }
  assert.equal(editActivityText(changed, 'title', shown.title, 'Ghi đè'), changed)
  assert.equal(editActivityText(changed, 'instruction', shown.instruction, 'Ghi đè'), changed)
  assert.equal(editBlankClue(changed, shown.blanks[0], 'Ghi đè'), changed)
  assert.equal(editBlankClue(changed, { line: 1, index: 5, clue: '' }, 'Thêm lại'), changed)
  const updated = editBlankClue(changed, shown.blanks[1], 'Riêng ô thứ hai')
  assert.equal(updated.blanks[1].clue, 'Riêng ô thứ hai')
  assert.equal(updated.blanks[0].clue, 'Gợi ý mới')
  assert.equal(
    editActivityText(updated, 'title', changed.title, 'Đã xem lại').instruction,
    'Yêu cầu mới'
  )
  const current = { ...initialDraft(), activity: updated, teacherNote: 'Ghi chú mới hơn' }
  assert.equal(editTeacherNote(current, 'Nội dung cũ', 'Ghi đè'), current)
  assert.deepEqual(editTeacherNote(current, current.teacherNote, 'Đã cập nhật'), {
    ...current,
    teacherNote: 'Đã cập nhật',
  })
})
