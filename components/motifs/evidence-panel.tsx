import { useState } from 'react'
import Link from 'next/link'
import { anchoredText, sourceWords } from '@/lib/marginalia'
import { excerpt, type ReadingRange } from '@/lib/reading-room'
import {
  addSighting,
  functions,
  LIMITS,
  removeSighting,
  sourceKey,
  updateSighting,
  type EditMotif,
  type Motif,
  type Sighting,
} from '@/lib/motifs'

export function Capture({
  suggested,
  m,
  edit,
  open,
}: {
  suggested: ReadingRange | null
  m: Motif
  edit: EditMotif
  open: (key: string) => void
}) {
  const [from, setFrom] = useState(String(suggested?.start ?? 1)),
    [to, setTo] = useState(String(suggested?.end ?? 2))
  const [line, setLine] = useState(suggested?.start ?? 1),
    [begin, setBegin] = useState(0),
    [finish, setFinish] = useState(0)
  const [notice, setNotice] = useState('')
  const range = { start: Number(from), end: Number(to) }
  const lines = excerpt(range)
  const v = lines.find(v => v.id === line) ?? lines[0]
  const words = sourceWords(v?.text ?? '')
  const first = Math.max(0, Math.min(begin, words.length - 1))
  const last = Math.max(first, Math.min(finish, words.length - 1))
  const evidence = { ...range, line: v?.id ?? 0, first, last }
  const already = m.sightings.some(s => sourceKey(s) === sourceKey(evidence))
  return (
    <section className="mot-panel">
      <h2>Ghi dấu từ nguyên tác</h2>
      <div className="mot-fields">
        <label>
          Đầu đoạn
          <input inputMode="numeric" value={from} onChange={e => setFrom(e.target.value)} />
        </label>
        <label>
          Cuối đoạn
          <input inputMode="numeric" value={to} onChange={e => setTo(e.target.value)} />
        </label>
      </div>
      {v ? (
        <>
          <label>
            Dòng có dấu
            <select
              value={v.id}
              onChange={e => {
                setLine(Number(e.target.value))
                setBegin(0)
                setFinish(0)
              }}
            >
              {lines.map(row => (
                <option key={row.id} value={row.id}>
                  {row.id} · {row.text}
                </option>
              ))}
            </select>
          </label>
          <div className="mot-fields">
            <label>
              Từ tiếng
              <select value={first} onChange={e => setBegin(Number(e.target.value))}>
                {words.map((w, i) => (
                  <option key={i} value={i}>
                    {i + 1}. {w.text}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Đến tiếng
              <select value={last} onChange={e => setFinish(Number(e.target.value))}>
                {words.map((w, i) =>
                  i >= first ? (
                    <option key={i} value={i}>
                      {i + 1}. {w.text}
                    </option>
                  ) : null
                )}
              </select>
            </label>
          </div>
          <blockquote>«{anchoredText(evidence)}»</blockquote>
          {already ? (
            <button className="text-button" onClick={() => open(sourceKey(evidence))}>
              Mở dấu đã ghi
            </button>
          ) : (
            <button
              className="button primary"
              disabled={m.sightings.length >= LIMITS.sightings}
              onClick={() => {
                if (edit(current => addSighting(current, evidence))) {
                  open(sourceKey(evidence))
                  setNotice('Đã giữ dẫn chứng.')
                } else setNotice('Chưa giữ được. Kiểm tra đoạn và số dấu hiện có.')
              }}
            >
              Giữ dấu vào hồ sơ
            </button>
          )}
        </>
      ) : (
        <small>Chọn hai số dòng tạo thành đoạn từ 1 đến 40 dòng trong bản văn.</small>
      )}
      <p role="status">{notice}</p>
    </section>
  )
}
export function SightingEditor({ m, s, edit }: { m: Motif; s: Sighting; edit: EditMotif }) {
  const [message, setMessage] = useState('')
  const key = sourceKey(s)
  return (
    <section className="mot-panel" aria-label="Dấu đang đọc">
      <h2>«{anchoredText(s)}»</h2>
      <Link prefetch={false} className="text-button" href={'/full?line=' + s.line}>
        Nguyên tác · dòng {s.line}, tiếng {s.first + 1}–{s.last + 1}
      </Link>
      <details>
        <summary>
          Văn cảnh · dòng {s.start}–{s.end}
        </summary>
        <ol className="mot-lines">
          {excerpt(s).map(v => (
            <li key={v.id}>
              <small>{v.id}</small> {v.text}
            </li>
          ))}
        </ol>
      </details>
      <label>
        Dạng xuất hiện
        <input
          maxLength={80}
          value={s.form}
          placeholder="Ví dụ: vầng trăng khuyết"
          onChange={e => edit(m => updateSighting(m, key, { form: e.target.value }))}
        />
      </label>
      <label>
        Chức năng tự sự
        <select
          value={s.function}
          onChange={e =>
            edit(m => updateSighting(m, key, { function: e.target.value as Sighting['function'] }))
          }
        >
          {Object.entries(functions).map(([k, n]) => (
            <option key={k} value={k}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label>
        Cách hiểu riêng
        <textarea
          maxLength={600}
          rows={3}
          value={s.note}
          onChange={e => edit(m => updateSighting(m, key, { note: e.target.value }))}
        />
      </label>
      <button
        className="text-button"
        onClick={() => {
          if (
            window.confirm('Gỡ dấu này cùng những liên hệ nối với nó?') &&
            !edit(latest => removeSighting(latest, m, key))
          )
            setMessage('Dấu hoặc liên hệ đã thay đổi ở thẻ khác. Hãy đọc lại trước khi gỡ.')
        }}
      >
        Gỡ dấu và liên hệ đi kèm
      </button>
      <p role="status">{message}</p>
    </section>
  )
}
