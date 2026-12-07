import { dayIsValid } from '@/lib/reading-plan'
import { shiftDay } from '@/lib/gamification'
import { explanations, explanationVerses, appVersesById } from '@/lib/kieu-explanations'
import { historicalCitation, historicalNotes } from '@/lib/kieu-notes'
import { normalize } from '@/lib/kieu'

export const EXPLANATION_NOTEBOOK_KEY = 'kieu-explanation-notebook-v1'
export const MEMO_LIMIT = 500
const intervals = [1, 3, 7, 14, 30]
export const notebookKinds = {
  term: 'Từ khó',
  passage: 'Đoạn diễn nghĩa',
  historical: 'Chú thích 1911',
} as const
type NotebookKind = keyof typeof notebookKinds
export type NotebookItem = {
  id: string
  kind: NotebookKind
  title: string
  prompt: string
  answer: string
  line: number | null
  href: string
  credit: string
}
export type NotebookRecord = {
  id: string
  savedOn: string
  reviewOn: string
  remembered: number
  favorite: boolean
  memo: string
}
export type ExplanationNotebook = { version: 1; cards: NotebookRecord[] }
export type Recall = 'again' | 'remembered'

const catalog = new Map<string, NotebookItem>()

for (const entry of explanations) {
  const passage: NotebookItem = {
    id: `passage:${entry.first}`,
    kind: 'passage',
    title: entry.title,
    prompt: explanationVerses(entry)
      .map(verse => verse.text)
      .join('\n'),
    answer: entry.plain,
    line: entry.first,
    href: `/explanations?entry=${entry.first}`,
    credit: `Nguyễn Du, Truyện Kiều · dòng ${entry.first}–${entry.last} · diễn nghĩa biên soạn`,
  }
  catalog.set(passage.id, passage)
  for (const term of entry.terms) {
    const item: NotebookItem = {
      id: `term:${term.id}`,
      kind: 'term',
      title: term.phrase,
      prompt: appVersesById.get(term.line)?.text ?? term.phrase,
      answer: [term.meaning, term.allusion].filter(Boolean).join(' '),
      line: term.line,
      href: `/explanations?line=${term.line}`,
      credit: `Nguyễn Du, Truyện Kiều · dòng ${term.line} · diễn nghĩa biên soạn`,
    }
    catalog.set(item.id, item)
  }
}
for (const note of historicalNotes) {
  const item: NotebookItem = {
    id: `historical:${note.number}`,
    kind: 'historical',
    title: `Chú thích ${note.number}`,
    prompt: note.verse,
    answer: note.note,
    line: note.line,
    href: `/explanations?note=${note.number}`,
    credit: historicalCitation(note.number),
  }
  catalog.set(item.id, item)
}

export function notebookItem(id: string) {
  return catalog.get(id)
}

export function emptyExplanationNotebook(): ExplanationNotebook {
  return { version: 1, cards: [] }
}

function parseRecord(value: unknown): NotebookRecord | null {
  if (!value || typeof value !== 'object') return null
  const { id, savedOn, reviewOn, remembered, favorite, memo } = value as Partial<NotebookRecord>
  if (
    typeof id !== 'string' ||
    !catalog.has(id) ||
    typeof savedOn !== 'string' ||
    !dayIsValid(savedOn) ||
    typeof reviewOn !== 'string' ||
    !dayIsValid(reviewOn) ||
    typeof remembered !== 'number' ||
    !Number.isInteger(remembered) ||
    remembered < 0 ||
    remembered > intervals.length ||
    typeof favorite !== 'boolean' ||
    typeof memo !== 'string' ||
    memo.length > MEMO_LIMIT
  )
    return null
  return { id, savedOn, reviewOn, remembered, favorite, memo }
}

export function parseExplanationNotebook(value: unknown): ExplanationNotebook | null {
  if (!value || typeof value !== 'object') return null
  const { version, cards } = value as Partial<ExplanationNotebook>
  if (version !== 1 || !Array.isArray(cards) || cards.length > catalog.size) return null
  const parsed: NotebookRecord[] = []
  const ids = new Set<string>()
  for (const card of cards) {
    const row = parseRecord(card)
    if (!row || ids.has(row.id)) return null
    parsed.push(row)
    ids.add(row.id)
  }
  return { version, cards: parsed }
}

export function saveExplanation(
  state: ExplanationNotebook,
  id: string,
  today: string
): ExplanationNotebook {
  if (!catalog.has(id) || state.cards.some(card => card.id === id) || !dayIsValid(today))
    return state
  return {
    ...state,
    cards: [
      ...state.cards,
      { id, savedOn: today, reviewOn: today, remembered: 0, favorite: false, memo: '' },
    ],
  }
}

export function mergeExplanationNotebook(
  state: ExplanationNotebook,
  incoming: ExplanationNotebook
): ExplanationNotebook {
  const ids = new Set(state.cards.map(card => card.id))
  const added = incoming.cards.filter(card => !ids.has(card.id))
  return added.length ? { ...state, cards: [...state.cards, ...added] } : state
}

export function changeNotebookCard(
  state: ExplanationNotebook,
  id: string,
  change: (card: NotebookRecord) => NotebookRecord
) {
  if (!state.cards.some(card => card.id === id)) return state
  return { ...state, cards: state.cards.map(card => (card.id === id ? change(card) : card)) }
}

export function gradeNotebookCard(
  card: NotebookRecord,
  recall: Recall,
  day: string
): NotebookRecord {
  if (!dayIsValid(day)) return card
  if (recall === 'again') return { ...card, remembered: 0, reviewOn: day }
  const interval = intervals[Math.min(card.remembered, intervals.length - 1)]
  return {
    ...card,
    remembered: Math.min(card.remembered + 1, intervals.length),
    reviewOn: shiftDay(day, interval),
  }
}

export function notebookSearch(
  state: ExplanationNotebook,
  {
    query,
    kind,
    favorites,
    due,
    today,
    order,
  }: {
    query: string
    kind: NotebookKind | ''
    favorites: boolean
    due: boolean
    today: string
    order: 'recent' | 'source' | 'due'
  }
) {
  const phrase = normalize(query.trim())
  const rows = state.cards.flatMap(card => {
    const item = catalog.get(card.id)
    if (
      !item ||
      (kind && item.kind !== kind) ||
      (favorites && !card.favorite) ||
      (due && card.reviewOn > today)
    )
      return []
    const text = normalize([item.title, item.prompt, item.answer, card.memo].join(' '))
    return text.includes(phrase) ? [{ card, item }] : []
  })
  if (order === 'source') {
    return rows.sort(
      (a, b) =>
        (a.item.line ?? Infinity) - (b.item.line ?? Infinity) ||
        a.item.title.localeCompare(b.item.title, 'vi', { numeric: true })
    )
  }
  if (order === 'due') return rows.sort((a, b) => a.card.reviewOn.localeCompare(b.card.reviewOn))
  return rows.reverse().sort((a, b) => b.card.savedOn.localeCompare(a.card.savedOn))
}
