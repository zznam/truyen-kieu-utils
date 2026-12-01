import { sourceWords } from './marginalia'
import { excerpt, type ReadingRange } from './reading-room'

export const CAPTION_FILE_LIMIT = 256 * 1024
export const MAX_TIME = 359_999_999
export type Cue = { until: number; start: number; end: number }
export type CaptionProject = { version: 1; range: ReadingRange; cues: Cue[] }

export function captionSource(range: ReadingRange) {
  const tokens: { line: number; word: string; display: string }[] = []
  const boundaries: number[] = []
  for (const verse of excerpt(range)) {
    const words = sourceWords(verse.text)
    words.forEach((word, i) =>
      tokens.push({
        line: verse.id,
        word: word.text,
        display: verse.text.slice(
          i === 0 ? 0 : word.offset,
          words[i + 1]?.offset ?? verse.text.length
        ),
      })
    )
    boundaries.push(tokens.length)
  }
  return { tokens, boundaries }
}
export type CaptionSource = ReturnType<typeof captionSource>
export function cueText(source: CaptionSource, first: number, until: number) {
  let result = ''
  for (let i = first; i < until; i++) {
    if (i > first && source.tokens[i].line !== source.tokens[i - 1].line)
      result = result.trimEnd() + '\n'
    result += source.tokens[i].display
  }
  return result.trim()
}
export function createCaptions(
  range: ReadingRange,
  secondsPerWord = 0.5,
  linesPerCue = 1
): CaptionProject | null {
  const { boundaries } = captionSource(range)
  if (
    !boundaries.length ||
    ![1, 2].includes(linesPerCue) ||
    !Number.isFinite(secondsPerWord) ||
    secondsPerWord < 0.1 ||
    secondsPerWord > 5
  )
    return null
  const cues: Cue[] = []
  let first = 0
  let start = 0
  for (let i = 0; i < boundaries.length; i++) {
    if ((i + 1) % linesPerCue && i + 1 < boundaries.length) continue
    const until = boundaries[i]
    const end = start + Math.round((until - first) * secondsPerWord * 1000)
    cues.push({ until, start, end })
    first = until
    start = end
  }
  return { version: 1, range: { ...range }, cues }
}
function validMs(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= MAX_TIME
}
export function parseCaptionProject(raw: unknown): CaptionProject | null {
  if (
    !raw ||
    typeof raw !== 'object' ||
    !('version' in raw) ||
    raw.version !== 1 ||
    !('range' in raw) ||
    !raw.range ||
    typeof raw.range !== 'object' ||
    !('start' in raw.range) ||
    !('end' in raw.range) ||
    typeof raw.range.start !== 'number' ||
    typeof raw.range.end !== 'number' ||
    !('cues' in raw) ||
    !Array.isArray(raw.cues)
  )
    return null
  const range = { start: raw.range.start, end: raw.range.end }
  const total = captionSource(range).tokens.length
  if (!total || !raw.cues.length || raw.cues.length > total) return null
  const cues: Cue[] = []
  let first = 0
  let previousEnd = 0
  for (const item of raw.cues) {
    if (
      !item ||
      typeof item !== 'object' ||
      !Number.isInteger(item.until) ||
      item.until <= first ||
      item.until > total ||
      !validMs(item.start) ||
      !validMs(item.end) ||
      item.start < previousEnd ||
      item.end <= item.start
    )
      return null
    cues.push({ until: item.until, start: item.start, end: item.end })
    first = item.until
    previousEnd = item.end
  }
  return first === total ? { version: 1, range, cues } : null
}

export function timestamp(ms: number, separator = '.') {
  const pad = (n: number, length = 2) => String(n).padStart(length, '0')
  return (
    pad(Math.floor(ms / 3600000)) +
    ':' +
    pad(Math.floor(ms / 60000) % 60) +
    ':' +
    pad(Math.floor(ms / 1000) % 60) +
    separator +
    pad(ms % 1000, 3)
  )
}
export function readTimestamp(value: string) {
  const m = /^(\d{2}):([0-5]\d):([0-5]\d)[.,](\d{3})$/.exec(value.trim())
  return m
    ? Number(m[1]) * 3600000 + Number(m[2]) * 60000 + Number(m[3]) * 1000 + Number(m[4])
    : null
}
export function updateTime(project: CaptionProject, index: number, start: number, end: number) {
  const cue = project.cues[index]
  if (
    !cue ||
    !validMs(start) ||
    !validMs(end) ||
    start >= end ||
    start < (project.cues[index - 1]?.end ?? 0) ||
    end > (project.cues[index + 1]?.start ?? MAX_TIME)
  )
    return null
  return { ...project, cues: project.cues.map((c, i) => (i === index ? { ...c, start, end } : c)) }
}
export function shiftCues(project: CaptionProject, index: number, delta: number) {
  if (!project.cues[index] || !Number.isSafeInteger(delta)) return null
  const cues = project.cues.map((c, i) =>
    i < index ? c : { ...c, start: c.start + delta, end: c.end + delta }
  )
  if (cues[index].start < (cues[index - 1]?.end ?? 0) || cues[cues.length - 1].end > MAX_TIME)
    return null
  return { ...project, cues }
}
export function splitCue(project: CaptionProject, index: number, wordsBefore: number) {
  const cue = project.cues[index]
  const first = project.cues[index - 1]?.until ?? 0
  if (
    !cue ||
    !Number.isInteger(wordsBefore) ||
    wordsBefore <= 0 ||
    wordsBefore >= cue.until - first ||
    cue.end - cue.start < 2
  )
    return null
  const boundary =
    cue.start +
    Math.max(
      1,
      Math.min(
        cue.end - cue.start - 1,
        Math.round(((cue.end - cue.start) * wordsBefore) / (cue.until - first))
      )
    )
  const cues = [...project.cues]
  cues.splice(
    index,
    1,
    { start: cue.start, end: boundary, until: first + wordsBefore },
    { ...cue, start: boundary }
  )
  return { ...project, cues }
}
export function joinCues(project: CaptionProject, index: number) {
  const cue = project.cues[index]
  const next = project.cues[index + 1]
  if (!cue || !next) return null
  const cues = [...project.cues]
  cues.splice(index, 2, { ...next, start: cue.start })
  return { ...project, cues }
}
export function activeCue(project: CaptionProject, ms: number) {
  return project.cues.findIndex(c => c.start <= ms && ms < c.end)
}

export function sameTimings(left: CaptionProject, right: CaptionProject) {
  return (
    left.range.start === right.range.start &&
    left.range.end === right.range.end &&
    left.cues.length === right.cues.length &&
    left.cues.every((cue, index) => {
      const other = right.cues[index]
      return cue.until === other.until && cue.start === other.start && cue.end === other.end
    })
  )
}
