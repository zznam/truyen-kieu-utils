import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildJigsaw,
  changeSeat,
  coverage,
  fillCoverage,
  homeSheet,
  moveBoundary,
  packetFor,
  parseJigsaw,
  phases,
  readPacket,
  readReturn,
  returnFile,
  routeText,
  swapHomes,
} from '../lib/jigsaw'
import { excerpt } from '../lib/reading-room'
const firstPlanId = '11111111111111111111111111111111'
const secondPlanId = '22222222222222222222222222222222'
const plan = buildJigsaw(firstPlanId, { start: 128, end: 134 }, 3, 11, 3)!
const quote = excerpt(plan.range)
test('partitions source order, retaining each entry exactly once, with balanced fragment lengths', () => {
  assert.deepEqual(
    plan.stations.flatMap(s => excerpt(s.range)),
    quote
  )
  assert.deepEqual(
    plan.stations.map(s => excerpt(s.range).length),
    [3, 2, 2]
  )
  assert.equal(quote[1].id, 129)
  assert.ok(quote[1].text.includes('Tạ lòng'))
  assert.equal(buildJigsaw(firstPlanId, { start: 129, end: 129 }, 2, 2, 2), null)
  assert.equal(buildJigsaw(firstPlanId, { start: 1, end: 41 }, 3, 5, 1), null)
  for (const [parts, n, homes] of [
    [7, 16, 2],
    [0, 16, 2],
    [3, 0, 2],
    [3, 4, 5],
    [3, 49, 4],
    [3, 16, 1.5],
  ])
    assert.equal(buildJigsaw(firstPlanId, plan.range, parts, n, homes), null)
})
test('uneven anonymous rosters balance both types of groups independently; coverage uses only present seats', () => {
  for (let n = 1; n <= 48; n++)
    for (let homes = 1; homes <= Math.min(12, n); homes++) {
      const p = buildJigsaw(firstPlanId, plan.range, 3, n, homes)!
      const { byHome, experts } = coverage(p)
      for (const sizes of [byHome.map(g => g.flat().length), experts.map(list => list.length)])
        assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1)
      assert.deepEqual(
        byHome.flat(2).sort((a, b) => a - b),
        Array.from({ length: n }, (_, i) => i + 1)
      )
      if (n >= 3 * homes) assert.ok(byHome.every(group => group.every(g => g.length > 0)))
    }
  const absent = changeSeat(plan, 1, { absent: true })
  assert.ok(!coverage(absent).experts.flat().includes(1))
  assert.equal(absent.seats[0].home, plan.seats[0].home)
})
test('boundary moves keep complete nonempty partitions and clear returned evidence only when its source leaves', () => {
  const p = {
    ...plan,
    stations: plan.stations.map((s, i) =>
      i ? s : { ...s, slip: { line: s.range.end, idea: 'ý', question: 'hỏi' } }
    ),
  }
  const next = moveBoundary(p, 0, -1)!
  assert.equal(next.stations[0].slip, null)
  assert.deepEqual(
    next.stations.flatMap(s => excerpt(s.range)),
    quote
  )
  assert.equal(next.stations[1].range.start, p.stations[0].range.end)
  assert.equal(moveBoundary(moveBoundary(next, 0, -1)!, 0, -1), null)
})
test('repairs only redundant, present experts inside each home and reports irreducible gaps', () => {
  const original = buildJigsaw(firstPlanId, { start: 1, end: 3 }, 3, 6, 2)!
  const mixed = changeSeat(changeSeat(original, 2, { station: 1 }), 6, { absent: true })
  const fixed = fillCoverage(mixed)
  assert.deepEqual(fixed.moves, [{ number: 2, from: 1, to: 2 }])
  assert.ok(coverage(fixed.project).byHome[0].every(ids => ids.length))
  assert.equal(coverage(fixed.project).byHome[1][2].length, 0)
  assert.equal(fillCoverage(fixed.project).project, fixed.project)
  const swap = swapHomes(fixed.project, 1, 5)
  assert.deepEqual(
    swap.seats.map(s => s.station),
    fixed.project.seats.map(s => s.station)
  )
  assert.equal(swap.seats[0].home, 2)
  assert.equal(swap.seats[4].home, 1)
  assert.deepEqual(coverage(swap).experts, coverage(fixed.project).experts)
})
test('public packet strips private fields and binds a return to its exact source and current instructions', () => {
  const p = { ...plan, stations: plan.stations.map(s => ({ ...s, guide: 'bí mật' })) }
  const packet = packetFor(p, 0)
  assert.ok(!JSON.stringify(packet).includes('bí mật'))
  assert.deepEqual(
    readPacket({ ...packet, home: 'private', focus: { ...packet.focus, guide: 'private' } }),
    packet
  )
  const slip = { line: 129, idea: 'Chi tiết', question: 'Tại sao?' }
  const file = JSON.parse(returnFile(packet, slip)!)
  assert.deepEqual(readReturn(file, p), { index: 0, slip })
  assert.equal(returnFile(packet, { ...slip, line: 134 }), null)
  assert.equal(readReturn({ ...file, slip: { ...slip, idea: ' ' } }, p), null)
  assert.equal(readReturn(file, { ...p, synthesis: 'Câu hỏi mới' }), null)
  assert.equal(readReturn(file, moveBoundary(p, 0, 1)!), null)
  assert.equal(readPacket({ ...packet, edition: 'khác' }), null)
})
test('a return belongs only to the originating class, including after private backup restore', () => {
  const original = buildJigsaw(firstPlanId, plan.range, 3, 11, 3)!
  const other = buildJigsaw(secondPlanId, plan.range, 3, 11, 3)!
  const packet = packetFor(original, 0)
  const slip = { line: 129, idea: 'Dẫn chứng của lớp đầu', question: 'Vì sao?' }
  const file = JSON.parse(returnFile(packet, slip)!)
  assert.equal(readReturn(file, other), null)
  assert.deepEqual(readReturn(file, parseJigsaw(JSON.parse(JSON.stringify(original)))!), {
    index: 0,
    slip,
  })
  for (const planId of [undefined, '', 'nhóm riêng']) {
    assert.equal(parseJigsaw({ ...original, planId }), null)
    assert.equal(readPacket({ ...packet, planId }), null)
    assert.equal(readReturn({ ...file, packet: { ...packet, planId } }, original), null)
  }
})
test('private restores count every assigned seat when checking home-group balance', () => {
  const p = buildJigsaw(firstPlanId, plan.range, 3, 6, 2)!
  // Home 1 has two absent pupils, yet its three assigned seats are still valid.
  const valid = changeSeat(changeSeat(p, 1, { absent: true }), 2, { absent: true })
  assert.deepEqual(parseJigsaw(valid), valid)
  // Two present in each group obscures a 4-to-2 assignment in an attendance-only check.
  const invalid = { ...valid, seats: valid.seats.map((s, i) => (i === 3 ? { ...s, home: 1 } : s)) }
  assert.deepEqual(
    coverage(invalid).byHome.map(group => group.flat().length),
    [2, 2]
  )
  assert.equal(parseJigsaw(invalid), null)
  assert.equal(parseJigsaw({ ...p, homes: -1 }), null)
})
test('projects and paper exports validate references, group bounds, sequence and attribution', () => {
  assert.deepEqual(parseJigsaw(JSON.parse(JSON.stringify(plan))), plan)
  for (const invalid of [
    { homes: 13 },
    { version: 2 },
    { stations: plan.stations.slice(1) },
    { seats: [{ home: 5, station: 3, absent: false }] },
  ])
    assert.equal(parseJigsaw({ ...plan, ...invalid }), null)
  const p = {
    ...plan,
    stations: plan.stations.map((s, i) => ({
      ...s,
      guide: 'RIÊNG',
      slip: i ? null : { line: 129, idea: 'Chi tiết', question: 'Tại sao?' },
    })),
  }
  assert.ok(homeSheet(p, 1).includes('Dòng 129 · Chi tiết'))
  for (const paper of [homeSheet(p, 1), routeText(p, 1)]) {
    assert.ok(!paper.includes('RIÊNG'))
    assert.ok(paper.includes('Nguyễn Du, Truyện Kiều'))
  }
  assert.deepEqual(
    phases(plan).map(s => [s.start, s.end]),
    [
      [0, 8],
      [8, 11],
      [11, 14],
      [14, 17],
      [17, 22],
    ]
  )
  assert.ok(routeText(plan, 1).includes('Lượt dạy lại 1 · phút 8–11'))
})
