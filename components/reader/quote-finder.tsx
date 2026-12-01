'use client'

import { useState } from 'react'
import Link from 'next/link'
import { downloadText } from '@/components/download-text'
import { citeQuotation, findQuotation, quoteExcerpt, type QuoteOptions } from '@/lib/quote-finder'

export default function QuoteFinder() {
  const [text, setText] = useState('')
  const [accents, setAccents] = useState<QuoteOptions['accents']>('exact')
  const [allowSubstitution, setAllowSubstitution] = useState(false)
  const [result, setResult] = useState<ReturnType<typeof findQuotation> | null>(null)
  const [page, setPage] = useState(0)
  function reset() {
    setResult(null)
    setPage(0)
  }
  const chunk = 5
  const hits = result?.hits ?? []
  return (
    <div className="quote-finder">
      <form
        onSubmit={e => {
          e.preventDefault()
          setPage(0)
          setResult(findQuotation(text, { accents, allowSubstitution }))
        }}
      >
        <label>
          Đoạn trích cần tìm
          <textarea
            rows={3}
            value={text}
            maxLength={1500}
            onChange={e => {
              setText(e.target.value)
              reset()
            }}
          />
        </label>
        <p className="muted small">
          Nhập 2–64 tiếng, có thể xuống dòng. Dùng dấu … giữa hai cụm để tìm phần lược từ 1 đến 12
          tiếng.
        </p>
        <div className="quote-controls">
          <label>
            Cách so dấu
            <select
              value={accents}
              onChange={e => {
                setAccents(e.target.value as QuoteOptions['accents'])
                reset()
              }}
            >
              <option value="exact">Giữ dấu tiếng Việt</option>
              <option value="folded">Cho phép gõ không dấu</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={allowSubstitution}
              onChange={e => {
                setAllowSubstitution(e.target.checked)
                reset()
              }}
            />
            Cho phép một tiếng chép khác
          </label>
          <button type="submit" className="button secondary">
            Dò trong bản Kiều
          </button>
        </div>
      </form>
      {result && (
        <p role="status">
          {result.error ||
            (hits.length
              ? 'Tìm thấy ' + hits.length + ' vị trí trong bản văn.'
              : 'Chưa tìm thấy vị trí phù hợp.')}
        </p>
      )}
      {hits.slice(page * chunk, (page + 1) * chunk).map(hit => {
        const lines = quoteExcerpt(hit)
        const from = lines[0].id
        const to = lines[lines.length - 1].id
        const range = from === to ? String(from) : from + '–' + to
        return (
          <article
            key={hit.first + ':' + hit.last}
            className="quote-match"
            aria-label={'Dòng ' + range}
          >
            <h3>Dòng {range}</h3>
            {hit.substitution && (
              <p>
                Bản nhập “{hit.substitution.written}” · Nguyên tác “{hit.substitution.source}”.
              </p>
            )}
            {hit.skipped > 0 && <p>Giữa hai cụm có {hit.skipped} tiếng lược.</p>}
            <blockquote>
              {lines.map(line => (
                <div key={line.id}>
                  {line.before}
                  <mark>{line.quote}</mark>
                  {line.after}
                </div>
              ))}
            </blockquote>
            <div className="quote-controls">
              <Link
                prefetch={false}
                className="text-link"
                href={'/reading-room?from=' + from + '&to=' + to}
              >
                Đọc ngữ cảnh dòng {range}
              </Link>
              <button
                className="text-button"
                onClick={() =>
                  downloadText(
                    citeQuotation(hit),
                    'trich-kieu-' + from + '-' + to + '.txt',
                    'text/plain;charset=utf-8'
                  )
                }
              >
                Tải trích dẫn nguyên tác
              </button>
            </div>
          </article>
        )
      })}
      {hits.length > chunk && (
        <nav aria-label="Các vị trí trích dẫn" className="quote-controls">
          <button className="button secondary" onClick={() => setPage(page - 1)} disabled={!page}>
            Vị trí trước
          </button>
          <span>
            {page + 1} / {Math.ceil(hits.length / chunk)}
          </span>
          <button
            className="button secondary"
            onClick={() => setPage(page + 1)}
            disabled={(page + 1) * chunk >= hits.length}
          >
            Vị trí sau
          </button>
        </nav>
      )}
    </div>
  )
}
