import { useMemo, useState } from 'react'
import { normalize } from '@/lib/kieu'
import {
  dropFigure,
  MAX_FIGURES,
  nameMentions,
  putFigure,
  type CharacterWeb,
  type EditWeb,
  type Figure,
} from '@/lib/character-web'

function FigureForm({
  base,
  edit,
  done,
}: {
  base: Figure | null
  edit: EditWeb
  done: (id: string) => void
}) {
  const [name, setName] = useState(base?.name ?? ''),
    [aliases, setAliases] = useState(base?.aliases.join('\n') ?? ''),
    [note, setNote] = useState(base?.note ?? ''),
    [notice, setNotice] = useState('')
  return (
    <form
      onSubmit={e => {
        e.preventDefault()
        const id = base?.id ?? crypto.randomUUID(),
          next = {
            id,
            name: name.trim(),
            aliases: aliases
              .split('\n')
              .map(a => a.trim())
              .filter(Boolean),
            note,
          }
        if (edit(w => putFigure(w, base, next))) {
          setName('')
          setAliases('')
          setNote('')
          setNotice('Đã lưu nhân vật.')
          done(id)
        } else setNotice('Chưa lưu được. Kiểm tra tên trùng, số tên gọi hoặc thay đổi từ thẻ khác.')
      }}
    >
      <label>
        {base ? 'Tên trên hồ sơ' : 'Tên nhân vật mới'}
        <input required maxLength={80} value={name} onChange={e => setName(e.target.value)} />
      </label>
      <label>
        Tên gọi khác, mỗi dòng một tên
        <textarea
          rows={2}
          maxLength={650}
          value={aliases}
          onChange={e => setAliases(e.target.value)}
        />
      </label>
      <small>Tối đa tám tên gọi, mỗi tên tối đa 80 ký tự.</small>
      <label>
        Ghi chú riêng về nhân vật
        <textarea rows={2} maxLength={600} value={note} onChange={e => setNote(e.target.value)} />
      </label>
      <button className="button primary">{base ? 'Lưu hồ sơ' : 'Thêm nhân vật'}</button>
      <p role="status">{notice}</p>
    </form>
  )
}
function MentionList({ f, begin }: { f: Figure; begin: (line: number) => void }) {
  const hits = useMemo(() => nameMentions(f), [f]),
    [limit, setLimit] = useState(5)
  return (
    <details>
      <summary>Dò tên và tên gọi trong thơ · {hits.length} dòng</summary>
      <p>Đối chiếu cả cụm từ, không phân biệt dấu. Mỗi dòng là gợi ý để đọc lại.</p>
      <ol className="cw-list">
        {hits.slice(0, limit).map(v => (
          <li key={v.id}>
            <span>
              {v.id} · {v.text}
            </span>
            <button className="text-button" onClick={() => begin(v.id)}>
              Lập quan hệ từ dòng {v.id}
            </button>
          </li>
        ))}
      </ol>
      {limit < hits.length && (
        <button className="text-button" onClick={() => setLimit(n => n + 8)}>
          Đọc thêm dòng trùng tên
        </button>
      )}
    </details>
  )
}
export function Figures({
  w,
  focus,
  setFocus,
  edit,
  begin,
}: {
  w: CharacterWeb
  focus: Figure | undefined
  setFocus: (id: string) => void
  edit: EditWeb
  begin: (line: number) => void
}) {
  const [query, setQuery] = useState(''),
    [base, setBase] = useState<Figure | null>(null),
    [notice, setNotice] = useState('')
  const needle = normalize(query.trim())
  const hits = w.figures
    .filter(f => [f.name, ...f.aliases].some(n => normalize(n).includes(needle)))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  return (
    <>
      <section className="cw-card">
        <h2>Danh bạ nhân vật</h2>
        <label>
          Tìm tên hoặc tên gọi
          <input type="search" value={query} onChange={e => setQuery(e.target.value)} />
        </label>
        <ul className="cw-list">
          {hits.map(f => (
            <li key={f.id}>
              <button
                className="text-button"
                aria-current={focus?.id === f.id ? true : undefined}
                onClick={() => {
                  setFocus(f.id)
                  setBase(null)
                  setNotice('')
                }}
              >
                {f.name}
              </button>
            </li>
          ))}
        </ul>
        {!hits.length && (
          <p>
            {w.figures.length
              ? 'Không có tên phù hợp.'
              : 'Thêm người đầu tiên để bắt đầu lập mạng.'}
          </p>
        )}
        {focus && (
          <>
            <h3>Hồ sơ · {focus.name}</h3>
            <p>Tên gọi khác · {focus.aliases.join(', ') || 'Chưa ghi'}</p>
            {focus.note && <p>Ghi chú riêng · {focus.note}</p>}
            <MentionList key={focus.id} f={focus} begin={begin} />
            <div className="cw-actions">
              <button className="text-button" onClick={() => setBase(focus)}>
                Sửa hồ sơ này
              </button>
              <button
                className="text-button"
                onClick={() => {
                  if (
                    window.confirm('Gỡ nhân vật cùng mọi quan hệ và dẫn chứng nối với người này?')
                  ) {
                    const ok = edit(latest => dropFigure(latest, w, focus.id))
                    setNotice(
                      ok
                        ? 'Đã gỡ hồ sơ và quan hệ liên quan.'
                        : 'Hồ sơ hoặc quan hệ đã đổi. Hãy đọc lại.'
                    )
                    if (ok) setBase(null)
                  }
                }}
              >
                Gỡ nhân vật và các quan hệ
              </button>
            </div>
          </>
        )}
        <p role="status">{notice}</p>
      </section>
      <section className="cw-card">
        <h2>{base ? 'Sửa nhân vật' : 'Lập hồ sơ nhân vật'}</h2>
        <small>
          {w.figures.length}/{MAX_FIGURES} nhân vật
        </small>
        <FigureForm
          key={base ? JSON.stringify(base) : 'new'}
          base={base}
          edit={edit}
          done={id => {
            setBase(null)
            setFocus(id)
          }}
        />
        {base && (
          <button className="text-button" onClick={() => setBase(null)}>
            Hủy sửa hồ sơ
          </button>
        )}
      </section>
    </>
  )
}
