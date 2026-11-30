'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { anthologyPassage, sourceRange, type Anthology, type BookChange } from '@/lib/anthologies'

export function BookReader({
  book,
  change,
  close,
}: {
  book: Anthology
  change: (recipe: BookChange) => boolean
  close: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus()
  }, [])
  const [notes, setNotes] = useState(false)
  const index = Math.max(
    0,
    book.entries.findIndex(entry => entry.source === book.position)
  )
  const entry = book.entries[index]
  function go(source: number) {
    change(current =>
      current.entries.some(item => item.source === source)
        ? { ...current, position: source }
        : current
    )
  }
  return (
    <section className="anth-reader anth-card">
      <div className="anth-screen">
        <div className="anth-actions">
          <Button variant="outline" onClick={close}>
            Về bàn biên tập
          </Button>
          <Button variant="ghost" onClick={() => window.print()}>
            In toàn tuyển tập
          </Button>
        </div>
        <h2 ref={heading} tabIndex={-1}>
          {book.title}
        </h2>
        {book.preface && <p className="anth-preface">{book.preface}</p>}
        <label>
          Mở đoạn trong mục lục
          <select value={entry.source} onChange={event => go(Number(event.target.value))}>
            {book.entries.map((item, i) => (
              <option value={item.source} key={item.source}>
                {i + 1}. {item.title || anthologyPassage(item.source)[0].text}
              </option>
            ))}
          </select>
        </label>
        <div className="anth-page" aria-live="polite">
          <small>
            Đoạn {index + 1} / {book.entries.length}
          </small>
          {entry.title && <h3>{entry.title}</h3>}
          <blockquote>
            {anthologyPassage(entry.source).map(line => (
              <p key={line.id}>{line.text}</p>
            ))}
          </blockquote>
          <Link className="text-button" href={`/full?line=${entry.source}`}>
            Nguyễn Du, Truyện Kiều · dòng {sourceRange(entry.source)}, bản văn trong ứng dụng ↗
          </Link>
          {notes && entry.note && <p className="anth-note">{entry.note}</p>}
        </div>
        <div className="anth-actions">
          <Button
            variant="outline"
            disabled={!index}
            onClick={() => go(book.entries[index - 1].source)}
          >
            Đoạn trước
          </Button>
          <Button
            variant="outline"
            disabled={index === book.entries.length - 1}
            onClick={() => go(book.entries[index + 1].source)}
          >
            Đoạn tiếp
          </Button>
          <Button variant="ghost" aria-pressed={notes} onClick={() => setNotes(!notes)}>
            {notes ? 'Ẩn ghi chú riêng' : 'Hiện ghi chú riêng'}
          </Button>
        </div>
      </div>
    </section>
  )
}

export function PrintEdition({ book }: { book: Anthology }) {
  return (
    <div className="anth-print">
      <h1>{book.title}</h1>
      {book.preface && <p>{book.preface}</p>}
      {book.entries.map(item => (
        <article key={item.source}>
          {item.title && <h2>{item.title}</h2>}
          <blockquote>
            {anthologyPassage(item.source).map(line => (
              <p key={line.id}>{line.text}</p>
            ))}
          </blockquote>
          <small>
            Nguyễn Du, Truyện Kiều · dòng {sourceRange(item.source)}, bản văn trong ứng dụng
          </small>
        </article>
      ))}
    </div>
  )
}
