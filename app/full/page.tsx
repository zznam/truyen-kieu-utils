'use client'

import { Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import { Search, ArrowLeft, ArrowRight, X } from 'lucide-react'
import { PAGE_SIZE, searchVerses, searchMode, verses } from '@/lib/kieu'
import {
  readerAtLine,
  readerHref,
  readerSource,
  readReaderLocation,
  type ReaderLocation,
} from '@/lib/reader'
import type { ReadingRange } from '@/lib/reading-room'
import { useLibrary } from '@/components/library-provider'
import { ReadingQuest } from '@/components/reading-quest'
import { PassageDialog } from '@/components/reader/passage-dialog'
import { ReaderSidebar } from '@/components/reader/reader-sidebar'
import { RangeControls } from '@/components/reader/range-controls'
import { VerseRows } from '@/components/reader/verse-rows'
import './quote-finder.css'
import './reader.css'

const QuoteFinder = dynamic(() => import('@/components/reader/quote-finder'), {
  loading: () => <p role="status">Đang mở công cụ dò trích dẫn…</p>,
})

function Reader() {
  const routeKey = useSearchParams().toString()
  const { library, ready, setProgress } = useLibrary()
  const [location, setLocation] = useState(() =>
    readReaderLocation(new URLSearchParams(routeKey), library.progress)
  )
  const [invalidRange, setInvalidRange] = useState(false)
  const { query, mode, range, page, highlight } = location
  const deferredQuery = useDeferredValue(query)
  const [openedFinder, setOpenedFinder] = useState(false)
  const [jumpRequest, setJumpRequest] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const initialized = useRef<string | null>(null)
  const readerTop = useRef<HTMLDivElement>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  const passageTrigger = useRef<HTMLButtonElement | null>(null)
  const pendingJumpFocus = useRef(false)
  const searchPending = query !== deferredQuery
  const preview = !!range || !!query.trim() || searchPending
  const source = useMemo(() => readerSource(range), [range])
  const results = useMemo(
    () => searchVerses(deferredQuery, mode, source),
    [deferredQuery, mode, source]
  )
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE))
  const safePage = Math.min(page, pages - 1)
  const visible = results.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  useEffect(() => {
    if (!ready || initialized.current === routeKey) return
    // A stale URL snapshot can arrive while the latest local action is rendering.
    if (routeKey !== new URLSearchParams(window.location.search).toString()) return
    initialized.current = routeKey
    setSelected(null)
    const params = new URLSearchParams(routeKey)
    const next = readReaderLocation(params, library.progress)
    setInvalidRange(!next.range && (params.has('from') || params.has('to')))
    setLocation(next)
  }, [ready, library.progress, routeKey])

  useEffect(() => {
    if (!highlight || !ready) return
    const line = document.getElementById(`line-${highlight}`)
    if (!line) return
    if (pendingJumpFocus.current) {
      line.querySelector<HTMLButtonElement>('.verse-text-button')?.focus({ preventScroll: true })
      pendingJumpFocus.current = false
    }
    line.scrollIntoView({ block: 'center' })
  }, [highlight, ready, safePage, deferredQuery, jumpRequest])

  function replaceLocation(next: ReaderLocation) {
    const href = readerHref(next)
    initialized.current = href.slice(href.indexOf('?') + 1)
    setLocation(next)
    setInvalidRange(false)
    window.history.replaceState(null, '', href)
  }

  function changeFilters(changes: Partial<Pick<ReaderLocation, 'query' | 'mode' | 'range'>>) {
    replaceLocation({ ...location, ...changes, page: 0, highlight: null })
  }

  function changeRange(next: ReadingRange | null) {
    changeFilters({ range: next })
    searchInput.current?.focus()
  }

  function clearSearch() {
    changeFilters({ query: '' })
    searchInput.current?.focus()
  }

  function navigate(next: number) {
    const value = Math.max(0, Math.min(next, pages - 1))
    if (!preview) setProgress(verses[value * PAGE_SIZE].id)
    replaceLocation({ ...location, page: value, highlight: null })
    readerTop.current?.focus({ preventScroll: true })
    readerTop.current?.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })
  }

  function focusLine(id: number) {
    pendingJumpFocus.current = true
    setJumpRequest(value => value + 1)
    replaceLocation(readerAtLine(id, mode))
  }

  function openPassage(id: number, trigger: HTMLButtonElement) {
    passageTrigger.current = trigger
    setSelected(id)
    if (!preview) setProgress(id)
  }

  return (
    <div className="shell page-content reader-page">
      <header className="page-heading">
        <div className="eyebrow">TỦ SÁCH VIỆT · NGUYỄN DU</div>
        <h1>Mở một trang Kiều.</h1>
        <p>Đọc chậm một chút. Để những câu thơ kể chuyện.</p>
      </header>
      <div className="reader-layout">
        <ReaderSidebar focusLine={focusLine} />
        <div
          className="reader-main"
          ref={readerTop}
          tabIndex={-1}
          role="region"
          aria-label="Nội dung Truyện Kiều"
        >
          <div className="reader-toolbar">
            <div className="search-field">
              <Search size={18} />
              <input
                ref={searchInput}
                aria-label="Tìm trong Truyện Kiều"
                placeholder="Tìm câu thơ, từ khóa hoặc số dòng…"
                value={query}
                onChange={event => changeFilters({ query: event.target.value })}
              />
              {query && (
                <button className="icon-button" aria-label="Xóa tìm kiếm" onClick={clearSearch}>
                  <X size={16} />
                </button>
              )}
            </div>
            <label className="reader-match">
              Cách tìm
              <select
                value={mode}
                onChange={event => {
                  const next = searchMode(event.target.value)
                  if (query.trim()) changeFilters({ mode: next })
                  else replaceLocation({ ...location, mode: next, page: safePage })
                }}
              >
                <option value="loose">Tìm cả một phần từ</option>
                <option value="word">Nguyên từ, bỏ qua dấu</option>
                <option value="exact">Nguyên từ, đúng dấu</option>
              </select>
            </label>

            {invalidRange && (
              <p className="reader-invalid-range" role="status">
                Khoảng dòng trong liên kết không hợp lệ. Đang dùng toàn văn.
              </p>
            )}
            <RangeControls
              key={range ? range.start + ':' + range.end : 'full'}
              range={range}
              count={source.length}
              suggested={
                !preview && visible.length
                  ? { start: visible[0].id, end: visible.at(-1)!.id }
                  : { start: verses[0].id, end: verses.at(-1)!.id }
              }
              href={readerHref({ ...location, page: safePage })}
              changeRange={changeRange}
            />
          </div>
          <details
            className="reader-quote-finder"
            onToggle={e => {
              if (e.currentTarget.open) setOpenedFinder(true)
            }}
          >
            <summary>Dò nguồn một đoạn trích</summary>
            {range && <p className="small muted">Công cụ dò trích dẫn luôn tìm trong toàn văn.</p>}
            {openedFinder && <QuoteFinder />}
          </details>
          <div className="reader-meta" aria-live="polite">
            <span>
              {deferredQuery.trim()
                ? `${results.length} kết quả cho “${deferredQuery}”`
                : `Dòng ${visible[0]?.id}–${visible.at(-1)?.id}`}
            </span>
            <span>
              Trang {safePage + 1} / {pages}
            </span>
          </div>
          <div
            className="verse-list"
            aria-busy={searchPending}
            style={{ '--verse-size': `${library.fontSize}px` } as React.CSSProperties}
          >
            <VerseRows
              lines={visible}
              highlight={highlight}
              query={deferredQuery}
              mode={mode}
              open={openPassage}
            />
            {!visible.length && (
              <div className="empty-state">
                <Search size={30} />
                <h2>Chưa tìm thấy câu thơ</h2>
                {mode === 'loose' ? (
                  <p>Thử một từ ngắn hơn hoặc tìm không dấu, như “tram nam”.</p>
                ) : (
                  <button className="text-button" onClick={() => changeFilters({ mode: 'loose' })}>
                    Tìm rộng hơn với cùng từ khóa
                  </button>
                )}
                {range && (
                  <button className="text-button" onClick={() => changeRange(null)}>
                    Tìm trong toàn văn
                  </button>
                )}
                <button className="button secondary" onClick={clearSearch}>
                  {range ? 'Đọc đoạn đã chọn' : 'Đọc toàn bộ tác phẩm'}
                </button>
              </div>
            )}
          </div>
          {!preview && visible.length > 0 && (
            <ReadingQuest key={visible[0].id} verseIds={visible.map(verse => verse.id)} />
          )}
          <nav className="pagination" aria-label="Trang thơ">
            <button
              className="button secondary"
              onClick={() => navigate(safePage - 1)}
              disabled={safePage === 0 || searchPending}
            >
              <ArrowLeft size={16} />
              Trang trước
            </button>
            <span>
              {safePage + 1} / {pages}
            </span>
            <button
              className="button secondary"
              onClick={() => navigate(safePage + 1)}
              disabled={safePage === pages - 1 || searchPending}
            >
              Trang sau
              <ArrowRight size={16} />
            </button>
          </nav>
        </div>
      </div>
      <PassageDialog
        selected={selected}
        preview={preview}
        close={() => setSelected(null)}
        restoreFocus={() => {
          if (passageTrigger.current?.isConnected) passageTrigger.current.focus()
          else readerTop.current?.focus()
        }}
      />
    </div>
  )
}

export default function ReaderPage() {
  return (
    <Suspense
      fallback={
        <div className="shell page-content" role="status">
          Đang mở trang thơ…
        </div>
      }
    >
      <Reader />
    </Suspense>
  )
}
