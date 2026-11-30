import { passageText, verses, words } from './kieu'
import { excerpt } from './reading-room'

export const RECITATION_KEY = 'kieu-recitation-v1'
export const CUE_LIMIT = 24
export const HISTORY_LIMIT = 12
export type Voice = 'a' | 'b'
export type Cue = {
  id: number
  voice: Voice
  note: string
  breath: number
  hold: number
  hard: boolean
}
export type CueSheet = {
  title: string
  cues: Cue[]
  pace: number
  countIn: number
  passes: number
  auto: boolean
}
export type Scope = 'all' | 'a' | 'b' | 'hard'
export type Step = { cue: Cue; pass: number; target: number }
export type Split = {
  id: number
  pass: number
  target: number
  actual: number
  retries: number
  retriedMs: number
  hard: boolean
  complete: boolean
}
export type Report = {
  id: string
  title: string
  date: string
  auto: boolean
  planned: number
  splits: Split[]
}
export type RecitationStore = { version: 1; sheet: CueSheet; history: Report[] }

const sourceById = new Map(verses.map(verse => [verse.id, verse]))
export function source(id: number) {
  return sourceById.get(id)!
}
export function syllables(id: number) {
  return words(source(id).text.normalize('NFC')).length
}
export function cueFor(id: number): Cue {
  return { id, voice: 'a', note: '', breath: 0, hold: 0, hard: false }
}
export function emptyRecitation(): RecitationStore {
  return {
    version: 1,
    sheet: {
      title: 'Buổi tập Kiều',
      cues: verses.slice(0, 2).map(v => cueFor(v.id)),
      pace: 120,
      countIn: 3,
      passes: 1,
      auto: false,
    },
    history: [],
  }
}

export function appendExcerpt(
  sheet: CueSheet,
  from: number,
  to: number
): { sheet: CueSheet; error: string } {
  const lines = excerpt({ start: from, end: to })
  if (!lines.length) return { sheet, error: 'Chọn từ một đến 24 dòng theo thứ tự bản văn.' }
  const additions = lines.filter(line => !sheet.cues.some(cue => cue.id === line.id))
  if (!additions.length) return { sheet, error: 'Các dòng này đã có trong kịch bản.' }
  if (sheet.cues.length + additions.length > CUE_LIMIT)
    return { sheet, error: 'Kịch bản chứa tối đa 24 dòng.' }
  return {
    sheet: { ...sheet, cues: [...sheet.cues, ...additions.map(v => cueFor(v.id))] },
    error: '',
  }
}
export function moveCue(sheet: CueSheet, id: number, delta: -1 | 1): CueSheet {
  const at = sheet.cues.findIndex(c => c.id === id)
  const dest = at + delta
  if (at < 0 || dest < 0 || dest >= sheet.cues.length) return sheet
  const cues = sheet.cues.slice()
  ;[cues[at], cues[dest]] = [cues[dest], cues[at]]
  return { ...sheet, cues }
}
export function scopedCues(sheet: CueSheet, scope: Scope) {
  if (scope === 'all') return sheet.cues
  if (scope === 'hard') return sheet.cues.filter(c => c.hard)
  return sheet.cues.filter(c => c.voice === scope)
}
export function program(sheet: CueSheet, cues: Cue[], pickup: number = 0): Step[] {
  const start = Math.max(
    0,
    cues.findIndex(cue => cue.id === pickup)
  )
  const selected = cues.slice(start)
  const steps: Step[] = []
  for (let pass = 1; pass <= sheet.passes; pass++) {
    for (const cue of selected)
      steps.push({
        cue,
        pass,
        target: Math.round((60000 * syllables(cue.id)) / sheet.pace) + cue.hold * 1000,
      })
  }
  return steps
}

export function cueText(sheet: CueSheet) {
  const rows = sheet.cues.map(cue => {
    const notes = [
      cue.breath ? 'Lấy hơi sau tiếng ' + cue.breath : '',
      cue.hold ? 'Ngân ' + cue.hold + ' giây' : '',
      cue.hard ? 'Dòng khó' : '',
      cue.note,
    ].filter(Boolean)
    return (
      'Giọng ' +
      cue.voice.toUpperCase() +
      ' · ' +
      passageText([source(cue.id)]) +
      (notes.length ? '\n' + notes.join(' · ') : '')
    )
  })
  return [sheet.title, sheet.pace + ' tiếng/phút', ...rows].join('\n\n')
}

export type Run = {
  id: string
  title: string
  steps: Step[]
  auto: boolean
  phase: 'lead' | 'cue' | 'done'
  paused: boolean
  last: number
  leadLeft: number
  elapsed: number
  retries: number
  retriedMs: number
  hard: boolean
  splits: Split[]
}
export function beginRun(sheet: CueSheet, steps: Step[], id: string, now: number): Run | null {
  if (!steps.length) return null
  return {
    id,
    title: sheet.title,
    steps,
    auto: sheet.auto,
    phase: sheet.countIn ? 'lead' : 'cue',
    paused: false,
    last: now,
    leadLeft: sheet.countIn * 1000,
    elapsed: 0,
    retries: 0,
    retriedMs: 0,
    hard: steps[0].cue.hard,
    splits: [],
  }
}
function record(run: Run, complete: boolean): Run {
  const step = run.steps[run.splits.length]
  const split: Split = {
    id: step.cue.id,
    pass: step.pass,
    target: step.target,
    actual: Math.round(run.elapsed),
    retries: run.retries,
    retriedMs: Math.round(run.retriedMs),
    hard: run.hard,
    complete,
  }
  const splits = [...run.splits, split]
  const next = run.steps[splits.length]
  return {
    ...run,
    splits,
    phase: next && complete ? 'cue' : 'done',
    elapsed: 0,
    retries: 0,
    retriedMs: 0,
    hard: next?.cue.hard ?? false,
  }
}

export function tick(initial: Run, now: number): Run {
  if (initial.paused || initial.phase === 'done' || !Number.isFinite(now) || now <= initial.last)
    return initial
  let delta = now - initial.last
  let run = { ...initial, last: now }
  if (run.phase === 'lead') {
    if (delta < run.leadLeft) return { ...run, leadLeft: run.leadLeft - delta }
    delta -= run.leadLeft
    run = { ...run, phase: 'cue', leadLeft: 0 }
  }
  run = { ...run, elapsed: run.elapsed + delta }
  // Timers can fire late. Carry real elapsed time through each scheduled cue.
  while (run.auto && run.phase === 'cue' && run.elapsed >= run.steps[run.splits.length].target) {
    const target = run.steps[run.splits.length].target
    const remainder = run.elapsed - target
    run = record({ ...run, elapsed: target }, true)
    if (run.phase === 'cue') run = { ...run, elapsed: remainder }
  }
  return run
}
export type Action = 'pause' | 'resume' | 'next' | 'restart' | 'flag' | 'finish'
export function act(initial: Run, action: Action, now: number): Run {
  if (initial.phase === 'done') return initial
  if (action === 'resume')
    return initial.paused ? { ...initial, paused: false, last: now } : initial
  const run = tick(initial, now)
  if (run.phase === 'done') return run
  if (action === 'pause') return { ...run, paused: true }
  if (action === 'finish') {
    if (run.phase === 'cue' && (run.elapsed > 0 || run.retries > 0)) return record(run, false)
    return { ...run, phase: 'done' }
  }
  // A cue-scoped click can arrive at an automatic transition. Apply it only to the cue shown.
  if (run.phase !== 'cue' || run.paused || run.splits.length !== initial.splits.length) return run
  if (action === 'next') return record(run, true)
  if (action === 'restart')
    return { ...run, elapsed: 0, retriedMs: run.retriedMs + run.elapsed, retries: run.retries + 1 }
  return { ...run, hard: !run.hard }
}
export function finishReport(run: Run, date: string): Report {
  return {
    id: run.id,
    title: run.title,
    date,
    auto: run.auto,
    planned: run.steps.length,
    splits: run.splits,
  }
}
export function recordReport(store: RecitationStore, report: Report): RecitationStore {
  if (!report.splits.length || store.history.some(item => item.id === report.id)) return store
  return { ...store, history: [report, ...store.history].slice(0, HISTORY_LIMIT) }
}
export function runStats(report: Report) {
  const complete = report.splits.filter(s => s.complete)
  const actual = report.splits.reduce((sum, s) => sum + s.actual + s.retriedMs, 0)
  const successfulMs = complete.reduce((sum, s) => sum + s.actual, 0)
  const target = complete.reduce((sum, s) => sum + s.target, 0)
  const syllableCount = complete.reduce((sum, s) => sum + syllables(s.id), 0)
  const offPace = complete.filter(s => Math.abs(s.actual - s.target) > s.target * 0.2)
  return {
    complete: complete.length,
    actual,
    target,
    delta: successfulMs - target,
    pace: successfulMs > 0 ? Math.round((syllableCount * 60000) / successfulMs) : null,
    retries: report.splits.reduce((n, s) => n + s.retries, 0),
    offPace,
  }
}
export function comparable(a: Report, b: Report) {
  if (
    a.id === b.id ||
    a.auto !== b.auto ||
    a.planned !== b.planned ||
    a.splits.length !== a.planned ||
    b.splits.length !== b.planned
  )
    return false
  return a.splits.every(
    (x, i) =>
      x.complete &&
      b.splits[i].complete &&
      x.id === b.splits[i].id &&
      x.pass === b.splits[i].pass &&
      x.target === b.splits[i].target
  )
}
export function duration(ms: number) {
  return (
    (Math.round(ms / 100) / 10).toLocaleString('vi', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }) + ' s'
  )
}
export function reportText(report: Report) {
  const lines = report.splits.map(s => {
    const take = s.complete ? 'Đã xong' : 'Dở dang'
    return [
      passageText([source(s.id)]),
      'Lượt ' +
        s.pass +
        ' · ' +
        take +
        ' · thực tế ' +
        duration(s.actual) +
        ' / dự kiến ' +
        duration(s.target),
      'Đọc lại ' +
        s.retries +
        ' lần (' +
        duration(s.retriedMs) +
        ')' +
        (s.hard ? ' · Dòng khó' : ''),
    ].join('\n')
  })
  return [
    report.title,
    report.date,
    'Thời gian tập ' + duration(runStats(report).actual),
    ...lines,
  ].join('\n\n')
}

function obj(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function numberIn(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
}
function boundedText(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.length <= limit
}
function validCue(value: unknown): value is Cue {
  return (
    obj(value) &&
    numberIn(value.id, 1) &&
    sourceById.has(value.id) &&
    (value.voice === 'a' || value.voice === 'b') &&
    boundedText(value.note, 160) &&
    numberIn(value.breath, 0, syllables(value.id) - 1) &&
    numberIn(value.hold, 0, 5) &&
    typeof value.hard === 'boolean'
  )
}
function validSheet(value: unknown): value is CueSheet {
  return (
    obj(value) &&
    boundedText(value.title, 80) &&
    Array.isArray(value.cues) &&
    value.cues.length <= CUE_LIMIT &&
    value.cues.every(validCue) &&
    new Set(value.cues.map(c => c.id)).size === value.cues.length &&
    numberIn(value.pace, 40, 240) &&
    numberIn(value.countIn, 0, 10) &&
    numberIn(value.passes, 1, 3) &&
    typeof value.auto === 'boolean'
  )
}
function validSplit(value: unknown): value is Split {
  return (
    obj(value) &&
    numberIn(value.id, 1) &&
    sourceById.has(value.id) &&
    numberIn(value.pass, 1, 3) &&
    numberIn(value.target, 1, 120000) &&
    numberIn(value.actual, 0) &&
    numberIn(value.retries, 0) &&
    numberIn(value.retriedMs, 0) &&
    typeof value.hard === 'boolean' &&
    typeof value.complete === 'boolean'
  )
}
function validReport(value: unknown): value is Report {
  if (
    !obj(value) ||
    !boundedText(value.id, 80) ||
    !value.id ||
    !boundedText(value.title, 80) ||
    !boundedText(value.date, 32) ||
    !Number.isFinite(Date.parse(value.date)) ||
    !numberIn(value.planned, 1, CUE_LIMIT * 3) ||
    typeof value.auto !== 'boolean'
  )
    return false
  if (
    !Array.isArray(value.splits) ||
    !value.splits.length ||
    value.splits.length > value.planned ||
    !value.splits.every(validSplit)
  )
    return false
  const splits: Split[] = value.splits
  return splits.every((s, i) => s.complete || i === splits.length - 1)
}
export function parseRecitation(value: unknown): RecitationStore | null {
  if (
    !obj(value) ||
    value.version !== 1 ||
    !validSheet(value.sheet) ||
    !Array.isArray(value.history) ||
    value.history.length > HISTORY_LIMIT ||
    !value.history.every(validReport) ||
    new Set(value.history.map(r => r.id)).size !== value.history.length
  )
    return null
  return { version: 1, sheet: value.sheet, history: value.history }
}
