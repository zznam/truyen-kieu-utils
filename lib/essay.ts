import { z } from 'zod'
import { excerpt, type ReadingRange } from './reading-room'

export const ESSAY_KEY = 'kieu-literary-essays-v1'
export const MAX_ESSAYS = 12
export const MAX_ARGUMENTS = 16
export const MAX_QUOTES = 32
export const MAX_LINKS = 8
export const MAX_PROSE = 1600
export const ESSAY_FILE_BYTES = 2_000_000
const id = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/)
export const outlines = {
  close: { label: 'Đọc gần', sections: ['Hình ảnh và ngôn từ', 'Giọng điệu và ý nghĩa'] },
  compare: { label: 'So sánh', sections: ['Điểm gặp gỡ', 'Khác biệt', 'Ý nghĩa của đối chiếu'] },
  debate: { label: 'Tranh luận', sections: ['Luận cứ chính', 'Thử thách cách đọc'] },
} as const
export type Outline = keyof typeof outlines
const quoteSchema = z
  .object({ id, start: z.number().int(), end: z.number().int(), fragment: z.string().max(500) })
  .refine(quote => {
    const lines = excerpt(quote)
    return (
      !!lines.length &&
      (!quote.fragment ||
        (quote.fragment === quote.fragment.trim() &&
          lines
            .map(line => line.text)
            .join('\n')
            .includes(quote.fragment)))
    )
  })
const linkSchema = z.object({
  sourceId: id,
  role: z.enum(['support', 'challenge']),
  comment: z.string().max(MAX_PROSE),
})
const blockSchema = z.object({
  id,
  label: z.string().max(100),
  claim: z.string().max(MAX_PROSE),
  reason: z.string().max(MAX_PROSE),
  counter: z.string().max(MAX_PROSE),
  reply: z.string().max(MAX_PROSE),
  bridge: z.string().max(MAX_PROSE),
  task: z.string().max(400),
  reviewed: z.boolean(),
  links: z.array(linkSchema).max(MAX_LINKS),
})
export type Quote = z.infer<typeof quoteSchema>
export type EvidenceLink = z.infer<typeof linkSchema>
export type Argument = z.infer<typeof blockSchema>
export type ArgumentField = 'label' | 'claim' | 'reason' | 'counter' | 'reply' | 'bridge' | 'task'

export function blockGaps(block: Argument): string[] {
  const gaps: string[] = []
  if (!block.claim.trim()) gaps.push('Thiếu luận điểm')
  if (!block.reason.trim()) gaps.push('Thiếu lý giải')
  if (!block.links.some(link => link.role === 'support')) gaps.push('Thiếu dẫn chứng cho luận điểm')
  if (block.links.some(link => !link.comment.trim())) gaps.push('Có dẫn chứng chưa được phân tích')
  if (block.counter.trim() && !block.reply.trim()) gaps.push('Ý kiến đối lập chưa có hồi đáp')
  if (
    !block.counter.trim() &&
    (block.reply.trim() || block.links.some(link => link.role === 'challenge'))
  )
    gaps.push('Chưa nêu ý kiến đối lập')
  return gaps
}
function unique(strings: string[]) {
  return new Set(strings).size === strings.length
}
const essaySchema = z
  .object({
    id,
    title: z.string().max(100),
    author: z.string().max(100),
    question: z.string().max(600),
    thesis: z.string().max(MAX_PROSE),
    intro: z.string().max(MAX_PROSE),
    closing: z.string().max(MAX_PROSE),
    goal: z.number().int().min(0).max(5000),
    active: id,
    blocks: z.array(blockSchema).min(1).max(MAX_ARGUMENTS),
    quotes: z.array(quoteSchema).max(MAX_QUOTES),
  })
  .refine(essay => {
    const sources = new Set(essay.quotes.map(q => q.id))
    return (
      sources.size === essay.quotes.length &&
      unique(essay.quotes.map(q => JSON.stringify([q.start, q.end, q.fragment]))) &&
      unique(essay.blocks.map(b => b.id)) &&
      essay.blocks.some(b => b.id === essay.active) &&
      essay.blocks.every(
        b =>
          unique(b.links.map(link => link.sourceId)) &&
          b.links.every(link => sources.has(link.sourceId)) &&
          (!b.reviewed || !blockGaps(b).length)
      )
    )
  })
export type Essay = z.infer<typeof essaySchema>
export type EditEssay = (recipe: (essay: Essay) => Essay) => boolean
const shelfSchema = z
  .object({
    version: z.literal(1),
    active: id.nullable(),
    essays: z.array(essaySchema).max(MAX_ESSAYS),
  })
  .refine(
    shelf =>
      unique(shelf.essays.map(e => e.id)) &&
      (shelf.active === null ? !shelf.essays.length : shelf.essays.some(e => e.id === shelf.active))
  )
export type EssayShelf = z.infer<typeof shelfSchema>
export function blankArgument(id: string, label: string): Argument {
  return {
    id,
    label,
    claim: '',
    reason: '',
    counter: '',
    reply: '',
    bridge: '',
    task: '',
    reviewed: false,
    links: [],
  }
}
export function newEssay(id: string, title: string, outline: Outline): Essay {
  const blocks = outlines[outline].sections.map((label, i) =>
    blankArgument('section-' + (i + 1), label)
  )
  return {
    id,
    title: title.trim().slice(0, 100),
    author: '',
    question: '',
    thesis: '',
    intro: '',
    closing: '',
    goal: 0,
    active: blocks[0].id,
    blocks,
    quotes: [],
  }
}
export function initialEssays(): EssayShelf {
  return { version: 1, active: 'first', essays: [newEssay('first', 'Bài đọc gần', 'close')] }
}
export function parseEssays(value: unknown): EssayShelf | null {
  const result = shelfSchema.safeParse(value)
  return result.success ? result.data : null
}
export function essayFile(essay: Essay) {
  return JSON.stringify({ format: 'kieu-essay', version: 1, essay })
}
export function readEssay(value: unknown, freshId: string): Essay | null {
  const result = z
    .object({ format: z.literal('kieu-essay'), version: z.literal(1), essay: essaySchema })
    .safeParse(value)
  return result.success && id.safeParse(freshId).success
    ? { ...result.data.essay, id: freshId }
    : null
}
export function addEssay(shelf: EssayShelf, essay: Essay): EssayShelf {
  if (shelf.essays.length >= MAX_ESSAYS || shelf.essays.some(e => e.id === essay.id)) return shelf
  return { ...shelf, active: essay.id, essays: [...shelf.essays, essay] }
}
export function removeEssay(shelf: EssayShelf, id: string): EssayShelf {
  const essays = shelf.essays.filter(essay => essay.id !== id)
  if (essays.length === shelf.essays.length) return shelf
  return { ...shelf, essays, active: shelf.active === id ? (essays[0]?.id ?? null) : shelf.active }
}
export function editEssay(shelf: EssayShelf, id: string, recipe: (e: Essay) => Essay): EssayShelf {
  const original = shelf.essays.find(e => e.id === id)
  if (!original) return shelf
  const next = recipe(original)
  return next === original
    ? shelf
    : { ...shelf, essays: shelf.essays.map(e => (e === original ? next : e)) }
}
export function addArgument(essay: Essay, id: string): Essay {
  if (essay.blocks.length >= MAX_ARGUMENTS || essay.blocks.some(b => b.id === id)) return essay
  return { ...essay, active: id, blocks: [...essay.blocks, blankArgument(id, 'Luận đoạn mới')] }
}
export function updateArgument(essay: Essay, id: string, change: (b: Argument) => Argument): Essay {
  const current = essay.blocks.find(b => b.id === id)
  if (!current) return essay
  const next = change(current)
  return next === current
    ? essay
    : { ...essay, blocks: essay.blocks.map(b => (b === current ? next : b)) }
}
export function setArgumentField(
  essay: Essay,
  id: string,
  field: ArgumentField,
  value: string
): Essay {
  return updateArgument(essay, id, b =>
    b[field] === value
      ? b
      : { ...b, [field]: value, reviewed: field === 'task' ? b.reviewed : false }
  )
}
export function reviewArgument(essay: Essay, displayed: Argument, reviewed: boolean): Essay {
  return updateArgument(essay, displayed.id, current => {
    if (
      reviewed &&
      (blockGaps(current).length || JSON.stringify(current) !== JSON.stringify(displayed))
    )
      return current
    return current.reviewed === reviewed ? current : { ...current, reviewed }
  })
}
export function moveArgument(essay: Essay, id: string, by: 1 | -1): Essay {
  const from = essay.blocks.findIndex(b => b.id === id)
  const to = from + by
  if (from < 0 || to < 0 || to >= essay.blocks.length) return essay
  const blocks = [...essay.blocks]
  ;[blocks[from], blocks[to]] = [blocks[to], blocks[from]]
  return { ...essay, blocks }
}
export function dropArgument(essay: Essay, id: string): Essay {
  if (essay.blocks.length === 1 || !essay.blocks.some(b => b.id === id)) return essay
  const blocks = essay.blocks.filter(b => b.id !== id)
  return { ...essay, blocks, active: essay.active === id ? blocks[0].id : essay.active }
}
export function quoteWords(quote: Quote) {
  return (
    quote.fragment ||
    excerpt(quote)
      .map(line => line.text)
      .join('\n')
  )
}
export function citeRange(range: ReadingRange) {
  return range.start === range.end ? `dòng ${range.start}` : `dòng ${range.start}–${range.end}`
}
export function keepQuote(essay: Essay, id: string, range: ReadingRange, fragment: string): Essay {
  const quote = { id, ...range, fragment: fragment.normalize('NFC').trim() }
  if (
    essay.quotes.length >= MAX_QUOTES ||
    !quoteSchema.safeParse(quote).success ||
    essay.quotes.some(
      q =>
        q.id === id ||
        (q.start === quote.start && q.end === quote.end && q.fragment === quote.fragment)
    )
  )
    return essay
  return { ...essay, quotes: [...essay.quotes, quote] }
}
export function attachQuote(
  essay: Essay,
  blockId: string,
  sourceId: string,
  role: EvidenceLink['role']
): Essay {
  if (!essay.quotes.some(q => q.id === sourceId)) return essay
  return updateArgument(essay, blockId, b => {
    if (b.links.length >= MAX_LINKS || b.links.some(link => link.sourceId === sourceId)) return b
    return { ...b, reviewed: false, links: [...b.links, { sourceId, role, comment: '' }] }
  })
}
export function changeLink(
  essay: Essay,
  blockId: string,
  sourceId: string,
  patch: Partial<Pick<EvidenceLink, 'role' | 'comment'>> | null
): Essay {
  return updateArgument(essay, blockId, b => {
    if (!b.links.some(link => link.sourceId === sourceId)) return b
    const links = patch
      ? b.links.map(link => (link.sourceId === sourceId ? { ...link, ...patch } : link))
      : b.links.filter(link => link.sourceId !== sourceId)
    return { ...b, reviewed: false, links }
  })
}
export function discardQuote(essay: Essay, id: string): Essay {
  if (
    essay.blocks.some(b => b.links.some(link => link.sourceId === id)) ||
    !essay.quotes.some(q => q.id === id)
  )
    return essay
  return { ...essay, quotes: essay.quotes.filter(q => q.id !== id) }
}
