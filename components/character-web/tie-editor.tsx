import { useState } from 'react'
import Link from 'next/link'
import { excerpt, type ReadingRange } from '@/lib/reading-room'
import {
  putTie,
  readings,
  sourceQuote,
  tieTypes,
  MAX_CITATIONS,
  type CharacterWeb,
  type EditWeb,
  type Tie,
  type Citation,
} from '@/lib/character-web'

export function Source({ c }: { c: Citation }) {
  return (
    <div className="cw-quote">
      <blockquote>{sourceQuote(c.line)}</blockquote>
      <Link href={'/full?line=' + c.line} target="_blank" rel="noopener noreferrer">
        Dòng {c.line} · Nguyễn Du, Truyện Kiều (thẻ mới)
      </Link>
      <details>
        <summary>
          Văn cảnh · dòng {c.start}–{c.end}
        </summary>
        {excerpt(c).map(v => (
          <p key={v.id}>
            {v.id} · {v.text}
          </p>
        ))}
      </details>
    </div>
  )
}
export function TieEditor({
  w,
  edit,
  base,
  suggested,
  focus,
  done,
  cancel,
}: {
  w: CharacterWeb
  edit: EditWeb
  base: Tie | null
  suggested: ReadingRange | null
  focus: string
  done: (id: string) => void
  cancel: () => void
}) {
  const [from, setFrom] = useState(base?.from ?? focus),
    [to, setTo] = useState(base?.to ?? '')
  const [kind, setKind] = useState<Tie['kind']>(base?.kind ?? 'help'),
    [reading, setReading] = useState<Tie['reading']>(base?.reading ?? 'proposed'),
    [note, setNote] = useState(base?.note ?? '')
  const [citations, setCitations] = useState<Citation[]>(base?.citations ?? [])
  const range = base?.citations[0] ?? suggested
  const [start, setStart] = useState(String(range?.start ?? 1)),
    [end, setEnd] = useState(String(range?.end ?? 2)),
    [line, setLine] = useState(range?.start ?? 1)
  const [notice, setNotice] = useState('')
  const selected = { start: Number(start), end: Number(end) },
    rows = excerpt(selected)
  const c = { ...selected, line: rows.find(v => v.id === line)?.id ?? rows[0]?.id ?? 0 }
  const source = from ? w.figures.find(f => f.id === from) : w.figures[0],
    others = w.figures.filter(f => f.id !== source?.id),
    target = to ? others.find(f => f.id === to) : others[0]
  return (
    <section className="cw-card" id="cw-editor" tabIndex={-1}>
      <h2>{base ? 'Sửa quan hệ và dẫn chứng' : 'Lập quan hệ có dẫn chứng'}</h2>
      {w.figures.length < 2 && (
        <p>Cần hai hồ sơ nhân vật để lưu quan hệ. Bạn có thể chọn dẫn chứng trước.</p>
      )}
      <div className="cw-fields">
        <label>
          Người tác động
          <select
            value={source?.id ?? ''}
            onChange={e => {
              setFrom(e.target.value)
              if (e.target.value === to) setTo('')
            }}
          >
            {!source && <option value="">Chọn người tác động</option>}
            {w.figures.map(f => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Quan hệ
          <select value={kind} onChange={e => setKind(e.target.value as Tie['kind'])}>
            {Object.entries(tieTypes).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Người tiếp nhận
          <select value={target?.id ?? ''} onChange={e => setTo(e.target.value)}>
            {!target && <option value="">Chọn người tiếp nhận</option>}
            {others.map(f => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Mức đối chiếu
        <select value={reading} onChange={e => setReading(e.target.value as Tie['reading'])}>
          {Object.entries(readings).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <h3>
        Hồ sơ dẫn chứng · {citations.length}/{MAX_CITATIONS}
      </h3>
      <div className="cw-fields">
        <label>
          Từ dòng
          <input inputMode="numeric" value={start} onChange={e => setStart(e.target.value)} />
        </label>
        <label>
          Đến dòng
          <input inputMode="numeric" value={end} onChange={e => setEnd(e.target.value)} />
        </label>
      </div>
      {rows.length ? (
        <label>
          Dòng thơ làm chứng
          <select value={c.line} onChange={e => setLine(Number(e.target.value))}>
            {rows.map(v => (
              <option key={v.id} value={v.id}>
                {v.id} · {v.text}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p>Chọn một đoạn hợp lệ gồm tối đa 40 dòng.</p>
      )}
      <button
        className="button secondary"
        disabled={
          !rows.length ||
          citations.length >= MAX_CITATIONS ||
          citations.some(v => v.line === c.line)
        }
        onClick={() => setCitations([...citations, c])}
      >
        Đính dòng vào hồ sơ
      </button>
      <ol className="cw-list">
        {citations.map(item => (
          <li key={item.line}>
            <Source c={item} />
            <button
              className="text-button"
              onClick={() => setCitations(citations.filter(x => x.line !== item.line))}
            >
              Bỏ dẫn chứng dòng {item.line}
            </button>
          </li>
        ))}
      </ol>
      <label>
        Diễn giải riêng về quan hệ
        <textarea maxLength={800} rows={2} value={note} onChange={e => setNote(e.target.value)} />
      </label>
      <div className="cw-actions">
        <button
          className="button primary"
          disabled={!source || !target || !citations.length}
          onClick={() => {
            if (!source || !target) return
            const id = base?.id ?? crypto.randomUUID()
            if (
              edit(latest =>
                putTie(latest, base, {
                  id,
                  from: source.id,
                  to: target.id,
                  kind,
                  reading,
                  citations,
                  note,
                })
              )
            )
              done(id)
            else
              setNotice(
                'Chưa lưu được. Mỗi chiều và loại quan hệ chỉ có một hồ sơ. Kiểm tra giới hạn hoặc thay đổi từ thẻ khác.'
              )
          }}
        >
          {base ? 'Lưu thay đổi quan hệ' : 'Ghi quan hệ'}
        </button>
        {base && (
          <button className="text-button" onClick={cancel}>
            Hủy sửa quan hệ
          </button>
        )}
      </div>
      <p role="status">{notice}</p>
    </section>
  )
}
