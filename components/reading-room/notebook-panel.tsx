'use client'

import { downloadText } from '@/components/download-text'

import { useRef, useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  editReadingEntry,
  MAX_READING_BACKUP_BYTES,
  mergeReadingRoom,
  moveReadingEntry,
  parseReadingRoom,
  rangeKey,
  readingEntryMatches,
  readingRoomText,
  type ReadingEntry,
  type ReadingRoomState,
} from '@/lib/reading-room'

type UpdateNotebook = (recipe: (current: ReadingRoomState) => ReadingRoomState) => boolean

type NoteDraft = {
  original: ReadingEntry
  title: string
  note: string
}
function EntryEditor({
  entry,
  update,
  draft,
  change,
}: {
  entry: ReadingEntry
  update: UpdateNotebook
  draft?: NoteDraft
  change: (value: NoteDraft | null) => void
}) {
  const baseline = draft?.original ?? entry
  const { title, note } = draft ?? entry
  function edit(nextTitle: string, nextNote: string) {
    setMessage('')
    if (nextTitle === baseline.title && nextNote === baseline.note) change(null)
    else change({ original: baseline, title: nextTitle, note: nextNote })
  }
  const [message, setMessage] = useState('')
  const changedElsewhere = baseline.note !== entry.note || baseline.title !== entry.title
  return (
    <details className="room-note-editor">
      <summary>Ghi cảm nhận / đổi tên</summary>
      <form
        onSubmit={event => {
          event.preventDefault()
          let conflict = false
          update(current => {
            const latest = current.entries.find(item => rangeKey(item) === rangeKey(entry))
            if (!latest || latest.note !== baseline.note || latest.title !== baseline.title) {
              conflict = true
              return current
            }
            return editReadingEntry(current, entry, { title: title.trim(), note })
          })
          if (conflict) setMessage('Ghi chép đã đổi ở thẻ khác. Hãy nạp bản mới trước khi lưu.')
          else {
            change(null)
            setMessage('Đã lưu ghi chép.')
          }
        }}
      >
        <label>
          Tên đoạn đọc
          <input
            value={title}
            required
            maxLength={80}
            onChange={event => edit(event.target.value, note)}
          />
        </label>
        <label>
          Cảm nhận riêng
          <textarea
            rows={4}
            value={note}
            maxLength={2000}
            onChange={event => edit(title, event.target.value)}
          />
        </label>
        <button className="button secondary" disabled={!title.trim()}>
          Lưu ghi chép
        </button>
        {changedElsewhere && (
          <>
            <details>
              <summary>So sánh với ghi chép đã lưu</summary>
              <h4>{entry.title}</h4>
              <p style={{ whiteSpace: 'pre-wrap' }}>{entry.note || 'Chưa có cảm nhận.'}</p>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  change({ original: entry, title, note })
                  setMessage('Đã giữ bản nháp. Kiểm tra nội dung trước khi lưu thay bản mới.')
                }}
              >
                Giữ bản nháp để sửa tiếp
              </button>
            </details>
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                change(null)
                setMessage('Đã nạp bản mới.')
              }}
            >
              Nạp ghi chép mới
            </button>
          </>
        )}
        <p role="status">
          {changedElsewhere
            ? 'Ghi chép đã đổi ở thẻ khác. Hãy so sánh hai bản trước khi lưu.'
            : message || (draft ? 'Có thay đổi chưa lưu.' : '')}
        </p>
      </form>
    </details>
  )
}

export function NotebookPanel({
  state,
  ready,
  update,
  onOpen,
}: {
  state: ReadingRoomState
  ready: boolean
  update: UpdateNotebook
  onOpen: (entry: ReadingEntry) => void
}) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [pending, setPending] = useState<ReadingRoomState | null>(null)
  const [message, setMessage] = useState('')
  const [deleting, setDeleting] = useState<ReadingEntry | null>(null)
  const fileRequest = useRef(0)
  // A filter can unmount an editor. Keep unsaved text and its original
  // comparison version here, separately from storage and notebook exports.
  const [drafts, setDrafts] = useState(() => new Map<string, NoteDraft>())
  function changeDraft(key: string, draft: NoteDraft | null) {
    setDrafts(previous => {
      const next = new Map(previous)
      if (draft) next.set(key, draft)
      else next.delete(key)
      return next
    })
  }
  const present = new Set(state.entries.map(rangeKey))
  const detached = [...drafts].filter(([key]) => !present.has(key))
  const filtered = state.entries.filter(
    entry => (status === 'all' || status === entry.status) && readingEntryMatches(entry, query)
  )
  const additions =
    pending?.entries.filter(
      entry => !state.entries.some(existing => rangeKey(existing) === rangeKey(entry))
    ).length ?? 0
  const labels = { queued: 'Chờ đọc', reading: 'Đang đọc', done: 'Đã đọc' }
  return (
    <section className="room-card" aria-labelledby="notebook-heading">
      <h2 id="notebook-heading">Sổ đọc của bạn</h2>
      <p className="muted">
        Tối đa 60 đoạn, giữ thứ tự và dòng đang đọc. Cảm nhận riêng chỉ nằm trong trình duyệt này.
      </p>
      <label htmlFor="notebook-query">Tìm ghi chép hoặc số dòng</label>
      <input
        id="notebook-query"
        maxLength={100}
        value={query}
        onChange={event => setQuery(event.target.value)}
      />
      <label htmlFor="notebook-status">Trạng thái đọc</label>
      <select id="notebook-status" value={status} onChange={event => setStatus(event.target.value)}>
        <option value="all">Tất cả</option>
        <option value="queued">Chờ đọc</option>
        <option value="reading">Đang đọc</option>
        <option value="done">Đã đọc</option>
      </select>
      <p role="status">
        {filtered.length}/{state.entries.length} đoạn ·{' '}
        {state.entries.filter(entry => entry.status === 'done').length} đã đọc
      </p>
      {!state.entries.length && <p>Chọn một đoạn trong thẻ Đọc & nhớ, rồi thêm vào sổ.</p>}
      {state.entries.length > 0 && !filtered.length && <p>Chưa có ghi chép khớp bộ lọc.</p>}
      {!!drafts.size && (
        <p className="room-notice">
          {drafts.size} bản nháp chưa lưu. Bản nháp chỉ ở trang này và chưa có trong bản sao lưu.
        </p>
      )}
      {detached.map(([key, draft]) => (
        <section className="room-card" key={key}>
          <h3>
            Đoạn dòng {draft.original.start}–{draft.original.end} đã bị xóa ở thẻ khác
          </h3>
          <p>Bạn có thể giữ lại nội dung đang viết trong tệp riêng.</p>
          <div className="room-actions">
            <button
              className="button secondary"
              onClick={() =>
                downloadText(
                  readingRoomText({
                    version: 1,
                    entries: [{ ...draft.original, title: draft.title, note: draft.note }],
                  }),
                  'ban-nhap-so-doc.txt',
                  'text/plain;charset=utf-8'
                )
              }
            >
              Tải bản nháp riêng
            </button>
            <button
              className="text-button"
              onClick={() => {
                if (window.confirm('Bỏ bản nháp chưa lưu này?')) changeDraft(key, null)
              }}
            >
              Bỏ bản nháp
            </button>
          </div>
        </section>
      ))}
      <ol className="room-notebook">
        {filtered.map(entry => {
          const index = state.entries.indexOf(entry)
          return (
            <li className="room-notebook-entry" key={rangeKey(entry)}>
              <h3>{entry.title}</h3>
              <p>
                Dòng {entry.start}–{entry.end} · {labels[entry.status]} · Vị trí: {entry.cursor}
              </p>
              <div className="room-actions">
                <button className="button primary" onClick={() => onOpen(entry)}>
                  Tiếp tục đoạn này
                </button>
                <button
                  className="button secondary"
                  onClick={() =>
                    update(current =>
                      editReadingEntry(current, entry, {
                        status: entry.status === 'done' ? 'queued' : 'done',
                      })
                    )
                  }
                >
                  {entry.status === 'done' ? 'Đọc lại' : 'Đánh dấu đã đọc'}
                </button>
                <button
                  className="button secondary"
                  aria-label={`Đưa ${entry.title} lên`}
                  disabled={index === 0}
                  onClick={() => update(current => moveReadingEntry(current, entry, -1))}
                >
                  ↑
                </button>
                <button
                  className="button secondary"
                  aria-label={`Đưa ${entry.title} xuống`}
                  disabled={index === state.entries.length - 1}
                  onClick={() => update(current => moveReadingEntry(current, entry, 1))}
                >
                  ↓
                </button>
                <button className="text-button" onClick={() => setDeleting(entry)}>
                  Xóa đoạn
                </button>
              </div>
              <EntryEditor
                entry={entry}
                update={update}
                draft={drafts.get(rangeKey(entry))}
                change={draft => changeDraft(rangeKey(entry), draft)}
              />
            </li>
          )
        })}
      </ol>
      <h3>Mang sổ đọc theo bạn</h3>
      <p className="muted small">
        Tệp xuất có cả cảm nhận riêng. Chỉ chia sẻ khi bạn muốn. Bản sao lưu này chỉ chứa sổ đọc,
        không chứa dấu trang hay điểm trò chơi.
      </p>
      <div className="room-actions">
        <button
          className="button secondary"
          disabled={!ready || !state.entries.length}
          onClick={() =>
            downloadText(readingRoomText(state), 'so-doc-kieu.txt', 'text/plain;charset=utf-8')
          }
        >
          Xuất sổ đọc có nguồn
        </button>
        <button
          className="button secondary"
          disabled={!ready}
          onClick={() =>
            downloadText(JSON.stringify(state, null, 2), 'so-doc-kieu.json', 'application/json')
          }
        >
          Sao lưu sổ đọc
        </button>
      </div>
      <label htmlFor="notebook-import">Nhập bản sao lưu (JSON, tối đa 500 KB)</label>
      <input
        id="notebook-import"
        type="file"
        accept=".json,application/json"
        disabled={!ready}
        onChange={async event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          const request = ++fileRequest.current
          setPending(null)
          setMessage('')
          if (!file) return
          if (file.size > MAX_READING_BACKUP_BYTES) {
            setMessage('Tệp quá lớn. Giới hạn là 500 KB.')
            return
          }
          try {
            const parsed = parseReadingRoom(JSON.parse(await file.text()))
            if (request !== fileRequest.current) return
            if (!parsed) {
              setMessage('Bản sao lưu không hợp lệ. Sổ hiện tại vẫn được giữ nguyên.')
              return
            }
            setPending(parsed)
          } catch {
            if (request === fileRequest.current)
              setMessage('Không đọc được tệp JSON. Sổ hiện tại vẫn được giữ nguyên.')
          }
        }}
      />
      {pending && (
        <div className="room-import-preview">
          <p>
            <strong>Xem trước:</strong> thêm {additions} đoạn; giữ nguyên{' '}
            {pending.entries.length - additions} đoạn trùng, kể cả cảm nhận và vị trí hiện có.
          </p>
          <div className="room-actions">
            <button
              className="button primary"
              disabled={!additions}
              onClick={() => {
                let overflow = false
                update(current => {
                  const merged = mergeReadingRoom(current, pending)
                  if (!merged) {
                    overflow = true
                    return current
                  }
                  return merged
                })
                setMessage(
                  overflow
                    ? 'Vượt giới hạn 60 đoạn. Không có dữ liệu nào bị thay đổi.'
                    : 'Đã nhập các đoạn mới và giữ nguyên ghi chép hiện có.'
                )
                if (!overflow) setPending(null)
              }}
            >
              Nhập các đoạn mới
            </button>
            <button
              className="button secondary"
              onClick={() => {
                fileRequest.current++
                setPending(null)
              }}
            >
              Hủy nhập
            </button>
          </div>
        </div>
      )}
      <p role="status">{message}</p>
      <AlertDialog
        open={deleting !== null}
        onOpenChange={open => {
          if (!open) setDeleting(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa đoạn khỏi sổ đọc?</AlertDialogTitle>
            <AlertDialogDescription>
              Cảm nhận, bản nháp và vị trí của đoạn này sẽ bị xóa. Bản văn, dấu trang và điểm trò
              chơi vẫn được giữ.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Giữ lại</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!deleting) return
                const removed = update(current => {
                  const latest = current.entries.find(
                    entry => rangeKey(entry) === rangeKey(deleting)
                  )
                  if (JSON.stringify(latest) !== JSON.stringify(deleting)) {
                    setMessage('Đoạn đã thay đổi ở thẻ khác. Hãy kiểm tra lại trước khi xóa.')
                    return current
                  }
                  return {
                    ...current,
                    entries: current.entries.filter(
                      entry => rangeKey(entry) !== rangeKey(deleting)
                    ),
                  }
                })
                if (removed) changeDraft(rangeKey(deleting), null)
                setDeleting(null)
              }}
            >
              Xóa khỏi sổ
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
