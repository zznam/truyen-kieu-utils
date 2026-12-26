'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, Bookmark, Flower2 } from 'lucide-react'
import { PassageCard } from '@/components/passage-card'
import { formatLocalDay } from '@/lib/local-day'
import { getPassage } from '@/lib/kieu'
import { dailyReadings, dailyReadingText } from '@/lib/daily-reading'
import { useLocalDay } from '@/hooks/use-local-day'
import { downloadText } from '@/components/download-text'

export function DailyPassage() {
  const today = useLocalDay()
  const [selectedDay, setSelectedDay] = useState('')
  const days = dailyReadings(today)
  const reading = days.find(item => item.day === selectedDay) ?? days[0]

  return (
    <section id="hom-nay" className="daily-section">
      <div className="daily-intro">
        <div className="eyebrow">
          <Flower2 size={17} /> MỖI NGÀY MỘT CÂU KIỀU
        </div>
        <h2>
          Một vần thơ.
          <br /> Một khoảng lặng.
        </h2>
        <p>Đôi khi, chỉ một câu thơ cũng đủ để nhìn ngày hôm nay khác đi một chút.</p>
        {reading && (
          <div className="daily-archive">
            <label>
              Bảy ngày cùng Kiều
              <select
                value={reading.day}
                onChange={event =>
                  setSelectedDay(event.target.value === today ? '' : event.target.value)
                }
              >
                {days.map(({ day }, index) => (
                  <option key={day} value={day}>
                    {index === 0 ? 'Hôm nay · ' : ''}
                    {formatLocalDay(day)}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="text-button"
              onClick={() =>
                downloadText(
                  dailyReadingText(today),
                  'bay-ngay-kieu-' + today + '.txt',
                  'text/plain;charset=utf-8'
                )
              }
            >
              Tải 7 đoạn thơ có nguồn
            </button>
          </div>
        )}
        <Link href="/saved" className="text-link">
          <Bookmark size={16} />
          Ghé bộ sưu tập của bạn <ArrowRight size={16} />
        </Link>
      </div>
      <div aria-live="polite">
        <PassageCard
          key={reading?.day}
          passage={reading?.passage ?? getPassage(1)}
          label={
            !reading || reading.day === today
              ? 'GỬI BẠN HÔM NAY'
              : 'NGÀY ' + formatLocalDay(reading.day)
          }
        />
      </div>
    </section>
  )
}
