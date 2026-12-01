import { useState } from 'react'
import { excerpt } from '@/lib/reading-room'
import { citationSummary, overlap, regionsMatching, type Region } from '@/lib/facsimile'

type Props = {
  regions: Region[]
  id: string
  select: (r: Region) => void
  move: (d: -1 | 1) => void
  remove: () => void
}
export function ReadingOrder({ regions, id, select, move, remove }: Props) {
  const [query, setQuery] = useState('')
  const selected = regions.find(r => r.id === id)
  const visible = regionsMatching(regions, query)
  const index = regions.findIndex(r => r.id === id)
  const counts = citationSummary(regions)
  return (
    <section className="fa-card">
      <h2>Thứ tự đọc</h2>
      <p>
        {regions.length} vùng · {counts.unique} dòng nguồn khác nhau.
      </p>
      {counts.repeated.length > 0 && (
        <p>Dòng được dẫn ở nhiều vùng: {counts.repeated.join(', ')}.</p>
      )}
      <label>
        Tìm vùng theo nhãn hoặc số dòng
        <input maxLength={100} value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      {!visible.length && <p>{regions.length ? 'Không có vùng phù hợp.' : 'Chưa có vùng nào.'}</p>}
      <ol className="fa-index">
        {visible.map(r => (
          <li key={r.id}>
            <button
              className="button secondary"
              aria-pressed={r.id === id}
              onClick={() => select(r)}
            >
              {regions.indexOf(r) + 1}. {r.label || 'Vùng'} · dòng {r.range.start}–{r.range.end}
            </button>
          </li>
        ))}
      </ol>
      {selected && (
        <article>
          <h3>
            {selected.label || 'Vùng đang chọn'} · {index + 1}/{regions.length}
          </h3>
          <div className="fa-tools">
            <button
              className="button secondary"
              disabled={!index}
              onClick={() => select(regions[index - 1])}
            >
              Đọc vùng trước
            </button>
            <button
              className="button secondary"
              disabled={index === regions.length - 1}
              onClick={() => select(regions[index + 1])}
            >
              Đọc vùng sau
            </button>
          </div>
          <blockquote>
            {excerpt(selected.range).map(l => (
              <p key={l.id}>
                {l.id} · {l.text}
              </p>
            ))}
          </blockquote>
          <a
            className="text-link"
            href={'/reading-room?from=' + selected.range.start + '&to=' + selected.range.end}
            target="_blank"
            rel="noreferrer"
          >
            Mở đoạn trong phòng đọc (thẻ mới)
          </a>
          <p>Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng.</p>
          {regions.some(r => r.id !== id && overlap(r.box, selected.box)) && (
            <p>
              Khung giao nhau với vùng{' '}
              {regions
                .flatMap((r, i) => (r.id !== id && overlap(r.box, selected.box) ? [i + 1] : []))
                .join(', ')}
              .
            </p>
          )}
          <div className="fa-tools">
            <button className="button secondary" disabled={!index} onClick={() => move(-1)}>
              Đưa vùng lên trước
            </button>
            <button
              className="button secondary"
              disabled={index === regions.length - 1}
              onClick={() => move(1)}
            >
              Đưa vùng xuống sau
            </button>
            <button className="button secondary" onClick={remove}>
              Xóa vùng đang chọn
            </button>
          </div>
        </article>
      )}
    </section>
  )
}
