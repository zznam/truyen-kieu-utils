'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { addAnchor, alignLines, GAP, type Witness } from '@/lib/collation-align'
import { excerpt } from '@/lib/reading-room'
import { TRANSCRIPT_LIMIT, FILE_LIMIT, transcript, type Dossier } from '@/lib/collation'

type Props = {
  d: Dossier
  original?: Witness
  save: (w: Witness, expected?: Witness) => boolean
  remove: (w: Witness) => void
}
export function WitnessEditor({ d, original, save, remove }: Props) {
  const base = useMemo(() => excerpt({ start: d.start, end: d.end }), [d.start, d.end])
  const [initial, setInitial] = useState(original)
  const [siglum, setSiglum] = useState(original?.siglum ?? '')
  const [citation, setCitation] = useState(original?.citation ?? '')
  const [raw, setRaw] = useState(original?.lines.join('\n') ?? '')
  const [show, setShow] = useState(false)
  const [message, setMessage] = useState('')
  const [pinSource, setPinSource] = useState(base[0].id)
  const [pinRow, setPinRow] = useState(1)
  const lines = useMemo(() => transcript(raw), [raw])
  const revised = !!initial && JSON.stringify(initial.lines) !== JSON.stringify(lines)
  const anchors = initial && !revised ? initial.anchors : []
  const candidate: Witness = {
    id: initial?.id ?? '0',
    siglum: siglum.trim(),
    citation: citation.trim(),
    lines: lines ?? [],
    anchors,
  }
  const preview = show && lines ? alignLines(base, candidate) : null
  function submit() {
    if (!lines) {
      setMessage('Nhập 1–60 dòng chép, tối đa 240 ký tự mỗi dòng.')
      return
    }
    if (!candidate.siglum) {
      setMessage('Ghi ký hiệu riêng cho bản chép.')
      return
    }
    const next = { ...candidate, id: initial?.id ?? crypto.randomUUID() }
    if (save(next, initial)) {
      setInitial(next)
      setMessage('Đã lưu bản chép.')
    } else
      setMessage(
        'Chưa lưu được. Kiểm tra ký hiệu (tối đa 12 ký tự, không trùng), giới hạn bản chép hoặc mở lại bản mới nhất.'
      )
  }
  function pin() {
    if (!initial) return
    const pins = addAnchor(base, initial, { line: pinSource, row: pinRow })
    if (!pins) {
      setMessage('Mốc phải theo thứ tự cả hai bản, mỗi dòng chỉ xuất hiện ở một mốc.')
      return
    }
    const next = { ...initial, anchors: pins }
    if (save(next, initial)) {
      setInitial(next)
      setMessage('Đã căn lại theo mốc.')
    } else setMessage('Bản chép đã đổi. Mở lại trước khi đặt mốc.')
  }
  return (
    <section className="col-card col-stack">
      <h2>{initial ? 'Sửa bản chép' : 'Thêm bản chép'}</h2>
      <div className="col-grid">
        <label>
          Ký hiệu bản chép
          <input
            maxLength={12}
            value={siglum}
            placeholder="A"
            onChange={e => setSiglum(e.target.value)}
          />
        </label>
        <label>
          Nguồn bản chép
          <input
            maxLength={200}
            value={citation}
            placeholder="Tên bản, nơi lưu, trang…"
            onChange={e => setCitation(e.target.value)}
          />
        </label>
      </div>
      <label>
        Lời chép, mỗi dòng thơ một hàng
        <textarea
          maxLength={TRANSCRIPT_LIMIT}
          rows={7}
          value={raw}
          onChange={e => setRaw(e.target.value)}
        />
      </label>
      <div className="col-tools">
        <Button
          variant="outline"
          disabled={!!raw}
          onClick={() => setRaw(base.map(v => v.text).join('\n'))}
        >
          Lấy bản nền để hiệu đính
        </Button>
        <label>
          Nạp bản chép TXT
          <input
            type="file"
            accept=".txt,text/plain"
            onChange={async e => {
              const file = e.currentTarget.files?.[0]
              e.currentTarget.value = ''
              if (!file) return
              if (file.size > FILE_LIMIT) {
                setMessage('Tệp TXT vượt 64 KB.')
                return
              }
              try {
                const text = await file.text()
                if (!transcript(text)) {
                  setMessage('Tệp cần 1–60 dòng, mỗi dòng tối đa 240 ký tự.')
                  return
                }
                setRaw(text)
                setMessage('Đã nạp bản nháp từ tệp.')
              } catch {
                setMessage('Không đọc được tệp TXT.')
              }
            }}
          />
        </label>
      </div>
      {revised && !!initial?.anchors.length && (
        <p>Lưu lời chép mới sẽ bỏ các mốc căn dòng cũ của bản này.</p>
      )}
      <div className="col-tools">
        <Button
          variant="outline"
          disabled={!lines}
          aria-pressed={show}
          onClick={() => setShow(v => !v)}
        >
          {show ? 'Ẩn căn thử' : 'Xem căn thử'}
        </Button>
        <Button onClick={submit}>Lưu bản chép</Button>
        {initial && (
          <Button variant="ghost" onClick={() => remove(initial)}>
            Xóa bản chép
          </Button>
        )}
      </div>
      <p role="status">{message}</p>
      {preview && (
        <ol className="col-preview" aria-label="Căn thử">
          <li>
            <strong>Bản nền</strong>
            <strong>{siglum || 'Bản chép'}</strong>
          </li>
          {preview.map((p, i) => (
            <li key={i}>
              <span>{p.base === null ? GAP : base[p.base].text}</span>
              <span>{p.row === null ? GAP : lines![p.row]}</span>
            </li>
          ))}
        </ol>
      )}
      {initial && !revised && (
        <section className="col-stack">
          <h3>Mốc căn dòng</h3>
          <div className="col-tools">
            <label>
              Dòng nền làm mốc
              <select value={pinSource} onChange={e => setPinSource(Number(e.target.value))}>
                {base.map(v => (
                  <option key={v.id} value={v.id}>
                    Dòng {v.id} · {v.text}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Hàng bản chép làm mốc
              <select value={pinRow} onChange={e => setPinRow(Number(e.target.value))}>
                {initial.lines.map((line, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1} · {line}
                  </option>
                ))}
              </select>
            </label>
            <Button variant="outline" onClick={pin}>
              Ghim mốc
            </Button>
          </div>
          {initial.anchors.map(a => (
            <div className="col-tools" key={a.line}>
              <span>
                Dòng {a.line} ↔ hàng {a.row}
              </span>
              <Button
                variant="ghost"
                onClick={() => {
                  const next = {
                    ...initial,
                    anchors: initial.anchors.filter(x => x.line !== a.line),
                  }
                  if (save(next, initial)) {
                    setInitial(next)
                    setMessage('Đã gỡ mốc căn dòng.')
                  } else setMessage('Mở lại bản chép mới nhất trước khi gỡ mốc.')
                }}
              >
                Gỡ mốc dòng {a.line}
              </Button>
            </div>
          ))}
        </section>
      )}
    </section>
  )
}
