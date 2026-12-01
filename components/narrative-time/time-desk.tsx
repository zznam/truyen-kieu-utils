'use client'
import { useMemo, useState } from 'react'
import { useLocalStore } from '@/hooks/use-local-store'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { normalize } from '@/lib/kieu'
import { anchoredText } from '@/lib/marginalia'
import {
  claimKey,
  devices,
  discourse,
  emptyTimeline,
  eventTitle,
  MAX_EVENTS,
  orders,
  parseTimeline,
  TIME_KEY,
} from '@/lib/narrative-time'
import { chronology } from '@/lib/narrative-time-order'
import { CaptureEvent, EventDetail } from './event-panel'
import { ClaimPanel } from './claim-panel'
import { Editions } from './editions'

export function TimeDesk() {
  const {
    state: w,
    ready,
    storageAvailable,
    update,
  } = useLocalStore(TIME_KEY, emptyTimeline, parseTimeline)
  const suggested = useSuggestedExcerpt()
  const [active, setActive] = useState(''),
    [pair, setPair] = useState<[string, string]>(['', ''])
  const [filter, setFilter] = useState(''),
    [query, setQuery] = useState('')
  const events = useMemo(() => discourse(w), [w])
  const graph = useMemo(() => chronology(w), [w])
  const cards = new Map(events.map(e => [e.id, e]))
  const activeEvent = cards.get(active) ?? events[0]
  const q = normalize(query.trim())
  const hits = events.filter(
    e =>
      (!filter || filter === e.device) &&
      normalize([e.title, anchoredText(e), e.note].join(' ')).includes(q)
  )
  const [openLimit, setOpenLimit] = useState(8)
  function focus(id: string) {
    requestAnimationFrame(() => document.getElementById(id)?.focus())
  }
  function open(id: string) {
    setActive(id)
    focus('ntime-selected')
  }
  function compare(a: string, b: string) {
    setPair([a, b])
    focus('ntime-compare')
  }
  return (
    <div className="shell page-content ntime-page">
      <header className="ntime-heading">
        <h1>Thời gian tự sự trong Kiều</h1>
        <p>
          Đánh dấu việc được kể ở mỗi đoạn, rồi dùng dẫn chứng để xếp thứ tự sự việc trong thế giới
          của truyện.
        </p>
      </header>
      {!ready ? (
        <p role="status">Đang mở trục thời gian…</p>
      ) : (
        <>
          {!storageAvailable && (
            <p role="status">
              Chưa lưu được trên thiết bị. Bạn vẫn có thể viết trong phiên này và tải bản sao riêng.
            </p>
          )}
          <div className="ntime-layout">
            <aside>
              <section className="ntime-card">
                <h2>Trục của tôi</h2>
                <label>
                  Tên trục riêng
                  <input
                    maxLength={80}
                    value={w.title}
                    onChange={e => update(latest => ({ ...latest, title: e.target.value }))}
                  />
                </label>
                <small>
                  {events.length} sự kiện · {w.claims.length} nhận định
                </small>
              </section>
              <CaptureEvent
                suggested={suggested}
                edit={update}
                full={events.length >= MAX_EVENTS}
                open={open}
              />
            </aside>
            <div className="ntime-work">
              <section className="ntime-card">
                <h2>Trật tự lời kể</h2>
                <div className="ntime-fields">
                  <label>
                    Tìm sự kiện hoặc tín hiệu
                    <input type="search" value={query} onChange={e => setQuery(e.target.value)} />
                  </label>
                  <label>
                    Lọc thủ pháp
                    <select value={filter} onChange={e => setFilter(e.target.value)}>
                      <option value="">Mọi thủ pháp</option>
                      {Object.entries(devices).map(([k, n]) => (
                        <option key={k} value={k}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <ol className="ntime-list">
                  {hits.map(e => (
                    <li key={e.id}>
                      <button
                        className="text-button"
                        aria-current={e.id === activeEvent?.id ? true : undefined}
                        onClick={() => open(e.id)}
                      >
                        {eventTitle(e)} · dòng {e.line}
                      </button>
                      <small>
                        {devices[e.device]} · «{anchoredText(e)}»
                      </small>
                    </li>
                  ))}
                </ol>
                {!hits.length && (
                  <p>
                    {events.length
                      ? 'Không có thẻ khớp bộ lọc.'
                      : 'Chọn đoạn thơ và ghi sự kiện đầu tiên.'}
                  </p>
                )}
              </section>
              {activeEvent && (
                <div tabIndex={-1} id="ntime-selected">
                  <EventDetail key={activeEvent.id} w={w} e={activeEvent} edit={update} />
                </div>
              )}
              <div tabIndex={-1} id="ntime-compare">
                <ClaimPanel
                  w={w}
                  events={events}
                  pair={pair}
                  setPair={setPair}
                  edit={update}
                  graph={graph}
                />
              </div>
              <section className="ntime-card">
                <h2>Trật tự trong câu chuyện</h2>
                {!!graph.conflictEvents.length ? (
                  <>
                    <p role="status">
                      Các nhận định tạo vòng thời gian ở {graph.conflictEvents.length} sự kiện. Cần
                      sửa giả thuyết trước khi xếp tầng.
                    </p>
                    <h3>Nhận định tại các mốc mâu thuẫn</h3>
                    <ul className="ntime-list">
                      {graph.conflictClaims.map(c => (
                        <li key={claimKey(c.a, c.b)}>
                          <button className="text-button" onClick={() => compare(c.a, c.b)}>
                            {eventTitle(cards.get(c.a)!)} —{' '}
                            {orders[c.order].toLocaleLowerCase('vi')} —{' '}
                            {eventTitle(cards.get(c.b)!)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <>
                    <p>
                      Mỗi tầng gom các mốc sớm nhất còn lại theo giả thuyết. Dấu = chỉ các sự kiện
                      cùng mốc. Hai thẻ khác tầng vẫn có thể chưa rõ thứ tự; hãy đối chiếu từng cặp.
                    </p>
                    <ol className="ntime-list">
                      {graph.levels.map((layer, i) => (
                        <li key={i}>
                          <strong>Tầng {i + 1}</strong>
                          {layer.map(group => (
                            <div className="ntime-actions" key={group[0].id}>
                              {group.map((e, j) => (
                                <span key={e.id}>
                                  {j > 0 ? ' = ' : ''}
                                  <button className="text-button" onClick={() => open(e.id)}>
                                    {eventTitle(e)}
                                  </button>
                                </span>
                              ))}
                            </div>
                          ))}
                        </li>
                      ))}
                    </ol>
                    <details>
                      <summary>Cặp chưa xác định được thứ tự · {graph.openPairs.length}</summary>
                      <ul className="ntime-list">
                        {graph.openPairs.slice(0, openLimit).map(({ a, b }) => (
                          <li key={claimKey(a.id, b.id)}>
                            <button className="text-button" onClick={() => compare(a.id, b.id)}>
                              {eventTitle(a)} ↔ {eventTitle(b)}
                            </button>
                          </li>
                        ))}
                      </ul>
                      {openLimit < graph.openPairs.length && (
                        <button className="text-button" onClick={() => setOpenLimit(n => n + 8)}>
                          Xem thêm cặp
                        </button>
                      )}
                    </details>
                  </>
                )}
                <details>
                  <summary>Sổ nhận định đã ghi · {w.claims.length}</summary>
                  <ul className="ntime-list">
                    {w.claims.map(c => (
                      <li key={claimKey(c.a, c.b)}>
                        <button className="text-button" onClick={() => compare(c.a, c.b)}>
                          {eventTitle(cards.get(c.a)!)} — {orders[c.order].toLocaleLowerCase('vi')}{' '}
                          — {eventTitle(cards.get(c.b)!)}
                        </button>
                        <small>
                          Dòng {c.line} · {c.reason || 'Chưa ghi lý do riêng'}
                        </small>
                      </li>
                    ))}
                  </ul>
                </details>
              </section>
              <Editions w={w} edit={update} />
            </div>
          </div>
          <small className="ntime-credit">
            Nguyễn Du · Truyện Kiều · số dòng theo bản văn trong ứng dụng
          </small>
        </>
      )}
    </div>
  )
}
