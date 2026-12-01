'use client'

import { useEffect, useMemo, useState } from 'react'
import '@/app/ebooks/ebooks.css'
import { useSearchParams } from 'next/navigation'
import { useLibrary } from '@/components/library-provider'
import { downloadFile, downloadText } from '@/components/download-text'
import { useLocalStore } from '@/hooks/use-local-store'
import { ANTHOLOGY_KEY, emptyShelf, parseShelf, type Anthology } from '@/lib/anthologies'
import { verses } from '@/lib/kieu'
import { prepareEbook, type EditionStyle, type EbookSource } from '@/lib/ebook'
import { VerseCardPrinter } from './verse-card-printer'
import { createEpub, offlineHtml } from '@/lib/ebook-publication'

export function EbookDesk() {
  const params = useSearchParams()
  const hasRange = params.has('from') || params.has('to')
  const first = hasRange ? (params.get('from') ?? '') : '1'
  const last = hasRange ? (params.get('to') ?? '') : '40'
  const initialMode = hasRange
    ? 'range'
    : params.get('source') === 'saved'
      ? 'saved'
      : params.get('source') === 'anthology'
        ? 'anthology'
        : 'complete'
  return (
    <Editor
      key={JSON.stringify([initialMode, first, last])}
      initialMode={initialMode}
      first={first}
      last={last}
    />
  )
}
export function AnthologyEdition({ book }: { book: Anthology }) {
  return <Editor key={book.id} initialMode="anthology" first="1" last="40" fixedBook={book} />
}
function Editor({
  initialMode,
  first,
  last,
  fixedBook,
}: {
  initialMode: EbookSource['kind']
  first: string
  last: string
  fixedBook?: Anthology
}) {
  const { library, ready } = useLibrary()
  const shelf = useLocalStore(ANTHOLOGY_KEY, emptyShelf, parseShelf)
  const [mode, setMode] = useState(initialMode)
  const [from, setFrom] = useState(String(first)),
    [to, setTo] = useState(String(last))
  const [size, setSize] = useState<20 | 40 | 80>(40)
  const [title, setTitle] = useState('Truyện Kiều')
  const [bookId, setBookId] = useState('')
  const [highlights, setHighlights] = useState(false)
  const [editorialBook, setEditorialBook] = useState('')
  const [style, setStyle] = useState<EditionStyle>({ numbers: true, large: false, index: true })
  const [page, setPage] = useState(0)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    function readBook() {
      setBookId(new URLSearchParams(window.location.hash.slice(1)).get('book') ?? '')
      setEditorialBook('')
      setPage(0)
    }
    readBook()
    window.addEventListener('hashchange', readBook)
    return () => window.removeEventListener('hashchange', readBook)
  }, [])
  const book = fixedBook ?? shelf.state.books.find(b => b.id === bookId)
  const editorial = !!book && book.id === editorialBook
  const edition = useMemo(() => {
    let source: EbookSource = { kind: 'complete' }
    if (mode === 'range')
      source = {
        kind: mode,
        range: {
          start: /^\d+$/.test(from) ? Number(from) : 0,
          end: /^\d+$/.test(to) ? Number(to) : 0,
        },
      }
    if (mode === 'saved') source = { kind: mode, ids: library.saved }
    if (mode === 'anthology') source = { kind: mode, book, highlights, editorial }
    return prepareEbook(source, title, size)
  }, [mode, from, to, library.saved, book, highlights, editorial, title, size])
  const selected = Math.min(page, Math.max(0, edition.chapters.length - 1))
  const chapter = edition.chapters[selected]
  function choice(kind: EbookSource['kind']) {
    setMode(kind)
    setPage(0)
    setNotice('')
  }
  function flag(key: keyof EditionStyle, checked: boolean) {
    setStyle(s => ({ ...s, [key]: checked }))
    setNotice('')
  }
  function save(format: 'epub' | 'html') {
    if (!edition.lineCount) return
    if (format === 'epub') {
      const bytes = createEpub(edition, style, crypto.randomUUID(), new Date())
      downloadFile(new Blob([bytes], { type: 'application/epub+zip' }), 'truyen-kieu.epub')
    } else downloadText(offlineHtml(edition, style), 'truyen-kieu.html', 'text/html;charset=utf-8')
    setNotice('Đã tạo tệp ' + format.toUpperCase() + ' · ' + edition.lineCount + ' dòng.')
  }
  return (
    <div className="ebook-layout">
      <section className="ebook-card" aria-label="Chọn nội dung sách">
        <h2>Nội dung sách</h2>
        {!fixedBook && (
          <label>
            Nguồn thơ
            <select value={mode} onChange={e => choice(e.target.value as EbookSource['kind'])}>
              <option value="complete">Toàn bộ Truyện Kiều</option>
              <option value="range">Khoảng dòng</option>
              <option value="saved">Các đoạn đã lưu</option>
              <option value="anthology">Tuyển tập cá nhân</option>
            </select>
          </label>
        )}
        {mode === 'range' && (
          <div className="ebook-pair">
            <label>
              Từ dòng
              <input
                type="number"
                min={1}
                max={verses.at(-1)?.id}
                value={from}
                onChange={e => {
                  setFrom(e.target.value)
                  setPage(0)
                  setNotice('')
                }}
              />
            </label>
            <label>
              Đến dòng
              <input
                type="number"
                min={1}
                max={verses.at(-1)?.id}
                value={to}
                onChange={e => {
                  setTo(e.target.value)
                  setPage(0)
                  setNotice('')
                }}
              />
            </label>
          </div>
        )}
        {mode === 'anthology' && (
          <>
            {!fixedBook && (
              <label>
                Tuyển tập nguồn
                <select
                  disabled={!shelf.state.books.length}
                  value={book?.id ?? ''}
                  onChange={e => {
                    setBookId(e.target.value)
                    setEditorialBook('')
                    setPage(0)
                    setNotice('')
                  }}
                >
                  {!book && <option value="">Chọn tuyển tập hiện có</option>}
                  {shelf.state.books.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="ebook-check">
              <input
                type="checkbox"
                checked={highlights}
                onChange={e => {
                  setHighlights(e.target.checked)
                  setPage(0)
                  setNotice('')
                }}
              />
              Chỉ lấy đoạn nổi bật
            </label>
            <label className="ebook-check">
              <input
                type="checkbox"
                checked={editorial}
                onChange={e => {
                  setEditorialBook(e.target.checked && book ? book.id : '')
                  setNotice('')
                }}
              />
              Đưa lời tựa và nhan đề từng đoạn vào sách
            </label>
          </>
        )}
        <label>
          Nhan đề ấn bản
          <input
            maxLength={100}
            value={title}
            onChange={e => {
              setTitle(e.target.value)
              setNotice('')
            }}
          />
        </label>
        {mode !== 'anthology' && (
          <label>
            Số dòng mỗi phần
            <select
              value={size}
              onChange={e => {
                setSize(Number(e.target.value) as typeof size)
                setPage(0)
                setNotice('')
              }}
            >
              {[20, 40, 80].map(n => (
                <option key={n} value={n}>
                  Khoảng {n} dòng
                </option>
              ))}
            </select>
          </label>
        )}
        <fieldset>
          <legend>Trình bày</legend>
          <label className="ebook-check">
            <input
              type="checkbox"
              checked={style.numbers}
              onChange={e => flag('numbers', e.target.checked)}
            />
            In số dòng cạnh lời thơ
          </label>
          <label className="ebook-check">
            <input
              type="checkbox"
              checked={style.large}
              onChange={e => flag('large', e.target.checked)}
            />
            Chữ lớn và giãn dòng
          </label>
          <label className="ebook-check">
            <input
              type="checkbox"
              checked={style.index}
              onChange={e => flag('index', e.target.checked)}
            />
            Kèm mục tra số dòng
          </label>
        </fieldset>
        <div className="ebook-actions">
          <button className="button primary" disabled={!chapter} onClick={() => save('epub')}>
            Tải sách EPUB
          </button>
          <button className="button secondary" disabled={!chapter} onClick={() => save('html')}>
            Tải trang HTML ngoại tuyến
          </button>
        </div>
        {notice && <p role="status">{notice}</p>}
      </section>
      <section className="ebook-card ebook-preview" aria-label="Xem thử ấn bản">
        <h2>{edition.title}</h2>
        <p>
          Nguyễn Du · {edition.chapters.length} phần · {edition.lineCount} dòng
        </p>
        {edition.preface.trim() && (
          <details>
            <summary>Lời tựa của tuyển tập</summary>
            <p className="ebook-preface">{edition.preface}</p>
          </details>
        )}
        {chapter ? (
          <>
            <label>
              Phần xem thử
              <select value={selected} onChange={e => setPage(Number(e.target.value))}>
                {edition.chapters.map((c, i) => (
                  <option key={i} value={i}>
                    {i + 1}. {c.title}
                  </option>
                ))}
              </select>
            </label>
            <blockquote className={style.large ? 'ebook-large' : ''}>
              {chapter.lines.map(v => (
                <p key={v.id}>
                  {style.numbers && <small>{v.id} </small>}
                  {v.text}
                </p>
              ))}
            </blockquote>
          </>
        ) : (
          <p role="status">
            {mode === 'range'
              ? 'Chọn hai số dòng hợp lệ theo thứ tự bản văn.'
              : mode === 'saved'
                ? ready
                  ? 'Chưa có đoạn đã lưu để đóng sách.'
                  : 'Đang mở dấu trang…'
                : shelf.ready
                  ? 'Chưa có đoạn phù hợp trong tuyển tập.'
                  : 'Đang mở tuyển tập…'}
          </p>
        )}
      </section>
      <VerseCardPrinter book={edition} />
    </div>
  )
}
