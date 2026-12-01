import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addBeat,
  addProject,
  addRole,
  addScene,
  backupProject,
  editProject,
  editScene,
  emptyAdaptations,
  LIMIT,
  newAdaptation,
  parseAdaptations,
  readProjectFile,
  retireRole,
  removeProject,
  removeEmptyScene,
  removeBeat,
  reviseBeat,
  shift,
  transferBeat,
} from '../lib/adaptation'
import {
  actorSheet,
  adaptationLog,
  dramaturgy,
  scriptEdition,
  sourceCoverage,
} from '../lib/adaptation-edition'

function draft() {
  const p = newAdaptation('p', 'Khúc mở màn', { start: 1, end: 3 })!
  return addRole(addRole(p, 'a', 'Kiều'), 'b', 'Người kể')
}
test('anchor beats to a real line inside the chosen excerpt, including repeated adaptations of one line', () => {
  assert.equal(newAdaptation('p', 'A', { start: 40, end: 1 }), null)
  assert.equal(newAdaptation('p', '   ', { start: 1, end: 2 }), null)
  let p = draft()
  assert.equal(addBeat(p, 'first', 'out', 4), p)
  p = addBeat(addBeat(p, 'first', 'a', 2), 'first', 'b', 2)
  assert.deepEqual(
    sourceCoverage(p).map(v => v.count),
    [0, 2, 0]
  )
  assert.equal(reviseBeat(p, 'first', 'a', { line: 4 }), p)
  assert.equal(reviseBeat(p, 'first', 'a', { role: 'gone' }), p)
  const changed = reviseBeat(p, 'first', 'a', { line: 3 })
  assert.deepEqual(
    sourceCoverage(changed).map(v => v.count),
    [0, 1, 1]
  )
  assert.deepEqual(
    shift(changed.scenes[0].beats, 'a', 1).map(b => b.id),
    ['b', 'a']
  )
})
test('move beats with their dialogue across scenes atomically; retiring an actor keeps the words', () => {
  let p = addScene(draft(), 'next', 'Cuối')
  p = addBeat(p, 'first', 'b1', 1)
  p = reviseBeat(p, 'first', 'b1', {
    role: 'a',
    dialogue: 'Tôi quay về',
    reasoning: 'Để đổi điểm nhìn',
    approach: 'shift',
  })
  assert.equal(transferBeat(p, 'first', 'b1', 'gone'), p)
  const before = p.scenes[0].beats[0]
  p = transferBeat(p, 'first', 'b1', 'next')
  assert.deepEqual(
    p.scenes.map(s => s.beats.length),
    [0, 1]
  )
  assert.equal(p.scenes[1].beats[0], before)
  assert.equal(transferBeat(p, 'first', 'b1', 'next'), p)
  assert.deepEqual(
    adaptationLog(p).map(d => [d.sceneNumber, d.beatNumber, d.line, d.approach]),
    [[2, 1, 1, 'Đổi điểm nhìn']]
  )
  p = retireRole(p, p, 'a')
  assert.equal(p.scenes[1].beats[0].dialogue, 'Tôi quay về')
  assert.ok(
    dramaturgy(p).some(issue => issue.beat === 'b1' && issue.text === 'Lời thoại chưa có vai')
  )
})
test('script and role editions attribute verbatim verse, distinguish original speech and withhold private editorial notes', () => {
  let p = addBeat(addBeat(draft(), 'first', 'lead', 1), 'first', 'reply', 2)
  p = reviseBeat(p, 'first', 'lead', { role: 'b', dialogue: 'Đến lúc rồi.' })
  p = reviseBeat(p, 'first', 'reply', {
    role: 'a',
    quote: true,
    dialogue: 'Tôi đã sẵn sàng.',
    direction: 'Bước ra',
    approach: 'transpose',
    reasoning: 'Lý do riêng',
  })
  p = editScene(p, 'first', s => ({ ...s, setting: 'Khuya', conflict: 'Xung đột riêng' }))
  p = {
    ...p,
    author: 'Người viết A',
    cast: p.cast.map(r => ({ ...r, objective: 'Động cơ riêng' })),
  }
  const edition = scriptEdition(p)
  assert.match(edition, /Nguyễn Du, Truyện Kiều/)
  assert.match(edition, /Người viết A/)
  assert.match(edition, /Kiều \[nguyên tác, dòng 2\]: “Chữ tài chữ mệnh khéo là ghét nhau”/)
  assert.match(edition, /Kiều — Tôi đã sẵn sàng/)
  assert.match(edition, /\[Bước ra\]/)
  assert.doesNotMatch(edition, /riêng/)
  const sheet = actorSheet(p, 'a')
  assert.match(sheet, /Tín hiệu trước: Người kể — Đến lúc rồi/)
  assert.doesNotMatch(sheet, /riêng/)
  const again = addScene(p, 's', 'Khép lại')
  const withEnd = reviseBeat(addBeat(again, 's', 'out', 2), 's', 'out', {
    role: 'a',
    dialogue: 'Tạm biệt',
  })
  assert.match(actorSheet(withEnd, 'a'), /Khép lại\nTín hiệu: mở cảnh/)
  assert.deepEqual(dramaturgy(p), [])
})
test('file recovery validates structure and IDs before adding an independent copy', () => {
  const p = addBeat(draft(), 'first', 'b', 2)
  const source = backupProject(p)
  const copy = readProjectFile(source, 'copy')!
  assert.deepEqual(copy, { ...p, id: 'copy' })
  const shelf = addProject(addProject(emptyAdaptations(), p), copy)
  assert.deepEqual(parseAdaptations(shelf), shelf)
  assert.equal(
    editProject(shelf, 'deleted', () => p),
    shelf
  )
  assert.equal(addProject(shelf, p), shelf)
  for (const changed of [
    { ...p, end: 0 },
    { ...p, scenes: [] },
    { ...p, cast: [p.cast[0], p.cast[0]] },
    { ...p, scenes: [p.scenes[0], p.scenes[0]] },
    { ...p, scenes: [{ ...p.scenes[0], beats: [p.scenes[0].beats[0], p.scenes[0].beats[0]] }] },
    { ...p, scenes: [{ ...p.scenes[0], beats: [{ ...p.scenes[0].beats[0], line: 4 }] }] },
    { ...p, scenes: [{ ...p.scenes[0], beats: [{ ...p.scenes[0].beats[0], role: 'gone' }] }] },
  ])
    assert.equal(
      readProjectFile(
        JSON.stringify({ format: 'kieu-stage-adaptation', version: 1, project: changed }),
        'copy'
      ),
      null
    )
  assert.equal(readProjectFile('x'.repeat(LIMIT.fileBytes + 1), 'copy'), null)
})
test('stale remove confirmations preserve edited projects, scenes, beats and role assignments', () => {
  const displayed = addBeat(addScene(draft(), 'next', 'Cuối'), 'first', 'b1', 1)
  const snapshot = structuredClone(displayed)
  const beat = snapshot.scenes[0].beats[0]
  const latest = reviseBeat(displayed, 'first', 'b1', { dialogue: 'Vừa sửa ở thẻ khác', role: 'a' })
  const shelf = addProject(emptyAdaptations(), latest)
  assert.equal(removeProject(shelf, snapshot), shelf)
  assert.equal(removeBeat(latest, 'first', beat), latest)
  assert.equal(retireRole(latest, snapshot, 'a'), latest)
  const scene = editScene(latest, 'next', s => ({ ...s, setting: 'Sân khấu mới' }))
  assert.equal(removeEmptyScene(scene, snapshot.scenes[1]), scene)
  assert.equal(removeBeat(displayed, 'first', beat).scenes[0].beats.length, 0)
  assert.equal(removeEmptyScene(latest, snapshot.scenes[1]).scenes.length, 1)
  assert.equal(
    retireRole(latest, snapshot, 'b').cast.some(r => r.id === 'b'),
    false
  )
  assert.deepEqual(removeProject(shelf, structuredClone(latest)).projects, [])
})
test('role editions distinguish an assigned unnamed actor, a duplicate name and an unassigned line', () => {
  let p = reviseBeat(addBeat(draft(), 'first', 'b1', 1), 'first', 'b1', {
    role: 'a',
    dialogue: 'Đây là lời của tôi.',
  })
  p = { ...p, cast: p.cast.map(r => ({ ...r, name: ' ' })) }
  assert.match(actorSheet(p, 'a'), /Phiếu vai · Vai 1 \(chưa đặt tên\)/)
  assert.match(scriptEdition(p), /Vai 1 \(chưa đặt tên\) — Đây là lời của tôi\./)
  assert.equal(
    dramaturgy(p).filter(issue => issue.text.startsWith('Cần đặt tên nhân vật')).length,
    2
  )
  const duplicate = { ...p, cast: p.cast.map(r => ({ ...r, name: 'Khách' })) }
  assert.match(actorSheet(duplicate, 'b'), /Phiếu vai · Khách \(vai 2\)/)
  assert.match(
    scriptEdition(reviseBeat(p, 'first', 'b1', { role: null })),
    /Chưa phân vai — Đây là lời của tôi\./
  )
})
