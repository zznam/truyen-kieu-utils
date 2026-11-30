import { z } from 'zod'
import { normalize } from './kieu'

export const WORKSHOP_KEY = 'kieu-original-verse-v1'
export const MAX_DRAFTS = 24
export const MAX_VERSIONS = 5
export const MAX_BODY = 6000
export const MAX_TITLE = 100
export const MAX_NOTE = 1000

const identifier = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/)
const timestamp = z.number().int().min(0).max(8640000000000000)
const versionSchema = z.object({
  id: identifier,
  label: z.string().min(1).max(60),
  body: z.string().max(MAX_BODY),
  savedAt: timestamp,
})

const draftSchema = z
  .object({
    id: identifier,
    title: z.string().max(MAX_TITLE),
    body: z.string().max(MAX_BODY),
    note: z.string().max(MAX_NOTE),
    goal: z.number().int().min(1).max(20),
    favorite: z.boolean(),
    finished: z.boolean(),
    editedAt: timestamp,
    versions: z.array(versionSchema).max(MAX_VERSIONS),
  })
  .refine(
    draft => new Set(draft.versions.map(version => version.id)).size === draft.versions.length
  )

const notebookSchema = z
  .object({
    version: z.literal(1),
    activeId: identifier.nullable(),
    drafts: z.array(draftSchema).max(MAX_DRAFTS),
  })
  .refine(book => {
    const ids = new Set(book.drafts.map(draft => draft.id))
    if (ids.size !== book.drafts.length) return false
    return book.activeId === null ? book.drafts.length === 0 : ids.has(book.activeId)
  })

export type Workshop = z.infer<typeof notebookSchema>
export type Draft = z.infer<typeof draftSchema>
export type DraftVersion = z.infer<typeof versionSchema>
export type DraftChange = (current: Draft) => Draft
export type PortfolioFilter = 'all' | 'writing' | 'finished' | 'favorites'
export type PortfolioSort = 'recent' | 'title'

export function blankDraft(id: string, now: number): Draft {
  return {
    id,
    title: '',
    body: '',
    note: '',
    goal: 2,
    favorite: false,
    finished: false,
    editedAt: now,
    versions: [],
  }
}

export function initialWorkshop(): Workshop {
  return { version: 1, activeId: 'first', drafts: [blankDraft('first', 0)] }
}

export function parseWorkshop(value: unknown): Workshop | null {
  const parsed = notebookSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

export function draftName(draft: Draft) {
  return draft.title.trim() || 'Bài chưa đặt tên'
}

export function addDraft(book: Workshop, draft: Draft): Workshop {
  if (book.drafts.length >= MAX_DRAFTS || book.drafts.some(item => item.id === draft.id))
    return book
  return { ...book, activeId: draft.id, drafts: [...book.drafts, draft] }
}

export function updateDraft(
  book: Workshop,
  id: string,
  change: DraftChange,
  now: number
): Workshop {
  const current = book.drafts.find(draft => draft.id === id)
  if (!current) return book
  const next = change(current)
  if (next === current) return book
  return {
    ...book,
    drafts: book.drafts.map(draft => (draft.id === id ? { ...next, editedAt: now } : draft)),
  }
}

export function removeDraft(book: Workshop, id: string): Workshop {
  const drafts = book.drafts.filter(draft => draft.id !== id)
  if (drafts.length === book.drafts.length) return book
  const activeId = id === book.activeId ? (drafts.at(-1)?.id ?? null) : book.activeId
  return { ...book, drafts, activeId }
}

export function forkDraft(
  book: Workshop,
  sourceId: string,
  newId: string,
  now: number,
  versionId?: string
): Workshop {
  const source = book.drafts.find(draft => draft.id === sourceId)
  if (!source) return book
  const version = source.versions.find(item => item.id === versionId)
  if (versionId !== undefined && !version) return book
  const suffix = version?.label ?? 'bản sao'
  const draft = {
    ...blankDraft(newId, now),
    title: `${draftName(source)} · ${suffix}`.slice(0, MAX_TITLE),
    body: version?.body ?? source.body,
    note: source.note,
    goal: source.goal,
  }
  return addDraft(book, draft)
}

export function checkpoint(current: Draft, id: string, label: string, now: number): Draft {
  const name = label.trim().slice(0, 60)
  if (
    !name ||
    !current.body.trim() ||
    current.versions.length >= MAX_VERSIONS ||
    current.versions.some(item => item.id === id)
  )
    return current
  return {
    ...current,
    versions: [{ id, label: name, savedAt: now, body: current.body }, ...current.versions],
  }
}

export function portfolio(
  drafts: Draft[],
  query: string,
  filter: PortfolioFilter,
  sort: PortfolioSort
) {
  const needle = normalize(query.trim())
  return drafts
    .filter(draft => {
      if (filter === 'writing' && draft.finished) return false
      if (filter === 'finished' && !draft.finished) return false
      if (filter === 'favorites' && !draft.favorite) return false
      return normalize([draftName(draft), draft.body, draft.note].join('\n')).includes(needle)
    })
    .sort((left, right) =>
      sort === 'title'
        ? draftName(left).localeCompare(draftName(right), 'vi')
        : right.editedAt - left.editedAt
    )
}

export function exportPoem(draft: Draft): string {
  return [draftName(draft), draft.body].join('\n\n').trimEnd()
}
