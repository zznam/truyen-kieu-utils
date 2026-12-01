'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { excerpt } from '@/lib/reading-room'
import { timeLeft, type Circle } from '@/lib/reading-circle'
import { discussionPrompt, sourceLabel } from '@/lib/reading-circle-minutes'

function Clock({ circle }: { circle: Circle }) {
  const [now, setNow] = useState(Date.now)
  const left = Math.ceil(timeLeft(circle, now) / 1000)
  useEffect(() => {
    if (!circle.deadline || !left) return
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.min(1000, Math.max(1, circle.deadline - Date.now()))
    )
    return () => window.clearTimeout(timer)
  }, [circle.deadline, left, now])
  // A new deadline can follow a long pause while no interval was active.
  useEffect(() => {
    setNow(Date.now())
  }, [circle.deadline])
  return (
    <div className="circle-clock">
      <output aria-label="Thời gian còn lại" aria-live="off">
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
      </output>
      <small>{!left ? 'Đã hết giờ' : circle.deadline === null ? 'Đang tạm dừng' : 'Còn lại'}</small>
    </div>
  )
}

export function SharedStage({ circle }: { circle: Circle }) {
  const item = circle.stops[circle.active]
  return (
    <section className="circle-card circle-stage">
      <small>
        Chặng {circle.active + 1}/{circle.stops.length} · Vòng {item.rounds.length}
      </small>
      <h2>{circle.title}</h2>
      <Clock circle={circle} />
      <blockquote>
        {excerpt(item).map(line => (
          <p key={line.id}>{line.text}</p>
        ))}
      </blockquote>
      <Link
        href={`/full?line=${item.start}`}
        target="_blank"
        rel="noopener noreferrer"
        className="text-button"
      >
        {sourceLabel(item)} · Nguyễn Du, Truyện Kiều (bản văn trong ứng dụng) ↗
      </Link>
      <p className="circle-prompt">{discussionPrompt(item)}</p>
    </section>
  )
}
