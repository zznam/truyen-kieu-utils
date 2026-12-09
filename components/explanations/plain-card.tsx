'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { downloadText } from '@/components/download-text'
import { comparisonHref } from '@/lib/explanation-comparison'
import {
  explanationText,
  explanationVerses,
  readingParts,
  type PassageExplanation,
  type TermExplanation,
} from '@/lib/kieu-explanations'
import { notesForLine } from '@/lib/kieu-notes'
import { SaveExplanation } from './notebook-provider'

export function PlainCard({
  entry,
  terms,
  currentLine,
  cutoff,
  detailed,
}: {
  entry: PassageExplanation
  terms: TermExplanation[]
  currentLine?: number
  cutoff?: number
  detailed: boolean
}) {
  const [context, setContext] = useState(false)
  const original = explanationVerses(entry, context).filter(
    verse => cutoff === undefined || verse.id <= cutoff
  )
  const notes = explanationVerses(entry).flatMap(verse => notesForLine(verse.id))
  async function copy() {
    try {
      await navigator.clipboard.writeText(explanationText(entry))
      toast.success('Đã sao chép diễn nghĩa và nguồn')
    } catch {
      toast.error('Chưa thể sao chép diễn nghĩa')
    }
  }

  return (
    <article className="explanation-card">
      <h3>{entry.title}</h3>
      <p className="muted small">
        {readingParts[entry.part]} · dòng {entry.first}–{entry.last}
      </p>
      <div className="explanation-parallel">
        <div>
          <h4>Nguyên văn</h4>
          <blockquote>
            {original.map(verse => (
              <p
                key={verse.id}
                className={verse.id === currentLine ? 'explanation-active-line' : undefined}
              >
                <small className="muted">{verse.id}</small> {verse.text}
              </p>
            ))}
          </blockquote>
          <button
            className="text-button"
            aria-pressed={context}
            onClick={() => setContext(!context)}
          >
            {context ? 'Thu gọn ngữ cảnh' : 'Mở rộng ngữ cảnh'}
          </button>
        </div>
        <div>
          <h4>Diễn nghĩa biên soạn</h4>
          <p>{entry.plain}</p>
          {!!terms.length && (
            <dl className="explanation-terms">
              {terms.map(term => (
                <div key={term.id}>
                  <dt>
                    <Link
                      href={`/full?line=${term.line}`}
                      aria-label={`${term.phrase} · đọc dòng ${term.line}`}
                    >
                      {term.phrase}
                    </Link>
                  </dt>
                  <dd>{term.meaning}</dd>
                  {term.allusion && (
                    <dd className="muted">
                      <strong>Điển tích.</strong> {term.allusion}
                    </dd>
                  )}
                  <dd>
                    <SaveExplanation id={`term:${term.id}`} label={term.phrase} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
      <div className="explanation-actions">
        <SaveExplanation
          id={`passage:${entry.first}`}
          label={`đoạn ${entry.first}–${entry.last}`}
        />
        <Link href={comparisonHref({ start: entry.first, end: entry.last })}>Đối chiếu đoạn</Link>
        {detailed ? (
          <>
            <Link href={`/reading-room?from=${entry.first}&to=${entry.last}`}>
              Đọc kỹ trong Phòng đọc
            </Link>
            <button className="text-button" onClick={copy}>
              Sao chép đoạn và diễn nghĩa
            </button>
            <button
              className="text-button"
              onClick={() =>
                downloadText(
                  explanationText(entry),
                  `dien-nghia-kieu-${entry.first}.txt`,
                  'text/plain'
                )
              }
            >
              Tải đoạn và diễn nghĩa
            </button>
          </>
        ) : (
          <Link href={`/explanations?entry=${entry.first}`}>
            Mở diễn nghĩa đoạn {entry.first}–{entry.last}
          </Link>
        )}
        {notes.length > 0 && (
          <details>
            <summary>Đối chiếu chú thích bản 1911 ({notes.length})</summary>
            <ul>
              {notes.map(note => (
                <li key={note.number}>
                  <Link href={`/explanations?note=${note.number}`}>
                    Chú thích {note.number} · dòng {note.line}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </article>
  )
}
