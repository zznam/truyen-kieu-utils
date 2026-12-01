import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  fillerWords,
  neighbourEvidence,
  neighbours,
  perThousand,
  positionProfile,
  quotation,
  recurrence,
  span,
  type Catalogue,
  type Counts,
  type Direction,
  type Hit,
  type Row,
} from '@/lib/word-patterns'

function HitLink({ hit }: { hit: Hit }) {
  return (
    <Link href={`/reading-room?from=${hit.line.id}&to=${hit.line.id}&at=${hit.line.id}`}>
      Dòng {hit.line.id} · tiếng {hit.first + 1}
    </Link>
  )
}
export function PatternDetails({ row, report }: { row: Row; report: Catalogue }) {
  const [side, setSide] = useState<'a' | 'b'>(row.a.hits.length ? 'a' : 'b')
  const tally = row[side]
  const p = positionProfile(tally)
  const gaps = recurrence(tally)
  const rate = perThousand(tally.hits.length, report.windows[side])
  return (
    <section className="patterns-card" aria-labelledby="patterns-detail">
      <h2 id="patterns-detail" tabIndex={-1}>
        Hồ sơ mẫu “{row.phrase}”
      </h2>
      {report.settings.b && (
        <label>
          Đoạn xem dẫn chứng
          <select value={side} onChange={e => setSide(e.target.value as 'a' | 'b')}>
            <option value="a">Đoạn A</option>
            <option value="b">Đoạn B</option>
          </select>
        </label>
      )}
      <p>
        {tally.hits.length} lượt trên {report.windows[side]} cửa sổ ·{' '}
        {rate?.toLocaleString('vi', { maximumFractionDigits: 2 }) ?? '—'} lượt trên 1.000 cửa sổ.
      </p>
      {tally.hits.length > 0 ? (
        <>
          <p>
            <strong>Vị trí trong dòng</strong> · {p.opening} đầu dòng · {p.inside} giữa dòng ·{' '}
            {p.ending} cuối dòng · {p.whole} trọn dòng.
          </p>
          <p>
            <strong>Tầm trải</strong> · Từ <HitLink hit={tally.hits[0]} /> đến{' '}
            <HitLink hit={tally.hits[tally.hits.length - 1]} /> · cách {span(tally)} dòng theo thứ
            tự bản nhập.
          </p>
          {gaps && (
            <details>
              <summary>Khoảng lặp liên tiếp</summary>
              <p>
                Gần nhất · <HitLink hit={gaps.nearest.from} /> → <HitLink hit={gaps.nearest.to} /> ·
                cách {gaps.nearest.distance} dòng.
              </p>
              <p>
                Xa nhất · <HitLink hit={gaps.widest.from} /> → <HitLink hit={gaps.widest.to} /> ·
                cách {gaps.widest.distance} dòng.
              </p>
            </details>
          )}
          <NeighbourPanel key={side} tally={tally} hole={report.settings.hole} />
        </>
      ) : (
        <p>Đoạn này không có lượt dùng mẫu.</p>
      )}
    </section>
  )
}
function NeighbourPanel({ tally, hole }: { tally: Counts; hole: number }) {
  const [width, setWidth] = useState(2)
  const [direction, setDirection] = useState<Direction>('both')
  const [word, setWord] = useState('')
  const [filler, setFiller] = useState('')
  const [limit, setLimit] = useState(6)
  const [radius, setRadius] = useState(3)
  const forms = useMemo(() => fillerWords(tally, hole), [tally, hole])
  const scoped = useMemo(
    () =>
      filler && hole
        ? {
            ...tally,
            hits: tally.hits.filter(hit => hit.line.keys[hit.first + hole - 1] === filler),
          }
        : tally,
    [tally, filler, hole]
  )
  const nearby = useMemo(() => neighbours(scoped, width, direction), [scoped, width, direction])
  const focus = nearby.words.find(item => item.word === word)
  const examples = useMemo(
    () =>
      focus
        ? neighbourEvidence(scoped, focus.word, width, direction)
        : scoped.hits.map(hit => ({ hit, offsets: [] })),
    [scoped, focus, width, direction]
  )
  return (
    <>
      {hole > 0 && (
        <label>
          Các tiếng điền vào ô □
          <select
            value={filler}
            onChange={e => {
              setFiller(e.target.value)
              setWord('')
              setLimit(6)
            }}
          >
            <option value="">Mọi cách điền</option>
            {forms.map(([key, n]) => (
              <option value={key} key={key}>
                {key} · {n} lượt
              </option>
            ))}
          </select>
        </label>
      )}
      <h3>Tiếng đi gần mẫu</h3>
      <div className="patterns-fields">
        <label>
          Khoảng tìm tiếng gần
          <select
            value={width}
            onChange={e => {
              setWidth(Number(e.target.value))
              setWord('')
              setLimit(6)
            }}
          >
            {[1, 2, 3, 4].map(n => (
              <option key={n} value={n}>
                Trong {n} tiếng
              </option>
            ))}
          </select>
        </label>
        <label>
          Hướng tìm
          <select
            value={direction}
            onChange={e => {
              setDirection(e.target.value as Direction)
              setWord('')
              setLimit(6)
            }}
          >
            <option value="both">Cả hai phía</option>
            <option value="left">Trước mẫu</option>
            <option value="right">Sau mẫu</option>
          </select>
        </label>
      </div>
      <p>
        {nearby.slots} vị trí lân cận có tiếng, tính trên {scoped.hits.length} lượt mẫu. Mỗi lượt
        dừng ở biên dòng.
      </p>
      <label>
        Tiếng đi cùng
        <select
          value={word}
          onChange={e => {
            setWord(e.target.value)
            setLimit(6)
          }}
        >
          <option value="">Xem mọi dẫn chứng</option>
          {nearby.words.map(item => (
            <option key={item.word} value={item.word}>
              {item.word} · đi cùng {item.support} lượt mẫu
            </option>
          ))}
        </select>
      </label>
      {focus && (
        <p className="patterns-note">
          “{focus.word}” xuất hiện {focus.count}/{nearby.slots} vị trí lân cận, có mặt trong{' '}
          {focus.support}/{scoped.hits.length} lượt mẫu. Trung bình cách biên mẫu{' '}
          {(focus.distanceSum / focus.count).toLocaleString('vi', { maximumFractionDigits: 2 })}{' '}
          tiếng.
        </p>
      )}
      <div className="patterns-row">
        <h3>{examples.length} dẫn chứng</h3>
        <label>
          Ngữ cảnh mỗi bên
          <select value={radius} onChange={e => setRadius(Number(e.target.value))}>
            {[1, 2, 3, 4, 8].map(n => (
              <option key={n} value={n}>
                {n} tiếng
              </option>
            ))}
          </select>
        </label>
      </div>
      <ol className="patterns-quotes">
        {examples.slice(0, limit).map(({ hit, offsets }) => {
          const quote = quotation(hit, radius)
          return (
            <li key={hit.line.id + '/' + hit.first}>
              <HitLink hit={hit} />
              <blockquote>
                <span>{quote.left}</span>
                <mark>{quote.match}</mark>
                <span>{quote.right}</span>
              </blockquote>
              {offsets.length > 0 && (
                <small>
                  “{word}” so với biên mẫu ·{' '}
                  {offsets.map(n => (n < 0 ? `trước ${-n}` : `sau ${n}`)).join(', ')} tiếng.
                </small>
              )}
            </li>
          )
        })}
      </ol>
      {limit < examples.length && (
        <button className="button secondary" onClick={() => setLimit(limit + 12)}>
          Xem thêm dẫn chứng
        </button>
      )}
      <p className="patterns-note">Nguyễn Du, Truyện Kiều · số dòng theo bản văn trong ứng dụng.</p>
    </>
  )
}
