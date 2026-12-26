'use client'

import Link from 'next/link'
import { ArrowRight, Check, Gift } from 'lucide-react'
import { useState } from 'react'
import { useGameProgress } from './game-provider'
import type { PracticePlan } from '@/lib/game-practice'

export function GameMissions({ today, plan }: { today: string; plan: PracticePlan | null }) {
  const { claimBonus } = useGameProgress()
  const [message, setMessage] = useState({ day: '', text: '' })
  return (
    <section className="play-section" aria-labelledby="missions-title" aria-busy={!plan}>
      <div className="section-heading">
        <div>
          <div className="eyebrow">BA BƯỚC NHỎ MỖI NGÀY</div>
          <h2 id="missions-title">Một lời hẹn hôm nay</h2>
        </div>
        <span className="section-side-note">Làm mới theo ngày trên thiết bị</span>
      </div>
      {!plan ? (
        <p role="status">Đang mở nhiệm vụ…</p>
      ) : (
        <>
          <div className="mission-grid">
            {plan.tasks.map(mission => (
              <article
                className={`mission-card ${mission.value === mission.target ? 'complete' : ''}`}
                key={mission.id}
              >
                <div className="game-meta">
                  <span>
                    {mission.value}/{mission.target}
                  </span>
                  {mission.value === mission.target && (
                    <span>
                      <Check size={14} /> Hoàn thành
                    </span>
                  )}
                </div>
                <h3>{mission.title}</h3>
                <p className="play-caption">{mission.description}</p>
                <progress value={mission.value} max={mission.target} aria-label={mission.title} />
                {mission.value < mission.target && (
                  <Link className="text-link" href={`/play/${mission.mode}`}>
                    Luyện tập <span className="sr-only">cho nhiệm vụ {mission.title}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                )}
              </article>
            ))}
          </div>
          <div className="mission-reward">
            <div>
              <Gift size={22} />
              <span>
                {plan.claimed ? (
                  'Bạn đã nhận thưởng cho cả ba nhiệm vụ.'
                ) : plan.complete ? (
                  'Đã xong cả ba nhiệm vụ. Nhớ nhận thưởng trong hôm nay.'
                ) : (
                  <>
                    Hoàn thành cả ba nhiệm vụ để nhận thêm <strong>20 XP</strong>.
                  </>
                )}
              </span>
            </div>
            <button
              className="button secondary"
              id="mission-claim"
              disabled={!plan.complete || plan.claimed}
              onClick={() => {
                const earned = claimBonus()
                setMessage({
                  day: today,
                  text: earned
                    ? 'Đã nhận 20 XP. Hẹn bạn ngày mai!'
                    : 'Phần thưởng chưa sẵn sàng hoặc đã được nhận. Kiểm tra nhiệm vụ hôm nay.',
                })
              }}
            >
              {plan.claimed ? 'Đã nhận thưởng hôm nay' : 'Nhận 20 XP'}
            </button>
          </div>
          <p role="status" className="play-caption">
            {message.day === today ? message.text : ''}
          </p>
          <p className="play-caption">
            Chỉ lượt chơi hoàn thành được tính. Ôn câu chưa nhớ và chơi lại thử thách ngày không
            tăng tiến độ.
          </p>
        </>
      )}
    </section>
  )
}
