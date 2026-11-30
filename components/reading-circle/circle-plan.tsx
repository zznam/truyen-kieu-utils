'use client'

import { useState } from 'react'
import { Roster } from './roster'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { Button } from '@/components/ui/button'
import { excerpt, MAX_EXCERPT_LINES, type ReadingRange } from '@/lib/reading-room'
import {
  addStop,
  beginStop,
  lensNames,
  limits,
  moveStop,
  type Circle,
  type CircleChange,
  type CircleLens,
} from '@/lib/reading-circle'
import { discussionPrompt, sourceLabel } from '@/lib/reading-circle-minutes'

export function CirclePlan({ circle, change }: { circle: Circle; change: CircleChange }) {
  const suggested = useSuggestedExcerpt()
  const range = suggested ?? { start: 1, end: 2 }
  return <Plan key={range.start + '-' + range.end} circle={circle} change={change} range={range} />
}

function Plan({
  circle,
  change,
  range,
}: {
  circle: Circle
  change: CircleChange
  range: ReadingRange
}) {
  const [start, setStart] = useState(String(range.start)),
    [end, setEnd] = useState(String(range.end)),
    [minutes, setMinutes] = useState('5')
  const [lens, setLens] = useState<CircleLens>('image'),
    [custom, setCustom] = useState('')
  const input = { start: Number(start), end: Number(end), minutes: Number(minutes), lens, custom }
  const lines = excerpt(input)
  const duration = circle.stops.reduce((sum, item) => sum + item.minutes, 0)
  return (
    <>
      <section className="circle-card">
        <h2>Chương trình</h2>
        <form
          key={circle.title}
          onSubmit={e => {
            e.preventDefault()
            const title = String(new FormData(e.currentTarget).get('name')).trim()
            if (title) change(latest => (latest.phase === 'plan' ? { ...latest, title } : latest))
          }}
        >
          <label>
            Tên buổi đọc
            <input name="name" required defaultValue={circle.title} maxLength={limits.title} />
          </label>
          <Button variant="outline">Lưu tên buổi</Button>
        </form>
      </section>
      <div className="circle-grid">
        <Roster circle={circle} change={change} />
        <section className="circle-card">
          <h2>Soạn chặng đọc</h2>
          <form
            onSubmit={e => {
              e.preventDefault()
              const id = crypto.randomUUID()
              if (change(latest => addStop(latest, id, input))) setCustom('')
            }}
          >
            <div className="circle-actions">
              <label>
                Từ dòng
                <input
                  type="number"
                  min="1"
                  required
                  value={start}
                  onChange={e => setStart(e.target.value)}
                />
              </label>
              <label>
                Đến dòng
                <input
                  type="number"
                  min="1"
                  required
                  value={end}
                  onChange={e => setEnd(e.target.value)}
                />
              </label>
              <label>
                Số phút
                <input
                  type="number"
                  min="1"
                  max={limits.minutes}
                  required
                  value={minutes}
                  onChange={e => setMinutes(e.target.value)}
                />
              </label>
            </div>
            <label>
              Góc thảo luận
              <select value={lens} onChange={e => setLens(e.target.value as CircleLens)}>
                {Object.entries(lensNames).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Câu hỏi tự soạn
              <textarea
                maxLength={limits.prompt}
                value={custom}
                onChange={e => setCustom(e.target.value)}
                placeholder="Để trống để dùng câu hỏi gợi ý"
              />
            </label>
            {lines.length ? (
              <div className="circle-source">
                <blockquote>
                  {lines.map(line => (
                    <p key={line.id}>{line.text}</p>
                  ))}
                </blockquote>
                <small>
                  {sourceLabel(input)} · Nguyễn Du, Truyện Kiều (bản văn trong ứng dụng)
                </small>
                <p>{discussionPrompt(input)}</p>
              </div>
            ) : (
              <p role="status">
                Chọn hai dòng có trong bản văn, theo thứ tự đọc, tối đa {MAX_EXCERPT_LINES} dòng.
              </p>
            )}
            <Button disabled={!lines.length || circle.stops.length >= limits.stops}>
              Thêm chặng
            </Button>
          </form>
        </section>
      </div>
      <section className="circle-card">
        <h2>Lịch đọc · {duration} phút</h2>
        {!circle.stops.length && <p>Thêm chặng đầu tiên để lập lịch.</p>}
        <ol>
          {circle.stops.map((item, i) => (
            <li key={item.id} className="circle-row">
              <div>
                <b>
                  {i + 1}. {sourceLabel(item)} · {item.minutes} phút
                </b>
                <p>{discussionPrompt(item)}</p>
              </div>
              <div className="circle-actions">
                <Button
                  size="sm"
                  variant="outline"
                  aria-label={`Đưa chặng ${i + 1} lên`}
                  disabled={!i}
                  onClick={() => change(latest => moveStop(latest, item.id, -1))}
                >
                  Lên
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label={`Đưa chặng ${i + 1} xuống`}
                  disabled={i === circle.stops.length - 1}
                  onClick={() => change(latest => moveStop(latest, item.id, 1))}
                >
                  Xuống
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Bỏ chặng ${i + 1}`}
                  onClick={() =>
                    change(latest =>
                      latest.phase === 'plan'
                        ? { ...latest, stops: latest.stops.filter(s => s.id !== item.id) }
                        : latest
                    )
                  }
                >
                  Bỏ
                </Button>
              </div>
            </li>
          ))}
        </ol>
        <Button
          disabled={!circle.stops.length || !circle.members.length}
          onClick={() => change(latest => beginStop(latest, circle.stops[0].id, Date.now()))}
        >
          Bắt đầu buổi đọc
        </Button>
      </section>
    </>
  )
}
