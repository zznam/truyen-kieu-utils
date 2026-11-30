import assert from 'node:assert/strict'
import test from 'node:test'
import { scenes, motifs, people } from '../lib/atlas-scenes'
import {
  visibleScenes,
  sceneAtLine,
  comparePeople,
  knownPeople,
  findScenes,
  sceneExcerpt,
  makeAtlasRound,
  emptyAtlas,
  parseAtlas,
  toggleScene,
  visibleTrail,
  moveTrail,
  trailText,
  lastLine,
} from '../lib/atlas'

test('editorial waypoints have unique ordered source spans and known people and motifs', () => {
  assert.equal(scenes.length, 17)
  let end = 0
  for (const s of scenes) {
    assert.ok(s.id > end)
    const lines = sceneExcerpt(s)
    assert.equal(lines[0].id, s.id)
    assert.equal(lines.at(-1)?.id, s.end)
    assert.ok(lines.length >= 2)
    assert.ok(s.cast.every(p => p in people) && s.motifs.every(m => m in motifs))
    assert.ok(s.question.endsWith('?') || s.question.length > 25)
    end = s.end
  }
  assert.equal(visibleScenes(1).length, 0)
  assert.equal(visibleScenes(148).length, 2)
  assert.equal(sceneAtLine(visibleScenes(149), 500)?.id, 140)
  assert.ok(!knownPeople(visibleScenes(149)).includes('tu'))
})

test('intersected filters, unread results and character comparisons stay within the reading horizon', () => {
  const available = visibleScenes(739)
  const found = findScenes(available, 'em', 'van', 'vow', false, [])
  assert.deepEqual(
    found.map(s => s.id),
    [726]
  )
  assert.deepEqual(findScenes(available, 'em', 'van', 'vow', true, [726]), [])
  const cmp = comparePeople(available, 'kim', 'van')
  assert.deepEqual(
    cmp.both.map(s => s.id),
    [140, 726]
  )
  assert.deepEqual(
    cmp.firstOnly.map(s => s.id),
    [446]
  )
  assert.deepEqual(
    cmp.secondOnly.map(s => s.id),
    [11]
  )
})
test('tightening the spoiler limit keeps hidden itinerary slots without exporting them', () => {
  let state = { ...emptyAtlas(), through: lastLine }
  for (const id of [140, 3210, 55]) state = toggleScene(state, 'trail', id)
  state = { ...state, through: 149 }
  assert.deepEqual(
    visibleTrail(state).map(s => s.id),
    [140, 55]
  )
  const reordered = moveTrail(state, 55, -1)
  assert.deepEqual(reordered.trail, [55, 3210, 140])
  assert.equal(toggleScene(reordered, 'visits', 3210), reordered)
  const exported = trailText(reordered)
  assert.match(exported, /Nguyễn Du, Truyện Kiều/)
  assert.ok(!exported.includes('Cuốn dây đàn'))
  assert.ok(exported.indexOf('Nấm mộ') < exported.indexOf('Khách xuống ngựa'))
})
test('validates progress and allows a remembered waypoint beyond the new boundary', () => {
  const good = { ...emptyAtlas(), last: 3210, visits: [3210, 11] }
  assert.deepEqual(parseAtlas(good), good)
  for (const bad of [
    null,
    {},
    { ...good, version: 2 },
    { ...good, through: 0 },
    { ...good, through: 2.4 },
    { ...good, last: '11' },
    { ...good, trail: [11, 11] },
    { ...good, visits: [3257] },
  ])
    assert.equal(parseAtlas(bad), null)
})
test('order and quote challenges use only eligible choices and recover their source-backed answer', () => {
  const visible = visibleScenes(739)
  for (const mode of ['order', 'quote'] as const) {
    assert.equal(makeAtlasRound(visible.slice(0, 1), mode, 0), null)
    for (let n = 0; n < 12; n++) {
      const round = makeAtlasRound(visible, mode, n)!
      assert.deepEqual(round, makeAtlasRound(visible, mode, n))
      assert.ok(round.choices.every(s => s.end <= 739))
      assert.equal(new Set(round.choices.map(s => s.id)).size, round.choices.length)
      const answer = round.choices.find(s => s.id === round.answer)!
      if (mode === 'order') assert.equal(answer.id, Math.min(...round.choices.map(s => s.id)))
      else
        assert.deepEqual(
          round.prompt.split('\n'),
          sceneExcerpt(answer)
            .slice(0, 2)
            .map(v => v.text)
        )
    }
  }
})
