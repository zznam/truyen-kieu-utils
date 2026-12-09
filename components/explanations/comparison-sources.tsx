'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import {
  comparisonRange,
  comparisonHref,
  comparisonSource,
  coverageRows,
  type ComparisonSource,
} from '@/lib/explanation-comparison'
import { sourceQuotation, UNALIGNED_LABEL } from '@/lib/explanation-comparison-report'
import { explanations } from '@/lib/kieu-explanations'
import { searchHistoricalNotes } from '@/lib/kieu-notes'
import { MAX_EXCERPT_LINES, type ReadingRange } from '@/lib/reading-room'

const coverageFilters = {
  all: 'Tất cả dòng',
  both: 'Có cả hai nguồn',
  modern: 'Chỉ có diễn nghĩa',
  historical: 'Chỉ có chú giải 1911',
  none: 'Chưa có lời giải',
} as const
type CoverageFilter = keyof typeof coverageFilters

function rowCoverage({ modern, historical }: ReturnType<typeof coverageRows>[number]) {
  if (modern.length && historical.length) return 'both'
  if (modern.length) return 'modern'
  if (historical.length) return 'historical'
  return 'none'
}

export async function copyComparisonText(text: string, success: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(success)
  } catch {
    toast.error('Chưa thể sao chép. Hãy thử lại.')
  }
}

export function SourceText({ source }: { source: ComparisonSource }) {
  return (
    <>
      {source.quote && <blockquote>{source.quote}</blockquote>}
      <p>{source.text}</p>
      {source.unaligned && <p className="muted small">{UNALIGNED_LABEL}</p>}
      <p className="muted small">{source.credit}</p>
    </>
  )
}

type Pin = { enabled: boolean; pinned: ReadonlySet<string>; add: (id: string) => void }

function SourceCard({ id, pin }: { id: string; pin: Pin }) {
  const source = comparisonSource(id)
  if (!source) return null
  const saved = pin.pinned.has(id)
  return (
    <article className="comparison-source">
      <h5>{source.title}</h5>
      <SourceText source={source} />
      <div className="explanation-actions">
        <Link href={source.href}>Mở nguồn</Link>
        <button
          className="text-button"
          onClick={() => void copyComparisonText(sourceQuotation(source), 'Đã sao chép dẫn chứng')}
        >
          Sao chép dẫn chứng
        </button>
        <button
          className="text-button"
          disabled={!pin.enabled || saved}
          onClick={() => pin.add(id)}
        >
          {saved ? 'Đã ghim' : 'Ghim dẫn chứng'}
        </button>
      </div>
    </article>
  )
}

function RangeForm({
  range,
  onRange,
}: {
  range: ReadingRange
  onRange: (range: ReadingRange) => void
}) {
  const [start, setStart] = useState(String(range.start))
  const [end, setEnd] = useState(String(range.end))
  const [error, setError] = useState(false)

  function selectRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = comparisonRange(start, end)
    setError(!next)
    if (next) onRange(next)
  }

  return (
    <div className="explanation-card explanation-stack">
      <form className="explanation-stack" onSubmit={selectRange}>
        <div className="explanation-filters">
          <label>
            Dòng đầu
            <input
              value={start}
              maxLength={4}
              inputMode="numeric"
              onChange={event => setStart(event.target.value)}
            />
          </label>
          <label>
            Dòng cuối
            <input
              value={end}
              maxLength={4}
              inputMode="numeric"
              onChange={event => setEnd(event.target.value)}
            />
          </label>
          <label>
            Chọn đoạn đã có diễn nghĩa
            <select
              value=""
              onChange={event => {
                const entry = explanations.find(item => item.first === Number(event.target.value))
                if (entry) {
                  setStart(String(entry.first))
                  setEnd(String(entry.last))
                  setError(false)
                }
              }}
            >
              <option value="">Chọn một đoạn</option>
              {explanations.map(entry => (
                <option key={entry.first} value={entry.first}>
                  {entry.first}–{entry.last} · {entry.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="explanation-actions">
          <button className="button primary" type="submit">
            Xem đoạn
          </button>
          <Link href={`/reading-room?from=${range.start}&to=${range.end}`}>Mở trong Phòng đọc</Link>
          <button
            className="text-button"
            type="button"
            onClick={() =>
              void copyComparisonText(
                new URL(comparisonHref(range), window.location.origin).href,
                'Đã sao chép liên kết đoạn'
              )
            }
          >
            Sao chép liên kết đoạn
          </button>
        </div>
        {error && (
          <p role="alert">
            Chọn hai dòng hợp lệ theo thứ tự bản văn, tối đa {MAX_EXCERPT_LINES} dòng.
          </p>
        )}
      </form>
    </div>
  )
}

export function ComparisonSources({
  range,
  onRange,
  pin,
  note,
}: {
  range: ReadingRange
  onRange: (range: ReadingRange) => void
  pin: Pin
  note?: number
}) {
  const [filter, setFilter] = useState<CoverageFilter>('all')
  const [line, setLine] = useState(range.start)
  const rows = coverageRows(range)
  const visibleRows = rows.filter(row => filter === 'all' || rowCoverage(row) === filter)
  const active = visibleRows.find(row => row.verse.id === line) ?? visibleRows[0]

  return (
    <div className="explanation-stack">
      <RangeForm key={`${range.start}:${range.end}`} range={range} onRange={onRange} />
      <section className="explanation-card explanation-stack" aria-labelledby="comparison-coverage">
        <h3 id="comparison-coverage">
          Nguồn theo dòng {range.start}–{range.end}
        </h3>
        <div className="explanation-filters">
          <label>
            Nguồn hiện có
            <select
              value={filter}
              onChange={event => setFilter(event.target.value as CoverageFilter)}
            >
              {Object.entries(coverageFilters).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p role="status" className="muted small">
          {visibleRows.length}/{rows.length} dòng ·{' '}
          {rows.filter(row => rowCoverage(row) === 'both').length} dòng có cả hai nguồn
        </p>
        {active ? (
          <table className="comparison-coverage">
            <caption className="sr-only">Nguồn giải nghĩa theo từng dòng</caption>
            <thead>
              <tr>
                <th scope="col">Dòng</th>
                <th scope="col">Diễn nghĩa</th>
                <th scope="col">Chú giải 1911</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map(row => (
                <tr key={row.verse.id}>
                  <th scope="row">
                    <button
                      className="text-button"
                      aria-pressed={row.verse.id === active.verse.id}
                      onClick={() => setLine(row.verse.id)}
                    >
                      Dòng {row.verse.id}
                    </button>
                  </th>
                  <td>{row.modern.length || '—'}</td>
                  <td>{row.historical.length || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Chưa có dòng phù hợp với bộ lọc.</p>
        )}
      </section>
      {active && (
        <section className="explanation-card" aria-labelledby="comparison-line">
          <h3 id="comparison-line">Đọc đối chiếu dòng {active.verse.id}</h3>
          <div className="comparison-columns">
            <div>
              <h4>Nguyên văn</h4>
              <SourceCard id={`verse:${active.verse.id}`} pin={pin} />
            </div>
            <div>
              <h4>Diễn nghĩa biên soạn</h4>
              {active.modern.length ? (
                active.modern.map(id => <SourceCard key={id} id={id} pin={pin} />)
              ) : (
                <p className="muted">Chưa có diễn nghĩa cho dòng này.</p>
              )}
            </div>
            <div>
              <h4>Chú giải Trương Vĩnh Ký</h4>
              {active.historical.length ? (
                active.historical.map(id => <SourceCard key={id} id={id} pin={pin} />)
              ) : (
                <p className="muted">Chưa có chú thích 1911 khớp dòng này.</p>
              )}
            </div>
          </div>
        </section>
      )}
      {note !== undefined && !active?.historical.includes(`historical:${note}`) && (
        <section className="explanation-card" aria-labelledby="comparison-linked-note">
          <h3 id="comparison-linked-note">Chú thích 1911 từ liên kết</h3>
          <SourceCard id={`historical:${note}`} pin={pin} />
        </section>
      )}
      <UnalignedSources pin={pin} />
    </div>
  )
}

const ARCHIVE_PAGE_SIZE = 6

function UnalignedSources({ pin }: { pin: Pin }) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const results = query.trim()
    ? searchHistoricalNotes({ query, field: 'all', alignment: 'unlinked', line: null })
    : []
  const first = page * ARCHIVE_PAGE_SIZE
  return (
    <details className="explanation-card">
      <summary>Tra chú thích 1911 chưa khớp dòng</summary>
      <div className="explanation-filters">
        <label>
          Tìm chữ hoặc số chú thích chưa khớp
          <input
            type="search"
            placeholder="Ví dụ: #2"
            maxLength={100}
            value={query}
            onChange={event => {
              setQuery(event.target.value)
              setPage(0)
            }}
          />
        </label>
      </div>
      {query.trim() && <p role="status">{results.length} chú thích chưa khớp phù hợp</p>}
      {results.slice(first, first + ARCHIVE_PAGE_SIZE).map(note => (
        <SourceCard key={note.number} id={`historical:${note.number}`} pin={pin} />
      ))}
      {results.length > ARCHIVE_PAGE_SIZE && (
        <div className="explanation-actions">
          <button
            className="button secondary"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            Chú thích trước
          </button>
          <button
            className="button secondary"
            disabled={first + ARCHIVE_PAGE_SIZE >= results.length}
            onClick={() => setPage(page + 1)}
          >
            Chú thích sau
          </button>
        </div>
      )}
    </details>
  )
}
