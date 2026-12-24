'use client'

import { useState } from 'react'
import { gameModes } from '@/lib/games'
import { reviewKey, selectReview, type ReviewItem } from '@/lib/game-journey'

export function ReviewPicker({
  items,
  start,
}: {
  items: ReviewItem[]
  start: (items: ReviewItem[]) => void
}) {
  const [mode, setMode] = useState('')
  const [line, setLine] = useState('')
  const [keys, setKeys] = useState<string[]>([])
  const chosen = selectReview(items, keys)
  const visible = items.filter(
    item => (!mode || item.mode === mode) && (!line.trim() || String(item.verseId) === line.trim())
  )
  if (!items.length) return null
  return (
    <details className="review-picker">
      <summary>Tự chọn câu để ôn</summary>
      <p>Chọn tối đa 5 câu theo trò chơi và dòng mở đầu. Đổi bộ lọc vẫn giữ các câu đã chọn.</p>
      <label>
        Trò chơi cần ôn
        <select value={mode} onChange={event => setMode(event.target.value)}>
          <option value="">Tất cả trò chơi</option>
          {Object.entries(gameModes).map(([key, game]) => (
            <option value={key} key={key}>
              {game.title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Dòng mở đầu
        <input
          inputMode="numeric"
          maxLength={4}
          value={line}
          onChange={event => setLine(event.target.value)}
        />
      </label>
      <div className="review-choices">
        {visible.map(item => {
          const key = reviewKey(item)
          const checked = keys.includes(key)
          return (
            <label key={key}>
              <input
                type="checkbox"
                checked={checked}
                disabled={!checked && chosen.length >= 5}
                onChange={event => {
                  const current = chosen.map(reviewKey)
                  setKeys(
                    event.target.checked
                      ? [...current, key]
                      : current.filter(value => value !== key)
                  )
                }}
              />
              {gameModes[item.mode].title} · Dòng {item.verseId}
            </label>
          )
        })}
        {!visible.length && <p>Không có câu phù hợp.</p>}
      </div>
      <p role="status">
        Đã chọn {chosen.length}/5 câu · Đang hiện {visible.length}/{items.length} câu
      </p>
      <div className="game-actions">
        <button className="button primary" disabled={!chosen.length} onClick={() => start(chosen)}>
          Ôn {chosen.length} câu đã chọn
        </button>
        <button
          className="text-button"
          onClick={() => {
            setKeys([])
            setMode('')
            setLine('')
          }}
        >
          Đặt lại lựa chọn
        </button>
      </div>
    </details>
  )
}
