'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  citationContext,
  citationSections,
  inspectCitation,
  MAX_CITATION_PARTS,
  sourceRangeHref,
  validCitationParts,
  type Citation,
} from '@/lib/citation-ledger'
import type { ReadingRange } from '@/lib/reading-room'
import { RangeFields, readRange, SourceLines } from './shared'

const verdicts = {
  exact: 'Trùng nguyên văn',
  spacing: 'Khác cách mã hóa hoặc khoảng trắng',
  different: 'Khác văn bản',
}

function QuoteCheck({ parts }: { parts: ReadingRange[] }) {
  const [input, setInput] = useState('')
  const [checked, setChecked] = useState('')
  const results = checked ? inspectCitation(parts, checked) : []
  return (
    <details className="source-details">
      <summary>So từng dòng với bản chép</summary>
      <label>
        Bản chép cần so (mỗi dòng thơ xuống hàng)
        <textarea
          value={input}
          rows={4}
          maxLength={12000}
          onChange={event => {
            setInput(event.target.value)
            setChecked('')
          }}
        />
      </label>
      <button
        className="button secondary"
        type="button"
        disabled={!input.trim() || !parts.length}
        onClick={() => setChecked(input.trim())}
      >
        So văn bản
      </button>
      {!!results.length && (
        <div aria-live="polite">
          <p>{results.filter(row => row.result === 'different').length} dòng khác văn bản.</p>
          <ol className="source-list">
            {results.map((row, index) => (
              <li key={index}>
                <strong>{verdicts[row.result]}</strong>
                {row.result !== 'exact' && (
                  <dl className="source-diff">
                    <dt>Nguyên văn</dt>
                    <dd>{row.expected ?? '—'}</dd>
                    <dt>Bản chép</dt>
                    <dd>{row.actual ?? '—'}</dd>
                  </dl>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </details>
  )
}

export function CitationEditor({
  entry,
  suggested,
  onSave,
  onCancel,
}: {
  entry: Citation | null
  suggested: ReadingRange | null
  onSave: (entry: Citation) => boolean
  onCancel: () => void
}) {
  const [title, setTitle] = useState(entry?.title ?? '')
  const [section, setSection] = useState<Citation['section']>(entry?.section ?? 'Tiểu luận')
  const [tags, setTags] = useState(entry?.tags.join(', ') ?? '')
  const [note, setNote] = useState(entry?.note ?? '')
  const [checked, setChecked] = useState(entry?.checked ?? false)
  const [parts, setParts] = useState<ReadingRange[]>(entry?.parts ?? (suggested ? [suggested] : []))
  const [start, setStart] = useState(String(suggested?.start ?? 1))
  const [end, setEnd] = useState(String(suggested?.end ?? 2))
  const [message, setMessage] = useState('')

  function changeParts(next: ReadingRange[]) {
    setParts(next)
    setChecked(false)
    setMessage('')
  }

  function addPart() {
    const candidate = readRange(start, end)
    if (!candidate) {
      setMessage('Chọn hai dòng có thật, đúng thứ tự và trong phạm vi 40 dòng.')
      return
    }
    const next = [...parts, candidate]
    if (!validCitationParts(next)) {
      setMessage('Các đoạn trong cùng một trích dẫn phải dùng những dòng riêng.')
      return
    }
    changeParts(next)
  }

  function move(index: number, direction: number) {
    const other = index + direction
    const next = [...parts]
    next[index] = parts[other]
    next[other] = parts[index]
    changeParts(next)
  }

  function submit() {
    const parsedTags = [
      ...new Set(
        tags
          .split(',')
          .map(tag => tag.trim())
          .filter(Boolean)
      ),
    ]
    if (
      !title.trim() ||
      !parts.length ||
      parsedTags.length > 8 ||
      parsedTags.some(tag => tag.length > 32)
    ) {
      setMessage('Nhập tên và ít nhất một đoạn. Dùng tối đa 8 nhãn, mỗi nhãn 32 ký tự.')
      return
    }
    if (
      !onSave({
        id: entry?.id ?? crypto.randomUUID(),
        title,
        section,
        tags: parsedTags,
        note,
        checked,
        parts,
      })
    )
      setMessage('Không thể lưu trích dẫn. Hãy kiểm tra giới hạn của sổ.')
  }

  return (
    <section className="source-panel" aria-labelledby="citation-editor">
      <h2 id="citation-editor">{entry ? 'Sửa trích dẫn' : 'Lập trích dẫn'}</h2>
      <form
        className="source-stack"
        noValidate
        onSubmit={event => {
          event.preventDefault()
          submit()
        }}
      >
        <label>
          Tên trong sổ
          <input
            value={title}
            onChange={event => setTitle(event.target.value)}
            maxLength={100}
            required
          />
        </label>
        <div className="source-grid source-grid-two">
          <label>
            Mục đích
            <select
              value={section}
              onChange={event => setSection(event.target.value as Citation['section'])}
            >
              {citationSections.map(value => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label>
            Nhãn (cách bằng dấu phẩy)
            <input value={tags} onChange={event => setTags(event.target.value)} maxLength={264} />
          </label>
        </div>
        <fieldset className="source-fieldset">
          <legend>Chọn đoạn nguyên văn</legend>
          <RangeFields
            start={start}
            end={end}
            change={(from, to) => {
              setStart(from)
              setEnd(to)
            }}
          />
          <button
            className="button secondary"
            type="button"
            onClick={addPart}
            disabled={parts.length >= MAX_CITATION_PARTS}
          >
            Thêm đoạn
          </button>
        </fieldset>
        {!!parts.length && (
          <ol className="source-list">
            {parts.map((part, index) => {
              const context = citationContext(part)
              return (
                <li key={part.start}>
                  <SourceLines range={part} />
                  <div className="source-actions">
                    <button
                      type="button"
                      className="text-button"
                      aria-label={`Đưa đoạn ${index + 1} lên`}
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      Lên
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      aria-label={`Đưa đoạn ${index + 1} xuống`}
                      disabled={index === parts.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      Xuống
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      aria-label={`Bỏ đoạn ${index + 1}`}
                      onClick={() => changeParts(parts.filter((_, position) => position !== index))}
                    >
                      Bỏ đoạn
                    </button>
                    <Link className="text-link" href={sourceRangeHref('/reading-room', part)}>
                      Phòng đọc
                    </Link>
                  </div>
                  {!!(context.before.length || context.after.length) && (
                    <details className="source-details">
                      <summary>Hai dòng trước và sau</summary>
                      {[context.before, context.after].map((lines, position) =>
                        lines.length ? (
                          <SourceLines
                            key={position}
                            range={{ start: lines[0].id, end: lines[lines.length - 1].id }}
                          />
                        ) : null
                      )}
                    </details>
                  )}
                </li>
              )
            })}
          </ol>
        )}
        <QuoteCheck parts={parts} />
        <label>
          Ghi chú riêng
          <textarea
            rows={3}
            maxLength={1500}
            value={note}
            onChange={event => setNote(event.target.value)}
          />
        </label>
        <label className="source-check">
          <input
            type="checkbox"
            checked={checked}
            disabled={!parts.length}
            onChange={event => setChecked(event.target.checked)}
          />
          Đã tự đối chiếu với nguyên văn
        </label>
        <div className="source-actions">
          <button className="button primary" type="submit">
            Lưu trích dẫn
          </button>
          {entry && (
            <button className="button secondary" type="button" onClick={onCancel}>
              Hủy sửa
            </button>
          )}
        </div>
        {message && <p role="alert">{message}</p>}
      </form>
    </section>
  )
}
