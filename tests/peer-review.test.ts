import test from 'node:test'
import assert from 'node:assert/strict'
import {
  assign,
  BACKUP_BYTES,
  DEFAULT_PROMPT,
  eligibleWriters,
  intake,
  MAX_WRITERS,
  newRound,
  readingOf,
  reissue,
  release,
  replacements,
  restoreRound,
  RETURN_BYTES,
  reviewerBrief,
  writerBrief,
  type Round,
} from '../lib/peer-review'
import { studentForm } from '../lib/peer-review-form'
import { excerpt } from '../lib/reading-room'
const key = (i: number) => i.toString(16).padStart(32, '0')
const source = { start: 129, end: 131 }
function roster(n: number) {
  const p = newRound(
    key(0),
    Array.from({ length: n }, (_, i) => key(i + 1)),
    source,
    DEFAULT_PROMPT
  )!
  return {
    ...p,
    note: 'enseignant privé',
    writers: p.writers.map((w, i) => ({ ...w, line: 129, body: 'Nhận định số ' + (i + 1) })),
  }
}
function draw(p: Round, load: 1 | 2 = 1) {
  const order = eligibleWriters(p).reverse()
  return assign(
    p,
    order,
    load,
    Array.from({ length: load * order.length }, (_, i) => key(100 + i))
  )!
}
const feedback = {
  line: 130,
  strength: 'Chi tiết sát nguồn',
  suggestion: 'Giải thích thêm',
  question: 'Vì sao?',
}
function submit(p: Round, index = 0, f = feedback) {
  return {
    format: 'kieu-peer-feedback-v1',
    brief: reviewerBrief(p, p.assignments[index]),
    feedback: f,
  }
}
test('all roster sizes produce exactly balanced workloads, distinct partners and no self-review even with gaps', () => {
  for (let n = 2; n <= MAX_WRITERS; n++) {
    for (const skip of [false, true]) {
      const original = roster(n)
      const p = {
        ...original,
        writers: original.writers.map((w, i) => ({
          ...w,
          active: !skip || i % 4 !== 0,
          body: skip && i % 7 === 1 ? '' : w.body,
        })),
      }
      const eligible = eligibleWriters(p)
      for (const k of [1, 2] as const) {
        const r = draw(p, k)
        if (eligible.length <= k) {
          assert.equal(r, null)
          continue
        }
        assert.equal(r.assignments.length, eligible.length * k)
        for (const n of eligible) {
          const reading = r.assignments.filter(a => a.reviewer === n)
          const receiving = r.assignments.filter(a => a.author === n)
          assert.equal(new Set(reading.map(a => a.author)).size, k)
          assert.equal(new Set(receiving.map(a => a.reviewer)).size, k)
        }
        assert.ok(
          r.assignments.every(
            a =>
              a.reviewer !== a.author &&
              eligible.includes(a.reviewer) &&
              eligible.includes(a.author)
          )
        )
        assert.deepEqual(restoreRound(JSON.parse(JSON.stringify(r))), r)
      }
    }
  }
  const p = roster(3)
  assert.equal(assign(p, [1, 1, 2], 1, [key(8), key(9), key(10)]), null)
  assert.equal(assign(p, [1, 2, 3], 1, [key(8), key(8), key(10)]), null)
  assert.equal(assign(p, [1, 2, 3], 1, [key(1), key(8), key(10)]), null)
})
test('writer returns bind the round and source, tolerate repeat deliveries, and preserve teacher edits and the frozen draw', () => {
  const p = newRound(key(0), [key(1), key(2)], source, DEFAULT_PROMPT)!
  const brief = writerBrief(p, 1)
  const file = {
    format: 'kieu-peer-reading-v1',
    brief,
    reading: { line: 129, body: '  Nhìn lại hai vế  ' },
  }
  const got = intake(p, file)
  assert.equal(got.reason, 'accepted')
  assert.deepEqual(readingOf(got.project.writers[0]), { line: 129, body: 'Nhìn lại hai vế' })
  assert.equal(intake(got.project, file).reason, 'duplicate')
  assert.equal(
    intake(got.project, { ...file, reading: { line: 130, body: 'Khác' } }).reason,
    'conflict'
  )
  assert.equal(intake(p, { ...file, brief: { ...brief, round: key(8) } }).reason, 'foreign')
  assert.equal(
    intake(p, { ...file, brief: { ...brief, range: { start: 130, end: 131 } } }).reason,
    'foreign'
  )
  assert.equal(intake(p, { ...file, reading: { line: 128, body: 'Sai' } }).reason, 'invalid')
  assert.equal(intake(draw(roster(2)), file).reason, 'closed')
  assert.equal(
    intake({ ...p, writers: p.writers.map(w => ({ ...w, active: false })) }, file).reason,
    'closed'
  )
})
test('review briefs and writer releases project only permitted data, and public HTML escapes free text', () => {
  const p = draw(roster(3), 2)
  const a = p.assignments[0]
  const brief = reviewerBrief(p, a)
  assert.deepEqual(Object.keys(brief).sort(), [
    'edition',
    'instruction',
    'kind',
    'range',
    'reading',
    'round',
    'token',
  ])
  assert.ok(!JSON.stringify(brief).includes(p.writers[a.author - 1].token))
  const augmented = {
    ...brief,
    privateNotes: 'Mã nhạy cảm',
    range: { ...brief.range, reviewerAlias: 'Mã nhạy cảm' },
  }
  const html = studentForm(augmented)
  assert.doesNotMatch(html, /Mã nhạy cảm/)
  assert.ok(!html.includes('enseignant privé'))
  assert.ok(!html.includes('Nhận định số ' + a.reviewer))
  assert.ok(html.includes(excerpt(source)[0].text))
  assert.match(
    studentForm({ ...brief, instruction: '</script><b>ý</b>' }),
    /&lt;\/script&gt;&lt;b&gt;/
  )
  const returned = intake(p, submit(p)).project
  const held = returned.assignments[0]
  assert.equal(release(returned, held.author), null)
  const approved = {
    ...returned,
    assignments: returned.assignments.map(x => (x === held ? { ...x, approved: true } : x)),
  }
  const paper = release(approved, held.author)!
  assert.match(paper, /Chi tiết sát nguồn/)
  assert.ok(!paper.includes(held.token) && !paper.includes(p.note) && !paper.includes('Bút '))
  assert.ok(paper.includes(excerpt(source)[1].text))
  assert.equal(release(approved, held.reviewer), null)
})
test('matching exact anonymous assignment, snapshot, edition and cited line prevents crossed or stale feedback', () => {
  const p = draw(roster(4))
  const f = submit(p)
  for (const patch of [
    { round: key(900) },
    { token: key(901) },
    { instruction: 'Bản khác' },
    { reading: { line: 129, body: 'Bài khác' } },
  ]) {
    assert.equal(intake(p, { ...f, brief: { ...f.brief, ...patch } }).reason, 'foreign')
  }
  for (const invalid of [
    { ...f, feedback: { ...feedback, line: 132 } },
    { ...f, feedback: { ...feedback, suggestion: ' ' } },
    { ...f, brief: { ...f.brief, edition: 'khác' } },
  ]) {
    assert.equal(intake(p, invalid).reason, 'invalid')
  }
  const received = intake(p, f).project
  assert.equal(intake(received, f).reason, 'duplicate')
  assert.equal(
    intake(received, { ...f, feedback: { ...feedback, strength: 'khác' } }).reason,
    'conflict'
  )
  const a = received.assignments[0]
  assert.equal(reissue(received, a.token, replacements(received, a)[0].reviewer, key(999)), null)
  const fresh = reissue(received, a.token, a.reviewer, key(999))!
  assert.equal(intake(fresh, f).reason, 'foreign')
  assert.equal(release(fresh, a.author), null)
  assert.equal(intake(fresh, submit(fresh)).reason, 'accepted')
})
test('missing assignments can be rerouted only to eligible new partners and candidates are ordered by actual load', () => {
  const p = draw(roster(5), 2)
  const a = p.assignments[0]
  assert.equal(reissue(p, a.token, a.author, key(987)), null)
  const options = replacements(p, a)
  assert.equal(options.length, 2)
  const next = reissue(p, a.token, options[0].reviewer, key(987))!
  assert.equal(intake(next, submit(p)).reason, 'foreign')
  assert.equal(next.assignments[0].author, a.author)
  assert.ok(restoreRound(next))
  assert.ok(next.assignments.some(b => replacements(next, b).some(r => r.load !== 2)))
  for (const b of next.assignments) {
    const loads = replacements(next, b).map(r => r.load)
    assert.deepEqual(
      loads,
      [...loads].sort((a, b) => a - b)
    )
  }
  assert.deepEqual(replacements(draw(roster(2)), draw(roster(2)).assignments[0]), [])
})
test('private restores reject invalid pairings, stale citations and empty approvals; maximum valid files remain readable', () => {
  const p = draw(roster(3), 2)
  const a = p.assignments[0]
  for (const bad of [
    { ...a, approved: true },
    { ...a, reviewer: a.author },
    { ...a, author: 20 },
    { ...a, token: p.writers[0].token },
    { ...a, feedback: { ...feedback, line: 3257 } },
  ]) {
    assert.equal(restoreRound({ ...p, assignments: [bad, ...p.assignments.slice(1)] }), null)
  }
  assert.equal(restoreRound({ ...p, assignments: p.assignments.slice(1) }), null)
  assert.equal(restoreRound({ ...p, perWriter: 0 }), null)
  assert.equal(restoreRound({ ...p, writers: p.writers.map(w => ({ ...w, active: false })) }), null)
  assert.equal(newRound(key(0), [key(1), key(2)], { start: 1, end: 41 }, 'đề'), null)
  const c = String.fromCharCode(1)
  const r = roster(MAX_WRITERS)
  const big = draw(
    {
      ...r,
      instruction: c.repeat(240),
      note: c.repeat(600),
      writers: r.writers.map(w => ({ ...w, body: c.repeat(500) })),
    },
    2
  )
  const longest = {
    line: 129,
    strength: c.repeat(240),
    suggestion: c.repeat(240),
    question: c.repeat(160),
  }
  const delivery = submit(big, 0, longest)
  assert.ok(Buffer.byteLength(JSON.stringify(delivery, null, 2)) < RETURN_BYTES)
  const backup = {
    ...big,
    assignments: big.assignments.map(a => ({ ...a, feedback: longest, approved: true })),
  }
  assert.ok(Buffer.byteLength(JSON.stringify(backup, null, 2)) < BACKUP_BYTES)
  assert.deepEqual(restoreRound(backup), backup)
})
