import test from 'node:test'
import assert from 'node:assert/strict'
import {
  activeCue,
  CAPTION_FILE_LIMIT,
  captionSource,
  createCaptions,
  cueText,
  joinCues,
  MAX_TIME,
  parseCaptionProject,
  readTimestamp,
  shiftCues,
  splitCue,
  timestamp,
  updateTime,
} from '../lib/captions'
import { importSubtitles, subtitleName, subtitles } from '../lib/captions-exchange'
import { excerpt } from '../lib/reading-room'

const project = createCaptions({ start: 1, end: 2 })!
const source = captionSource(project.range)
test('builds contiguous timed word partitions from actual edition text and source ranges', () => {
  assert.deepEqual(project.cues, [
    { start: 0, end: 3000, until: 6 },
    { start: 3000, end: 7000, until: 14 },
  ])
  assert.deepEqual(parseCaptionProject(project), project)
  const combined = createCaptions({ start: 129, end: 131 }, 0.3, 2)!
  assert.equal(combined.cues.length, 2)
  const parts = captionSource(combined.range)
  assert.deepEqual(
    excerpt(combined.range)
      .map(v => v.text)
      .join('\n'),
    cueText(parts, 0, parts.tokens.length)
  )
  assert.equal(combined.cues.at(-1)?.end, parts.tokens.length * 300)
  assert.equal(createCaptions({ start: 1, end: 41 }), null)
  assert.equal(createCaptions({ start: 2, end: 1 }), null)
  assert.equal(createCaptions({ start: 1, end: 1 }, Infinity), null)
})
test('time entry is millisecond precise, rejects impossible or overlapping times, and respects open end boundaries', () => {
  for (const time of [0, 1, 99, 1001, 60111, 3602570, MAX_TIME])
    assert.equal(readTimestamp(timestamp(time)), time)
  for (const value of ['123', '00:60:00.000', '00:00:60.001', '00:00:01.2', '100:00:00.000'])
    assert.equal(readTimestamp(value), null)
  for (const [a, b] of [
    [0, 0],
    [-1, 400],
    [10, 3100],
    [NaN, 3],
    [0, 2.5],
  ])
    assert.equal(updateTime(project, 0, a, b), null)
  const gap = updateTime(project, 0, 500, 2500)!
  assert.equal(activeCue(gap, 499), -1)
  assert.equal(activeCue(gap, 500), 0)
  assert.equal(activeCue(gap, 2500), -1)
  assert.equal(activeCue(gap, 3000), 1)
  assert.equal(activeCue(gap, 7000), -1)
})
test('offsets are atomic across the chosen suffix and respect the preceding cue and hour ceiling', () => {
  const shifted = shiftCues(project, 1, 1200)!
  assert.deepEqual(shifted.cues[0], project.cues[0])
  assert.deepEqual(shifted.cues[1], { until: 14, start: 4200, end: 8200 })
  assert.deepEqual(shiftCues(shifted, 1, -1200), project)
  assert.equal(shiftCues(project, 1, -1), null)
  assert.equal(shiftCues(project, 0, -1), null)
  assert.equal(shiftCues(project, 0, MAX_TIME), null)
  assert.equal(shiftCues(project, 4, 1), null)
  assert.deepEqual(
    shiftCues(project, 0, 100)!.cues.map(c => c.start),
    [100, 3100]
  )
})
test('splitting keeps each source token and merging retains the outside interval across silence', () => {
  const split = splitCue(project, 0, 2)!
  assert.deepEqual(split.cues.slice(0, 2), [
    { start: 0, end: 1000, until: 2 },
    { start: 1000, end: 3000, until: 6 },
  ])
  assert.equal(cueText(source, 0, 2), 'Trăm năm')
  assert.equal(cueText(source, 2, 6), 'trong cõi người ta,')
  assert.deepEqual(joinCues(split, 0), project)
  assert.equal(joinCues(project, 1), null)
  assert.equal(splitCue(project, 0, 6), null)
  assert.equal(splitCue(updateTime(project, 0, 0, 1)!, 0, 1), null)
  const tiny = splitCue(updateTime(project, 0, 0, 2)!, 0, 5)!
  assert.equal(tiny.cues[0].end, 1)
  const merged = joinCues(shiftCues(project, 1, 2000)!, 0)!
  assert.deepEqual(merged.cues, [{ until: 14, start: 0, end: 9000 }])
})
test('project recovery requires complete, chronological, strictly advancing source coverage', () => {
  const c = project.cues
  for (const data of [
    null,
    { ...project, version: 2 },
    { ...project, range: { start: 239, end: -8 } },
    { ...project, cues: [] },
    { ...project, cues: [c[0]] },
    { ...project, cues: [c[0], { ...c[1], start: 2999 }] },
    { ...project, cues: [c[0], { ...c[1], until: 6 }] },
    { ...project, cues: [c[0], { ...c[1], end: MAX_TIME + 1 }] },
  ])
    assert.equal(parseCaptionProject(data), null)
  assert.ok(subtitleName(project, 'srt').includes('Nguyen-Du_Truyen-Kieu_dong-1-2'))
})
test('SRT and WebVTT round trips preserve exact gaps, splits, multi-line payloads and an unsplit source anomaly', () => {
  for (const range of [
    { start: 1, end: 4 },
    { start: 126, end: 131 },
    { start: 3256, end: 3257 },
  ]) {
    const a = createCaptions(range, 0.25, 2)!
    const adjusted = shiftCues(splitCue(a, 0, 3)!, 1, 751)!
    for (const format of ['srt', 'vtt'] as const) {
      const payload = subtitles(adjusted, format)
      assert.ok(payload.includes(format === 'srt' ? '00:00:00,750' : '00:00:00.750'))
      assert.deepEqual(importSubtitles('\uFEFF' + payload.normalize('NFD'), a).project, adjusted)
      if (format === 'vtt') assert.ok(payload.startsWith('WEBVTT\n\nNOTE Nguyễn Du, Truyện Kiều'))
    }
  }
})
test('import rejects out-of-source text, unsupported markup, truncated text, overlap, and oversized files atomically', () => {
  const valid = subtitles(project, 'srt')
  for (const raw of [
    valid.replace('Trăm', 'Tram'),
    valid.replace('Trăm', '<b>Trăm</b>'),
    valid.replace('00:00:03,000 -->', '00:00:02,999 -->'),
    valid.split('\r\n\r\n')[0],
    valid.replace('00:00:03,000', '00:00:03.000'),
    'x'.repeat(CAPTION_FILE_LIMIT + 1),
  ]) {
    const before = JSON.stringify(project)
    assert.ok(importSubtitles(raw, project).error)
    assert.equal(JSON.stringify(project), before)
  }
})
