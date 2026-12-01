import { useState } from 'react'
import {
  addSense,
  amendSense,
  kindNames,
  promoteSense,
  removeSense,
  sameReading,
  SENSE_LIMIT,
  type Entry,
  type EditEntry,
  type Sense,
} from '@/lib/lexicon'
import { positionKey, sourceLine } from '@/lib/lexicon-source'

function CompareSenses({ entry }: { entry: Entry }) {
  const [first, setFirst] = useState(entry.senses[0].id)
  const [second, setSecond] = useState(entry.senses[1].id)
  const a = entry.senses.find(s => s.id === first) ?? entry.senses[0]
  const b =
    entry.senses.find(s => s.id === second && s.id !== a.id) ??
    entry.senses.find(s => s.id !== a.id)!
  return (
    <details>
      <summary>Đối chiếu hai nghĩa trong câu thơ</summary>
      <div className="lex-compare">
        {[a, b].map((sense, index) => (
          <div key={index}>
            <label>
              {index === 0 ? 'Nghĩa bên trái' : 'Nghĩa bên phải'}
              <select
                value={sense.id}
                onChange={e => (index === 0 ? setFirst(e.target.value) : setSecond(e.target.value))}
              >
                {entry.senses
                  .filter(s => index === 0 || s.id !== a.id)
                  .map(s => (
                    <option key={s.id} value={s.id}>
                      {s.definition || '(Chưa viết nghĩa)'}
                    </option>
                  ))}
              </select>
            </label>
            <p>{sense.definition}</p>
            {entry.citations
              .filter(c => c.sense === sense.id)
              .map(c => (
                <blockquote key={positionKey(c)}>
                  {sourceLine(c.line)}{' '}
                  <small>
                    · dòng {c.line}, tiếng {c.first + 1}
                  </small>
                  {c.gloss && <p>{c.gloss}</p>}
                </blockquote>
              ))}
            {!entry.citations.some(c => c.sense === sense.id) && (
              <small>Chưa có ví dụ cho nghĩa này.</small>
            )}
          </div>
        ))}
      </div>
    </details>
  )
}

export function SensesPanel({ entry, edit }: { entry: Entry; edit: EditEntry }) {
  const [draft, setDraft] = useState('')
  const [notice, setNotice] = useState('')
  return (
    <section className="lex-panel">
      <h3>Các nghĩa của “{entry.term}”</h3>
      <form
        onSubmit={event => {
          event.preventDefault()
          const id = crypto.randomUUID()
          if (edit(e => addSense(e, id, draft))) {
            setDraft('')
            setNotice('')
          } else setNotice('Chưa thêm được nghĩa. Kiểm tra mục từ và số nghĩa hiện có.')
        }}
      >
        <label>
          Lời giải cho nghĩa mới
          <input value={draft} maxLength={500} required onChange={e => setDraft(e.target.value)} />
        </label>
        <button
          className="button primary"
          disabled={!draft.trim() || entry.senses.length >= SENSE_LIMIT}
        >
          Thêm nghĩa
        </button>
      </form>
      <p role="status">{notice}</p>
      {entry.senses.map((s, i) => {
        const count = entry.citations.filter(c => c.sense === s.id).length
        return (
          <article className="lex-rule" key={s.id} aria-label={'Nghĩa ' + (i + 1)}>
            <h4>
              Nghĩa {i + 1}{' '}
              <small>
                · {s.reviewed ? 'Đã đối chứng' : 'Tạm giải'} · {count} ví dụ
              </small>
            </h4>
            <label>
              Lời giải nghĩa
              <textarea
                maxLength={500}
                rows={2}
                value={s.definition}
                onChange={event =>
                  edit(e => amendSense(e, s.id, { definition: event.target.value }))
                }
              />
            </label>
            <label>
              Kiểu nghĩa
              <select
                value={s.kind}
                onChange={event =>
                  edit(e => amendSense(e, s.id, { kind: event.target.value as Sense['kind'] }))
                }
              >
                {Object.entries(kindNames).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {!count && <small>Xếp ít nhất một ví dụ vào nghĩa này để đối chứng.</small>}
            <div className="lex-actions">
              <button
                className="text-button"
                disabled={!s.definition.trim() || !count}
                onClick={() => {
                  const saved = edit(e =>
                    sameReading(e, entry, s.id) ? amendSense(e, s.id, { reviewed: !s.reviewed }) : e
                  )
                  setNotice(
                    saved
                      ? ''
                      : 'Nghĩa hoặc dẫn chứng đã thay đổi ở thẻ khác. Hãy đọc lại trước khi xác nhận.'
                  )
                }}
              >
                {s.reviewed ? 'Mở lại để xét' : 'Xác nhận đã đối chứng'}
              </button>
              {i > 0 && (
                <button className="text-button" onClick={() => edit(e => promoteSense(e, s.id))}>
                  Đặt làm nghĩa đầu
                </button>
              )}
              <button
                className="text-button"
                onClick={() => {
                  if (window.confirm('Xóa nghĩa này? Các ví dụ sẽ về rổ chưa xếp.'))
                    setNotice(
                      edit(e => (sameReading(e, entry, s.id) ? removeSense(e, s.id) : e))
                        ? ''
                        : 'Nghĩa đã thay đổi ở thẻ khác. Hãy kiểm tra lại.'
                    )
                }}
              >
                Gỡ nghĩa
              </button>
            </div>
          </article>
        )
      })}
      {entry.senses.length > 1 && <CompareSenses entry={entry} />}
    </section>
  )
}
