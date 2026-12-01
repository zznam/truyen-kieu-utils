import { useState } from 'react'
import { downloadText } from '@/components/download-text'
import {
  compareFigures,
  evidenceSequence,
  filteredTies,
  groups,
  publicWeb,
  shortestPath,
  type Filter,
} from '@/lib/character-web-graph'
import {
  dropTie,
  readings,
  tieTypes,
  type CharacterWeb,
  type EditWeb,
  type Figure,
  type Tie,
} from '@/lib/character-web'
import { Source } from './tie-editor'

export function Explore({
  w,
  focus,
  select,
  edit,
  revise,
}: {
  w: CharacterWeb
  focus: Figure | undefined
  select: (id: string) => void
  edit: EditWeb
  revise: (tie: Tie) => void
}) {
  const [filter, setFilter] = useState<Filter>({ kind: '', reading: '' }),
    [other, setOther] = useState(''),
    [directed, setDirected] = useState(true),
    [names, setNames] = useState(false),
    [limit, setLimit] = useState(8),
    [notice, setNotice] = useState('')
  const ties = filteredTies(w, filter)
  const labels = new Map(w.figures.map(f => [f.id, f.name]))
  const others = w.figures.filter(f => f.id !== focus?.id),
    second = others.find(f => f.id === other) ?? others[0]
  const pair = focus && second ? compareFigures(ties, focus.id, second.id) : null
  const path = focus && second ? shortestPath(ties, focus.id, second.id, directed) : null
  const clusters = groups(w, ties)
  const title = (t: Tie) => labels.get(t.from) + ' → ' + tieTypes[t.kind] + ' → ' + labels.get(t.to)
  const namesOf = (ids: string[]) => ids.map(id => labels.get(id)).join(', ') || 'Không có'
  const trail = path?.length ? publicWeb(w, ties, names, path) : ''
  const edition = publicWeb(w, ties, names)
  const sequence = pair ? evidenceSequence(pair.direct) : []
  function focusLinks(d: 'from' | 'to') {
    const routes = ties.filter(t => t[d] === focus?.id)
    return (
      <div>
        <h3>{d === 'from' ? 'Tác động đến' : 'Nhận tác động từ'}</h3>
        {routes.length ? (
          <ul className="cw-list">
            {routes.map(t => {
              const id = t[d === 'from' ? 'to' : 'from']
              return (
                <li key={t.id}>
                  <button className="text-button" onClick={() => select(id)}>
                    {labels.get(id)}
                  </button>
                  <small>
                    {tieTypes[t.kind]} · {t.citations.length} dẫn chứng
                  </small>
                </li>
              )
            })}
          </ul>
        ) : (
          <small>Chưa có quan hệ theo chiều này.</small>
        )}
      </div>
    )
  }
  return (
    <>
      <section className="cw-card">
        <h2>Đọc mạng quan hệ</h2>
        <div className="cw-fields">
          <label>
            Lọc loại quan hệ
            <select
              value={filter.kind}
              onChange={e => setFilter({ ...filter, kind: e.target.value as Filter['kind'] })}
            >
              <option value="">Mọi loại</option>
              {Object.entries(tieTypes).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Lọc mức đối chiếu
            <select
              value={filter.reading}
              onChange={e => setFilter({ ...filter, reading: e.target.value as Filter['reading'] })}
            >
              <option value="">Mọi mức</option>
              {Object.entries(readings).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p>
          {ties.length}/{w.ties.length} quan hệ. Bộ lọc áp dụng cho mạng, phép đối chiếu, đường nối
          và bản chia sẻ.
        </p>
        {focus && (
          <>
            <label>
              Nhân vật trung tâm
              <select value={focus.id} onChange={e => select(e.target.value)}>
                {w.figures.map(f => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="cw-branches">
              {focusLinks('to')}
              {focusLinks('from')}
            </div>
          </>
        )}
        <details>
          <summary>Nhóm liên thông và nhân vật đứng riêng · {clusters.length} nhóm</summary>
          <ul className="cw-list">
            {clusters.map(g => (
              <li key={g[0]}>
                {g.length === 1 ? 'Đứng riêng' : 'Cùng mạng'} · {namesOf(g)}
              </li>
            ))}
          </ul>
        </details>
      </section>
      <section className="cw-card">
        <h2>Đối chiếu hai nhân vật</h2>
        {focus && second && pair ? (
          <>
            <label>
              Đối chiếu {focus.name} với
              <select value={second.id} onChange={e => setOther(e.target.value)}>
                {others.map(f => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
            <dl className="cw-pair">
              <dt>Người liên hệ với cả hai</dt>
              <dd>{namesOf(pair.shared)}</dd>
              <dt>Chỉ nối với {focus.name}</dt>
              <dd>{namesOf(pair.onlyA)}</dd>
              <dt>Chỉ nối với {second.name}</dt>
              <dd>{namesOf(pair.onlyB)}</dd>
            </dl>
            <details>
              <summary>Hồ sơ trực tiếp giữa hai người · {pair.direct.length}</summary>
              <ol className="cw-list">
                {pair.direct.map(t => (
                  <li key={t.id}>
                    <button className="text-button" onClick={() => revise(t)}>
                      {title(t)}
                    </button>
                    <small>{readings[t.reading]}</small>
                  </li>
                ))}
              </ol>
            </details>
            <details>
              <summary>Dẫn chứng của cặp theo thứ tự văn bản · {sequence.length}</summary>
              <ol className="cw-list">
                {sequence.map(({ tie, c }) => (
                  <li key={tie.id + '/' + c.line}>
                    {title(tie)}
                    <Source c={c} />
                  </li>
                ))}
              </ol>
            </details>
            <h3>Đường nối ngắn nhất</h3>
            <label>
              Chiều tìm đường
              <select
                value={directed ? 'directed' : 'both'}
                onChange={e => setDirected(e.target.value === 'directed')}
              >
                <option value="directed">Đi theo chiều tác động</option>
                <option value="both">Đi qua quan hệ ở cả hai chiều</option>
              </select>
            </label>
            {path?.length ? (
              <>
                <p>
                  {path.length} chặng từ {focus.name} đến {second.name}.
                </p>
                <ol className="cw-list">
                  {path.map(({ from, to, tie }) => (
                    <li key={tie.id}>
                      <strong>
                        {labels.get(from)} → {labels.get(to)}
                      </strong>
                      <small>Hướng đã ghi · {title(tie)}</small>
                      <details>
                        <summary>Dẫn chứng cho chặng này · {tie.citations.length}</summary>
                        {tie.citations.map(c => (
                          <Source key={c.line} c={c} />
                        ))}
                      </details>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <p>Chưa có đường nối theo bộ lọc và chiều đang chọn.</p>
            )}
          </>
        ) : (
          <p>Thêm hai nhân vật để đối chiếu.</p>
        )}
      </section>
      <section className="cw-card">
        <h2>Sổ quan hệ · {ties.length}</h2>
        <ul className="cw-list">
          {ties.slice(0, limit).map(t => (
            <li key={t.id}>
              <details>
                <summary>
                  {title(t)} · {readings[t.reading]}
                </summary>
                {t.citations.map(c => (
                  <Source key={c.line} c={c} />
                ))}
                {t.note && <p>Diễn giải riêng · {t.note}</p>}
                <div className="cw-actions">
                  <button className="text-button" onClick={() => revise(t)}>
                    Sửa quan hệ
                  </button>
                  <button
                    className="text-button"
                    onClick={() => {
                      if (window.confirm('Gỡ quan hệ cùng hồ sơ dẫn chứng của nó?'))
                        setNotice(
                          edit(latest => dropTie(latest, t))
                            ? 'Đã gỡ quan hệ.'
                            : 'Quan hệ đã đổi. Hãy đọc lại.'
                        )
                    }}
                  >
                    Gỡ quan hệ này
                  </button>
                </div>
              </details>
            </li>
          ))}
        </ul>
        {!ties.length && <p>Chưa có quan hệ trong lựa chọn này.</p>}
        {limit < ties.length && (
          <button className="text-button" onClick={() => setLimit(n => n + 12)}>
            Xem thêm quan hệ
          </button>
        )}
        <p role="status">{notice}</p>
      </section>
      <section className="cw-card">
        <h2>Chia sẻ mạng đang đọc</h2>
        <p>
          Bản văn gồm chiều tác động, loại quan hệ, mức đối chiếu và dẫn chứng. Các nhân vật được
          đánh số theo hồ sơ.
        </p>
        <label className="cw-check">
          <input type="checkbox" checked={names} onChange={e => setNames(e.target.checked)} />
          Dùng tên chính thay cho số nhân vật
        </label>
        <details>
          <summary>Xem nội dung chia sẻ</summary>
          <pre>{edition}</pre>
        </details>
        <div className="cw-actions">
          <button
            className="button secondary"
            disabled={!ties.length}
            onClick={() =>
              downloadText(edition, 'mang-nhan-vat-kieu.txt', 'text/plain;charset=utf-8')
            }
          >
            Tải mạng theo bộ lọc
          </button>
          <button
            className="text-button"
            disabled={!trail}
            onClick={() =>
              downloadText(trail, 'duong-noi-nhan-vat-kieu.txt', 'text/plain;charset=utf-8')
            }
          >
            Tải riêng đường nối và dẫn chứng
          </button>
        </div>
      </section>
    </>
  )
}
