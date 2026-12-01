import { anchoredText, sourceWords, type Anchor } from './marginalia'
import { verses } from './kieu'

export const SIZE = 13
export const ENTRY_LIMIT = 24
export const MAX_SYLLABLES = 10
export type Place = { row: number; col: number; dir: 'across' | 'down' }
export type Word = Anchor & { id: string; clue: string; place: Place | null }
export type Puzzle = { version: 1; title: string; note: string; entries: Word[] }
const sources = new Map(verses.map(line => [line.id, line.text]))
export const wordsFor = (word: Anchor) => sourceWords(anchoredText(word)).map(t => t.text)
export const canonical = (value: string) => value.trim().normalize('NFC').toLocaleLowerCase('vi')
export const cellKey = (row: number, col: number) => row + ',' + col
export function positions(word: Word) {
  const p = word.place
  if (!p) return []
  return wordsFor(word).map((text, i) => ({
    row: p.row + (p.dir === 'down' ? i : 0),
    col: p.col + (p.dir === 'across' ? i : 0),
    text,
  }))
}
export function maskedSource(w: Word) {
  const text = sources.get(w.line) ?? '',
    tokens = sourceWords(text)
  if (!tokens[w.first] || !tokens[w.last]) return ''
  return text.slice(0, tokens[w.first].offset) + '[ … ]' + text.slice(tokens[w.last].end)
}
export type Cell = { row: number; col: number; text: string; across?: string; down?: string }
export function cellsFor(entries: Word[]) {
  const cells = new Map<string, Cell>()
  for (const w of entries) {
    if (!w.place) continue
    for (const c of positions(w)) {
      const key = cellKey(c.row, c.col),
        cell = cells.get(key) ?? { ...c }
      cell[w.place.dir] = w.id
      cells.set(key, cell)
    }
  }
  return cells
}
/** Each pair of touching cells must be consecutive syllables of a real entry. */
export function layoutError(entries: Word[]) {
  const placed = entries.filter(w => w.place)
  const cells = new Map<string, Cell>(),
    links = new Map(placed.map(w => [w.id, new Set<string>()]))
  for (const w of placed) {
    const dir = w.place!.dir
    for (const c of positions(w)) {
      if (
        !Number.isInteger(c.row) ||
        !Number.isInteger(c.col) ||
        c.row < 0 ||
        c.row >= SIZE ||
        c.col < 0 ||
        c.col >= SIZE
      )
        return 'Từ vượt khỏi khung 13 × 13.'
      const key = cellKey(c.row, c.col),
        cell = cells.get(key)
      if (cell) {
        if (cell[dir]) return 'Hai từ chồng lên nhau theo cùng một chiều.'
        if (canonical(cell.text) !== canonical(c.text))
          return 'Tiếng ở giao điểm không khớp chữ và dấu.'
        const other = (cell.across ?? cell.down)!
        links.get(w.id)!.add(other)
        links.get(other)!.add(w.id)
        cell[dir] = w.id
      } else cells.set(key, { ...c, [dir]: w.id })
    }
  }
  for (const c of cells.values()) {
    const right = cells.get(cellKey(c.row, c.col + 1)),
      below = cells.get(cellKey(c.row + 1, c.col))
    if (
      (right && (!c.across || c.across !== right.across)) ||
      (below && (!c.down || c.down !== below.down))
    )
      return 'Hai ô chạm cạnh mà không thuộc cùng một từ.'
  }
  if (placed.length) {
    const reached = new Set([placed[0].id])
    for (const id of reached) for (const next of links.get(id)!) reached.add(next)
    if (reached.size !== placed.length) return 'Mọi từ trên bảng phải nối với nhau qua giao điểm.'
  }
  return ''
}
export function numbered(entries: Word[]) {
  const placed = entries
    .filter(w => w.place)
    .sort(
      (a, b) =>
        a.place!.row - b.place!.row ||
        a.place!.col - b.place!.col ||
        (a.place!.dir === b.place!.dir ? 0 : a.place!.dir === 'across' ? -1 : 1)
    )
  const numbers = new Map<string, number>()
  return placed.map(word => {
    const p = word.place!,
      key = cellKey(p.row, p.col)
    if (!numbers.has(key)) numbers.set(key, numbers.size + 1)
    return { word, number: numbers.get(key)! }
  })
}
export function fit(entries: Word[], candidate: Word): Place | null {
  const rest = entries.filter(w => w.id !== candidate.id && w.place)
  const tokens = wordsFor(candidate)
  if (!rest.length)
    return { row: Math.floor(SIZE / 2), col: Math.floor((SIZE - tokens.length) / 2), dir: 'across' }
  const cells = cellsFor(rest),
    seen = new Set<string>()
  let best: { place: Place; cross: number; area: number } | null = null
  for (const c of cells.values()) {
    if (c.across && c.down) continue
    const dir = c.across ? 'down' : 'across'
    for (let i = 0; i < tokens.length; i++) {
      if (canonical(tokens[i]) !== canonical(c.text)) continue
      const place: Place = {
        row: c.row - (dir === 'down' ? i : 0),
        col: c.col - (dir === 'across' ? i : 0),
        dir,
      }
      const key = JSON.stringify(place)
      if (seen.has(key)) continue
      seen.add(key)
      const added = { ...candidate, place }
      if (layoutError([...rest, added])) continue
      const positionsAdded = positions(added),
        cross = positionsAdded.filter(p => cells.has(cellKey(p.row, p.col))).length
      const points = [...cells.values(), ...positionsAdded],
        rows = points.map(p => p.row),
        cols = points.map(p => p.col)
      const area =
        (Math.max(...rows) - Math.min(...rows) + 1) * (Math.max(...cols) - Math.min(...cols) + 1)
      if (!best || cross > best.cross || (cross === best.cross && area < best.area))
        best = { place, cross, area }
    }
  }
  return best?.place ?? null
}
export function populate(entries: Word[]) {
  let result = entries,
    changed = true
  while (changed) {
    changed = false
    for (const w of result) {
      if (w.place) continue
      const place = fit(result, w)
      if (place) {
        result = result.map(v => (v.id === w.id ? { ...v, place } : v))
        changed = true
      }
    }
  }
  return result
}
