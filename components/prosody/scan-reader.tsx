import Link from 'next/link'
import { useState } from 'react'
import { downloadText } from '@/components/download-text'
import {
  byId,
  compareScans,
  octaveCadence,
  outgoing,
  PIN_LIMIT,
  scanReport,
  scans,
  type Scan,
} from '@/lib/prosody'

function LinePicker({
  label,
  initial,
  choose,
}: {
  label: string
  initial: number
  choose: (id: number) => void
}) {
  const [raw, setRaw] = useState(String(initial))
  const [error, setError] = useState('')
  return (
    <form
      className="prosody-row"
      onSubmit={event => {
        event.preventDefault()
        const id = Number(raw)
        if (!/^\d+$/.test(raw) || !byId.has(id)) {
          setError('Số dòng này không có trong bản văn.')
          return
        }
        setError('')
        choose(id)
      }}
    >
      <label>
        {label}
        <input
          type="text"
          inputMode="numeric"
          value={raw}
          maxLength={8}
          onChange={e => setRaw(e.target.value)}
          required
        />
      </label>
      <button className="button secondary">Chọn dòng</button>
      {error && <span role="alert">{error}</span>}
    </form>
  )
}
export function ScanReader({
  index,
  open,
  pinned,
  pinCount,
  ready,
  toggle,
}: {
  index: number
  open: (id: number) => void
  pinned: boolean
  pinCount: number
  ready: boolean
  toggle: () => void
}) {
  const line = scans[index]
  const cadence = octaveCadence(line)
  const links = [outgoing[index - 1], outgoing[index]].filter(link => link != null)
  return (
    <div className="prosody-columns">
      <div className="prosody-stack">
        <section className="prosody-card">
          <h2 id="prosody-current-line" tabIndex={-1}>
            Dòng {line.id}
          </h2>
          <blockquote className="prosody-poem">{line.text}</blockquote>
          <p className="prosody-caption">
            Nguyễn Du, Truyện Kiều · {line.sounds.length} tiếng theo bản văn trong ứng dụng
          </p>
          <ol aria-label="Bảng thanh từng tiếng" className="prosody-tape">
            {line.sounds.map(s => (
              <li key={s.position} data-family={s.family}>
                <small>{s.position}</small>
                <strong>{s.word}</strong>
                <span>{s.tone}</span>
                <small>{s.family}</small>
              </li>
            ))}
          </ol>
          <h3>Vị trí chẵn</h3>
          {line.regular ? (
            <>
              <p>
                Mẫu tham chiếu ·{' '}
                {line.sounds.length === 6
                  ? '2 bằng · 4 trắc · 6 bằng'
                  : '2 bằng · 4 trắc · 6 bằng · 8 bằng'}
              </p>
              <p>
                {line.deviations.length
                  ? 'Khác mẫu ở ' +
                    line.deviations
                      .map(s => `tiếng ${s.position} “${s.word}” (${s.family})`)
                      .join(', ') +
                    '.'
                  : 'Các vị trí chẵn trùng mẫu tham chiếu.'}
              </p>
            </>
          ) : (
            <p>Dòng có {line.sounds.length} tiếng. Giữ nguyên mục này của bản nhập khi khảo sát.</p>
          )}
          {cadence && (
            <p>
              Tiếng 6 và 8 · {line.sounds[5].word} / {line.sounds[7].word} · {cadence}.
            </p>
          )}
          <div className="prosody-row">
            <button
              className="button primary"
              disabled={!ready || (!pinned && pinCount >= PIN_LIMIT)}
              onClick={toggle}
            >
              {pinned ? 'Bỏ ghim dòng' : 'Ghim để đối chiếu'}
            </button>
            <button
              className="button secondary"
              onClick={() =>
                downloadText(
                  scanReport(line),
                  `thanh-dieu-dong-${line.id}.txt`,
                  'text/plain;charset=utf-8'
                )
              }
            >
              Tải phiếu thanh TXT
            </button>
            <Link href={`/full?line=${line.id}`}>Đọc nguyên đoạn</Link>
          </div>
          {!pinned && pinCount >= PIN_LIMIT && <p>Đã ghim đủ {PIN_LIMIT} dòng.</p>}
        </section>
        <section className="prosody-card">
          <h2>Mạch vần liền dòng</h2>
          <p>
            So phần đuôi chữ của hai tiếng ở vị trí gieo vần. Các cách đọc và vần thông có thể khác
            kết quả đối chữ.
          </p>
          {links.map(link => (
            <article className="prosody-link" key={link.first}>
              <h3>
                {link.kind} · {link.first} → {link.next}
              </h3>
              <p>
                <strong>{link.left.word}</strong> ({link.left.ending}) →{' '}
                <strong>{link.right.word}</strong> ({link.right.ending}) ·{' '}
                {link.matches ? 'Trùng' : 'Khác'} đuôi chữ.
              </p>
              <button
                className="button secondary"
                onClick={() => open(link.first === line.id ? link.next : link.first)}
              >
                Soi dòng {link.first === line.id ? link.next : link.first}
              </button>
            </article>
          ))}
          {!links.length && <p>Không có hai dòng 6–8 hoặc 8–6 liền kề để đối chiếu ở đây.</p>}
        </section>
      </div>
      <aside className="prosody-card">
        <h2>Chuyển dòng</h2>
        <LinePicker label="Số dòng bản nhập" initial={line.id} choose={open} />
        <div className="prosody-row">
          <button
            disabled={!index}
            className="button secondary"
            onClick={() => open(scans[index - 1].id)}
          >
            Dòng trước
          </button>
          <button
            disabled={index === scans.length - 1}
            className="button secondary"
            onClick={() => open(scans[index + 1].id)}
          >
            Dòng sau
          </button>
        </div>
        <p className="prosody-caption">
          Thanh bằng gồm ngang, huyền. Thanh trắc gồm sắc, hỏi, ngã, nặng. Mẫu tham chiếu giúp nhận
          ra cách biến đổi trong từng dòng.
        </p>
      </aside>
    </div>
  )
}

export function Comparison({
  line,
  compare,
  choose,
  pins,
  open,
}: {
  line: Scan
  compare: number
  choose: (id: number) => void
  pins: number[]
  open: (id: number) => void
}) {
  const other = scans[byId.get(compare)!]
  return (
    <div className="prosody-columns">
      <section className="prosody-card">
        <h2>So thanh theo vị trí</h2>
        <LinePicker key={compare} label="Dòng đối chiếu" initial={compare} choose={choose} />
        <blockquote className="prosody-poem">
          <small>Dòng {line.id}</small>
          {line.text}
          <small>Dòng {other.id}</small>
          {other.text}
        </blockquote>
        <table className="prosody-table">
          <caption>Hai dòng nhìn theo từng tiếng</caption>
          <thead>
            <tr>
              <th>Vị trí</th>
              <th>Dòng {line.id}</th>
              <th>Dòng {compare}</th>
              <th>So thanh</th>
            </tr>
          </thead>
          <tbody>
            {compareScans(line, other).map(row => (
              <tr key={row.position}>
                <th scope="row">{row.position}</th>
                <td>
                  {row.left?.word ?? '—'}
                  <small>{row.left?.tone}</small>
                </td>
                <td>
                  {row.right?.word ?? '—'}
                  <small>{row.right?.tone}</small>
                </td>
                <td>{row.relation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <aside className="prosody-card">
        <h2>Bộ ghim ({pins.length})</h2>
        {!pins.length && <p>Trong mục Soi dòng thơ, ghim những dòng muốn đặt cạnh nhau.</p>}
        {pins.map(id => (
          <article className="prosody-link" key={id}>
            <h3>Dòng {id}</h3>
            <p>{scans[byId.get(id)!].text}</p>
            <div className="prosody-row">
              <button className="button secondary" onClick={() => open(id)}>
                Mở dòng {id}
              </button>
              <button className="button secondary" onClick={() => choose(id)}>
                Đối chiếu với {id}
              </button>
            </div>
          </article>
        ))}
      </aside>
    </div>
  )
}
