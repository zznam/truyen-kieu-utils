import { useState } from 'react'
import { anchoredText } from '@/lib/marginalia'
import {
  claimKey,
  discourseCompare,
  eventTitle,
  evidenceLines,
  lineDistance,
  MAX_CLAIMS,
  orders,
  saveClaim,
  type Claim,
  type Edit,
  type TimeEvent,
  type Timeline,
} from '@/lib/narrative-time'
import { chronology, oriented } from '@/lib/narrative-time-order'

function ClaimForm({
  a,
  b,
  claim,
  edit,
  full,
}: {
  a: TimeEvent
  b: TimeEvent
  claim: Claim | null
  edit: Edit
  full: boolean
}) {
  const [baseline, setBaseline] = useState(claim)
  const [order, setOrder] = useState<Claim['order']>(claim ? oriented(claim, a.id) : 'unknown')
  const [line, setLine] = useState(claim?.line ?? a.line)
  const [reason, setReason] = useState(claim?.reason ?? '')
  const [notice, setNotice] = useState('')
  const stale = JSON.stringify(claim) !== JSON.stringify(baseline)
  function load(c: Claim | null) {
    setBaseline(c)
    setOrder(c ? oriented(c, a.id) : 'unknown')
    setLine(c?.line ?? a.line)
    setReason(c?.reason ?? '')
  }
  return (
    <form
      onSubmit={event => {
        event.preventDefault()
        const next: Claim = { a: a.id, b: b.id, order, line, reason }
        if (edit(w => saveClaim(w, baseline, next))) {
          setBaseline(next)
          setNotice('Đã ghi nhận định.')
        } else setNotice('Chưa lưu được. Hãy kiểm tra lại cặp sự kiện và nhận định hiện có.')
      }}
    >
      <label>
        Sự kiện A so với B trong chuyện
        <select value={order} onChange={e => setOrder(e.target.value as Claim['order'])}>
          {Object.entries(orders).map(([k, n]) => (
            <option key={k} value={k}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label>
        Dòng làm căn cứ
        <select value={line} onChange={e => setLine(Number(e.target.value))}>
          {evidenceLines(a, b).map(v => (
            <option key={v.id} value={v.id}>
              {v.id} · {v.text}
            </option>
          ))}
        </select>
      </label>
      <label>
        Lý do riêng của nhận định
        <textarea
          value={reason}
          maxLength={500}
          rows={2}
          onChange={e => setReason(e.target.value)}
        />
      </label>
      <div className="ntime-actions">
        <button className="button secondary" disabled={(!baseline && full) || stale}>
          Ghi nhận định
        </button>
        {baseline && (
          <button
            type="button"
            className="text-button"
            onClick={() => {
              if (window.confirm('Gỡ nhận định và lý do của cặp này?')) {
                if (edit(w => saveClaim(w, baseline, null))) {
                  load(null)
                  setNotice('Đã gỡ nhận định.')
                } else setNotice('Nhận định đã thay đổi. Hãy nạp bản hiện có.')
              }
            }}
          >
            Gỡ nhận định
          </button>
        )}
      </div>
      {stale && (
        <button
          type="button"
          className="text-button"
          onClick={() => {
            load(claim)
            setNotice('Đã nạp nhận định hiện có.')
          }}
        >
          Nạp nhận định mới từ sổ
        </button>
      )}
      <p role="status">{notice}</p>
    </form>
  )
}
export function ClaimPanel({
  w,
  events,
  pair,
  setPair,
  edit,
  graph,
}: {
  w: Timeline
  events: TimeEvent[]
  pair: [string, string]
  setPair: (p: [string, string]) => void
  edit: Edit
  graph: ReturnType<typeof chronology>
}) {
  const a = events.find(e => e.id === pair[0]) ?? events[0]
  const b = events.find(e => e.id === pair[1] && e !== a) ?? events.find(e => e !== a)
  if (!a || !b)
    return (
      <section className="ntime-card">
        <h2>Đối chiếu hai sự kiện</h2>
        <p>Ghi hai thẻ để xét thứ tự trước, sau hoặc cùng mốc.</p>
      </section>
    )
  const claim = w.claims.find(c => claimKey(c.a, c.b) === claimKey(a.id, b.id)) ?? null
  const relation = graph.relation(a.id, b.id)
  const written = discourseCompare(a, b)
  return (
    <section className="ntime-card">
      <h2>Đối chiếu hai sự kiện</h2>
      <div className="ntime-compare">
        {[a, b].map((v, i) => (
          <div key={i}>
            <label>
              Sự kiện {i === 0 ? 'A' : 'B'}
              <select
                value={v.id}
                onChange={e => setPair(i === 0 ? [e.target.value, b.id] : [a.id, e.target.value])}
              >
                {events
                  .filter(c => i === 0 || c.id !== a.id)
                  .map(c => (
                    <option key={c.id} value={c.id}>
                      {eventTitle(c)} · dòng {c.line}
                    </option>
                  ))}
              </select>
            </label>
            <blockquote>«{anchoredText(v)}»</blockquote>
            <small>
              Dòng {v.line}, tiếng {v.first + 1}–{v.last + 1}
            </small>
          </div>
        ))}
      </div>
      <p>
        Trong lời kể, A{' '}
        {written < 0
          ? 'xuất hiện trước B'
          : written > 0
            ? 'xuất hiện sau B'
            : 'bắt đầu tại cùng một tiếng với B'}
        . Hai dòng cách nhau {lineDistance(a, b)} dòng trong bản văn.
      </p>
      <p>
        {relation === 'conflict'
          ? 'Có mâu thuẫn, cần soát các nhận định trước khi suy ra thứ tự.'
          : 'Theo các nhận định hiện có: ' + orders[relation] + '.'}
        {(relation === 'before' && written > 0) || (relation === 'after' && written < 0)
          ? ' Thứ tự kể đảo so với thứ tự suy ra.'
          : ''}
      </p>
      <ClaimForm
        key={a.id + '/' + b.id}
        a={a}
        b={b}
        claim={claim}
        edit={edit}
        full={w.claims.length >= MAX_CLAIMS}
      />
    </section>
  )
}
