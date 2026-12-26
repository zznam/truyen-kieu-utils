import Link from 'next/link'
import { useState } from 'react'
import { ChevronDown, Download, Link2 } from 'lucide-react'
import { downloadText } from '@/components/download-text'
import { verses } from '@/lib/kieu'
import { readerRange, readerRangeText } from '@/lib/reader'
import { MAX_EXCERPT_LINES, type ReadingRange } from '@/lib/reading-room'

function RangeForm({
  initial,
  apply,
}: {
  initial: ReadingRange
  apply: (range: ReadingRange) => void
}) {
  const [from, setFrom] = useState(String(initial.start))
  const [to, setTo] = useState(String(initial.end))
  const [submitted, setSubmitted] = useState(false)
  const range = readerRange(from, to)
  const invalid = submitted && !range
  return (
    <form
      className="reader-range-form"
      noValidate
      onSubmit={event => {
        event.preventDefault()
        setSubmitted(true)
        if (range) apply(range)
      }}
    >
      <label>
        Dòng đầu
        <input
          type="text"
          inputMode="numeric"
          required
          aria-invalid={invalid}
          aria-describedby="reader-range-hint"
          value={from}
          onChange={event => setFrom(event.target.value)}
        />
      </label>
      <label>
        Dòng cuối
        <input
          type="text"
          inputMode="numeric"
          required
          aria-invalid={invalid}
          aria-describedby="reader-range-hint"
          value={to}
          onChange={event => setTo(event.target.value)}
        />
      </label>
      <button className="button primary">Áp dụng khoảng dòng</button>
      <p id="reader-range-hint" className="small" role={invalid ? 'alert' : undefined}>
        {invalid
          ? 'Nhập hai số dòng từ 1 đến ' +
            verses.at(-1)!.id +
            '. Dòng cuối phải bằng hoặc sau dòng đầu.'
          : 'Chọn hai đầu đoạn thơ để đọc hoặc tìm từ trong đoạn. Vị trí đã lưu vẫn được giữ nguyên.'}
      </p>
    </form>
  )
}

function CopyRangeLink({ href }: { href: string }) {
  const [fallback, setFallback] = useState('')
  const [copied, setCopied] = useState(false)
  async function copy() {
    const link = window.location.origin + href
    try {
      await navigator.clipboard.writeText(link)
      setFallback('')
      setCopied(true)
    } catch {
      setCopied(false)
      setFallback(link)
    }
  }
  return (
    <>
      <button className="text-button" onClick={copy}>
        <Link2 size={15} aria-hidden="true" />
        Sao chép liên kết trang này
      </button>
      {copied && <span role="status">Đã sao chép liên kết.</span>}
      {fallback && (
        <label className="reader-range-fallback">
          Sao chép liên kết thủ công
          <input value={fallback} readOnly onFocus={event => event.target.select()} />
        </label>
      )}
    </>
  )
}

export function RangeControls({
  range,
  count,
  suggested,
  href,
  changeRange,
}: {
  range: ReadingRange | null
  count: number
  suggested: ReadingRange
  href: string
  changeRange: (range: ReadingRange | null) => void
}) {
  const [editing, setEditing] = useState(false)
  function apply(value: ReadingRange | null) {
    setEditing(false)
    changeRange(value)
  }
  const params = range && '?from=' + range.start + '&to=' + range.end
  return (
    <div className="reader-range">
      <div className="reader-range-heading">
        <button
          className="text-button"
          aria-expanded={editing}
          aria-controls="reader-range-editor"
          onClick={() => setEditing(!editing)}
        >
          <ChevronDown size={16} aria-hidden="true" />
          {range ? 'Đổi khoảng dòng' : 'Chọn khoảng dòng'}
        </button>
        {range && (
          <>
            <strong role="status">
              {range.start === range.end
                ? 'Dòng ' + range.start
                : 'Dòng ' + range.start + '–' + range.end + ' · ' + count + ' dòng'}
            </strong>
            <button className="text-button" onClick={() => apply(null)}>
              Bỏ giới hạn
            </button>
          </>
        )}
      </div>
      <div id="reader-range-editor" hidden={!editing}>
        {editing && <RangeForm initial={range ?? suggested} apply={apply} />}
      </div>
      {range && (
        <div className="reader-range-actions">
          <p>
            {count <= MAX_EXCERPT_LINES
              ? 'Mở hoặc tải cả đoạn đã chọn, kể cả các dòng không khớp từ khóa.'
              : 'Có thể tải cả đoạn đã chọn. Để mở trong phòng đọc hoặc lập trích dẫn, chọn tối đa ' +
                MAX_EXCERPT_LINES +
                ' dòng.'}
          </p>
          {count <= MAX_EXCERPT_LINES && (
            <>
              <Link className="text-link" href={'/reading-room' + params}>
                Mở đoạn trong phòng đọc
              </Link>
              <Link className="text-link" href={'/citations' + params}>
                Trích dẫn đoạn đã chọn
              </Link>
            </>
          )}
          <button
            className="text-button"
            onClick={() =>
              downloadText(
                readerRangeText(range),
                'kieu-' + range.start + '-' + range.end + '.txt',
                'text/plain;charset=utf-8'
              )
            }
          >
            <Download size={15} aria-hidden="true" />
            Tải đoạn thơ có nguồn
          </button>
          <CopyRangeLink key={href} href={href} />
        </div>
      )}
    </div>
  )
}
