'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { downloadText } from '@/components/download-text'
import { comparisonHref, comparisonLanding } from '@/lib/explanation-comparison'
import { appVersesById } from '@/lib/kieu-explanations'
import {
  historicalArchiveJSON,
  historicalCitation,
  historicalEdition,
  historicalNote,
  historicalNotes,
  searchHistoricalNotes,
  type ArchiveAlignment,
  type ArchiveField,
} from '@/lib/kieu-notes'
import { HistoricalCard } from './historical-card'
import { PlainReading } from './plain-reading'
import { ExplanationNotebookView } from './explanation-notebook'
import { NotebookProvider } from './notebook-provider'
import { ComparisonDesk } from './comparison-desk'

const PAGE_LENGTH = 12

export function ExplanationDesk() {
  return (
    <NotebookProvider>
      <Desk />
    </NotebookProvider>
  )
}

function Desk() {
  const params = useSearchParams()
  const lineId = params.get('line')
  const line = appVersesById.get(Number(lineId))
  const number = params.get('note')
  const notebook = params.get('view') === 'notebook'
  const compare = params.get('view') === 'compare'
  const archive = !notebook && !compare && (params.get('view') === 'archive' || number !== null)
  const lineQuery = line ? `line=${line.id}` : ''
  return (
    <main className="shell page-content explanation-desk">
      <header className="explanation-heading">
        <Link className="text-button" href="/full">
          Đọc Truyện Kiều
        </Link>
        <h1>Giải nghĩa Truyện Kiều</h1>
        <p>Đọc diễn nghĩa tiếng Việt hiện đại và đối chiếu chú thích của Trương Vĩnh Ký.</p>
      </header>
      <nav className="explanation-actions explanation-views" aria-label="Nguồn giải nghĩa">
        <Link
          aria-current={!archive && !notebook && !compare ? 'page' : undefined}
          href={lineQuery ? `/explanations?${lineQuery}` : '/explanations'}
        >
          Diễn nghĩa hiện đại
        </Link>
        <Link
          aria-current={archive ? 'page' : undefined}
          href={`/explanations?view=archive${lineQuery ? `&${lineQuery}` : ''}`}
        >
          Chú giải bản 1911
        </Link>
        <Link
          aria-current={compare ? 'page' : undefined}
          href={comparisonHref(line ? { start: line.id, end: line.id } : undefined)}
        >
          Đối chiếu lời giải
        </Link>
        <Link aria-current={notebook ? 'page' : undefined} href="/explanations?view=notebook">
          Sổ tự ôn
        </Link>
      </nav>
      {compare ? (
        <ComparisonDesk
          key={params.toString()}
          landing={comparisonLanding(
            params.get('from'),
            params.get('to'),
            params.get('historical')
          )}
        />
      ) : notebook ? (
        <ExplanationNotebookView />
      ) : archive ? (
        <HistoricalArchive key={params.toString()} lineId={lineId} number={number} />
      ) : (
        <PlainReading
          key={params.toString()}
          lineId={lineId}
          entryId={params.get('entry')}
          initialQuery={params.get('q') ?? ''}
        />
      )}
    </main>
  )
}

function HistoricalArchive({ lineId, number }: { lineId: string | null; number: string | null }) {
  const [query, setQuery] = useState('')
  const [field, setField] = useState<ArchiveField>('all')
  const [alignment, setAlignment] = useState<ArchiveAlignment>('all')
  const [descending, setDescending] = useState(false)
  const [page, setPage] = useState(0)
  const line = appVersesById.get(Number(lineId))
  const selected = historicalNote(Number(number))
  const invalidLink = (lineId !== null && !line) || (number !== null && !selected)
  const matches = searchHistoricalNotes({ query, field, alignment, line: line?.id ?? null })
  if (descending) matches.reverse()
  const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_LENGTH))
  const visible = matches.slice(page * PAGE_LENGTH, (page + 1) * PAGE_LENGTH)

  function reset() {
    setQuery('')
    setField('all')
    setAlignment('all')
    setDescending(false)
    setPage(0)
  }
  function downloadResults() {
    const report = matches
      .map(note => [note.verse, note.note, historicalCitation(note.number)].join('\n'))
      .join('\n\n')
    downloadText(report, 'chu-giai-kieu-ket-qua.txt', 'text/plain')
  }

  return (
    <>
      {invalidLink && (
        <p role="status">
          Không tìm thấy dòng hoặc chú thích trong liên kết. Bạn có thể tra cứu bên dưới.
        </p>
      )}
      {line && (
        <section className="explanation-card">
          <h2>Dòng {line.id} · bản trong ứng dụng</h2>
          <blockquote>{line.text}</blockquote>
          <div className="explanation-actions">
            <Link href={`/full?line=${line.id}`}>Về dòng {line.id}</Link>
            <Link href="/explanations?view=archive">Tra toàn bộ kho</Link>
          </div>
        </section>
      )}
      <section className="explanation-stack" aria-labelledby="history-title">
        <h2 id="history-title">Chú giải lịch sử</h2>
        {selected ? (
          <>
            <Link href="/explanations?view=archive">Về danh mục chú giải</Link>
            <HistoricalCard note={selected} />
            <nav className="explanation-actions" aria-label="Các chú thích liền kề">
              {historicalNote(selected.number - 1) && (
                <Link href={`/explanations?note=${selected.number - 1}`}>Chú thích trước</Link>
              )}
              {historicalNote(selected.number + 1) && (
                <Link href={`/explanations?note=${selected.number + 1}`}>Chú thích sau</Link>
              )}
            </nav>
          </>
        ) : (
          <>
            <div className="explanation-filters">
              <label>
                Từ, cụm từ hoặc số chú thích
                <input
                  type="search"
                  value={query}
                  placeholder="Ví dụ: bể dâu, #3"
                  onChange={event => {
                    setQuery(event.target.value)
                    setPage(0)
                  }}
                />
              </label>
              <label>
                Tìm trong
                <select
                  value={field}
                  onChange={event => {
                    setField(event.target.value as ArchiveField)
                    setPage(0)
                  }}
                >
                  <option value="all">Câu thơ và lời chú</option>
                  <option value="verse">Câu thơ bản 1911</option>
                  <option value="note">Lời chú giải</option>
                </select>
              </label>
              {lineId === null && (
                <label>
                  Đối chiếu bản văn
                  <select
                    value={alignment}
                    onChange={event => {
                      setAlignment(event.target.value as ArchiveAlignment)
                      setPage(0)
                    }}
                  >
                    <option value="all">Tất cả chú thích</option>
                    <option value="linked">Có dòng trùng</option>
                    <option value="unlinked">Chưa có dòng trùng duy nhất</option>
                  </select>
                </label>
              )}
              <label>
                Thứ tự chú thích
                <select
                  value={descending ? 'desc' : 'asc'}
                  onChange={event => {
                    setDescending(event.target.value === 'desc')
                    setPage(0)
                  }}
                >
                  <option value="asc">Từ đầu bản in</option>
                  <option value="desc">Từ cuối bản in</option>
                </select>
              </label>
            </div>
            <div className="explanation-actions">
              <p className="muted small" role="status">
                {matches.length} chú thích
              </p>
              <button className="text-button" onClick={reset}>
                Xóa bộ lọc
              </button>
              <button className="text-button" disabled={!matches.length} onClick={downloadResults}>
                Tải kết quả dạng văn bản
              </button>
            </div>
            {visible.map(note => (
              <HistoricalCard key={note.number} note={note} />
            ))}
            {!visible.length && (
              <p>
                {line
                  ? 'Chưa có chú thích gắn chắc chắn với dòng này trong bản 1911.'
                  : 'Chưa tìm thấy chú thích phù hợp.'}
              </p>
            )}
            {pageCount > 1 && (
              <nav className="explanation-actions" aria-label="Trang chú thích">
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
                  disabled={page + 1 === pageCount}
                  onClick={() => setPage(page + 1)}
                >
                  Trang sau
                </button>
              </nav>
            )}
          </>
        )}
      </section>
      <section className="explanation-card">
        <h2>Nguồn dữ liệu</h2>
        <p>
          {historicalEdition.title} · {historicalEdition.credit} · {historicalEdition.license}. Có{' '}
          {historicalNotes.length} chú thích từ bản chép trên Wikisource. Dữ liệu tra cứu có sẵn
          trong ứng dụng.
        </p>
        <div className="explanation-actions">
          <a href={historicalEdition.url}>Bản chép Wikisource</a>
          <a href={historicalEdition.scan}>Ảnh bản in năm 1911</a>
          <button
            className="button secondary"
            onClick={() =>
              downloadText(historicalArchiveJSON(), 'chu-giai-kieu-1911.json', 'application/json')
            }
          >
            Tải toàn bộ chú giải JSON
          </button>
        </div>
      </section>
    </>
  )
}
