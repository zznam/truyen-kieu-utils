import test from 'node:test'
import assert from 'node:assert/strict'
import {
  acceptReturn,
  aggregateReport,
  BACKUP_BYTES,
  draftDesign,
  MAX_ISSUES,
  MAX_RETURNS,
  newProject,
  promptTrends,
  publish,
  restoreProject,
  RETURN_BYTES,
  type ExitProject,
} from '../lib/exit-ticket'
import { pupilHandout } from '../lib/exit-ticket-handout'
import { excerpt } from '../lib/reading-room'

const code = (n: number) => n.toString(16).padStart(32, '0')
const draft = newProject(code(1), { start: 129, end: 130 })
const issued = publish(draft, code(2))!
function file(p = issued, n = 3, index = 0) {
  const t = p.issues[index].ticket
  return {
    format: 'kieu-exit-return-v1',
    edition: p.edition,
    ticketId: t.ticketId,
    issueId: t.issueId,
    revision: t.revision,
    design: { title: t.title, range: t.range, prompts: t.prompts },
    submissionId: code(n),
    answers: t.prompts.map(() => ({ line: t.range.start, answer: 'Ý riêng', level: 'help' })),
    question: 'Hỏi riêng',
  }
}
test('issue immutable lesson snapshots only for valid changed designs, including the entire combined line', () => {
  assert.equal(issued.issues[0].ticket.revision, 1)
  assert.equal(publish(issued, code(5)), null)
  for (const bad of [
    { from: '1', to: '41' },
    { from: '129', to: '128' },
    { from: '1e0', to: '6' },
    { prompts: [' '] },
    { prompts: [] },
    { prompts: ['q', 'q', 'q', 'q'] },
    { title: '   ' },
  ]) {
    assert.equal(draftDesign({ ...draft.draft, ...bad }), null)
  }
  const updated = publish(
    { ...issued, draft: { ...draft.draft, prompts: [' Hỏi mới '] } },
    code(5)
  )!
  assert.equal(updated.issues[0], issued.issues[0])
  assert.equal(updated.issues[1].ticket.prompts[0], 'Hỏi mới')
  assert.equal(publish({ ...updated, draft: draft.draft }, code(5)), null)
  const h = pupilHandout(updated.issues[0].ticket)
  assert.ok(h.includes(excerpt(draftDesign(draft.draft)!.range)[0].text))
  assert.ok(h.includes('Nguyễn Du, Truyện Kiều'))
})
test('foreign classes, revision forks, altered prompts, counts, levels, and out-of-range citations are rejected', () => {
  const original = file()
  for (const changed of [
    { ticketId: code(9) },
    { issueId: code(9) },
    { revision: 2 },
    { design: { ...original.design, prompts: ['thay câu hỏi'] } },
  ]) {
    assert.equal(acceptReturn(issued, { ...original, ...changed }).reason, 'foreign')
  }
  for (const changed of [
    { edition: 'khác' },
    { answers: [] },
    { answers: [...original.answers, ...original.answers] },
    { answers: [{ ...original.answers[0], line: 131 }] },
    { answers: [{ ...original.answers[0], level: 'khác' }] },
    { answers: [{ ...original.answers[0], answer: ' ' }] },
    { question: 'a'.repeat(201) },
    { submissionId: '' },
  ]) {
    assert.equal(acceptReturn(issued, { ...original, ...changed }).reason, 'invalid')
  }
  const branchDraft = { ...issued, draft: { ...issued.draft, title: 'Lần sau' } }
  const a = publish(branchDraft, code(7))!,
    b = publish(branchDraft, code(8))!
  assert.equal(acceptReturn(a, file(b, 9, 1)).reason, 'foreign')
  assert.equal(acceptReturn(a, original).project.issues[0].responses.length, 1)
  assert.equal(acceptReturn(a, original).project.issues[1].responses.length, 0)
})
test('batch intake deduplicates repeated files, preserves conflicts and enforces closure and limits', () => {
  const f = file()
  const accepted = acceptReturn(issued, { ...f, name: 'trường riêng' }).project
  assert.ok(!JSON.stringify(accepted).includes('trường riêng'))
  assert.equal(acceptReturn(accepted, f).reason, 'duplicate')
  assert.equal(acceptReturn(accepted, { ...f, question: 'Khác' }).reason, 'conflict')
  const closed = { ...accepted, issues: accepted.issues.map(i => ({ ...i, open: false })) }
  assert.equal(acceptReturn(closed, file(issued, 4)).reason, 'closed')
  assert.equal(acceptReturn(closed, f).project, closed)
  let full = issued
  for (let n = 0; n < MAX_RETURNS; n++) full = acceptReturn(full, file(issued, 100 + n)).project
  assert.equal(acceptReturn(full, file(issued, 250)).reason, 'full')
  assert.equal(acceptReturn(full, file(issued, 100)).reason, 'duplicate')
})
test('per-prompt self-ratings and citation rankings use accepted responses for that issue', () => {
  const base = publish({ ...draft, draft: { ...draft.draft, prompts: ['Một', 'Hai'] } }, code(2))!
  let p = base
  for (const [n, line, level] of [
    [3, 130, 'ready'],
    [4, 129, 'help'],
    [5, 130, 'help'],
  ] as const) {
    const f = file(base, n)
    p = acceptReturn(p, {
      ...f,
      answers: [
        { ...f.answers[0], line, level },
        { ...f.answers[1], level: 'practising' },
      ],
    }).project
  }
  const issue = { ...p.issues[0], followUp: 'Hẹn riêng' }
  assert.deepEqual(promptTrends(issue, 0), {
    counts: { help: 2, practising: 0, ready: 1 },
    total: 3,
    citations: [
      [130, 2],
      [129, 1],
    ],
  })
  assert.equal(promptTrends(issue, 1).counts.practising, 3)
  const report = aggregateReport(issue)
  assert.doesNotMatch(report, /Ý riêng|Hỏi riêng|Hẹn riêng|[a-f0-9]{32}/)
  assert.match(report, /2\/3/)
  assert.doesNotMatch(pupilHandout(issue.ticket), /Ý riêng|Hỏi riêng|Hẹn riêng/)
})
test('backup validation checks ownership, membership and unique returns while keeping editable unfinished drafts', () => {
  const p = acceptReturn(issued, file()).project
  const i = p.issues[0],
    r = i.responses[0]
  const save = { ...p, draft: { ...p.draft, from: '', prompts: [''] } }
  assert.deepEqual(restoreProject(JSON.parse(JSON.stringify(save))), save)
  for (const issue of [
    { ...i, ticket: { ...i.ticket, ticketId: code(10) } },
    { ...i, ticket: { ...i.ticket, revision: 2 } },
    { ...i, responses: [r, r] },
    { ...i, responses: [{ ...r, issueId: code(8) }] },
    { ...i, responses: [{ ...r, answers: [{ ...r.answers[0], line: 3000 }] }] },
    { ...i, followedUp: true, followUp: ' ' },
  ])
    assert.equal(restoreProject({ ...p, issues: [issue] }), null)
  assert.equal(restoreProject(file()), null)
})
test('maximum legal drafts, returns and private backups fit the advertised file limits', () => {
  const control = '\u0001'
  let p: ExitProject = {
    ...draft,
    draft: { ...draft.draft, prompts: Array(3).fill(control.repeat(180)) },
  }
  for (let i = 0; i < MAX_ISSUES; i++) {
    p = publish(
      { ...p, draft: { ...p.draft, title: String(i) + control.repeat(79) } },
      code(100 + i)
    )!
    const f = file(p, 1000, i)
    const largest = {
      ...f,
      question: control.repeat(200),
      answers: f.answers.map(a => ({ ...a, answer: control.repeat(280) })),
    }
    assert.ok(Buffer.byteLength(JSON.stringify(largest, null, 2)) < RETURN_BYTES)
    for (let j = 0; j < MAX_RETURNS; j++)
      p = acceptReturn(p, { ...largest, submissionId: code(1000 + j) }).project
    assert.equal(p.issues[i].responses.length, MAX_RETURNS)
  }
  assert.equal(publish({ ...p, draft: draft.draft }, code(900)), null)
  assert.ok(Buffer.byteLength(JSON.stringify(p, null, 2)) < BACKUP_BYTES)
  assert.ok(restoreProject(p))
})
