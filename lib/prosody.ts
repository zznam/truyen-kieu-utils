import { rhymeKey } from '../app/services/lay_kieu'
import { passageText, verses, words, type Verse } from './kieu'

export const tones = ['ngang', 'huyền', 'sắc', 'hỏi', 'ngã', 'nặng'] as const
export type Tone = (typeof tones)[number]
export type Family = 'bằng' | 'trắc'
const marks: Record<string, Tone> = {
  '\u0300': 'huyền',
  '\u0301': 'sắc',
  '\u0309': 'hỏi',
  '\u0303': 'ngã',
  '\u0323': 'nặng',
}

export function syllableTone(word: string): Tone {
  for (const mark of word.normalize('NFD')) if (marks[mark]) return marks[mark]
  return 'ngang'
}

export function scanVerse(verse: Verse) {
  const tokens = words(verse.text.normalize('NFC'))
  const regular = tokens.length === 6 || tokens.length === 8
  const sounds = tokens.map((word, index) => {
    const tone = syllableTone(word)
    const family: Family = tone === 'ngang' || tone === 'huyền' ? 'bằng' : 'trắc'
    const position = index + 1
    const expected: Family | null =
      !regular || position % 2 === 1 ? null : position === 4 ? 'trắc' : 'bằng'
    return { word, position, tone, family, expected, ending: rhymeKey(word) }
  })
  const pattern = sounds.map(sound => (sound.family === 'bằng' ? 'B' : 'T')).join('')
  const deviations = sounds.filter(
    sound => sound.expected !== null && sound.family !== sound.expected
  )
  return { ...verse, sounds, regular, pattern, deviations }
}
export type Scan = ReturnType<typeof scanVerse>

export function octaveCadence(line: Scan) {
  if (line.sounds.length !== 8) return null
  const sixth = line.sounds[5]
  const eighth = line.sounds[7]
  if (sixth.family === 'trắc' || eighth.family === 'trắc') return 'có thanh trắc'
  return sixth.tone === eighth.tone ? 'cùng thanh bằng' : 'khác thanh bằng'
}

export function joinVerses(first?: Scan, next?: Scan) {
  if (
    !first ||
    !next ||
    !first.regular ||
    !next.regular ||
    first.sounds.length === next.sounds.length
  )
    return null
  const left = first.sounds[first.sounds.length - 1]
  const right = next.sounds[5]
  return {
    kind: first.sounds.length === 6 ? 'Vần lưng' : 'Vần chân nối cặp',
    first: first.id,
    next: next.id,
    left,
    right,
    matches: Boolean(left.ending) && left.ending === right.ending,
  }
}

export const scans = verses.map(scanVerse)
export const byId = new Map(scans.map((line, index) => [line.id, index]))
export const outgoing = scans.map((line, index) => joinVerses(line, scans[index + 1]))

export type Query = {
  start: number
  end: number
  shape: 'all' | '6' | '8' | 'other'
  mask: string
  position: number
  tone: Tone | ''
  observation: 'all' | 'deviation' | 'same' | 'different' | 'unlinked' | 'cadence'
  ending: string
}
export const allLines: Query = {
  start: scans[0].id,
  end: scans[scans.length - 1].id,
  shape: 'all',
  mask: '',
  position: 1,
  tone: '',
  observation: 'all',
  ending: '',
}

export function queryError(query: Query) {
  const first = byId.get(query.start)
  const last = byId.get(query.end)
  if (first === undefined || last === undefined || last < first)
    return 'Chọn hai dòng có trong bản văn, theo thứ tự đọc.'
  if (!/^[BT?]{0,32}$/i.test(query.mask.trim())) return 'Mẫu chỉ gồm B, T hoặc ?, tối đa 32 tiếng.'
  if (!Number.isInteger(query.position) || query.position < 1 || query.position > 32)
    return 'Vị trí tiếng phải từ 1 đến 32.'
  if (
    query.ending.trim() &&
    (!/^\p{L}+$/u.test(query.ending.trim().normalize('NFC')) || !rhymeKey(query.ending.trim()))
  )
    return 'Nhập một tiếng có nguyên âm để đối chiếu vần cuối.'
  return null
}

export function findScans(query: Query): Scan[] {
  if (queryError(query)) return []
  const first = byId.get(query.start)!
  const last = byId.get(query.end)!
  const mask = query.mask.trim().toUpperCase()
  const ending = rhymeKey(query.ending.trim())
  const shapeLength = Number(query.shape)
  return scans.slice(first, last + 1).filter((line, offset) => {
    const count = line.sounds.length
    if (query.shape === 'other' && line.regular) return false
    if (Number.isFinite(shapeLength) && shapeLength !== count) return false
    if (
      mask &&
      (count !== mask.length ||
        [...mask].some((char, i) => char !== '?' && char !== line.pattern[i]))
    )
      return false
    if (query.tone && line.sounds[query.position - 1]?.tone !== query.tone) return false
    if (ending && line.sounds.at(-1)?.ending !== ending) return false
    const link = outgoing[first + offset]
    switch (query.observation) {
      case 'same':
        return link?.matches === true
      case 'different':
        return link?.matches === false
      case 'unlinked':
        return !link
      case 'deviation':
        return line.deviations.length > 0
      case 'cadence':
        return octaveCadence(line) === 'cùng thanh bằng'
      default:
        return true
    }
  })
}

export function scanStats(lines: Scan[], position: number) {
  const counts: Record<Tone, number> = { ngang: 0, huyền: 0, sắc: 0, hỏi: 0, ngã: 0, nặng: 0 }
  const endings = new Map<string, number>()
  let total = 0
  let level = 0
  let eligible = 0
  for (const line of lines) {
    for (const sound of line.sounds) {
      counts[sound.tone]++
      total++
    }
    const sound = line.sounds[position - 1]
    if (sound) {
      eligible++
      if (sound.family === 'bằng') level++
    }
    const key = line.sounds.at(-1)?.ending
    if (key) endings.set(key, (endings.get(key) ?? 0) + 1)
  }
  const frequent = [...endings]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'))
    .slice(0, 8)
  return { counts, total, level, eligible, frequent }
}

export function compareScans(left: Scan, right: Scan) {
  return Array.from({ length: Math.max(left.sounds.length, right.sounds.length) }, (_, index) => {
    const a = left.sounds[index]
    const b = right.sounds[index]
    const relation =
      !a || !b
        ? 'thiếu đối phần'
        : a.tone === b.tone
          ? 'trùng thanh'
          : a.family === b.family
            ? 'cùng nhóm'
            : 'khác nhóm'
    return { position: index + 1, left: a, right: b, relation }
  })
}

export function scanReport(line: Scan) {
  const link = outgoing[byId.get(line.id)!]
  return [
    passageText([line]),
    line.pattern.split('').join(' · '),
    ...line.sounds.map(
      sound =>
        `${sound.position}. ${sound.word} · ${sound.tone} · ${sound.family} · đuôi ${sound.ending || '—'}`
    ),
    link &&
      `${link.kind} sang dòng ${link.next}: ${link.left.word} / ${link.right.word} · ${link.matches ? 'trùng' : 'khác'} đuôi chữ.`,
    'Đối chiếu theo chữ viết trong bản văn của ứng dụng.',
  ]
    .filter(Boolean)
    .join('\n')
}

export const PROSODY_KEY = 'kieu-prosody-pins-v1'
export const PIN_LIMIT = 40
type Pins = { version: 1; ids: number[] }
export const emptyPins = (): Pins => ({ version: 1, ids: [] })
export function parsePins(value: unknown): Pins | null {
  if (
    !value ||
    typeof value !== 'object' ||
    !('version' in value) ||
    value.version !== 1 ||
    !('ids' in value) ||
    !Array.isArray(value.ids) ||
    value.ids.length > PIN_LIMIT
  )
    return null
  const ids = value.ids
  if (new Set(ids).size !== ids.length || !ids.every(id => typeof id === 'number' && byId.has(id)))
    return null
  return { version: 1, ids: [...ids] }
}
export function togglePin(pins: Pins, id: number): Pins {
  if (!byId.has(id)) return pins
  if (pins.ids.includes(id)) return { version: 1, ids: pins.ids.filter(item => item !== id) }
  return pins.ids.length < PIN_LIMIT ? { version: 1, ids: [...pins.ids, id] } : pins
}
