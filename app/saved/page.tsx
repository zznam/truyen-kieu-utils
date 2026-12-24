'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import { Bookmark, ArrowRight, Download, Search, X } from 'lucide-react'
import { useLibrary } from '@/components/library-provider'
import { PassageCard } from '@/components/passage-card'
import { getPassage, normalize } from '@/lib/kieu'
import { bookmarkText, type BookmarkRemoval } from '@/lib/bookmark-exchange'
import { downloadText } from '@/components/download-text'
import { BookmarkImport } from '@/components/saved/bookmark-import'
import { BookmarkSelection } from '@/components/saved/bookmark-selection'
import './saved.css'
export default function Saved() {
  const { library, ready, removeSaved, undoSaved } = useLibrary()
  const [removal, setRemoval] = useState<BookmarkRemoval | null>(null)
  const [notice, setNotice] = useState('')
  function remove(ids: number[]) {
    const result = removeSaved(ids)
    setRemoval(result)
    setNotice(
      result
        ? `Đã bỏ lưu ${ids.length} đoạn.`
        : 'Bộ sưu tập đã thay đổi. Hãy chọn lại đoạn cần bỏ lưu.'
    )
    setPicked(previous => previous.filter(id => !ids.includes(id)))
  }
  function undo() {
    if (!removal) return
    setNotice(
      undoSaved(removal) ? 'Đã khôi phục dấu trang.' : 'Bộ sưu tập đã thay đổi. Không thể hoàn tác.'
    )
    setRemoval(null)
  }
  const [query, setQuery] = useState('')
  const [selecting, setSelecting] = useState(false)
  const [picked, setPicked] = useState<number[]>([])
  const selection = new Set(picked)
  const selectedIds = library.saved.filter(id => selection.has(id))
  const searchInput = useRef<HTMLInputElement>(null)
  const term = normalize(query.trim())
  const passages = library.saved
    .map(getPassage)
    .filter(pair =>
      pair.some(verse => normalize(verse.text).includes(term) || String(verse.id) === term)
    )
  function clearSearch() {
    setQuery('')
    searchInput.current?.focus()
  }
  function download() {
    downloadText(
      bookmarkText(library.saved),
      'nhung-cau-kieu-da-luu.txt',
      'text/plain;charset=utf-8'
    )
  }
  return (
    <div className="shell page-content saved-page">
      <header className="page-heading">
        <div className="eyebrow">MỘT GÓC CỦA RIÊNG BẠN</div>
        <h1>Những câu thơ ở lại.</h1>
        <p>Lưu một câu hay, giữ một cảm xúc. Bộ sưu tập được lưu trên trình duyệt này.</p>
        <Link className="text-link" href="/anthologies">
          Biên soạn tuyển tập từ dấu trang <ArrowRight size={16} />
        </Link>
        <Link className="text-link" href="/ebooks?source=saved">
          Đọc dấu trang ngoại tuyến
        </Link>
      </header>
      {ready && <BookmarkImport />}
      <div role="status" className="bookmark-buttons">
        {notice}
        {removal && (
          <button className="text-button" onClick={undo}>
            Hoàn tác bỏ lưu
          </button>
        )}
      </div>
      {!ready ? (
        <p role="status">Đang mở bộ sưu tập…</p>
      ) : library.saved.length ? (
        <>
          <div className="collection-toolbar">
            <div className="search-field">
              <Search size={18} />
              <input
                ref={searchInput}
                aria-label="Tìm trong câu thơ đã lưu"
                placeholder="Tìm từ khóa hoặc số dòng…"
                value={query}
                onChange={event => setQuery(event.target.value)}
              />
              {query && (
                <button className="icon-button" aria-label="Xóa tìm kiếm" onClick={clearSearch}>
                  <X size={16} />
                </button>
              )}
            </div>
            <button className="button secondary" onClick={download}>
              <Download size={17} />
              Tải bộ sưu tập ({library.saved.length})
            </button>
            <button
              className="button secondary"
              aria-pressed={selecting}
              onClick={() => {
                setSelecting(!selecting)
                setPicked([])
              }}
            >
              {selecting ? 'Kết thúc chọn đoạn' : 'Chọn đoạn để chia sẻ'}
            </button>
          </div>
          {selecting && (
            <BookmarkSelection
              ids={selectedIds}
              hasVisible={passages.length > 0}
              selectVisible={() =>
                setPicked(previous => [
                  ...new Set([...previous, ...passages.map(pair => pair[0].id)]),
                ])
              }
              clear={() => setPicked([])}
              remove={() => {
                if (
                  window.confirm(
                    `Bỏ lưu ${selectedIds.length} đoạn đã chọn, gồm cả các đoạn ngoài kết quả đang hiện?`
                  )
                )
                  remove(selectedIds)
              }}
            />
          )}
          <p className="muted small" role="status">
            {passages.length} / {library.saved.length} đoạn thơ
          </p>
          <div className="collection-grid">
            {passages.map(pair => (
              <PassageCard key={pair[0].id} passage={pair} onRemove={id => remove([id])}>
                {selecting && (
                  <label className="bookmark-pick">
                    <input
                      type="checkbox"
                      checked={selection.has(pair[0].id)}
                      onChange={event => {
                        const checked = event.target.checked
                        const id = pair[0].id
                        setPicked(previous =>
                          checked
                            ? [...new Set([...previous, id])]
                            : previous.filter(other => other !== id)
                        )
                      }}
                    />{' '}
                    Chọn đoạn dòng {pair[0].id}
                  </label>
                )}
              </PassageCard>
            ))}
          </div>
          {!passages.length && (
            <div className="empty-state">
              <Search size={28} />
              <h2>Chưa có câu thơ phù hợp</h2>
              <button className="text-button" onClick={clearSearch}>
                Xem tất cả câu thơ đã lưu
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="empty-state saved-empty">
          <span className="feature-icon green">
            <Bookmark size={28} />
          </span>
          <h2>Câu thơ đầu tiên đang đợi bạn.</h2>
          <p>
            Chọn biểu tượng dấu trang bên cạnh đoạn thơ yêu thích.
            <br />
            Bạn sẽ tìm lại tất cả ở đây.
          </p>
          <Link href="/full" className="button primary">
            Khám phá Truyện Kiều
            <ArrowRight size={17} />
          </Link>
        </div>
      )}
    </div>
  )
}
