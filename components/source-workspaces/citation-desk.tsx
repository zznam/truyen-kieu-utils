'use client'

import Link from 'next/link'
import { useState } from 'react'
import { downloadText } from '@/components/download-text'
import { useLocalStore } from '@/hooks/use-local-store'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import {
  CITATION_KEY,
  citationLocator,
  citationMatches,
  citationSections,
  emptyCitations,
  formatCitation,
  parseCitations,
  saveCitation,
  sourceRangeHref,
  type Citation,
  type CitationFormat,
} from '@/lib/citation-ledger'
import { CitationEditor } from './citation-editor'
import { copyText } from './shared'

export function CitationDesk() {
  const suggested = useSuggestedExcerpt()
  const { state, ready, update, storageAvailable } = useLocalStore(
    CITATION_KEY,
    emptyCitations,
    parseCitations
  )
  const [editing, setEditing] = useState<Citation | null>(null)
  const [editorVersion, setEditorVersion] = useState(0)
  const [query, setQuery] = useState('')
  const [section, setSection] = useState('')
  const [review, setReview] = useState('')
  const [format, setFormat] = useState<CitationFormat>('block')
  const [selected, setSelected] = useState<string[]>([])
  const [status, setStatus] = useState('')

  const visible = state.entries
    .filter(
      entry =>
        citationMatches(entry, query) &&
        (!section || entry.section === section) &&
        (!review || entry.checked === (review === 'checked'))
    )
    .reverse()
  const selectedEntries = visible.filter(entry => selected.includes(entry.id))
  const text = selectedEntries.map(entry => formatCitation(entry, format)).join('\n\n')

  function submit(entry: Citation) {
    let stale = false
    const changed = update(ledger => {
      if (editing) {
        const latest = ledger.entries.find(item => item.id === editing.id)
        if (JSON.stringify(latest) !== JSON.stringify(editing)) {
          stale = true
          return ledger
        }
      }
      return saveCitation(ledger, entry)
    })
    if (!changed) {
      return stale
        ? 'Trích dẫn đã thay đổi ở tab khác. Mở lại mục để tiếp tục sửa.'
        : 'Không thể lưu trích dẫn. Hãy kiểm tra giới hạn của sổ.'
    }
    setStatus('Đã lưu trích dẫn.')
    setEditing(null)
    setEditorVersion(version => version + 1)
    return null
  }

  if (!ready) return <p role="status">Đang mở sổ…</p>
  return (
    <>
      {!storageAvailable && (
        <p role="alert">
          Bộ nhớ trình duyệt đang gặp lỗi. Hãy tải bản trích dẫn trước khi đóng trang.
        </p>
      )}
      <div className="source-grid source-columns">
        <CitationEditor
          key={`${editing?.id ?? 'new'}:${editorVersion}:${suggested?.start}:${suggested?.end}`}
          entry={editing}
          suggested={suggested}
          onSave={submit}
          onCancel={() => setEditing(null)}
        />
        <section className="source-panel" aria-labelledby="citation-list">
          <h2 id="citation-list">Trích dẫn đã lưu</h2>
          <div className="source-stack">
            <label>
              Tìm trích dẫn
              <input type="search" value={query} onChange={event => setQuery(event.target.value)} />
            </label>
            <div className="source-grid source-grid-two">
              <label>
                Lọc theo mục đích
                <select value={section} onChange={event => setSection(event.target.value)}>
                  <option value="">Mọi mục đích</option>
                  {citationSections.map(value => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label>
                Lọc theo đối chiếu
                <select value={review} onChange={event => setReview(event.target.value)}>
                  <option value="">Mọi trạng thái</option>
                  <option value="checked">Đã đối chiếu</option>
                  <option value="draft">Chưa đối chiếu</option>
                </select>
              </label>
            </div>
            <label>
              Định dạng xuất
              <select
                value={format}
                onChange={event => setFormat(event.target.value as CitationFormat)}
              >
                <option value="block">Khối thơ</option>
                <option value="inline">Trích trong đoạn văn</option>
                <option value="markdown">Markdown</option>
                <option value="note">Dẫn nguồn cho chú thích</option>
              </select>
            </label>
            {!!visible.length && (
              <div className="source-actions">
                <button
                  className="button secondary"
                  type="button"
                  onClick={() => setSelected(visible.map(entry => entry.id))}
                >
                  Chọn kết quả hiện tại
                </button>
                <button
                  className="text-button"
                  type="button"
                  disabled={!selected.length}
                  onClick={() => setSelected([])}
                >
                  Bỏ chọn
                </button>
              </div>
            )}
            <div className="source-actions">
              <button
                className="button primary"
                type="button"
                disabled={!text}
                onClick={() => void copyText(text, setStatus)}
              >
                Chép phần đã chọn ({selectedEntries.length})
              </button>
              <button
                className="button secondary"
                type="button"
                disabled={!text}
                onClick={() =>
                  downloadText(
                    text,
                    format === 'markdown' ? 'trich-dan-kieu.md' : 'trich-dan-kieu.txt',
                    'text/plain;charset=utf-8'
                  )
                }
              >
                Tải trích dẫn
              </button>
            </div>
            <p role="status">{status || `${visible.length} trích dẫn trong kết quả.`}</p>
            {visible.map(entry => (
              <article key={entry.id} className="source-record">
                <label className="source-check">
                  <input
                    type="checkbox"
                    checked={selected.includes(entry.id)}
                    onChange={event =>
                      setSelected(
                        event.target.checked
                          ? [...selected, entry.id]
                          : selected.filter(id => id !== entry.id)
                      )
                    }
                  />
                  <strong>{entry.title}</strong>
                </label>
                <p className="source-muted">
                  {entry.section} · {entry.checked ? 'Đã đối chiếu' : 'Chưa đối chiếu'} · Dòng{' '}
                  {citationLocator(entry.parts)}
                  {entry.tags.length > 0 && ` · ${entry.tags.join(', ')}`}
                </p>
                <details className="source-details">
                  <summary>Xem dạng xuất</summary>
                  <pre>{formatCitation(entry, format)}</pre>
                </details>
                <div className="source-actions">
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      if (
                        editing?.id === entry.id &&
                        JSON.stringify(editing) !== JSON.stringify(entry)
                      ) {
                        setEditorVersion(version => version + 1)
                      }
                      setEditing(entry)
                      document.getElementById('citation-editor')?.scrollIntoView({ block: 'start' })
                    }}
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      if (!window.confirm(`Xóa “${entry.title}” khỏi sổ?`)) return
                      update(ledger => ({
                        ...ledger,
                        entries: ledger.entries.filter(item => item.id !== entry.id),
                      }))
                      if (editing?.id === entry.id) setEditing(null)
                      setSelected(ids => ids.filter(id => id !== entry.id))
                      setStatus('Đã xóa trích dẫn.')
                    }}
                  >
                    Xóa
                  </button>
                  {entry.parts.length === 1 && (
                    <Link className="text-link" href={sourceRangeHref('/dialogue', entry.parts[0])}>
                      Gán lời trong đoạn
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
