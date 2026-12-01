import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MAX_REGIONS,
  FILE_BYTES,
  GRID,
  SOURCE_CREDIT,
  between,
  citationSummary,
  displayBox,
  emptyPage,
  formBox,
  formFrom,
  formRange,
  moveRegion,
  overlap,
  percentValue,
  placedRegion,
  pointerPosition,
  publicManifest,
  readWorkingFile,
  regionsMatching,
  reopenManifest,
  reverseTurn,
  sameImage,
  sameForm,
  supportedDimensions,
  turnPoint,
  validBox,
  workingFile,
  type PageDraft,
  type Region,
} from '../lib/facsimile'
import { rasterHeader } from '../lib/facsimile-image'

const image = { digest: 'a'.repeat(64), width: 300, height: 200 }
const range = { start: 128, end: 130 }
const box = { x: 1000, y: 2000, w: 3000, h: 4000 }
const a: Region = { id: 'secret-id', label: 'Dẫn nhập', range, box, note: 'nháp vùng' }
const b: Region = {
  id: 'other',
  label: 'Trang phải',
  range: { start: 129, end: 129 },
  box: { x: 3200, y: 2000, w: 1000, h: 1000 },
  note: '',
}
const project: PageDraft = {
  ...emptyPage(),
  image,
  edition: 'Bản chụp',
  page: 'tờ 7a',
  collection: 'Kho sách',
  note: 'nháp trang',
  turn: 90,
  regions: [a, b],
}

test('normalized boxes round trip every quarter turn with reverse drags, resized images and clipped edges', () => {
  for (const turn of [0, 90, 180, 270] as const) {
    assert.deepEqual(displayBox(displayBox(box, turn), reverseTurn(turn)), box)
    const start = { x: box.x, y: box.y },
      end = { x: box.x + box.w, y: box.y + box.h }
    for (const size of [
      { width: 180, height: 90 },
      { width: 640, height: 1237 },
    ]) {
      const bounds = { ...size, left: -55, top: 31 }
      function client(p: typeof start) {
        const point = turnPoint(p, turn)
        return pointerPosition(
          bounds.left + (point.x * size.width) / GRID,
          bounds.top + (point.y * size.height) / GRID,
          bounds,
          turn
        )!
      }
      assert.deepEqual(between(client(end), client(start)), box)
    }
  }
  assert.deepEqual(pointerPosition(-5, 101, { left: 0, top: 0, width: 100, height: 100 }, 90), {
    x: 10000,
    y: 10000,
  })
  assert.equal(pointerPosition(0, 0, { left: 0, top: 0, width: 0, height: 3 }, 0), null)
  assert.equal(validBox({ ...box, w: 0 }), false)
  assert.equal(validBox({ ...box, x: 9000 }), false)
  assert.equal(validBox({ ...box, y: 0.5 }), false)
})

test('numeric editing keeps hundredths of a percent and validates real edition intervals', () => {
  assert.equal(percentValue('12,34'), 1234)
  for (const v of ['1e1', '-.01', '1.234', '', '1%']) assert.ok(Number.isNaN(percentValue(v)))
  const form = formFrom(range, a)
  assert.deepEqual(formBox(form), box)
  assert.deepEqual(formRange(form), range)
  assert.ok(Number.isNaN(formRange({ ...form, from: '1e0' }).start))
  const regions = placedRegion([], a)
  assert.equal(placedRegion(regions, { ...b, range: { start: 129, end: 180 } }), regions)
  assert.equal(placedRegion(regions, { ...b, box: { ...box, x: -10 } }), regions)
  assert.equal(placedRegion(regions, { ...b, id: '#other' }), regions)
  assert.deepEqual(placedRegion(regions, { ...a, note: 'ü' })[0], { ...a, note: 'ü' })
})

test('reading order, exact line matching, accent-insensitive labels and geometric overlap respect edition IDs', () => {
  assert.deepEqual(regionsMatching([a, b], 'dan'), [a])
  assert.deepEqual(regionsMatching([a, b], '129'), [a, b])
  assert.deepEqual(regionsMatching([a, b], '131'), [])
  assert.deepEqual(citationSummary([a, b]), { unique: 3, repeated: [129] })
  assert.deepEqual(moveRegion([a, b], 'other', -1), [b, a])
  const ordered = [a, b]
  assert.equal(moveRegion(ordered, 'secret-id', -1), ordered)
  assert.equal(overlap(a.box, b.box), true)
  assert.equal(overlap(a.box, { ...b.box, x: 4000 }), false)
})

test('public manifest strips private identifiers, unfinished work and notes, retaining source attribution and canonical geometry', () => {
  const publicFile = publicManifest(project)!
  assert.equal(publicFile.attribution, SOURCE_CREDIT)
  assert.deepEqual(publicFile.image, image)
  assert.deepEqual(
    publicFile.regions.map(r => r.box),
    [a.box, b.box]
  )
  assert.deepEqual(
    publicFile.regions.map(r => r.range),
    [range, b.range]
  )
  assert.doesNotMatch(
    JSON.stringify(publicFile),
    /secret-id|nháp vùng|nháp trang|"note"|"id"|filename|data:image/
  )
  const imported = reopenManifest(publicFile)!
  assert.deepEqual(publicManifest(imported), publicFile)
  assert.deepEqual(
    imported.regions.map(r => r.note),
    ['', '']
  )
  assert.equal(reopenManifest({ ...publicFile, coordinates: 'rotated-pixels' }), null)
  assert.equal(publicManifest({ ...project, page: '  ' }), null)
  assert.equal(publicManifest({ ...project, regions: [] }), null)
  assert.equal(readWorkingFile(publicFile), null)
  const editing = { ...formFrom(range, a), x: '', note: 'còn dở' }
  const privateFile = workingFile(project, a.id, editing, range)
  assert.deepEqual(readWorkingFile(privateFile), privateFile)
  const clean = readWorkingFile(workingFile(project, a.id, formFrom(range, a), range))!
  assert.ok(sameForm(clean.form, formFrom(clean.baseRange, clean.project.regions[0])))
  assert.equal(reopenManifest(privateFile), null)
})

test('relinking requires exact bytes and dimensions; portable drafts reject impossible geometry or stale selection', () => {
  assert.equal(sameImage(image, { ...image }), true)
  assert.equal(sameImage(image, { ...image, digest: 'b'.repeat(64) }), false)
  assert.equal(sameImage(image, { ...image, width: 600 }), false)
  assert.equal(sameImage(null, null), false)
  const form = formFrom(range, a)
  for (const invalid of [
    { image: null },
    { regions: [a, a] },
    { image: { ...image, height: -2 } },
    { regions: [{ ...a, box: { x: 0, y: 1, w: 2, h: 10000 } }] },
    { turn: 1 },
    { regions: [{ ...a, range: { start: 130, end: 129 } }] },
  ])
    assert.equal(
      readWorkingFile(workingFile({ ...project, ...invalid } as PageDraft, '', form, range)),
      null
    )
  assert.equal(readWorkingFile(workingFile(project, 'missing', form, range)), null)
  assert.ok(readWorkingFile(workingFile(emptyPage(), '', { ...form, x: '', from: '' }, range)))
})

test('accept only supported bounded raster headers and never interpret a supplied filename as a type', () => {
  const png = new Uint8Array(24)
  png.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82])
  const view = new DataView(png.buffer)
  view.setUint32(16, 400)
  view.setUint32(20, 300)
  assert.deepEqual(rasterHeader(png), { mime: 'image/png', width: 400, height: 300 })
  view.setUint32(16, 9000)
  assert.equal(rasterHeader(png), null)
  const jpeg = Uint8Array.from([
    255, 216, 255, 224, 0, 6, 5, 4, 3, 2, 255, 194, 0, 11, 8, 0, 200, 1, 44, 1, 1, 0, 0, 255, 217,
  ])
  assert.deepEqual(rasterHeader(jpeg), { mime: 'image/jpeg', width: 300, height: 200 })
  jpeg[13] = 200
  assert.equal(rasterHeader(jpeg), null)
  assert.equal(rasterHeader(new TextEncoder().encode('<svg width="300" height="200"></svg>')), null)
  assert.equal(supportedDimensions(5000, 5000), false)
})

test('private download limit can restore a full legal project including worst-case JSON escaping', () => {
  const bad = '\u0001'
  const region = { ...a, label: bad.repeat(100), note: bad.repeat(800) }
  const regions = Array.from({ length: MAX_REGIONS }, (_, i) => ({
    ...region,
    id: 'r' + String(i).padStart(79, '0'),
  }))
  const full = {
    ...project,
    note: bad.repeat(1500),
    edition: bad.repeat(120),
    collection: bad.repeat(200),
    page: bad.repeat(80),
    regions,
  }
  const work = workingFile(full, regions[0].id, formFrom(range, regions[0]), range)
  assert.ok(readWorkingFile(work))
  assert.ok(Buffer.byteLength(JSON.stringify(work, null, 2)) < FILE_BYTES)
  assert.equal(placedRegion(regions, { ...region, id: 'additional' }), regions)
})
