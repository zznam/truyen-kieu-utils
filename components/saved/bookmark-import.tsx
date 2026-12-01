'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useLibrary } from '@/components/library-provider'
import { downloadText } from '@/components/download-text'
import { getPassage } from '@/lib/kieu'
import {
  bookmarkFile,
  BOOKMARK_FILE_BYTES,
  readBookmarkFile,
  readBookmarkHash,
} from '@/lib/bookmark-exchange'

export function BookmarkImport() {
  const { library, importBookmarks } = useLibrary()
  const [open, setOpen] = useState(false)
  const [preview, setPreview] = useState<number[] | null>(null)
  const [limit, setLimit] = useState(8)
  const [message, setMessage] = useState('')
  const request = useRef<symbol | null>(null)

  useEffect(() => {
    function readLocation() {
      request.current = null
      setLimit(8)
      const hash = window.location.hash
      if (!hash.startsWith('#cau=')) {
        setPreview(null)
        setMessage('')
        return
      }
      const ids = readBookmarkHash(hash)
      setOpen(true)
      setPreview(ids)
      setMessage(
        ids ? 'Đã mở danh sách được chia sẻ.' : 'Liên kết chứa danh sách dòng không hợp lệ.'
      )
    }
    readLocation()
    window.addEventListener('hashchange', readLocation)
    return () => {
      request.current = null
      window.removeEventListener('hashchange', readLocation)
    }
  }, [])

  async function inspect(file: File) {
    const token = Symbol()
    request.current = token
    setPreview(null)
    setLimit(8)
    setMessage('Đang mở tệp…')
    let ids: number[] | null = null
    try {
      if (file.size <= BOOKMARK_FILE_BYTES) ids = readBookmarkFile(await file.text())
    } catch {
      // Read failures and unsupported editions leave existing bookmarks untouched.
    }
    if (token !== request.current) return
    setPreview(ids)
    setMessage(
      ids
        ? 'Đã mở bản sao dấu trang.'
        : 'Không đọc được bản sao dấu trang của ấn bản này (tối đa 64 KiB).'
    )
  }

  const saved = new Set(library.saved)
  const fresh = preview?.filter(id => !saved.has(id)).length ?? 0
  return (
    <details className="bookmark-import" open={open} onToggle={e => setOpen(e.currentTarget.open)}>
      <summary>Nhận và sao lưu dấu trang</summary>
      <div className="bookmark-import-controls">
        <label>
          Mở bản sao dấu trang (.json)
          <input
            type="file"
            accept=".json,application/json"
            onChange={event => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void inspect(file)
            }}
          />
        </label>
        {library.saved.length > 0 && (
          <button
            className="text-button"
            onClick={() =>
              downloadText(bookmarkFile(library.saved), 'dau-trang-kieu.json', 'application/json')
            }
          >
            Sao lưu toàn bộ dấu trang
          </button>
        )}
      </div>
      <p role="status" className="muted small">
        {message}
      </p>
      {preview && (
        <section aria-label="Xem trước dấu trang">
          <h2>Đoạn thơ nhận được</h2>
          <p>
            {fresh} đoạn mới · {preview.length - fresh} đoạn đã lưu
          </p>
          <ol>
            {preview.slice(0, limit).map(id => (
              <li key={id}>
                <Link href={'/full?line=' + id}>
                  Dòng {id} · {getPassage(id)[0].text}
                </Link>
                {saved.has(id) && <small>Đã có trong bộ sưu tập</small>}
              </li>
            ))}
          </ol>
          {preview.length > limit && (
            <button className="text-button" onClick={() => setLimit(limit + 8)}>
              Xem thêm đoạn nhận được
            </button>
          )}
          <div className="bookmark-buttons">
            <button
              disabled={!fresh}
              className="button primary"
              onClick={() => {
                const added = importBookmarks(preview)
                setMessage('Đã thêm ' + added + ' đoạn vào bộ sưu tập.')
              }}
            >
              Thêm các đoạn mới
            </button>
            <button
              className="text-button"
              onClick={() => {
                setPreview(null)
                setMessage('')
              }}
            >
              Đóng bản xem trước
            </button>
          </div>
        </section>
      )}
    </details>
  )
}
