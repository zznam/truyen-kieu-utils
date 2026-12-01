import { z } from 'zod'
import {
  ENTRY_LIMIT,
  MAX_SYLLABLES,
  SIZE,
  cellsFor,
  cellKey,
  canonical,
  layoutError,
  numbered,
  positions,
  wordsFor,
  type Puzzle,
  type Word,
} from './crossword-grid'
export const CREATOR_KEY = 'kieu-crossword-creator-v1',
  PLAYER_KEY = 'kieu-crossword-player-v1',
  FILE_LIMIT = 170000
export const emptyPuzzle = (): Puzzle => ({ version: 1, title: '', note: '', entries: [] })
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const coord = z
  .number()
  .int()
  .min(0)
  .max(SIZE - 1)
const wordSchema = z
  .object({
    id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
    line: z.number().int(),
    first: z.number().int().min(0),
    last: z.number().int().min(0),
    clue: z.string().trim().min(1).max(240),
    place: z.object({ row: coord, col: coord, dir: z.enum(['across', 'down']) }).nullable(),
  })
  .refine(w => {
    const n = wordsFor(w).length
    return n >= 2 && n <= MAX_SYLLABLES
  })
const core = z.object({
  version: z.literal(1),
  title: z.string().max(90),
  entries: z.array(wordSchema).max(ENTRY_LIMIT),
})
function validWords(entries: Word[]) {
  return (
    new Set(entries.map(w => w.id)).size === entries.length &&
    new Set(entries.map(w => [w.line, w.first, w.last].join('/'))).size === entries.length &&
    !layoutError(entries)
  )
}
const creator = core.extend({ note: z.string().max(1200) }).refine(w => validWords(w.entries))
export const parsePuzzle = (raw: unknown): Puzzle | null => creator.safeParse(raw).data ?? null
export function saveWord(s: Puzzle, base: Word | null, next: Word) {
  const old = s.entries.find(w => w.id === next.id) ?? null
  if (!same(old, base)) return s
  return (
    parsePuzzle({
      ...s,
      entries: old ? s.entries.map(w => (w.id === old.id ? next : w)) : [...s.entries, next],
    }) ?? s
  )
}
export function removeWord(s: Puzzle, base: Word) {
  const old = s.entries.find(w => w.id === base.id)
  if (!same(old, base)) return s
  return parsePuzzle({ ...s, entries: s.entries.filter(w => w.id !== base.id) }) ?? s
}
export type Lesson = { version: 1; title: string; entries: Word[] }
const learnerSchema = core.refine(
  w => w.entries.length > 0 && w.entries.every(e => e.place) && validWords(w.entries)
)
export function publish(s: Puzzle): Lesson | null {
  const entries = numbered(s.entries).map(({ word }, i) => ({ ...word, id: 'w' + (i + 1) }))
  return entries.length
    ? { version: 1, title: s.title.trim() || 'Ô chữ Truyện Kiều', entries }
    : null
}
export type Player = {
  version: 1
  lesson: Lesson | null
  fills: Record<string, string>
  revealed: string[]
}
export const emptyPlayer = (): Player => ({ version: 1, lesson: null, fills: {}, revealed: [] })
const player = z
  .object({
    version: z.literal(1),
    lesson: learnerSchema.nullable(),
    fills: z.record(z.string(), z.string().max(36)),
    revealed: z.array(z.string()).max(SIZE * SIZE),
  })
  .refine(p => {
    const cells = cellsFor(p.lesson?.entries ?? [])
    return (
      Object.keys(p.fills).every(k => cells.has(k)) &&
      new Set(p.revealed).size === p.revealed.length &&
      p.revealed.every(k => cells.has(k))
    )
  })
export const parsePlayer = (raw: unknown): Player | null => player.safeParse(raw).data ?? null
export const startLesson = (lesson: Lesson): Player => ({ ...emptyPlayer(), lesson })
export type Edit<T> = (fn: (latest: T) => T) => boolean
export function enterCell(p: Player, shown: Player, key: string, text: string, hint = false) {
  if (
    !same(p.lesson, shown.lesson) ||
    p.fills[key] !== shown.fills[key] ||
    text.length > 36 ||
    !cellsFor(p.lesson?.entries ?? []).has(key)
  )
    return p
  const fills = { ...p.fills }
  if (text) fills[key] = text
  else delete fills[key]
  const revealed = hint && !p.revealed.includes(key) ? [...p.revealed, key] : p.revealed
  return { ...p, fills, revealed }
}
export function assessment(w: Word, p: Player) {
  const cells = positions(w),
    correct = cells.filter(
      c => canonical(p.fills[cellKey(c.row, c.col)] ?? '') === canonical(c.text)
    ).length,
    filled = cells.filter(c => !!p.fills[cellKey(c.row, c.col)]?.trim()).length
  return { correct, filled, total: cells.length }
}
const edition = 'truyen-kieu-utils-v1'
export const learnerFile = (lesson: Lesson) =>
  JSON.stringify({ format: 'kieu-crossword-pupil', edition, lesson })
export const creatorFile = (puzzle: Puzzle) =>
  JSON.stringify({ format: 'kieu-crossword-author', edition, puzzle })
export function readCrossword(
  raw: string
): { kind: 'author'; puzzle: Puzzle } | { kind: 'pupil'; lesson: Lesson } | null {
  if (raw.length > FILE_LIMIT) return null
  try {
    const incoming = JSON.parse(raw)
    if (incoming?.edition !== edition) return null
    if (incoming?.format === 'kieu-crossword-author') {
      const puzzle = parsePuzzle(incoming.puzzle)
      return puzzle ? { kind: 'author', puzzle } : null
    }
    if (incoming?.format === 'kieu-crossword-pupil') {
      const lesson = learnerSchema.safeParse(incoming.lesson).data
      return lesson ? { kind: 'pupil', lesson } : null
    }
  } catch {
    return null
  }
  return null
}
export const clueLabel = (n: number, w: Word) =>
  n + ' ' + (w.place?.dir === 'across' ? 'ngang' : 'dọc')
