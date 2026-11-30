'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { SharedStage } from './shared-stage'
import {
  additionalRound,
  adjustClock,
  beginStop,
  closeCircle,
  limits,
  parkTopic,
  recordTurn,
  tally,
  writeRecord,
  type Circle,
  type CircleChange,
  type CircleStop,
} from '@/lib/reading-circle'
import { sourceLabel } from '@/lib/reading-circle-minutes'
import { Roster } from './roster'
import { CircleExports } from './circle-exports'

function TurnQueue({
  circle,
  item,
  change,
}: {
  circle: Circle
  item: CircleStop
  change: CircleChange
}) {
  const round = item.rounds.at(-1)!
  const waiting = round.filter(slot => slot.result === 'waiting')
  const previous = round.filter(slot => slot.result !== 'waiting').at(-1)
  const next = waiting[0]
  return (
    <section className="circle-card">
      <h2>Lượt phát biểu</h2>
      {next ? (
        <>
          <p role="status">
            Đến lượt <strong>{next.name}</strong>
          </p>
          <div className="circle-actions">
            <Button
              onClick={() =>
                change(latest =>
                  recordTurn(latest, item.id, item.rounds.length, next.name, 'spoke')
                )
              }
            >
              Đã phát biểu
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                change(latest =>
                  recordTurn(latest, item.id, item.rounds.length, next.name, 'passed')
                )
              }
            >
              Nhường lượt
            </Button>
          </div>
          {waiting.length > 1 && (
            <p>
              Tiếp theo ·{' '}
              {waiting
                .slice(1)
                .map(slot => slot.name)
                .join(', ')}
            </p>
          )}
        </>
      ) : (
        <p role="status">Mọi người đã có lượt trong vòng này.</p>
      )}
      <div className="circle-actions">
        <Button
          variant="outline"
          disabled={!previous}
          onClick={() =>
            previous &&
            change(latest => recordTurn(latest, item.id, item.rounds.length, previous.name, 'undo'))
          }
        >
          Hoàn tác lượt cuối
        </Button>
        <Button
          variant="outline"
          disabled={Boolean(next) || item.rounds.length >= limits.rounds}
          onClick={() => change(latest => additionalRound(latest, item.id, item.rounds.length))}
        >
          Mở vòng tiếp
        </Button>
      </div>
      <details>
        <summary>Bảng tham gia</summary>
        <ul>
          {circle.members.map(person => {
            const totals = tally(circle, person.name)
            return (
              <li key={person.name}>
                {person.name} · {totals.spoke} lượt nói, {totals.passed} lượt nhường
              </li>
            )
          })}
        </ul>
      </details>
    </section>
  )
}

function SessionRecords({
  circle,
  item,
  change,
}: {
  circle: Circle
  item: CircleStop
  change: CircleChange
}) {
  const [topic, setTopic] = useState('')
  const [selected, setSelected] = useState('')
  const [message, setMessage] = useState('')
  const visited = circle.stops.slice(0, circle.active + 1)
  const record = visited.find(s => s.id === selected) ?? item
  return (
    <section className="circle-card">
      <h2>Sổ điều phối</h2>
      <label>
        Ghi cho chặng
        <select
          value={record.id}
          onChange={e => {
            setSelected(e.target.value)
            setMessage('')
          }}
        >
          {visited.map((s, i) => (
            <option key={s.id} value={s.id}>
              Chặng {i + 1} · {sourceLabel(s)}
            </option>
          ))}
        </select>
      </label>
      {(['outcome', 'note'] as const).map(field => (
        <form
          key={record.id + field + record[field]}
          onSubmit={e => {
            e.preventDefault()
            const value = String(new FormData(e.currentTarget).get(field))
            if (change(latest => writeRecord(latest, record.id, field, value)))
              setMessage(field === 'note' ? 'Đã lưu ghi chú riêng.' : 'Đã lưu ý chung.')
          }}
        >
          <label>
            {field === 'outcome' ? 'Ý chung của nhóm' : 'Ghi chú riêng của người điều phối'}
            <textarea rows={2} name={field} defaultValue={record[field]} maxLength={limits.note} />
          </label>
          <Button variant="outline">
            {field === 'outcome' ? 'Lưu ý chung' : 'Lưu ghi chú riêng'}
          </Button>
        </form>
      ))}
      {message && <p role="status">{message}</p>}
      <h3>Câu hỏi hẹn lại</h3>
      <form
        onSubmit={e => {
          e.preventDefault()
          const id = crypto.randomUUID()
          if (change(latest => parkTopic(latest, item.id, id, topic))) setTopic('')
        }}
      >
        <label>
          Câu hỏi của chặng hiện tại
          <input value={topic} onChange={e => setTopic(e.target.value)} maxLength={limits.prompt} />
        </label>
        <Button variant="outline" disabled={!topic.trim() || circle.topics.length >= limits.topics}>
          Hẹn bàn sau
        </Button>
      </form>
      <ul>
        {circle.topics.map(t => (
          <li key={t.id} className="circle-row">
            <div>
              <small>{sourceLabel(circle.stops.find(s => s.id === t.stopId)!)}</small>
              <p>{t.text}</p>
            </div>
            <label className="circle-toggle">
              <input
                type="checkbox"
                checked={t.resolved}
                onChange={e => {
                  const resolved = e.target.checked
                  change(latest =>
                    latest.phase === 'live'
                      ? {
                          ...latest,
                          topics: latest.topics.map(topic =>
                            topic.id === t.id ? { ...topic, resolved } : topic
                          ),
                        }
                      : latest
                  )
                }}
              />
              Đã bàn
            </label>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function CircleLive({
  circle,
  change,
  projecting,
  setProjecting,
}: {
  circle: Circle
  change: CircleChange
  projecting: boolean
  setProjecting: (value: boolean) => void
}) {
  const item = circle.stops[circle.active]
  const next = circle.stops[circle.active + 1]
  return (
    <>
      <SharedStage circle={circle} />
      <div className="circle-actions">
        <Button variant="outline" onClick={() => setProjecting(!projecting)}>
          {projecting ? 'Rời màn hình chung' : 'Trình chiếu cho nhóm'}
        </Button>
        {!projecting && (
          <Link
            href="/reading-circle/projector"
            target="_blank"
            rel="noopener noreferrer"
            className="text-button"
          >
            Mở màn chiếu ở thẻ khác ↗
          </Link>
        )}
      </div>
      <div hidden={projecting} className="circle-panels">
        <section className="circle-card">
          <h2>Điều khiển chặng</h2>
          <div className="circle-actions">
            <Button
              variant="outline"
              disabled={!circle.leftMs && circle.deadline === null}
              onClick={() =>
                change(latest =>
                  adjustClock(
                    latest,
                    item.id,
                    circle.deadline === null ? 'resume' : 'pause',
                    Date.now()
                  )
                )
              }
            >
              {circle.deadline === null ? 'Tiếp tục tính giờ' : 'Tạm dừng đồng hồ'}
            </Button>
            <Button
              variant="outline"
              onClick={() => change(latest => adjustClock(latest, item.id, 'extend', Date.now()))}
            >
              Thêm một phút
            </Button>
            {next && (
              <Button
                onClick={() => {
                  if (window.confirm('Chuyển sang chặng tiếp theo và khép lượt hiện tại?'))
                    change(latest => beginStop(latest, next.id, Date.now()))
                }}
              >
                Sang chặng tiếp
              </Button>
            )}
          </div>
        </section>
        <div className="circle-grid">
          <TurnQueue circle={circle} item={item} change={change} />
          <Roster circle={circle} change={change} />
        </div>
        <SessionRecords key={item.id} circle={circle} item={item} change={change} />
        <CircleExports circle={circle} />
        <div>
          <Button
            onClick={() => {
              if (window.confirm('Kết thúc buổi đọc và chốt biên bản hiện tại?'))
                change(latest => closeCircle(latest, item.id))
            }}
          >
            Kết thúc buổi đọc
          </Button>
        </div>
      </div>
    </>
  )
}
