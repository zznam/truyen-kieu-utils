'use client'

import { useState } from 'react'
import { downloadText } from '@/components/download-text'
import { makeAtlasRound, visibleTrail, trailText, type AtlasProgress } from '@/lib/atlas'
import { acts, type Scene } from '@/lib/atlas-scenes'
import type { SceneActions } from './scene-panel'

export function TrailPanel({
  available,
  state,
  move,
  open,
  toggle,
}: SceneActions & {
  available: Scene[]
  state: AtlasProgress
  move: (id: number, by: -1 | 1) => void
}) {
  const trail = visibleTrail(state)
  return (
    <section className="atlas-box">
      <h2>Lộ trình riêng</h2>
      <h3>Tiến độ trong những cảnh đã mở</h3>
      <ul className="atlas-progress">
        {acts.map((act, i) => {
          const part = available.filter(s => s.act === i)
          if (!part.length) return null
          const done = part.filter(s => state.visits.includes(s.id)).length
          return (
            <li key={act}>
              {act} · {done}/{part.length}
              <progress value={done} max={part.length} aria-label={act} />
            </li>
          )
        })}
      </ul>
      <h3>Thứ tự đọc của tôi</h3>
      {!trail.length && (
        <p>Thêm cảnh từ mục Cảnh truyện để lập lộ trình trong giới hạn đọc hiện tại.</p>
      )}
      <ol className="atlas-plan">
        {trail.map((s, i) => (
          <li key={s.id}>
            <button className="text-link" onClick={() => open(s.id)}>
              {s.title}
            </button>
            <small>
              Dòng {s.id}–{s.end}
            </small>
            <div className="atlas-actions">
              <button disabled={!i} onClick={() => move(s.id, -1)}>
                Đưa lên
              </button>
              <button disabled={i === trail.length - 1} onClick={() => move(s.id, 1)}>
                Đưa xuống
              </button>
              <button onClick={() => toggle('trail', s.id)}>Bỏ mốc</button>
            </div>
          </li>
        ))}
      </ol>
      {!!trail.length && (
        <button
          className="button secondary"
          onClick={() =>
            downloadText(trailText(state), 'lo-trinh-truyen-kieu.txt', 'text/plain;charset=utf-8')
          }
        >
          Tải lộ trình kèm dẫn chứng
        </button>
      )}
    </section>
  )
}

export function PracticePanel({
  available,
  open,
}: {
  available: Scene[]
  open: (id: number) => void
}) {
  const [mode, setMode] = useState<'order' | 'quote'>('order')
  const [seed, setSeed] = useState(0)
  const [answer, setAnswer] = useState<number | null>(null)
  const [review, setReview] = useState<number[]>([])
  const round = makeAtlasRound(available, mode, seed)
  if (!round) return <p>Mở ít nhất hai cảnh để luyện nhớ.</p>
  const solved = answer !== null
  const key = round.choices.find(s => s.id === round.answer)!
  return (
    <section className="atlas-box">
      <h2>Nhớ mạch truyện</h2>
      <label>
        Kiểu câu hỏi
        <select
          value={mode}
          onChange={e => {
            setMode(e.target.value as typeof mode)
            setSeed(0)
            setAnswer(null)
          }}
        >
          <option value="order">Xác định thứ tự cảnh</option>
          <option value="quote">Nhận cảnh qua lời thơ</option>
        </select>
      </label>
      {mode === 'quote' && <h3>Hai dòng này thuộc cảnh nào?</h3>}
      <blockquote>{round.prompt}</blockquote>
      <div className="atlas-actions">
        {round.choices.map(s => (
          <button
            className="button secondary"
            aria-pressed={answer === s.id}
            key={s.id}
            disabled={solved}
            onClick={() => {
              setAnswer(s.id)
              if (s.id !== key.id) setReview(old => (old.includes(key.id) ? old : [...old, key.id]))
            }}
          >
            {s.title}
          </button>
        ))}
      </div>
      {solved && (
        <div aria-live="polite">
          <p>
            {answer === key.id ? 'Đúng rồi.' : 'Đáp án đúng là'} {key.title} · dòng {key.id}–
            {key.end}.
          </p>
          <button className="text-link" onClick={() => open(key.id)}>
            Xem căn cứ trong cảnh
          </button>{' '}
          <button
            className="button primary"
            onClick={() => {
              setAnswer(null)
              setSeed(seed + 1)
            }}
          >
            Câu tiếp
          </button>
        </div>
      )}
      {review.length > 0 && (
        <div>
          <h3>Cảnh cần xem lại trong lượt này</h3>
          <ul>
            {available
              .filter(s => review.includes(s.id))
              .map(s => (
                <li key={s.id}>
                  <button className="text-link" onClick={() => open(s.id)}>
                    {s.title}
                  </button>
                </li>
              ))}
          </ul>
        </div>
      )}
    </section>
  )
}
