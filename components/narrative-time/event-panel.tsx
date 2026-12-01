import { useState } from 'react'
import Link from 'next/link'
import { excerpt, type ReadingRange } from '@/lib/reading-room'
import { anchoredText, sourceWords } from '@/lib/marginalia'
import {
  addEvent,
  devices,
  eventTitle,
  MAX_EVENTS,
  removeEvent,
  reviseEvent,
  type Edit,
  type TimeEvent,
  type Timeline,
} from '@/lib/narrative-time'

export function CaptureEvent({
  suggested,
  edit,
  full,
  open,
}: {
  suggested: ReadingRange | null
  edit: Edit
  full: boolean
  open: (id: string) => void
}) {
  const [title, setTitle] = useState('')
  const [start, setStart] = useState(String(suggested?.start ?? 1)),
    [end, setEnd] = useState(String(suggested?.end ?? 2))
  const [line, setLine] = useState(suggested?.start ?? 1),
    [begin, setBegin] = useState(0),
    [finish, setFinish] = useState(0)
  const [message, setMessage] = useState('')
  const range = { start: Number(start), end: Number(end) }
  const rows = excerpt(range)
  const v = rows.find(v => v.id === line) ?? rows[0]
  const tokens = sourceWords(v?.text ?? '')
  const first = Math.max(0, Math.min(tokens.length - 1, begin))
  const last = Math.max(first, Math.min(tokens.length - 1, finish))
  const evidence = { ...range, line: v?.id ?? 0, first, last }
  return (
    <section className="ntime-card">
      <h2>Lập thẻ sự kiện</h2>
      <form
        onSubmit={e => {
          e.preventDefault()
          const id = crypto.randomUUID()
          const card: TimeEvent = { id, title: title.trim(), ...evidence, device: 'open', note: '' }
          if (edit(w => addEvent(w, card))) {
            setTitle('')
            setMessage('Đã ghi thẻ.')
            open(id)
          } else setMessage('Kiểm tra đoạn thơ, tên sự kiện và sức chứa của trục.')
        }}
      >
        <label>
          Tên sự kiện mới
          <input required maxLength={80} value={title} onChange={e => setTitle(e.target.value)} />
        </label>
        <div className="ntime-fields">
          <label>
            Từ dòng
            <input inputMode="numeric" value={start} onChange={e => setStart(e.target.value)} />
          </label>
          <label>
            Đến dòng
            <input inputMode="numeric" value={end} onChange={e => setEnd(e.target.value)} />
          </label>
        </div>
        {v ? (
          <>
            <label>
              Dòng chứa tín hiệu
              <select
                value={v.id}
                onChange={e => {
                  setLine(Number(e.target.value))
                  setBegin(0)
                  setFinish(0)
                }}
              >
                {rows.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.id} · {r.text}
                  </option>
                ))}
              </select>
            </label>
            <div className="ntime-fields">
              <label>
                Tiếng đầu
                <select value={first} onChange={e => setBegin(Number(e.target.value))}>
                  {tokens.map((t, i) => (
                    <option key={i} value={i}>
                      {i + 1}. {t.text}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Tiếng cuối
                <select value={last} onChange={e => setFinish(Number(e.target.value))}>
                  {tokens.map((t, i) =>
                    i >= first ? (
                      <option key={i} value={i}>
                        {i + 1}. {t.text}
                      </option>
                    ) : null
                  )}
                </select>
              </label>
            </div>
            <blockquote>«{anchoredText(evidence)}»</blockquote>
          </>
        ) : (
          <p>Chọn một đoạn liền nhau từ 1 đến 40 dòng trong bản văn.</p>
        )}
        <button className="button primary" disabled={full || !v || !title.trim()}>
          Ghi sự kiện vào trục
        </button>
      </form>
      <small>Tối đa {MAX_EVENTS} sự kiện</small>
      <p role="status">{message}</p>
    </section>
  )
}
export function EventDetail({ w, e, edit }: { w: Timeline; e: TimeEvent; edit: Edit }) {
  const [notice, setNotice] = useState('')
  return (
    <section className="ntime-card" aria-label="Thẻ sự kiện đang đọc">
      <h2>{eventTitle(e)}</h2>
      <Link className="text-button" href={'/full?line=' + e.line}>
        Nguồn · dòng {e.line}, tiếng {e.first + 1}–{e.last + 1}
      </Link>
      <blockquote>«{anchoredText(e)}»</blockquote>
      <details>
        <summary>
          Văn cảnh · dòng {e.start}–{e.end}
        </summary>
        {excerpt(e).map(v => (
          <p key={v.id}>
            {v.id} · {v.text}
          </p>
        ))}
      </details>
      <label>
        Tên trên thẻ
        <input
          value={e.title}
          maxLength={80}
          onChange={event => edit(w => reviseEvent(w, e.id, { title: event.target.value }))}
        />
      </label>
      <label>
        Thủ pháp thời gian
        <select
          value={e.device}
          onChange={event =>
            edit(w => reviseEvent(w, e.id, { device: event.target.value as TimeEvent['device'] }))
          }
        >
          {Object.entries(devices).map(([k, n]) => (
            <option key={k} value={k}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label>
        Lý giải riêng về tín hiệu
        <textarea
          rows={2}
          maxLength={600}
          value={e.note}
          onChange={event => edit(w => reviseEvent(w, e.id, { note: event.target.value }))}
        />
      </label>
      <button
        className="text-button"
        onClick={() => {
          if (
            window.confirm('Gỡ thẻ và các nhận định có liên quan?') &&
            !edit(latest => removeEvent(latest, w, e.id))
          )
            setNotice('Thẻ hoặc nhận định đã thay đổi ở thẻ trình duyệt khác. Hãy đọc lại.')
        }}
      >
        Gỡ sự kiện cùng nhận định
      </button>
      <p role="status">{notice}</p>
    </section>
  )
}
