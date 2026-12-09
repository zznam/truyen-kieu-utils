'use client'

import Link from 'next/link'
import { toast } from 'sonner'
import { comparisonHref } from '@/lib/explanation-comparison'
import { historicalCitation, historicalEdition, type HistoricalNote } from '@/lib/kieu-notes'
import { SaveExplanation } from './notebook-provider'

export function HistoricalCard({ note }: { note: HistoricalNote }) {
  async function copyCitation() {
    try {
      await navigator.clipboard.writeText(historicalCitation(note.number))
      toast.success('Đã sao chép trích dẫn')
    } catch {
      toast.error('Chưa thể sao chép trích dẫn')
    }
  }
  return (
    <article className="explanation-card">
      <h3>Chú thích {note.number}</h3>
      <blockquote lang="vi">{note.verse}</blockquote>
      <p>{note.note}</p>
      <p className="muted small">
        {note.line === null
          ? 'Câu theo bản 1911 · Chưa có dòng trùng duy nhất trong bản ứng dụng.'
          : `Câu theo bản 1911 · Khớp dòng ${note.line} trong bản ứng dụng.`}
      </p>
      <div className="explanation-actions">
        {note.line !== null && <Link href={`/full?line=${note.line}`}>Đọc dòng {note.line}</Link>}
        <a href={`${historicalEdition.url}#cite_note-${note.number}`}>Xem chú thích gốc</a>
        <Link href={`/explanations?note=${note.number}`}>Liên kết đến mục</Link>
        <Link href={comparisonHref(undefined, note.number)}>Đối chiếu chú thích</Link>
        <SaveExplanation id={`historical:${note.number}`} label={`chú thích ${note.number}`} />
        <button className="text-button" onClick={copyCitation}>
          Sao chép trích dẫn
        </button>
      </div>
    </article>
  )
}
