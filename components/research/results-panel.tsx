'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { passageText } from '@/lib/kieu'
import { excerptContext } from '@/lib/reading-room'
import { matchParts, type ResearchHit, type ResearchQuery, type ResearchSort } from '@/lib/research'
import { SHELF_LIMIT, type EvidenceShelf } from '@/lib/research-shelf'

type Props = {
  query: ResearchQuery
  hits: ResearchHit[]
  sort: ResearchSort
  setSort: (value: ResearchSort) => void
  page: number
  setPage: (n: number) => void
  radius: number
  setRadius: (n: number) => void
  shelf: EvidenceShelf
  ready: boolean
  pin: (id: number) => void
  copy: (text: string) => void
  exportRows: () => void
}
const PAGE_SIZE = 8
export function ResultsPanel({
  query,
  hits,
  page,
  setPage,
  sort,
  setSort,
  radius,
  setRadius,
  shelf,
  ready,
  pin,
  copy,
  exportRows,
}: Props) {
  const pages = Math.max(1, Math.ceil(hits.length / PAGE_SIZE))
  const showB = !!query.b.trim()
  return (
    <div className="research-section">
      <h2>{hits.length} dòng tìm thấy</h2>
      <p>
        Cụm A <strong>“{query.a}”</strong>
        {showB && (
          <>
            {' '}
            · Cụm B <strong>“{query.b}”</strong>
          </>
        )}
      </p>
      {hits.length === 0 ? (
        <p>Thử mở rộng phạm vi hoặc thay đổi điều kiện tìm.</p>
      ) : (
        <>
          <div className="research-tools">
            <label>
              Sắp xếp
              <select value={sort} onChange={e => setSort(e.target.value as ResearchSort)}>
                <option value="source">Thứ tự bản văn</option>
                <option value="reverse">Từ cuối bản văn</option>
                <option value="repeats">Nhiều lượt khớp trước</option>
              </select>
            </label>
            <label>
              Số dòng ngữ cảnh mỗi bên
              <select value={radius} onChange={e => setRadius(Number(e.target.value))}>
                <option value={1}>1 dòng</option>
                <option value={2}>2 dòng</option>
                <option value={4}>4 dòng</option>
              </select>
            </label>
            <Button variant="outline" onClick={exportRows}>
              Xuất tất cả kết quả CSV
            </Button>
          </div>
          <div className="research-results">
            {hits.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(hit => {
              const verse = hit.line.verse
              const saved = shelf.items.some(item => item.id === verse.id)
              const { before, after } = excerptContext({ start: verse.id, end: verse.id }, radius)
              const start = before[0]?.id ?? verse.id
              const end = after.at(-1)?.id ?? verse.id
              return (
                <article key={verse.id} className="research-hit" aria-label={'Dòng ' + verse.id}>
                  <div className="research-hit-header">
                    <Link href={'/full?line=' + verse.id}>Dòng {verse.id}</Link>
                    <span>
                      A × {hit.a.length}
                      {showB && ' · B × ' + hit.b.length}
                    </span>
                  </div>
                  <p className="research-verse">
                    {matchParts(hit).map((part, i) =>
                      part.group ? (
                        <mark data-group={part.group} key={i}>
                          {part.text}
                        </mark>
                      ) : (
                        part.text
                      )
                    )}
                  </p>
                  <div className="research-actions">
                    <Button
                      variant="outline"
                      disabled={!ready || saved || shelf.items.length >= SHELF_LIMIT}
                      onClick={() => pin(verse.id)}
                    >
                      {saved ? 'Đã ghim' : 'Ghim dòng'}
                    </Button>
                    <Button variant="ghost" onClick={() => copy(passageText([verse]))}>
                      Chép trích dẫn
                    </Button>
                  </div>
                  <details>
                    <summary>Ngữ cảnh dòng {verse.id}</summary>
                    <div className="research-context">
                      {[...before, verse, ...after].map(line => (
                        <p key={line.id} aria-current={line.id === verse.id ? 'true' : undefined}>
                          <small>{line.id}</small>
                          {line.text}
                        </p>
                      ))}
                      <Link href={'/reading-room?from=' + start + '&to=' + end + '&at=' + verse.id}>
                        Đọc đoạn này trong phòng đọc
                      </Link>
                    </div>
                  </details>
                </article>
              )
            })}
          </div>
          {pages > 1 && (
            <div className="research-actions" aria-label="Trang kết quả">
              <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
                Trang trước
              </Button>
              <span aria-live="polite">
                {page} / {pages}
              </span>
              <Button variant="outline" disabled={page === pages} onClick={() => setPage(page + 1)}>
                Trang sau
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
