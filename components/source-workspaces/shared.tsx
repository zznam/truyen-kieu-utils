'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { excerpt, type ReadingRange } from '@/lib/reading-room'

export function WorkspaceHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="page-heading source-heading">
      <Link className="text-link" href="/#cong-cu">
        Bàn học Kiều
      </Link>
      <h1>{title}</h1>
      <p>{children}</p>
    </header>
  )
}

export function RangeFields({
  start,
  end,
  change,
}: {
  start: string
  end: string
  change: (start: string, end: string) => void
}) {
  return (
    <div className="source-grid source-grid-two">
      <label>
        Từ dòng
        <input
          type="number"
          min={1}
          step={1}
          value={start}
          required
          onChange={event => change(event.target.value, end)}
        />
      </label>
      <label>
        Đến dòng
        <input
          type="number"
          min={1}
          step={1}
          value={end}
          required
          onChange={event => change(start, event.target.value)}
        />
      </label>
    </div>
  )
}

export function readRange(start: string, end: string): ReadingRange | null {
  if (!/^\d+$/.test(start) || !/^\d+$/.test(end)) return null
  const range = { start: Number(start), end: Number(end) }
  return excerpt(range).length ? range : null
}

export function SourceLines({ range }: { range: ReadingRange }) {
  return (
    <blockquote className="source-lines">
      {excerpt(range).map(line => (
        <div key={line.id}>
          <Link href={`/full?line=${line.id}`} aria-label={`Mở dòng ${line.id} trong toàn văn`}>
            {line.id}
          </Link>
          <span>{line.text}</span>
        </div>
      ))}
    </blockquote>
  )
}

export async function copyText(text: string, setStatus: (message: string) => void) {
  try {
    await navigator.clipboard.writeText(text)
    setStatus('Đã chép vào bộ nhớ tạm.')
  } catch {
    setStatus('Không thể chép. Bạn có thể tải văn bản xuống.')
  }
}
