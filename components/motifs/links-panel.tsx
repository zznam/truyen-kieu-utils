import { useState } from 'react'
import { anchoredText } from '@/lib/marginalia'
import { excerpt } from '@/lib/reading-room'
import {
  attach,
  changeConnection,
  functions,
  LIMITS,
  lineGap,
  pairKey,
  relations,
  sourceKey,
  sourceOrder,
  type Connection,
  type EditMotif,
  type Motif,
  type Sighting,
} from '@/lib/motifs'

export const sightLabel = (s: Sighting) =>
  'Dòng ' + s.line + ', tiếng ' + (s.first + 1) + '–' + (s.last + 1) + ' · ' + anchoredText(s)

export function LinksPanel({
  m,
  edit,
  open,
}: {
  m: Motif
  edit: EditMotif
  open: (key: string) => void
}) {
  const sorted = [...m.sightings].sort(sourceOrder)
  const [left, setLeft] = useState(''),
    [right, setRight] = useState('')
  const [type, setType] = useState<Connection['type']>('repeat')
  const [message, setMessage] = useState('')
  const a = sorted.find(s => sourceKey(s) === left) ?? sorted[0]
  const b = sorted.find(s => sourceKey(s) === right && s !== a) ?? sorted.find(s => s !== a)
  const lineNames = new Map(sorted.map(s => [sourceKey(s), sightLabel(s)]))
  if (!a || !b)
    return (
      <section className="mot-panel">
        <h2>Đối chiếu và nối dấu</h2>
        <p>Giữ hai dấu trong cùng hồ sơ để đối chiếu cách dùng.</p>
      </section>
    )
  const aKey = sourceKey(a),
    bKey = sourceKey(b)
  const paired = m.links.find(
    l => (l.from === aKey && l.to === bKey) || (l.from === bKey && l.to === aKey)
  )
  const contexts = new Set(excerpt(a).map(v => v.id))
  const shared = excerpt(b).filter(v => contexts.has(v.id)).length
  return (
    <section className="mot-panel">
      <h2>Đối chiếu và nối dấu</h2>
      <div className="mot-compare">
        {[a, b].map((s, i) => (
          <div key={i}>
            <label>
              {i === 0 ? 'Dấu thứ nhất' : 'Dấu thứ hai'}
              <select
                value={sourceKey(s)}
                onChange={e => (i === 0 ? setLeft(e.target.value) : setRight(e.target.value))}
              >
                {sorted
                  .filter(x => i === 0 || x !== a)
                  .map(x => (
                    <option key={sourceKey(x)} value={sourceKey(x)}>
                      {sightLabel(x)}
                    </option>
                  ))}
              </select>
            </label>
            <blockquote>{excerpt(s).find(v => v.id === s.line)!.text}</blockquote>
            <p>
              {s.form.trim() || 'Chưa ghi dạng'} · {functions[s.function]}
            </p>
            {s.note.trim() && <p>{s.note}</p>}
          </div>
        ))}
      </div>
      <small>
        Cách nhau {lineGap(a, b)} dòng theo bản văn · {shared} dòng văn cảnh chung
      </small>
      <label>
        Kiểu liên hệ
        <select
          value={paired?.type ?? type}
          onChange={e => {
            const next = e.target.value as Connection['type']
            if (paired) edit(m => changeConnection(m, paired, { type: next }))
            else setType(next)
          }}
        >
          {Object.entries(relations).map(([k, n]) => (
            <option key={k} value={k}>
              {n}
            </option>
          ))}
        </select>
      </label>
      {paired ? (
        <label>
          Lý giải riêng cho liên hệ
          <textarea
            rows={2}
            value={paired.reason}
            maxLength={500}
            onChange={e => edit(m => changeConnection(m, paired, { reason: e.target.value }))}
          />
        </label>
      ) : (
        <button
          className="button secondary"
          disabled={m.links.length >= LIMITS.links}
          onClick={() => {
            if (edit(m => attach(m, aKey, bKey, type)))
              setMessage('Đã nối theo thứ tự xuất hiện trong truyện.')
          }}
        >
          Nối hai dấu
        </button>
      )}
      <details>
        <summary>Mạng liên hệ · {m.links.length}</summary>
        <ul className="mot-list">
          {[...m.links]
            .sort(
              (x, y) =>
                sorted.findIndex(s => sourceKey(s) === x.from) -
                sorted.findIndex(s => sourceKey(s) === y.from)
            )
            .map(l => (
              <li key={pairKey(l)}>
                <strong>{relations[l.type]}</strong>
                <button className="text-button" onClick={() => open(l.from)}>
                  {lineNames.get(l.from)}
                </button>
                <span> → </span>
                <button className="text-button" onClick={() => open(l.to)}>
                  {lineNames.get(l.to)}
                </button>
                <div className="mot-actions">
                  <button
                    className="text-button"
                    onClick={() => {
                      setLeft(l.from)
                      setRight(l.to)
                    }}
                  >
                    Đối chiếu cặp này
                  </button>
                  <button
                    className="text-button"
                    onClick={() => {
                      if (
                        window.confirm('Gỡ liên hệ này và lý giải riêng?') &&
                        !edit(m => changeConnection(m, l, null))
                      )
                        setMessage('Liên hệ đã thay đổi ở thẻ khác. Hãy đọc lại.')
                    }}
                  >
                    Gỡ liên hệ
                  </button>
                </div>
              </li>
            ))}
        </ul>
      </details>
      <p role="status">{message}</p>
    </section>
  )
}
