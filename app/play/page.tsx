'use client'

import Link from 'next/link'
import { ArrowRight, Flame, Medal, Sparkles } from 'lucide-react'
import { useLocalDay } from '@/hooks/use-local-day'
import { GameMissions } from '@/components/game-missions'
import { useGameProgress } from '@/components/game-provider'
import { badges, currentStreak } from '@/lib/game-progress'
import { gameModes, ROUND_COUNT } from '@/lib/games'
import { practiceModes, practicePlan, weeklyPractice } from '@/lib/game-practice'
import { PracticeGuide } from '@/components/play/practice-guide'

export default function PlayPage() {
  const { progress, ready, storageAvailable } = useGameProgress()
  const today = useLocalDay()
  const plan = ready && today ? practicePlan(progress, today) : null
  const level = Math.floor(progress.xp / 100) + 1
  return (
    <div className="shell page-content play-page">
      <header className="page-heading">
        <div className="eyebrow">MỖI LẦN CHƠI, MỘT LẦN NHỚ</div>
        <h1>Chơi cùng Kiều.</h1>
        <p>Nhặt lại một chữ, nối tiếp một vần. Để câu thơ ở lại lâu hơn.</p>
      </header>
      {plan ? (
        <PracticeGuide
          plan={plan}
          activeDays={weeklyPractice(progress, today).activeDays}
          reviewCount={progress.review.length}
        />
      ) : (
        <p role="status">Đang mở gợi ý hôm nay…</p>
      )}
      <GameMissions today={today} plan={plan} />
      <section className="play-section" aria-labelledby="practice-title">
        <div className="section-heading">
          <div>
            <div className="eyebrow">THẢNH THƠI LUYỆN TẬP</div>
            <h2 id="practice-title">Bạn muốn thử cách nào?</h2>
          </div>
          <span className="section-side-note">Không bấm giờ. Cứ thong thả.</span>
        </div>
        <div className="feature-grid play-modes">
          {practiceModes.map((mode, index) => {
            const game = gameModes[mode]
            return (
              <Link className="feature-card" href={`/play/${mode}`} key={mode}>
                <span className="eyebrow">
                  0{index + 1} · {game.label}
                </span>
                <h3>{game.title}</h3>
                <p>{game.description}</p>
                <span className="play-caption">
                  5 câu ·{' '}
                  {progress.best[mode] !== undefined
                    ? `Kỷ lục ${progress.best[mode]}/50 điểm`
                    : 'Một khởi đầu mới'}
                </span>
                <span className="feature-link">
                  Bắt đầu chơi <ArrowRight size={17} />
                </span>
              </Link>
            )
          })}
        </div>
      </section>
      <section className="journey-links play-section" aria-label="Khám phá mới">
        <Link className="game-panel text-link" href="/play/adventure">
          <span>
            <strong>Vườn tri âm</strong>
            <span className="play-caption">Nhiệm vụ, hành trình đọc, bộ sưu tập và quà thưởng</span>
          </span>
          <ArrowRight size={20} />
        </Link>
        <Link className="game-panel text-link" href="/play/arcade">
          <span>
            <strong>Mười cách thử tài mới</strong>
            <span className="play-caption">Luyện trí nhớ, ghép chữ và khám phá lục bát</span>
          </span>
          <ArrowRight size={20} />
        </Link>
      </section>
      <section className="play-section" aria-labelledby="learning-title">
        <div className="section-heading">
          <div>
            <div className="eyebrow">THÊM BA LỐI ĐỒNG HÀNH</div>
            <h2 id="learning-title">Một lối học của riêng bạn.</h2>
          </div>
        </div>
        <div className="learning-grid">
          {[
            {
              href: '/play/studio',
              title: 'Tủ thẻ của bạn',
              description: 'Gom những câu muốn nhớ, tự thử trí nhớ và hẹn ngày ôn lại.',
              action: 'Mở tủ thẻ',
            },
            {
              href: '/play/expeditions',
              title: 'Chuyến du hành',
              description:
                'Chọn một lộ trình, đặt đích đến và đi qua từng chặng bằng hoạt động thật.',
              action: 'Chọn chuyến đi',
            },
            {
              href: '/play/arena',
              title: 'Đấu trường câu chữ',
              description: 'Tám phép thử mới. Tự chọn vùng thơ, cách chơi và độ dài của mỗi lượt.',
              action: 'Vào đấu trường',
            },
          ].map(item => (
            <Link className="game-panel learning-card" href={item.href} key={item.href}>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <span className="text-link">
                {item.action} <ArrowRight size={17} />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="play-section" aria-labelledby="journey-title" aria-busy={!ready}>
        <div className="section-heading">
          <div>
            <div className="eyebrow">TỪNG CHÚT MỘT, THÀNH TRI ÂM</div>
            <h2 id="journey-title">Hành trình của bạn</h2>
          </div>
        </div>
        {!ready ? (
          <p role="status">Đang mở sổ thành tích…</p>
        ) : (
          <>
            <div className="play-stats">
              <div>
                <Sparkles size={20} />
                <strong>{progress.xp} XP</strong>
                <span>Điểm tích lũy</span>
              </div>
              <div>
                <Flame size={20} />
                <strong>{today ? currentStreak(progress.dates, today) : 0} ngày</strong>
                <span>Chuỗi ngày hoàn thành</span>
              </div>
              <div>
                <Medal size={20} />
                <strong>{progress.sessions} lượt</strong>
                <span>
                  {progress.sessions
                    ? `${Math.round((progress.correct / (progress.sessions * ROUND_COUNT)) * 100)}% câu trả lời đúng`
                    : 'Sẵn sàng cho lượt đầu tiên'}
                </span>
              </div>
            </div>
            <div className="play-level">
              <span>
                Cấp {level} · Thêm {100 - (progress.xp % 100)} XP để lên cấp
              </span>
              <progress value={progress.xp % 100} max={100} aria-label={`Tiến độ cấp ${level}`} />
            </div>
            <div className="play-badges">
              {badges(progress).map(badge => (
                <div className={`play-badge ${badge.unlocked ? 'unlocked' : ''}`} key={badge.title}>
                  <Medal size={25} />
                  <h3>{badge.title}</h3>
                  <p>{badge.description}</p>
                  <span>{badge.unlocked ? 'Đã mở khóa' : 'Chưa mở khóa'}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
      <p className="notice play-section">
        {storageAvailable
          ? 'Thành tích chỉ được lưu trong trình duyệt này, không cần tài khoản. Xóa dữ liệu trình duyệt sẽ xóa thành tích.'
          : 'Trình duyệt không cho phép lưu dữ liệu. Thành tích chỉ được giữ trong phiên này.'}{' '}
        Hoàn thành cả 5 câu để ghi nhận lượt chơi. Câu đúng: 10 điểm, dùng gợi ý: 5 điểm. Chơi lại
        thử thách ngày không cộng thêm XP hay lượt chơi.
      </p>
    </div>
  )
}
