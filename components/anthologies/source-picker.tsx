'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useLibrary } from '@/components/library-provider'
import { dailyPassage } from '@/lib/kieu'
import {
  anthologyPassage,
  MAX_ENTRIES,
  addEntries,
  blankEntry,
  sourceMatches,
  sourceRange,
  type Anthology,
  type BookChange,
} from '@/lib/anthologies'

const PAGE_SIZE = 5

export function SourcePicker({
  book,
  change,
  notify,
}: {
  book: Anthology
  change: (recipe: BookChange) => boolean
  notify: (message: string) => void
}) {
  const { library, ready } = useLibrary()
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const matches = useMemo(() => sourceMatches(query), [query])
  const included = new Set(book.entries.map(entry => entry.source))
  const full = included.size >= MAX_ENTRIES
  const availableSaved = library.saved
    .filter(source => !included.has(source))
    .slice(0, MAX_ENTRIES - included.size)
  function add(sources: number[]) {
    if (change(current => addEntries(current, sources.map(blankEntry))))
      notify('Đã thêm thơ vào tuyển tập.')
    else notify('Đoạn thơ đã có trong tuyển tập hoặc tuyển tập đã đầy.')
  }
  return (
    <section className="anth-card">
      <h3>Chọn thơ từ bản văn</h3>
      <label>
        Tìm câu thơ hoặc số dòng
        <input
          type="search"
          value={query}
          onChange={event => {
            setQuery(event.target.value)
            setPage(0)
          }}
          placeholder="Trăm năm, trăng, 129…"
        />
      </label>
      {query.trim() && (
        <>
          <p className="muted" role="status">
            {matches.length} đoạn phù hợp
          </p>
          <ul className="anth-matches">
            {matches.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(source => (
              <li key={source}>
                <div>
                  <small>Dòng {sourceRange(source)}</small>
                  <p>
                    {anthologyPassage(source)
                      .map(verse => verse.text)
                      .join(' / ')}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`Thêm đoạn dòng ${source}`}
                  disabled={included.has(source) || full}
                  onClick={() => add([source])}
                >
                  {included.has(source) ? 'Đã thêm' : 'Thêm'}
                </Button>
              </li>
            ))}
          </ul>
          {matches.length > PAGE_SIZE && (
            <div className="anth-actions">
              <Button
                variant="outline"
                size="sm"
                disabled={!page}
                onClick={() => setPage(page - 1)}
              >
                Kết quả trước
              </Button>
              <span>
                {page + 1}/{Math.ceil(matches.length / PAGE_SIZE)}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={(page + 1) * PAGE_SIZE >= matches.length}
                onClick={() => setPage(page + 1)}
              >
                Kết quả sau
              </Button>
            </div>
          )}
        </>
      )}
      <div className="anth-actions">
        <Button
          variant="outline"
          disabled={full}
          onClick={() => add([dailyPassage(new Date())[0].id])}
        >
          Thêm đoạn hôm nay
        </Button>
        <Button
          variant="outline"
          disabled={!ready || !availableSaved.length}
          onClick={() => add(availableSaved)}
        >
          Thêm từ dấu trang ({availableSaved.length})
        </Button>
      </div>
    </section>
  )
}
