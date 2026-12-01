import { useMemo, useState } from 'react'
import { allLines, scans, queryError, scanStats, tones, type Query, type Scan } from '@/lib/prosody'

const pageSize = 8
const maxPosition = Math.max(...scans.map(line => line.sounds.length))
export function CorpusExplorer({
  query,
  setQuery,
  results,
  open,
}: {
  query: Query
  setQuery: (q: Query) => void
  results: Scan[]
  open: (id: number) => void
}) {
  const [draft, setDraft] = useState(query)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const [position, setPosition] = useState(2)
  const stats = useMemo(() => scanStats(results, position), [results, position])
  function field<K extends keyof Query>(key: K, value: Query[K]) {
    setDraft({ ...draft, [key]: value })
  }
  function apply(next: Query) {
    const message = queryError(next)
    setError(message ?? '')
    if (!message) {
      setQuery(next)
      setPage(0)
    }
  }
  return (
    <div className="prosody-columns">
      <div className="prosody-stack">
        <form
          className="prosody-card"
          onSubmit={event => {
            event.preventDefault()
            apply(draft)
          }}
        >
          <h2>Điều kiện khảo sát</h2>
          <div className="prosody-fields">
            <label>
              Từ dòng
              <input
                required
                type="number"
                value={draft.start || ''}
                onChange={e => field('start', Number(e.target.value))}
              />
            </label>
            <label>
              Đến dòng
              <input
                required
                type="number"
                value={draft.end || ''}
                onChange={e => field('end', Number(e.target.value))}
              />
            </label>
            <label>
              Độ dài
              <select
                value={draft.shape}
                onChange={e => field('shape', e.target.value as Query['shape'])}
              >
                <option value="all">Mọi độ dài</option>
                <option value="6">6 tiếng</option>
                <option value="8">8 tiếng</option>
                <option value="other">Ngoài 6 và 8 tiếng</option>
              </select>
            </label>
            <label>
              Mẫu bằng trắc
              <input
                value={draft.mask}
                placeholder="Ví dụ ??BT??"
                maxLength={32}
                aria-describedby="prosody-mask-hint"
                onChange={e => field('mask', e.target.value)}
              />
            </label>
          </div>
          <p className="prosody-caption" id="prosody-mask-hint">
            Mỗi ký hiệu ứng với một tiếng từ đầu đến cuối dòng. B là bằng, T là trắc, ? nhận cả hai.
          </p>
          <details>
            <summary>Điều kiện thanh và vần</summary>
            <div className="prosody-fields">
              <label>
                Vị trí cần tra
                <input
                  type="number"
                  min="1"
                  max="32"
                  value={draft.position || ''}
                  onChange={e => field('position', Number(e.target.value))}
                />
              </label>
              <label>
                Thanh ở vị trí đó
                <select
                  value={draft.tone}
                  onChange={e => field('tone', e.target.value as Query['tone'])}
                >
                  <option value="">Mọi thanh</option>
                  {tones.map(t => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Vần cuối giống tiếng
                <input
                  value={draft.ending}
                  maxLength={32}
                  placeholder="Ví dụ nhà"
                  onChange={e => field('ending', e.target.value)}
                />
              </label>
              <label>
                Hiện tượng
                <select
                  value={draft.observation}
                  onChange={e => field('observation', e.target.value as Query['observation'])}
                >
                  <option value="all">Mọi hiện tượng</option>
                  <option value="deviation">Vị trí chẵn khác mẫu</option>
                  <option value="same">Trùng đuôi chữ với dòng sau</option>
                  <option value="different">Khác đuôi chữ với dòng sau</option>
                  <option value="unlinked">Không có cặp vần sang dòng sau</option>
                  <option value="cadence">Tiếng 6 và 8 cùng thanh bằng</option>
                </select>
              </label>
            </div>
            <p className="prosody-caption">
              Dòng sau là dòng liền kề trong bản văn, kể cả khi nằm ngoài khoảng tìm.
            </p>
          </details>
          {error && <p role="alert">{error}</p>}
          <div className="prosody-row">
            <button className="button primary">Tra mẫu</button>
            <button
              className="button secondary"
              type="button"
              onClick={() => {
                setDraft(allLines)
                apply(allLines)
              }}
            >
              Bỏ điều kiện
            </button>
          </div>
        </form>
        <section className="prosody-card">
          <h2 aria-live="polite">{results.length} dòng phù hợp</h2>
          {results.slice(page * pageSize, (page + 1) * pageSize).map(line => (
            <article className="prosody-hit" key={line.id}>
              <button className="prosody-jump" onClick={() => open(line.id)}>
                Soi dòng {line.id}
              </button>
              <p>{line.text}</p>
              <small>{line.pattern}</small>
            </article>
          ))}
          {results.length === 0 && <p>Thử rút bớt điều kiện hoặc mở rộng khoảng dòng.</p>}
          {results.length > pageSize && (
            <div className="prosody-row">
              <button
                className="button secondary"
                disabled={!page}
                onClick={() => setPage(page - 1)}
              >
                Trang trước
              </button>
              <span>
                Trang {page + 1}/{Math.ceil(results.length / pageSize)}
              </span>
              <button
                className="button secondary"
                disabled={(page + 1) * pageSize >= results.length}
                onClick={() => setPage(page + 1)}
              >
                Trang sau
              </button>
            </div>
          )}
        </section>
      </div>
      <aside className="prosody-card">
        <h2>Phổ thanh</h2>
        <p>
          {stats.total} tiếng trong {results.length} dòng đã lọc.
        </p>
        <dl className="prosody-spectrum">
          {tones.map(t => (
            <div key={t}>
              <dt>{t}</dt>
              <dd>
                <meter
                  min={0}
                  max={stats.total || 1}
                  value={stats.counts[t]}
                  aria-label={`Số tiếng thanh ${t}`}
                />
                {stats.counts[t]}
              </dd>
            </div>
          ))}
        </dl>
        <h3>Tỷ lệ bằng theo vị trí</h3>
        <label>
          Vị trí thống kê
          <select value={position} onChange={e => setPosition(Number(e.target.value))}>
            {Array.from({ length: maxPosition }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                Tiếng {i + 1}
              </option>
            ))}
          </select>
        </label>
        <p role="status">
          {stats.eligible
            ? `${stats.level}/${stats.eligible} dòng có thanh bằng tại tiếng ${position} (${Math.round((stats.level * 100) / stats.eligible)}%).`
            : 'Không có dòng đủ tiếng ở vị trí này.'}
        </p>
        <h3>Đuôi chữ cuối dòng thường gặp</h3>
        {stats.frequent.length ? (
          <ul className="prosody-endings">
            {stats.frequent.map(([key, n]) => (
              <li key={key}>
                <span>{key}</span>
                <span>{n} dòng</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>Chưa có đuôi chữ để thống kê.</p>
        )}
      </aside>
    </div>
  )
}
