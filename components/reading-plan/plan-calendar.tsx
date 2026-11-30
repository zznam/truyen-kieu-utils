'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { dayLabels, mondayFirst, type Plan } from '@/lib/reading-plan'

function monthShift(month: string, offset: number) {
  const date = new Date(month + '-15T12:00:00Z')
  date.setUTCMonth(date.getUTCMonth() + offset)
  return date.toISOString().slice(0, 7)
}
export function PlanCalendar({
  plan,
  today,
  open,
}: {
  plan: Plan
  today: string
  open: (id: number) => void
}) {
  const [month, setMonth] = useState(() =>
    [...plan.sessions].sort((a, b) => a.date.localeCompare(b.date))[0].date.slice(0, 7)
  )
  const first = month + '-01'
  const blanks = (new Date(first + 'T12:00:00Z').getUTCDay() + 6) % 7
  const date = new Date(first + 'T12:00:00Z')
  date.setUTCMonth(date.getUTCMonth() + 1, 0)
  const count = date.getUTCDate()
  const days = new Map(plan.sessions.map(s => [s.date, s]))
  const current = plan.sessions.filter(s => s.date.startsWith(month))
  return (
    <section className="plan-box">
      <h2>
        Tháng {month.slice(5)}/{month.slice(0, 4)}
      </h2>
      <div className="plan-actions">
        <Button
          variant="outline"
          disabled={month === '1900-01'}
          onClick={() => setMonth(monthShift(month, -1))}
        >
          Tháng trước
        </Button>
        <Button variant="outline" onClick={() => setMonth(today.slice(0, 7))}>
          Tháng hiện tại
        </Button>
        <Button
          variant="outline"
          disabled={month === '9998-12'}
          onClick={() => setMonth(monthShift(month, 1))}
        >
          Tháng sau
        </Button>
        <label>
          Đến tháng
          <input
            type="month"
            min="1900-01"
            max="9998-12"
            value={month}
            onChange={e => {
              const value = e.target.value
              if (/^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value >= '1900-01' && value <= '9998-12')
                setMonth(value)
            }}
          />
        </label>
      </div>
      <p>
        {current.length} buổi trong tháng · {current.filter(s => s.completed).length} buổi đã xong
      </p>
      <div className="plan-month" aria-label={'Lịch tháng ' + month}>
        {mondayFirst.map(d => (
          <b key={'week' + d} aria-label={dayLabels[d]}>
            {d ? 'T' + (d + 1) : 'CN'}
          </b>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span aria-hidden key={'blank' + i} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const iso = month + '-' + String(i + 1).padStart(2, '0')
          const s = days.get(iso)
          if (!s)
            return (
              <span
                key={iso}
                aria-current={today === iso ? 'date' : undefined}
                className={plan.daysOff.includes(iso) ? 'plan-rest' : ''}
              >
                {i + 1}
                {plan.daysOff.includes(iso) && <small>Nghỉ</small>}
              </span>
            )
          return (
            <button
              key={iso}
              aria-current={today === iso ? 'date' : undefined}
              aria-label={
                iso + ' · Dòng ' + s.start + '–' + s.end + (s.completed ? ' · Đã xong' : '')
              }
              onClick={() => open(s.start)}
            >
              {i + 1}
              <small>{s.completed ? '✓' : '●'}</small>
            </button>
          )
        })}
      </div>
    </section>
  )
}
