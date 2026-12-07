'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  appVersesById,
  explanations,
  nearestExplanation,
  readingParts,
  searchExplanations,
  type ExplanationFilter,
} from '@/lib/kieu-explanations'
import { PlainCard } from './plain-card'

const PAGE_LENGTH = 6

export function PlainReading({
  lineId,
  entryId,
  initialQuery,
}: {
  lineId: string | null
  entryId: string | null
  initialQuery: string
}) {
  const [query, setQuery] = useState(initialQuery)
  const [filter, setFilter] = useState<ExplanationFilter>('all')
  const [part, setPart] = useState('')
  const [page, setPage] = useState(0)
  const [until, setUntil] = useState('')
  const [throughCurrent, setThroughCurrent] = useState(false)

  const line = appVersesById.get(Number(lineId))
  const index = explanations.findIndex(entry => entry.first === Number(entryId))
  const selected = explanations[index]
  const all = searchExplanations({ query, filter, part, line: line?.id })
  const limit = appVersesById.get(Number(until))?.id
  const cutoff = throughCurrent ? line?.id : limit
  const results = cutoff === undefined ? all : all.filter(({ entry }) => entry.last <= cutoff)
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_LENGTH))
  const nearest = line && nearestExplanation(line.id)
  const pastCutoff = throughCurrent || until !== ''
  const validCutoff = throughCurrent || until === '' || limit !== undefined
  const invalidLink = (lineId !== null && !line) || (entryId !== null && !selected)

  return (
    <section className="explanation-stack" aria-labelledby="plain-title">
      <h2 id="plain-title">Diễn nghĩa hiện đại</h2>
      {invalidLink && <p role="status">Không tìm thấy dòng hoặc đoạn trong liên kết.</p>}
      {line && (
        <div className="explanation-card">
          <h3>Dòng {line.id} · bản trong ứng dụng</h3>
          <blockquote>{line.text}</blockquote>
          <div className="explanation-actions">
            <Link href={`/full?line=${line.id}`}>Về dòng {line.id}</Link>
            <Link href="/explanations">Tra tất cả các đoạn</Link>
          </div>
        </div>
      )}
      {selected ? (
        <>
          <PlainCard entry={selected} terms={selected.terms} detailed />
          <nav className="explanation-actions" aria-label="Các đoạn diễn nghĩa liền kề">
            {explanations[index - 1] && (
              <Link href={`/explanations?entry=${explanations[index - 1].first}`}>
                Đoạn giải trước
              </Link>
            )}
            <Link href="/explanations">Về danh mục diễn nghĩa</Link>
            {explanations[index + 1] && (
              <Link href={`/explanations?entry=${explanations[index + 1].first}`}>
                Đoạn giải sau
              </Link>
            )}
          </nav>
        </>
      ) : (
        <>
          <div className="explanation-filters">
            <label>
              Tìm từ, điển tích hoặc câu
              <input
                type="search"
                value={query}
                placeholder="Ví dụ: tảo mộ, cập kê"
                onChange={event => {
                  setQuery(event.target.value)
                  setPage(0)
                }}
              />
            </label>
            <label>
              Xem nội dung
              <select
                value={filter}
                onChange={event => {
                  setFilter(event.target.value as ExplanationFilter)
                  setPage(0)
                }}
              >
                <option value="all">Từ và đoạn thơ</option>
                <option value="word">Từ khó</option>
                <option value="passage">Chỉ diễn nghĩa đoạn</option>
                <option value="allusion">Chỉ điển tích</option>
              </select>
            </label>
            <label>
              Phần truyện
              <select
                value={part}
                onChange={event => {
                  setPart(event.target.value)
                  setPage(0)
                }}
              >
                <option value="">Toàn truyện</option>
                {readingParts.map((name, i) => (
                  <option key={name} value={i}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {!line && (
              <label>
                Chỉ xem đến dòng
                <input
                  type="text"
                  inputMode="numeric"
                  value={until}
                  aria-invalid={!validCutoff}
                  onChange={event => {
                    setUntil(event.target.value.trim())
                    setPage(0)
                  }}
                />
              </label>
            )}
          </div>
          {!validCutoff && (
            <p role="alert">Nhập số dòng có trong bản ứng dụng để giới hạn đoạn hiển thị.</p>
          )}
          {line && (
            <label>
              <input
                type="checkbox"
                checked={throughCurrent}
                onChange={event => {
                  setThroughCurrent(event.target.checked)
                  setPage(0)
                }}
              />{' '}
              Chỉ hiện đoạn kết thúc ở hoặc trước dòng {line.id}
            </label>
          )}
          <p role="status">{validCutoff ? results.length : 0} đoạn có diễn nghĩa</p>
          {validCutoff &&
            results
              .slice(page * PAGE_LENGTH, (page + 1) * PAGE_LENGTH)
              .map(({ entry, terms }) => (
                <PlainCard
                  key={entry.first}
                  entry={entry}
                  terms={terms}
                  currentLine={line?.id}
                  cutoff={cutoff}
                  detailed={!!line}
                />
              ))}
          {!results.length && validCutoff && (
            <p>
              Chưa tìm thấy đoạn phù hợp.{' '}
              {!pastCutoff && !query.trim() && filter === 'all' && !part && nearest && (
                <Link href={`/explanations?entry=${nearest.first}`}>
                  Mở một đoạn đã có diễn nghĩa · dòng {nearest.first}
                </Link>
              )}
            </p>
          )}
          {validCutoff && pageCount > 1 && (
            <nav className="explanation-actions" aria-label="Trang diễn nghĩa">
              <button
                className="button secondary"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                Trang trước
              </button>
              <span aria-live="polite">
                Trang {page + 1} / {pageCount}
              </span>
              <button
                className="button secondary"
                disabled={page + 1 >= pageCount}
                onClick={() => setPage(page + 1)}
              >
                Trang sau
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  )
}
