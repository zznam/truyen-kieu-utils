'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight, BookOpen, Check } from 'lucide-react'
import { useGameProgress } from '@/components/game-provider'
import { useLocalDay } from '@/hooks/use-local-day'
import { weeklyPractice } from '@/lib/game-practice'
import { ROUND_COUNT } from '@/lib/games'
import { DAYS_PER_WEEK } from '@/lib/local-day'
import { SessionJournal } from '@/components/play/session-journal'

function displayDate(date: string) {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}`
}
export default function JourneyPage() {
  const { progress, ready, storageAvailable } = useGameProgress()
  const today = useLocalDay()
  const { days, activeDays, previousDays } = weeklyPractice(progress, today)
  return (
    <div className="shell page-content play-page">
      <Link href="/play" className="text-link">
        <ArrowLeft size={16} /> Chơi cùng Kiều
      </Link>
      <header className="page-heading journey-heading">
        <div className="eyebrow">MỖI NGÀY MỘT CHÚT GẦN HƠN</div>
        <h1>Dấu chân cùng Kiều.</h1>
        <p>Một tuần đọc lại, những câu đang nhớ, những lần đã thử.</p>
      </header>
      {!ready || !today ? (
        <p role="status">Đang mở sổ hành trình…</p>
      ) : (
        <>
          <section className="game-panel" aria-labelledby="week-title">
            <div className="section-heading">
              <div>
                <div className="eyebrow">BẢY NGÀY GẦN NHẤT</div>
                <h2 id="week-title">
                  {activeDays}/{DAYS_PER_WEEK} ngày cùng thơ
                </h2>
              </div>
              <p className="play-caption">
                Bảy ngày trước đó · {previousDays}/{DAYS_PER_WEEK} ngày cùng thơ
              </p>
            </div>
            <ol className="activity-week">
              {days.map(({ date, active, activity }) => (
                <li
                  key={date}
                  className={active ? 'active' : ''}
                  aria-current={date === today ? 'date' : undefined}
                >
                  <span>
                    {date === today
                      ? 'Hôm nay'
                      : new Intl.DateTimeFormat('vi', {
                          weekday: 'short',
                          timeZone: 'UTC',
                        }).format(new Date(`${date}T12:00:00Z`))}
                  </span>
                  <strong>
                    <time dateTime={date}>{displayDate(date)}</time>
                  </strong>
                  {active ? (
                    <Check size={20} aria-hidden="true" />
                  ) : (
                    <span aria-hidden="true">—</span>
                  )}
                  <span>
                    {activity ? `${activity.sessions} lượt` : active ? 'Đã chơi' : 'Chưa chơi'}
                  </span>
                  {activity && activity.sessions > 0 && (
                    <span>
                      Đúng {activity.correct}/{activity.sessions * ROUND_COUNT}
                    </span>
                  )}
                </li>
              ))}
            </ol>
            <p className="play-caption">
              Mỗi ngày hoàn thành một lượt là một dấu nhớ. Nghỉ một hôm, bạn vẫn có thể bắt đầu lại.
            </p>
          </section>
          <section
            className="journey-review game-panel play-section"
            aria-labelledby="notebook-title"
          >
            <BookOpen size={30} />
            <div>
              <h2 id="notebook-title">
                {progress.review.length
                  ? `${progress.review.length} câu chờ bạn nhớ lại`
                  : 'Sổ ôn đang trống'}
              </h2>
              <p className="play-caption">
                Câu trả lời sai hoặc bỏ qua trong lượt chơi hoàn thành sẽ nằm ở đây. Mỗi lượt ôn tối
                đa 5 câu; trả lời đúng không dùng gợi ý để đưa câu ra khỏi sổ.
              </p>
            </div>
            <Link
              className="button primary"
              href={progress.review.length ? '/play/review' : '/play/missing'}
            >
              {progress.review.length ? 'Mở sổ ôn' : 'Thử một lượt chơi'} <ArrowRight size={16} />
            </Link>
          </section>
          <SessionJournal history={progress.history} today={today} />
          <p className="notice play-section">
            {storageAvailable
              ? 'Sổ hành trình và câu cần ôn chỉ được lưu trong trình duyệt này. Xóa dữ liệu trình duyệt sẽ xóa sổ.'
              : 'Không thể lưu trong trình duyệt. Sổ hành trình chỉ được giữ trong phiên này.'}{' '}
            Lượt ôn không cộng XP hay chuỗi ngày.
          </p>
        </>
      )}
    </div>
  )
}
