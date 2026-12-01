'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { Verse } from '@/lib/kieu'
import {
  anchoredText,
  categories,
  markKey,
  parallelOccurrences,
  sourceWords,
  type Anchor,
  type Category,
  type Layer,
  type Mark,
} from '@/lib/marginalia'

type Draft = Pick<Mark, 'first' | 'last' | 'category' | 'note'>

export function AnnotationEditor({
  line,
  marks,
  layer,
  initial,
  onSave,
  onDirty,
  onCancel,
  onJump,
}: {
  line: Verse
  marks: Mark[]
  layer: Layer
  initial: Mark | Anchor | null
  onDirty: (dirty: boolean) => void
  onSave: (mark: Mark, original: Mark | null) => boolean
  onCancel: () => void
  onJump: (anchor: Anchor) => void
}) {
  const original = initial && 'layer' in initial ? initial : null
  const [draft, setDraft] = useState<Draft>({
    first: initial?.first ?? 0,
    last: initial?.last ?? 0,
    category: original?.category ?? 'image',
    note: original?.note ?? '',
  })
  const { first, last, category, note } = draft
  const [occurrences, setOccurrences] = useState<Anchor[] | null>(null)
  const [occurrencePage, setOccurrencePage] = useState(0)
  const [message, setMessage] = useState('')
  const tokens = sourceWords(line.text)
  const anchor = { line: line.id, first, last }
  const quote = anchoredText(anchor)
  const activeMark: Mark = {
    ...anchor,
    category,
    note,
    layer,
    reviewed: original?.reviewed ?? false,
  }
  const duplicate = marks.some(
    m => markKey(m) === markKey(activeMark) && (!original || markKey(m) !== markKey(original))
  )
  function changeDraft(patch: Partial<Draft>) {
    const next = { ...draft, ...patch }
    setDraft(next)
    onDirty(
      original
        ? next.first !== original.first ||
            next.last !== original.last ||
            next.category !== original.category ||
            next.note !== original.note
        : !!next.note
    )
  }
  function chooseSpan(start: number, end: number) {
    changeDraft({ first: start, last: end })
    setOccurrences(null)
    setMessage('')
  }
  function submit() {
    if (!onSave(activeMark, original)) {
      setMessage('Chưa thể lưu. Hãy kiểm tra giới hạn sổ và phiên bản của ghi chú.')
      return
    }
    if (original) onCancel()
    else {
      changeDraft({ note: '' })
      setMessage('Đã lưu chú giải vào lớp ' + layer + '.')
    }
  }
  return (
    <section className="margin-panel">
      <div className="margin-row">
        <h2>{original ? 'Sửa chú giải' : 'Ghi bên dòng thơ'}</h2>
        <Link
          className="text-link"
          href={'/full?line=' + line.id}
          target="_blank"
          rel="noopener noreferrer"
        >
          Nguyên tác · dòng {line.id}
        </Link>
      </div>
      <blockquote>
        {line.text.slice(0, tokens[first].offset)}
        <mark>{quote}</mark>
        {line.text.slice(tokens[last].end)}
      </blockquote>
      <div className="margin-fields">
        <label>
          Tiếng đầu
          <select
            value={first}
            onChange={e => {
              const n = Number(e.target.value)
              chooseSpan(n, Math.max(n, last))
            }}
          >
            {tokens.map((t, i) => (
              <option key={i} value={i}>
                {i + 1}. {t.text}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tiếng cuối
          <select value={last} onChange={e => chooseSpan(first, Number(e.target.value))}>
            {tokens.map(
              (t, i) =>
                i >= first && (
                  <option key={i} value={i}>
                    {i + 1}. {t.text}
                  </option>
                )
            )}
          </select>
        </label>
        <button className="text-button" onClick={() => chooseSpan(0, tokens.length - 1)}>
          Chọn cả dòng
        </button>
      </div>
      <label>
        Nhãn chú giải
        <select
          value={category}
          onChange={e => changeDraft({ category: e.target.value as Category })}
        >
          {Object.entries(categories).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        Lời chú giải
        <textarea
          rows={3}
          value={note}
          maxLength={1200}
          onChange={e => changeDraft({ note: e.target.value })}
        />
      </label>
      <div className="margin-row">
        <button className="button primary" onClick={submit} disabled={duplicate}>
          {original ? 'Lưu chỉnh sửa' : 'Ghi vào lớp ' + layer}
        </button>
        {original && (
          <button className="text-button" onClick={onCancel}>
            Hủy chỉnh sửa
          </button>
        )}
      </div>
      {duplicate && <p>Cụm này đã có cùng nhãn ở lớp {layer}. Mở ghi chú trong sổ để sửa.</p>}
      <p role="status">{message}</p>
      <details>
        <summary>Tìm lại cụm này trong truyện</summary>
        <button
          className="text-button"
          onClick={() => {
            setOccurrences(parallelOccurrences(anchor))
            setOccurrencePage(0)
          }}
        >
          Tìm những chỗ cùng dùng “{quote}”
        </button>
        {occurrences && (
          <div>
            <p>{occurrences.length} vị trí trùng cụm từ và thanh điệu.</p>
            <ul>
              {occurrences.slice(occurrencePage * 8, occurrencePage * 8 + 8).map(a => (
                <li key={a.line + '-' + a.first}>
                  <button className="text-button" onClick={() => onJump(a)}>
                    Dòng {a.line} · tiếng {a.first + 1}–{a.last + 1}
                  </button>
                </li>
              ))}
            </ul>
            <div className="margin-row">
              <button
                className="text-button"
                disabled={!occurrencePage}
                onClick={() => setOccurrencePage(occurrencePage - 1)}
              >
                Trang trước
              </button>
              <button
                className="text-button"
                disabled={(occurrencePage + 1) * 8 >= occurrences.length}
                onClick={() => setOccurrencePage(occurrencePage + 1)}
              >
                Trang sau
              </button>
            </div>
          </div>
        )}
      </details>
    </section>
  )
}
