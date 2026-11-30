'use client'

import { useRef, useState } from 'react'
import { BookOpen, Plus, Pin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useLocalStore } from '@/hooks/use-local-store'
import {
  ANTHOLOGY_KEY,
  MAX_BOOKS,
  MAX_FILE_BYTES,
  MAX_TITLE,
  addEntries,
  appendBook,
  changeBook,
  emptyShelf,
  makeBook,
  parseShelf,
  readArchive,
  selectBooks,
  type Anthology,
  type BookChange,
} from '@/lib/anthologies'
import { BookEditor } from './book-editor'

export function AnthologyDesk() {
  const { state, ready, update, storageAvailable } = useLocalStore(
    ANTHOLOGY_KEY,
    emptyShelf,
    parseShelf
  )
  const [selected, setSelected] = useState('')
  const [query, setQuery] = useState('')
  const [title, setTitle] = useState('')
  const [status, setStatus] = useState('')
  const importer = useRef<HTMLInputElement>(null)
  const book = state.books.find(item => item.id === selected) ?? state.books[0]
  const visibleBooks = selectBooks(state.books, query)

  function add(book: Anthology) {
    if (!update(shelf => appendBook(shelf, book))) {
      setStatus(`Không thể thêm tuyển tập. Giá sách chứa tối đa ${MAX_BOOKS} quyển.`)
      return
    }
    setSelected(book.id)
    setQuery('')
    setStatus(`Đã thêm “${book.title}” vào giá sách.`)
  }

  async function importFile(file: File) {
    if (file.size > MAX_FILE_BYTES) {
      setStatus('Tệp quá lớn. Hãy chọn bản sao JSON tối đa 1 MiB.')
      return
    }
    try {
      const imported = readArchive(await file.text(), crypto.randomUUID())
      if (imported) add(imported)
      else setStatus('Tệp không phải bản sao tuyển tập hợp lệ.')
    } catch {
      setStatus('Không thể đọc tệp đã chọn.')
    }
  }

  function modify(id: string, change: BookChange) {
    return update(shelf => changeBook(shelf, id, change))
  }

  function duplicate(id: string) {
    const nextId = crypto.randomUUID()
    const changed = update(shelf => {
      const original = shelf.books.find(item => item.id === id)
      if (!original) return shelf
      return appendBook(shelf, {
        ...original,
        id: nextId,
        title: `Bản sao · ${original.title}`.slice(0, MAX_TITLE),
        pinned: false,
      })
    })
    if (changed) {
      setSelected(nextId)
      setQuery('')
      setStatus('Đã tạo một bản sao độc lập.')
    }
  }

  return (
    <div className="shell page-content anthologies">
      <header className="page-heading">
        <h1>Tuyển tập của tôi</h1>
        <p>Chọn câu thơ, viết lời dẫn và xếp chúng thành một quyển để đọc lại.</p>
      </header>
      {!ready ? (
        <p role="status">Đang mở giá sách…</p>
      ) : (
        <>
          {!storageAvailable && (
            <p role="alert">
              Trình duyệt chưa thể lưu giá sách. Hãy tải bản sao JSON để giữ thay đổi trong phiên
              này.
            </p>
          )}
          <div className="anth-layout">
            <aside className="anth-shelf anth-card" aria-label="Giá tuyển tập">
              <h2>
                <BookOpen aria-hidden size={22} /> Giá sách{' '}
                <small>
                  {state.books.length}/{MAX_BOOKS}
                </small>
              </h2>
              {state.books.length > 0 && (
                <>
                  <label>
                    Tìm trên giá sách
                    <input
                      type="search"
                      value={query}
                      onChange={event => setQuery(event.target.value)}
                      placeholder="Tên tuyển tập"
                    />
                  </label>
                  <ul className="anth-shelf-list">
                    {visibleBooks.map(item => (
                      <li key={item.id}>
                        <button
                          className="anth-spine"
                          aria-current={book?.id === item.id ? 'true' : undefined}
                          onClick={() => {
                            setSelected(item.id)
                            setStatus('')
                          }}
                        >
                          <span>
                            {item.pinned && <Pin aria-label="Đã ghim" size={14} />} {item.title}
                          </span>
                          <small>{item.entries.length} đoạn</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {!visibleBooks.length && <p>Chưa tìm thấy tuyển tập.</p>}
                </>
              )}
              <form
                onSubmit={event => {
                  event.preventDefault()
                  if (title.trim()) {
                    add(makeBook(crypto.randomUUID(), title))
                    setTitle('')
                  }
                }}
              >
                <label>
                  Tên tuyển tập mới
                  <input
                    value={title}
                    required
                    maxLength={MAX_TITLE}
                    onChange={event => setTitle(event.target.value)}
                    placeholder="Ví dụ: Những đêm trăng"
                  />
                </label>
                <Button disabled={!title.trim() || state.books.length >= MAX_BOOKS}>
                  <Plus />
                  Tạo tuyển tập
                </Button>
              </form>
              <input
                ref={importer}
                type="file"
                accept=".json,application/json"
                hidden
                aria-label="Tệp tuyển tập JSON"
                onChange={event => {
                  const file = event.currentTarget.files?.[0]
                  event.currentTarget.value = ''
                  if (file) void importFile(file)
                }}
              />
              <Button
                variant="outline"
                disabled={state.books.length >= MAX_BOOKS}
                onClick={() => importer.current?.click()}
              >
                Nhập tuyển tập từ tệp
              </Button>
            </aside>
            <div className="anth-work">
              {status && (
                <p role="status" className="anth-status">
                  {status}
                </p>
              )}
              {book ? (
                <BookEditor
                  key={book.id}
                  book={book}
                  books={state.books}
                  change={change => modify(book.id, change)}
                  copyTo={(source, target) => {
                    const changed = update(shelf => {
                      const entry = shelf.books
                        .find(item => item.id === book.id)
                        ?.entries.find(item => item.source === source)
                      if (!entry) return shelf
                      return changeBook(shelf, target, targetBook =>
                        addEntries(targetBook, [entry])
                      )
                    })
                    setStatus(
                      changed
                        ? 'Đã chép đoạn cùng chú giải sang tuyển tập đã chọn.'
                        : 'Chưa thể chép. Hãy kiểm tra tuyển tập đích.'
                    )
                  }}
                  duplicate={() => duplicate(book.id)}
                  remove={() => {
                    if (!window.confirm(`Xóa tuyển tập “${book.title}” cùng các ghi chú riêng?`))
                      return
                    update(shelf => ({
                      ...shelf,
                      books: shelf.books.filter(item => item.id !== book.id),
                    }))
                    setStatus('Đã xóa tuyển tập.')
                  }}
                  notify={setStatus}
                />
              ) : (
                <section className="anth-empty">
                  <BookOpen size={40} aria-hidden />
                  <h2>Giá sách đang trống</h2>
                  <p>Đặt tên cho tuyển tập đầu tiên hoặc nhập một bản sao JSON đã lưu.</p>
                </section>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
