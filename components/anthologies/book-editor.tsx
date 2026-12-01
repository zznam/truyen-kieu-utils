'use client'

import dynamic from 'next/dynamic'
import { downloadText } from '@/components/download-text'

import { useRef, useState } from 'react'
import { Pin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  MAX_BOOKS,
  MAX_ENTRIES,
  MAX_TITLE,
  MAX_NOTE,
  anthologyText,
  bookArchive,
  selectEntries,
  sourceIndex,
  type Anthology,
  type BookChange,
  type EntryFilter,
} from '@/lib/anthologies'
import { SourcePicker } from './source-picker'
import { BookReader, PrintEdition } from './book-reader'
import { EntryItem } from './entry-item'

type EditorProps = {
  book: Anthology
  books: Anthology[]
  change: (recipe: BookChange) => boolean
  copyTo: (source: number, target: string) => void
  duplicate: () => void
  remove: () => void
  notify: (message: string) => void
}

const AnthologyEdition = dynamic(() =>
  import('@/components/ebooks/ebook-desk').then(module => module.AnthologyEdition)
)

export function BookEditor({
  book,
  books,
  change,
  copyTo,
  duplicate,
  remove,
  notify,
}: EditorProps) {
  const openReader = useRef<HTMLButtonElement>(null)
  const [ebookOpen, setEbookOpen] = useState(false)
  const [reading, setReading] = useState(false)
  const [settings, setSettings] = useState<Pick<Anthology, 'title' | 'preface'> | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<EntryFilter>('all')
  const [tag, setTag] = useState('')
  const tags = [...new Set(book.entries.map(entry => entry.tag).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'vi')
  )
  const activeTag = tags.includes(tag) ? tag : ''
  const entries = selectEntries(book.entries, query, filter, activeTag)
  return (
    <>
      <div hidden={reading && book.entries.length > 0} className="anth-editor">
        <section className="anth-card anth-heading">
          <div>
            <h2>{book.title}</h2>
            <small>
              {book.entries.length} / {MAX_ENTRIES} đoạn thơ
            </small>
          </div>
          {book.preface && <p className="anth-preface">{book.preface}</p>}
          <div className="anth-actions">
            <Button
              ref={openReader}
              disabled={!book.entries.length}
              onClick={() => setReading(true)}
            >
              Đọc tuyển tập
            </Button>
            <Button
              variant="outline"
              aria-expanded={Boolean(settings)}
              onClick={() =>
                setSettings(settings ? null : { title: book.title, preface: book.preface })
              }
            >
              Quản lý tuyển tập
            </Button>
            <Button
              variant="ghost"
              aria-pressed={book.pinned}
              onClick={() => change(current => ({ ...current, pinned: !current.pinned }))}
            >
              <Pin size={16} />
              {book.pinned ? 'Bỏ ghim' : 'Ghim lên giá'}
            </Button>
          </div>
          {settings && (
            <div className="anth-settings">
              <form
                onSubmit={event => {
                  event.preventDefault()
                  const data = new FormData(event.currentTarget)
                  const title = String(data.get('title')).trim()
                  if (!title) {
                    notify('Hãy nhập tên tuyển tập.')
                    return
                  }
                  const preface = String(data.get('preface')).trim()
                  change(current => ({
                    ...current,
                    title: title === settings.title ? current.title : title,
                    preface: preface === settings.preface ? current.preface : preface,
                  }))
                  setSettings(null)
                }}
              >
                <label>
                  Tên tuyển tập
                  <input
                    name="title"
                    defaultValue={settings.title}
                    maxLength={MAX_TITLE}
                    required
                  />
                </label>
                <label>
                  Lời tựa
                  <textarea
                    rows={3}
                    name="preface"
                    defaultValue={settings.preface}
                    maxLength={MAX_NOTE}
                  />
                </label>
                <Button>Lưu bìa sách</Button>
              </form>
              <div className="anth-actions">
                <Button variant="outline" disabled={books.length >= MAX_BOOKS} onClick={duplicate}>
                  Nhân bản tuyển tập
                </Button>
                <Button variant="ghost" onClick={remove}>
                  Xóa tuyển tập
                </Button>
              </div>
            </div>
          )}
        </section>
        <SourcePicker book={book} change={change} notify={notify} />
        {book.entries.length > 0 && (
          <section className="anth-card">
            <h3>Biên tập mục lục</h3>
            <div className="anth-filters">
              <label>
                Tìm trong tuyển tập
                <input
                  type="search"
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                  placeholder="Câu thơ, ghi chú, số dòng…"
                />
              </label>
              <label>
                Lọc đoạn
                <select
                  value={filter}
                  onChange={event => setFilter(event.target.value as EntryFilter)}
                >
                  <option value="all">Tất cả</option>
                  <option value="starred">Đã đánh dấu nổi bật</option>
                  <option value="unannotated">Chưa viết ghi chú</option>
                </select>
              </label>
              {tags.length > 0 && (
                <label>
                  Chọn nhãn
                  <select value={activeTag} onChange={event => setTag(event.target.value)}>
                    <option value="">Mọi chủ đề</option>
                    {tags.map(value => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <div className="anth-actions">
              <small>
                {entries.length} / {book.entries.length} đoạn
              </small>
              <Button
                variant="ghost"
                size="sm"
                disabled={book.entries.length < 2}
                onClick={() => {
                  if (window.confirm('Xếp toàn bộ mục lục theo thứ tự dòng trong bản văn?'))
                    change(current => ({
                      ...current,
                      entries: [...current.entries].sort((a, b) => a.source - b.source),
                    }))
                }}
              >
                Xếp theo dòng nguồn
              </Button>
            </div>
            {entries.map(entry => (
              <EntryItem
                key={entry.source}
                entry={entry}
                book={book}
                books={books}
                change={change}
                copyTo={copyTo}
              />
            ))}
            {!entries.length && <p>Không có đoạn nào khớp bộ lọc.</p>}
          </section>
        )}
        <details className="anth-card">
          <summary>Xuất tuyển tập</summary>
          <p>
            Bản đọc và mục lục chỉ gồm phần dành cho người đọc. Bản sao JSON có cả ghi chú riêng.
          </p>
          <div className="anth-actions">
            <Button
              variant="outline"
              onClick={() =>
                downloadText(
                  anthologyText(book),
                  `tuyen-tap-${book.id}.txt`,
                  'text/plain;charset=utf-8'
                )
              }
            >
              Tải bản đọc
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                downloadText(
                  sourceIndex(book),
                  `muc-luc-${book.id}.txt`,
                  'text/plain;charset=utf-8'
                )
              }
            >
              Tải mục lục dẫn nguồn
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                downloadText(bookArchive(book), `tuyen-tap-${book.id}.json`, 'application/json')
              }
            >
              Tải bản sao JSON có ghi chú
            </Button>
            <Button
              variant="outline"
              aria-expanded={ebookOpen}
              onClick={() => setEbookOpen(value => !value)}
            >
              Đóng tuyển tập thành sách điện tử
            </Button>
          </div>
          {ebookOpen && <AnthologyEdition book={book} />}
        </details>
      </div>
      {reading && book.entries.length > 0 && (
        <BookReader
          book={book}
          change={change}
          close={() => {
            setReading(false)
            requestAnimationFrame(() => openReader.current?.focus())
          }}
        />
      )}
      <PrintEdition book={book} />
    </>
  )
}
