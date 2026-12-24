'use client'
import { useState } from 'react'
import { bookmarkFile, bookmarkLink, bookmarkText, LINK_LIMIT } from '@/lib/bookmark-exchange'
import { downloadText } from '@/components/download-text'

export function BookmarkSelection({
  ids,
  selectVisible,
  clear,
  remove,
  hasVisible,
}: {
  ids: number[]
  selectVisible: () => void
  clear: () => void
  remove: () => void
  hasVisible: boolean
}) {
  const [copied, setCopied] = useState('')
  const [manual, setManual] = useState<{ path: string; url: string } | null>(null)
  const path = bookmarkLink(ids)
  async function share() {
    if (!path) return
    const url = new URL(path, window.location.origin).href
    try {
      await navigator.clipboard.writeText(url)
      setCopied(path)
      setManual(null)
    } catch {
      setManual({ path, url })
    }
  }
  return (
    <section className="bookmark-selection" aria-label="Chia sẻ các đoạn đã chọn">
      <h2>Chọn dấu trang để chia sẻ</h2>
      <p>
        Đánh dấu từng đoạn bên dưới hoặc chọn các kết quả đang hiển thị. Bạn có thể đổi từ khóa để
        chọn tiếp.
      </p>
      <div className="bookmark-buttons">
        <button className="text-button" disabled={!hasVisible} onClick={selectVisible}>
          Chọn tất cả kết quả
        </button>
        <button className="text-button" disabled={!ids.length} onClick={clear}>
          Bỏ chọn tất cả
        </button>
      </div>
      <p role="status">
        {ids.length} đoạn đã chọn{path && copied === path ? ' · Đã sao chép liên kết.' : ''}
      </p>
      <div className="bookmark-buttons">
        <button className="button secondary" disabled={!path} onClick={share}>
          Sao chép liên kết danh sách
        </button>
        <button
          className="text-button"
          disabled={!ids.length}
          onClick={() =>
            downloadText(bookmarkText(ids), 'doan-kieu-da-chon.txt', 'text/plain;charset=utf-8')
          }
        >
          Tải thơ đã chọn (.txt)
        </button>
        <button
          className="text-button"
          disabled={!ids.length}
          onClick={() =>
            downloadText(bookmarkFile(ids), 'dau-trang-da-chon.json', 'application/json')
          }
        >
          Tải dấu trang đã chọn (.json)
        </button>
      </div>
      <button className="text-button" disabled={!ids.length} onClick={remove}>
        Bỏ lưu {ids.length} đoạn đã chọn
      </button>
      {ids.length > LINK_LIMIT && (
        <p className="muted small">
          Mỗi liên kết chứa tối đa {LINK_LIMIT} đoạn. Bạn có thể gửi toàn bộ lựa chọn bằng tệp JSON.
        </p>
      )}
      {manual && manual.path === path && (
        <label>
          Liên kết để sao chép
          <input readOnly value={manual.url} onFocus={e => e.target.select()} />
        </label>
      )}
    </section>
  )
}
