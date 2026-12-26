import Link from 'next/link'
import { ArrowRight, CalendarDays } from 'lucide-react'
import { gameModes, ROUND_COUNT } from '@/lib/games'
import { DAYS_PER_WEEK } from '@/lib/local-day'
import type { PracticePlan } from '@/lib/game-practice'

function guidance({ suggestion, claimed }: PracticePlan, reviewCount: number) {
  switch (suggestion.kind) {
    case 'claim':
      return {
        title: 'Bạn đã hoàn thành cả ba nhiệm vụ.',
        detail: 'Nhận thêm 20 XP trước khi sang ngày mới trên thiết bị của bạn.',
        href: '#mission-claim',
        action: 'Đến phần thưởng',
      }
    case 'review':
      return {
        title: 'Nhớ lại những câu còn vướng.',
        detail: `Sổ ôn còn ${reviewCount} câu. Mỗi lần ôn tối đa ${ROUND_COUNT} câu. Trả lời đúng mà không cần gợi ý để đưa câu ra khỏi sổ.`,
        href: '/play/review',
        action: 'Mở sổ ôn',
      }
    case 'daily':
      return {
        title: 'Năm câu hỏi. Một cuộc hẹn.',
        detail: claimed
          ? 'Bạn đã nhận thưởng nhiệm vụ. Nếu còn hứng, thử cả ba cách chơi trong bộ câu hỏi hôm nay.'
          : 'Điền chữ, nối câu và xếp thơ trong một lượt chơi. Bộ câu hỏi mới mỗi ngày, theo ngày trên thiết bị của bạn.',
        href: '/play/daily',
        action: 'Đón thử thách hôm nay',
      }
    case 'done':
      return {
        title: 'Hẹn bạn ngày mai.',
        detail:
          'Bạn đã nhận thưởng nhiệm vụ, hoàn thành thử thách ngày và không còn câu nào cần ôn. Muốn chơi thêm? Hãy thử một cách đọc khác.',
        href: '/play/arcade',
        action: 'Khám phá mười trò chơi',
      }
    case 'practice': {
      const { mode, correct, total, remaining, changeMode } = suggestion
      const reason = total
        ? `Trong sổ hành trình, bạn đã trả lời đúng ${correct}/${total} câu ở trò này.`
        : 'Trò này chưa có trong các lượt gần đây.'
      const goal = changeMode
        ? 'Thử một trò bạn chưa chơi hôm nay để tiến tới mục tiêu hai trò khác nhau.'
        : `Bạn cần trả lời đúng thêm ${remaining} câu để hoàn thành ba nhiệm vụ.`
      return {
        title: gameModes[mode].title,
        detail: reason + ' ' + goal,
        href: `/play/${mode}`,
        action: 'Luyện 5 câu',
      }
    }
  }
}

export function PracticeGuide({
  plan,
  reviewCount,
  activeDays,
}: {
  plan: PracticePlan
  reviewCount: number
  activeDays: number
}) {
  const next = guidance(plan, reviewCount)
  const dailyNote = plan.dailyPlayed
    ? 'Đã nhận điểm hôm nay · Chơi lại để ôn thơ'
    : '5 câu hỏi · Thưởng thêm 10 XP khi hoàn thành lần đầu trong ngày'
  const reviewNote = `${reviewCount} câu trong sổ ôn · Không tính XP luyện tập`
  return (
    <section className="practice-guide" aria-label="Gợi ý hôm nay">
      <div>
        <div className="eyebrow">
          <CalendarDays size={17} aria-hidden="true" /> GỢI Ý HÔM NAY
        </div>
        <h2>{next.title}</h2>
        <p>{next.detail}</p>
        {plan.suggestion.kind === 'claim' ? (
          <a className="button primary" href={next.href}>
            {next.action} <ArrowRight size={17} aria-hidden="true" />
          </a>
        ) : (
          <Link className="button primary" href={next.href}>
            {next.action} <ArrowRight size={17} aria-hidden="true" />
          </Link>
        )}
        {plan.suggestion.kind === 'daily' && <span className="play-caption">{dailyNote}</span>}
        {plan.suggestion.kind === 'review' && (
          <span className="play-caption">
            Lượt ôn không tính XP luyện tập hay tiến độ nhiệm vụ.
          </span>
        )}
      </div>
      <nav className="practice-shortcuts" aria-label="Tiếp tục hành trình">
        {plan.suggestion.kind !== 'daily' && (
          <Link className="text-link" href="/play/daily">
            <span>
              <strong>{plan.dailyPlayed ? 'Chơi lại thử thách' : 'Đón thử thách hôm nay'}</strong>
              <span className="play-caption">{dailyNote}</span>
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        )}
        {plan.suggestion.kind !== 'review' && (
          <Link className="text-link" href="/play/review">
            <span>
              <strong>Ôn câu chưa nhớ</strong>
              <span className="play-caption">{reviewNote}</span>
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        )}
        <Link className="text-link" href="/play/journey">
          <span>
            <strong>Sổ hành trình</strong>
            <span className="play-caption">
              {activeDays
                ? `${activeDays}/${DAYS_PER_WEEK} ngày cùng thơ · Xem các lượt gần đây`
                : 'Bảy ngày cùng thơ và những lượt chơi gần đây'}
            </span>
          </span>
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </nav>
    </section>
  )
}
