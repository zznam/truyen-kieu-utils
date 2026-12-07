'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { downloadText } from '@/components/download-text'
import { localDay } from '@/lib/gamification'
import {
  changeNotebookCard,
  gradeNotebookCard,
  MEMO_LIMIT,
  mergeExplanationNotebook,
  notebookKinds,
  notebookSearch,
  parseExplanationNotebook,
  type ExplanationNotebook,
  type NotebookItem,
  type NotebookRecord,
} from '@/lib/explanation-notebook'
import { useExplanationNotebook } from './notebook-provider'
import { NotebookReview } from './notebook-review'

const BACKUP_MAX_BYTES = 3_000_000
const PAGE_SIZE = 12

export function ExplanationNotebookView() {
  const { state, ready, storageAvailable, update } = useExplanationNotebook()
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<NotebookItem['kind'] | ''>('')
  const [order, setOrder] = useState<'recent' | 'source' | 'due'>('recent')
  const [favorites, setFavorites] = useState(false)
  const [due, setDue] = useState(false)
  const [page, setPage] = useState(0)
  const [session, setSession] = useState<string[] | null>(null)
  const pendingRead = useRef(0)
  const [incoming, setIncoming] = useState<ExplanationNotebook | null>(null)
  const [message, setMessage] = useState('')
  const [today, setToday] = useState('')
  useEffect(() => {
    setToday(localDay())
    const refreshDay = () => setToday(localDay())
    window.addEventListener('focus', refreshDay)
    const timer = window.setInterval(refreshDay, 60_000)
    return () => {
      window.removeEventListener('focus', refreshDay)
      window.clearInterval(timer)
    }
  }, [])

  const rows = notebookSearch(state, { query, kind, favorites, due, today, order })
  const dueCount = state.cards.filter(card => card.reviewOn <= today).length
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(page, pageCount - 1)
  const incomingCount = incoming
    ? mergeExplanationNotebook(state, incoming).cards.length - state.cards.length
    : 0

  async function readBackup(file: File) {
    const request = ++pendingRead.current
    setIncoming(null)
    setMessage('')
    try {
      const data =
        file.size <= BACKUP_MAX_BYTES
          ? parseExplanationNotebook(JSON.parse(await file.text()))
          : null
      if (request !== pendingRead.current) return
      if (data) {
        setIncoming(data)
        setMessage('')
        return
      }
    } catch {
      // Keep the current notebook when the file cannot be read or parsed.
    }
    if (request === pendingRead.current)
      setMessage('Tệp sao lưu không hợp lệ. Sổ tự ôn vẫn giữ nguyên.')
  }

  return (
    <section className="explanation-stack" aria-labelledby="notebook-title">
      <h2 id="notebook-title">Sổ tự ôn</h2>
      <p>Ghi chú và lịch ôn được lưu riêng trong trình duyệt này.</p>
      {!storageAvailable && (
        <p role="status">
          Trình duyệt chưa lưu được sổ. Bạn vẫn có thể ôn và tải bản sao trong phiên này.
        </p>
      )}
      {session ? (
        <NotebookReview
          ids={session}
          grade={(id, recall) =>
            update(current =>
              changeNotebookCard(current, id, card => gradeNotebookCard(card, recall, localDay()))
            )
          }
          close={() => setSession(null)}
        />
      ) : (
        <>
          <p role="status">
            {state.cards.length} mục đã lưu · {dueCount} mục đến lịch ôn
          </p>
          {!state.cards.length && ready && (
            <p>
              Chưa lưu mục nào. <Link href="/explanations">Mở diễn nghĩa để chọn mục</Link>.
            </p>
          )}
          <div className="explanation-filters">
            <label>
              Tìm trong sổ
              <input
                type="search"
                value={query}
                onChange={event => {
                  setQuery(event.target.value)
                  setPage(0)
                }}
              />
            </label>
            <label>
              Loại mục
              <select
                value={kind}
                onChange={event => {
                  setKind(event.target.value as NotebookItem['kind'] | '')
                  setPage(0)
                }}
              >
                <option value="">Tất cả</option>
                {Object.entries(notebookKinds).map(([key, name]) => (
                  <option value={key} key={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sắp xếp sổ
              <select
                value={order}
                onChange={event => {
                  setOrder(event.target.value as typeof order)
                  setPage(0)
                }}
              >
                <option value="recent">Lưu gần đây</option>
                <option value="source">Theo dòng nguyên tác</option>
                <option value="due">Theo lịch ôn</option>
              </select>
            </label>
          </div>
          <div className="explanation-actions">
            <label>
              <input
                type="checkbox"
                checked={favorites}
                onChange={event => {
                  setFavorites(event.target.checked)
                  setPage(0)
                }}
              />{' '}
              Chỉ mục gắn sao
            </label>
            <label>
              <input
                type="checkbox"
                checked={due}
                onChange={event => {
                  setDue(event.target.checked)
                  setPage(0)
                }}
              />{' '}
              Chỉ mục đến lịch ôn
            </label>
            <button
              className="button primary"
              disabled={!ready || !rows.length}
              onClick={() => setSession(rows.map(({ card }) => card.id))}
            >
              Ôn {rows.length} mục đang lọc
            </button>
          </div>
          {state.cards.length > 0 && (
            <p className="muted small" role="status">
              {rows.length} mục phù hợp
            </p>
          )}
          {rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE).map(({ card, item }) => (
            <SavedCard key={card.id} card={card} item={item} />
          ))}
          {pageCount > 1 && (
            <nav className="explanation-actions" aria-label="Trang sổ tự ôn">
              <button
                className="button secondary"
                disabled={current === 0}
                onClick={() => setPage(current - 1)}
              >
                Trang trước
              </button>
              <span>
                Trang {current + 1} / {pageCount}
              </span>
              <button
                className="button secondary"
                disabled={current + 1 === pageCount}
                onClick={() => setPage(current + 1)}
              >
                Trang sau
              </button>
            </nav>
          )}
          <section className="explanation-card">
            <h3>Sao lưu sổ</h3>
            <div className="explanation-actions">
              <button
                className="button secondary"
                disabled={!ready}
                onClick={() =>
                  downloadText(
                    JSON.stringify(state, null, 2),
                    'so-tu-on-kieu.json',
                    'application/json'
                  )
                }
              >
                Tải bản sao sổ
              </button>
              <label className="explanation-file">
                Chọn bản sao JSON
                <input
                  type="file"
                  accept=".json,application/json"
                  disabled={!ready}
                  onChange={event => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    if (file) void readBackup(file)
                  }}
                />
              </label>
            </div>
            {incoming && (
              <div className="explanation-stack">
                <p>
                  {incomingCount} mục mới trong {incoming.cards.length} mục của bản sao. Mục đang có
                  trong sổ được giữ lại.
                </p>
                <div className="explanation-actions">
                  <button
                    className="button primary"
                    disabled={!incomingCount}
                    onClick={() => {
                      update(current => mergeExplanationNotebook(current, incoming))
                      setIncoming(null)
                      setMessage('Đã nhập các mục mới vào sổ.')
                    }}
                  >
                    Thêm mục từ bản sao
                  </button>
                  <button className="text-button" onClick={() => setIncoming(null)}>
                    Hủy nhập
                  </button>
                </div>
              </div>
            )}
            {message && <p role="status">{message}</p>}
          </section>
        </>
      )}
    </section>
  )
}

function SavedCard({ card, item }: { card: NotebookRecord; item: NotebookItem }) {
  const { update } = useExplanationNotebook()
  const [removing, setRemoving] = useState(false)
  return (
    <article className="explanation-card">
      <h3>{item.title}</h3>
      <p className="muted small">
        {notebookKinds[item.kind]} · Lịch ôn <time dateTime={card.reviewOn}>{card.reviewOn}</time>
      </p>
      {item.kind === 'historical' && <p className="explanation-prompt">{item.prompt}</p>}
      <div className="explanation-actions">
        <Link href={item.href}>Mở lời giải</Link>
        <button
          className="text-button"
          aria-pressed={card.favorite}
          onClick={() =>
            update(state =>
              changeNotebookCard(state, card.id, current => ({
                ...current,
                favorite: !current.favorite,
              }))
            )
          }
        >
          {card.favorite ? 'Bỏ sao' : 'Gắn sao'}
        </button>
        <button className="text-button" onClick={() => setRemoving(true)}>
          Bỏ khỏi sổ
        </button>
      </div>
      {removing && (
        <div className="explanation-actions">
          <p>Bỏ mục này cùng ghi chú và lịch ôn?</p>
          <button
            className="button secondary"
            onClick={() =>
              update(state => ({
                ...state,
                cards: state.cards.filter(row => row.id !== card.id),
              }))
            }
          >
            Xác nhận bỏ mục
          </button>
          <button className="text-button" onClick={() => setRemoving(false)}>
            Giữ lại
          </button>
        </div>
      )}
      <form
        className="explanation-filters explanation-memo"
        key={card.memo}
        onSubmit={event => {
          event.preventDefault()
          const memo = String(new FormData(event.currentTarget).get('memo') ?? '').slice(
            0,
            MEMO_LIMIT
          )
          update(state => changeNotebookCard(state, card.id, current => ({ ...current, memo })))
        }}
      >
        <label>
          Ghi chú riêng
          <textarea name="memo" rows={2} maxLength={MEMO_LIMIT} defaultValue={card.memo} />
        </label>
        <button className="button secondary" type="submit">
          Lưu ghi chú
        </button>
      </form>
    </article>
  )
}
