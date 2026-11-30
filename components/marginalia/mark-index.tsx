'use client'

import { useState } from 'react'
import { downloadText } from '@/components/download-text'
import {
  agreements,
  anchoredText,
  categories,
  compareMark,
  marginHandout,
  markKey,
  matchingMarks,
  recurringPhrases,
  type Agreement,
  type Category,
  type Layer,
  type Mark,
} from '@/lib/marginalia'

export function MarkIndex({
  marks,
  lineIds,
  layer,
  onOpen,
  onReview,
  onRemove,
}: {
  marks: Mark[]
  lineIds: number[]
  layer: Layer
  onOpen: (m: Mark) => void
  onReview: (m: Mark) => void
  onRemove: (m: Mark) => void
}) {
  const [all, setAll] = useState(false)
  const [compare, setCompare] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category | ''>('')
  const [review, setReview] = useState<'all' | 'open' | 'reviewed'>('all')
  const [agreement, setAgreement] = useState<Agreement | ''>('')
  const [withNotes, setWithNotes] = useState(false)
  const [page, setPage] = useState(0)
  const scoped = marks.filter(
    m => (all || lineIds.includes(m.line)) && (compare || m.layer === layer)
  )
  const visible = matchingMarks(scoped, query, category, review).filter(
    m => !compare || !agreement || compareMark(m, marks) === agreement
  )
  const recurrent = recurringPhrases(visible)
  const currentPage = Math.min(page, Math.max(0, Math.ceil(visible.length / 12) - 1))
  return (
    <section className="margin-panel">
      <h2>Sổ chú giải</h2>
      <div className="margin-fields">
        <label className="margin-check">
          <input
            type="checkbox"
            checked={all}
            onChange={e => {
              setAll(e.target.checked)
              setPage(0)
            }}
          />
          Tìm trên toàn bộ sổ
        </label>
        <label className="margin-check">
          <input
            type="checkbox"
            checked={compare}
            onChange={e => {
              setCompare(e.target.checked)
              setPage(0)
            }}
          />
          So sánh hai lớp
        </label>
      </div>
      <label>
        Tìm theo cụm thơ, lời ghi hoặc số dòng
        <input
          type="search"
          value={query}
          onChange={e => {
            setQuery(e.target.value)
            setPage(0)
          }}
        />
      </label>
      <div className="margin-fields">
        <label>
          Lọc theo nhãn
          <select
            value={category}
            onChange={e => {
              setCategory(e.target.value as Category | '')
              setPage(0)
            }}
          >
            <option value="">Mọi nhãn</option>
            {Object.entries(categories).map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tình trạng đọc lại
          <select
            value={review}
            onChange={e => {
              setReview(e.target.value as typeof review)
              setPage(0)
            }}
          >
            <option value="all">Tất cả</option>
            <option value="open">Còn mở</option>
            <option value="reviewed">Đã đọc lại</option>
          </select>
        </label>
        {compare && (
          <label>
            Quan hệ giữa hai lớp
            <select
              value={agreement}
              onChange={e => {
                setAgreement(e.target.value as Agreement | '')
                setPage(0)
              }}
            >
              <option value="">Mọi quan hệ</option>
              {Object.entries(agreements).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <p>
        {visible.length} chú giải {compare ? 'trong hai lớp' : 'ở lớp ' + layer}.
      </p>
      {visible.slice(currentPage * 12, currentPage * 12 + 12).map(m => (
        <article
          className="margin-entry"
          key={markKey(m)}
          aria-label={'Chú giải dòng ' + m.line + ' lớp ' + m.layer}
        >
          <h3>“{anchoredText(m)}”</h3>
          <small>
            Dòng {m.line} · tiếng {m.first + 1}–{m.last + 1} · lớp {m.layer} ·{' '}
            {categories[m.category]} · {m.reviewed ? 'Đã đọc lại' : 'Còn mở'}
          </small>
          {compare && <p>{agreements[compareMark(m, marks)]}</p>}
          {m.note && <p className="margin-comment">{m.note}</p>}
          <div className="margin-row">
            <button className="text-button" onClick={() => onOpen(m)}>
              Mở tại cụm thơ
            </button>
            <button className="text-button" onClick={() => onReview(m)}>
              {m.reviewed ? 'Mở lại chú giải' : 'Đánh dấu đã đọc lại'}
            </button>
            <button
              className="text-button"
              onClick={() => {
                if (window.confirm('Xóa chú giải này khỏi sổ?')) onRemove(m)
              }}
            >
              Xóa chú giải
            </button>
          </div>
        </article>
      ))}
      {visible.length > 12 && (
        <div className="margin-row">
          <button
            className="text-button"
            disabled={!currentPage}
            onClick={() => setPage(currentPage - 1)}
          >
            Lùi 12 ghi chú
          </button>
          <span>
            Trang {currentPage + 1}/{Math.ceil(visible.length / 12)}
          </span>
          <button
            className="text-button"
            disabled={(currentPage + 1) * 12 >= visible.length}
            onClick={() => setPage(currentPage + 1)}
          >
            Xem 12 ghi chú sau
          </button>
        </div>
      )}
      <details>
        <summary>Mục lục cụm lặp</summary>
        {!recurrent.length && <p>Chưa có cụm được chú giải ở nhiều dòng trong lựa chọn này.</p>}
        {recurrent.map(([phrase, items]) => (
          <div key={phrase}>
            <strong>{phrase}</strong>
            <span> · {items.length} dòng</span>
            <div className="margin-row">
              {items.map(m => (
                <button key={m.line} className="text-button" onClick={() => onOpen(m)}>
                  Dòng {m.line}
                </button>
              ))}
            </div>
          </div>
        ))}
      </details>
      <details>
        <summary>Phiếu dẫn chứng theo bộ lọc</summary>
        <label className="margin-check">
          <input
            type="checkbox"
            checked={withNotes}
            onChange={e => setWithNotes(e.target.checked)}
          />
          Kèm lời chú giải riêng
        </label>
        <button
          className="button secondary"
          disabled={!visible.length}
          onClick={() =>
            downloadText(
              marginHandout(visible, withNotes),
              'phieu-chu-giai.txt',
              'text/plain;charset=utf-8'
            )
          }
        >
          Tải phiếu dẫn chứng
        </button>
      </details>
    </section>
  )
}
