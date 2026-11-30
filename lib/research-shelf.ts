import { normalize, passageText, verses } from './kieu'

export const SHELF_KEY = 'kieu-research-v1'
export const SHELF_LIMIT = 80
export const NOTE_LIMIT = 600
export type EvidenceItem = { id: number; note: string }
export type EvidenceShelf = { version: 1; items: EvidenceItem[] }
const sources = new Map(verses.map(verse => [verse.id, verse]))

export function emptyShelf(): EvidenceShelf {
  return { version: 1, items: [] }
}

export function parseShelf(value: unknown): EvidenceShelf | null {
  if (
    !value ||
    typeof value !== 'object' ||
    !('version' in value) ||
    value.version !== 1 ||
    !('items' in value) ||
    !Array.isArray(value.items) ||
    value.items.length > SHELF_LIMIT
  )
    return null
  const items: EvidenceItem[] = []
  const seen = new Set<number>()
  for (const entry of value.items) {
    if (
      !entry ||
      typeof entry !== 'object' ||
      !sources.has(entry.id) ||
      seen.has(entry.id) ||
      typeof entry.note !== 'string' ||
      entry.note.length > NOTE_LIMIT
    )
      return null
    seen.add(entry.id)
    items.push({ id: entry.id, note: entry.note })
  }
  return { version: 1, items }
}

export function pinEvidence(shelf: EvidenceShelf, id: number): EvidenceShelf {
  if (
    !sources.has(id) ||
    shelf.items.length >= SHELF_LIMIT ||
    shelf.items.some(item => item.id === id)
  )
    return shelf
  return { ...shelf, items: [...shelf.items, { id, note: '' }] }
}

export function saveEvidenceNote(shelf: EvidenceShelf, id: number, note: string): EvidenceShelf {
  if (note.length > NOTE_LIMIT || !shelf.items.some(item => item.id === id)) return shelf
  return { ...shelf, items: shelf.items.map(item => (item.id === id ? { id, note } : item)) }
}

export function evidenceMatches(shelf: EvidenceShelf, search: string) {
  const query = normalize(search.trim().normalize('NFC'))
  return shelf.items.flatMap(item => {
    const verse = sources.get(item.id)
    if (
      !verse ||
      !(
        String(item.id) === query ||
        normalize(verse.text).includes(query) ||
        normalize(item.note.normalize('NFC')).includes(query)
      )
    )
      return []
    return [{ ...item, verse }]
  })
}

export function evidenceText(shelf: EvidenceShelf) {
  return evidenceMatches(shelf, '')
    .map(({ verse, note }) => {
      const citation = passageText([verse])
      return note.trim() ? citation + '\nGhi chú: ' + note : citation
    })
    .join('\n\n')
}
