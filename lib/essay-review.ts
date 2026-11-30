import { words } from './kieu'
import { blockGaps, citeRange, quoteWords, type Argument, type Essay, type Quote } from './essay'

export const editionCredit = 'Nguyễn Du, Truyện Kiều · số dòng theo bản văn trong ứng dụng'
export function blockTitle(block: Argument) {
  return block.label.trim() || 'Luận đoạn chưa đặt tên'
}
export function essayTitle(essay: Essay) {
  return essay.title.trim() || 'Bài chưa đặt tên'
}
export function usesOf(essay: Essay, sourceId: string) {
  return essay.blocks.filter(block => block.links.some(link => link.sourceId === sourceId))
}
export function essayReview(essay: Essay) {
  const issues: { text: string; section?: string; source?: string }[] = []
  if (!essay.thesis.trim()) issues.push({ text: 'Chưa nêu luận đề' })
  if (!essay.closing.trim()) issues.push({ text: 'Chưa viết kết luận' })
  for (const block of essay.blocks) {
    for (const gap of blockGaps(block)) issues.push({ text: gap, section: block.id })
  }
  for (const quote of essay.quotes) {
    const uses = usesOf(essay, quote.id)
    if (uses.length === 0)
      issues.push({ text: 'Dẫn chứng chưa gắn với luận đoạn', source: quote.id })
    if (uses.length > 1)
      issues.push({ text: `Dẫn chứng được dùng ở ${uses.length} luận đoạn`, source: quote.id })
  }
  return issues
}

export function proseLength(essay: Essay) {
  const prose = [essay.intro, essay.thesis, essay.closing]
  for (const block of essay.blocks)
    prose.push(
      block.claim,
      block.reason,
      block.counter,
      block.reply,
      block.bridge,
      ...block.links.map(link => link.comment)
    )
  const authored = prose.reduce((sum, text) => sum + words(text.normalize('NFC')).length, 0)
  const lengths = new Map(essay.quotes.map(q => [q.id, words(quoteWords(q)).length]))
  const quoted = essay.blocks.reduce(
    (sum, b) =>
      sum + b.links.reduce((subtotal, link) => subtotal + (lengths.get(link.sourceId) ?? 0), 0),
    0
  )
  return { authored, quoted }
}
export function manuscript(essay: Essay, notes: 'inline' | 'end') {
  const used: Quote[] = []
  const body = [essay.intro, essay.thesis]
  function cite(block: Argument, role: 'support' | 'challenge') {
    for (const link of block.links.filter(link => link.role === role)) {
      const quote = essay.quotes.find(q => q.id === link.sourceId)
      if (!quote) continue
      if (!used.some(q => q.id === quote.id)) used.push(quote)
      const ref =
        notes === 'end'
          ? `[${used.findIndex(q => q.id === quote.id) + 1}]`
          : `(${citeRange(quote)})`
      body.push(`“${quoteWords(quote)}” ${ref}`, link.comment)
    }
  }
  for (const block of essay.blocks) {
    body.push(block.claim, block.reason)
    cite(block, 'support')
    body.push(block.counter)
    cite(block, 'challenge')
    body.push(block.reply, block.bridge)
  }
  body.push(essay.closing)
  const parts = [essayTitle(essay), essay.author, ...body].map(text => text.trim()).filter(Boolean)
  if (used.length) {
    parts.push(editionCredit)
    if (notes === 'end') parts.push(used.map((q, i) => `[${i + 1}] ${citeRange(q)}`).join('\n'))
  }
  return parts.join('\n\n')
}
export function argumentOutline(essay: Essay) {
  const lines = [essayTitle(essay), essay.question.trim(), essay.thesis.trim()]
  essay.blocks.forEach((block, i) => {
    lines.push(`${i + 1}. ${blockTitle(block)}`)
    if (block.claim.trim()) lines.push(`Luận điểm — ${block.claim.trim()}`)
    if (block.counter.trim()) lines.push(`Phản đề — ${block.counter.trim()}`)
    for (const link of block.links) {
      const quote = essay.quotes.find(q => q.id === link.sourceId)
      if (quote)
        lines.push(`${link.role === 'support' ? 'Căn cứ' : 'Đối chứng'} — ${citeRange(quote)}`)
    }
    if (block.task.trim()) lines.push(`Việc cần sửa — ${block.task.trim()}`)
  })
  if (essay.blocks.some(b => b.links.length)) lines.push(editionCredit)
  return lines.filter(Boolean).join('\n')
}
