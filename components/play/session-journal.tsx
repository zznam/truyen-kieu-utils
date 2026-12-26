'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, History } from 'lucide-react'
import type { HistoryItem } from '@/lib/game-journey'
import { practiceModes, sessionSummary } from '@/lib/game-practice'
import { gameModes, isPlayMode, ROUND_COUNT, type PlayMode } from '@/lib/games'
import { formatLocalDay } from '@/lib/local-day'

function gameTitle(mode: PlayMode) {
  return mode === 'daily' ? 'Thử thách mỗi ngày' : gameModes[mode].title
}

export function SessionJournal({ history, today }: { history: HistoryItem[]; today: string }) {
  const [mode, setMode] = useState<PlayMode | 'all'>('all')
  const { sessions, correct, total, accuracy } = sessionSummary(history, mode)
  const startMode = mode === 'all' ? 'daily' : mode
  return (
    <section className="play-section" aria-labelledby="history-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">NHỮNG LẦN GẶP LẠI</div>
          <h2 id="history-title">Lượt chơi gần đây</h2>
        </div>
        <History size={24} aria-hidden="true" />
      </div>
      <p className="play-caption">
        Lưu 20 lượt gần nhất kể từ khi có sổ hành trình. Các thành tích trước đó vẫn được giữ.
      </p>
      {history.length > 0 && (
        <div className="session-filter">
          <label>
            Lọc theo trò chơi
            <select
              value={mode}
              onChange={event => {
                const value = event.target.value
                setMode(isPlayMode(value) ? value : 'all')
              }}
            >
              <option value="all">Tất cả trò chơi</option>
              <option value="daily">{gameTitle('daily')}</option>
              {practiceModes.map(key => (
                <option key={key} value={key}>
                  {gameTitle(key)}
                </option>
              ))}
            </select>
          </label>
          <p role="status">
            {accuracy === null ? (
              'Chưa có lượt phù hợp.'
            ) : (
              <>
                {sessions.length} lượt · Đúng {correct}/{total} câu <strong>{accuracy}%</strong>
              </>
            )}
          </p>
        </div>
      )}
      {sessions.length ? (
        <ol className="journey-history">
          {[...sessions].reverse().map(item => {
            const oldDaily = item.mode === 'daily' && item.date !== today
            return (
              <li key={item.id}>
                <div>
                  <strong>{gameTitle(item.mode)}</strong>
                  <span className="play-caption">
                    <time dateTime={item.date}>{formatLocalDay(item.date)}</time> · Đúng{' '}
                    {item.correct}/{ROUND_COUNT} câu
                  </span>
                </div>
                <strong className="history-score">
                  {item.score}
                  <span>/50 điểm</span>
                </strong>
                <Link
                  className="text-link"
                  href={`/play/${item.mode}`}
                  aria-label={oldDaily ? undefined : `Chơi lại ${gameTitle(item.mode)}`}
                >
                  {oldDaily ? 'Mở thử thách hôm nay' : 'Chơi lại'}{' '}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </li>
            )
          })}
        </ol>
      ) : (
        <div className="game-panel history-empty">
          <p>
            {history.length
              ? 'Hãy thử trò này để thêm một lượt vào sổ.'
              : 'Chưa có lượt chơi nào trong sổ.'}
          </p>
          <Link href={`/play/${startMode}`} className="text-link">
            {history.length ? gameTitle(startMode) : 'Viết dấu nhớ đầu tiên'}{' '}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  )
}
