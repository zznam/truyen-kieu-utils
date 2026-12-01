import { anthologyPassage } from './anthologies'
import type { Ebook } from './ebook'
import type { Verse } from './kieu'
import { words } from './kieu'

export const cardExercises = {
  recall: 'Nhớ lời thơ',
  locate: 'Tìm dòng nguồn',
  reflect: 'Viết lời bình',
} as const
export type CardExercise = keyof typeof cardExercises
export type CardSettings = {
  perSheet: 4 | 8
  paper: 'A4' | 'Letter'
  flip: 'long' | 'short'
  sides: 'both' | 'front' | 'back'
  exercise: CardExercise
}
export type VerseCard = { number: number; lines: Verse[] }
export type CardFace = { label: string; text: string[]; ruled: boolean }
export const defaultCardSettings: CardSettings = {
  perSheet: 8,
  paper: 'A4',
  flip: 'long',
  sides: 'both',
  exercise: 'recall',
}

export function verseCards(book: Ebook) {
  const cards: VerseCard[] = []
  for (const chapter of book.chapters) {
    for (let i = 0; i < chapter.lines.length; i++) {
      const first = chapter.lines[i]
      const pair = anthologyPassage(first.id)
      const next = chapter.lines[i + 1]
      const lines = [first]
      // A range may start on the second verse or end before its partner.
      if (next && pair[0]?.id === first.id && pair[1]?.id === next.id) {
        lines.push(next)
        i++
      }
      cards.push({ number: cards.length + 1, lines })
    }
  }
  return cards
}

function citation(card: VerseCard) {
  return 'Dòng ' + card.lines.map(line => line.id).join('–')
}
export function cardFace(card: VerseCard, exercise: CardExercise, back: boolean): CardFace {
  const text = card.lines.map(line => line.text)
  const source = citation(card)
  if (back) {
    if (exercise === 'reflect') return { label: source, text: ['Lời bình của tôi'], ruled: true }
    return { label: source, text, ruled: false }
  }
  if (exercise === 'locate') return { label: 'Đoạn này ở dòng nào?', text, ruled: false }
  if (exercise === 'reflect') return { label: 'Chọn một chữ để bàn', text, ruled: false }
  if (text.length > 1) return { label: 'Đọc tiếp dòng sau', text: [text[0]], ruled: false }
  return {
    label: 'Đọc trọn dòng',
    text: [words(text[0]).slice(0, 2).join(' ') + '…'],
    ruled: false,
  }
}

// The back of a portrait sheet is mirrored across its physical binding edge.
// Empty slots must also be mirrored when the final sheet is partly filled.
export function cardSheet(
  cards: VerseCard[],
  sheet: number,
  settings: CardSettings,
  back: boolean
) {
  const { perSheet, flip } = settings
  return Array.from({ length: perSheet }, (_, slot) => {
    const row = Math.floor(slot / 2)
    const column = slot % 2
    let source = slot
    if (back) source = flip === 'long' ? row * 2 + 1 - column : perSheet - 2 - row * 2 + column
    return cards[sheet * perSheet + source] ?? null
  })
}
