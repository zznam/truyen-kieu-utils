'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { excerpt } from '@/lib/reading-room'
import {
  annotate,
  doneLines,
  limits,
  nextLine,
  recordProgress,
  reschedule,
  type PlanChange,
  type Session,
} from '@/lib/reading-plan'

export function SessionDetail({
  session,
  today,
  change,
}: {
  session: Session
  today: string
  change: PlanChange
}) {
  const [message, setMessage] = useState('')
  const [noteDraft, setNoteDraft] = useState<{ base: string; text: string } | null>(null)
  const noteConflict = noteDraft !== null && noteDraft.base !== session.note
  const lines = excerpt(session)
  const next = nextLine(session)
  return (
    <section className="plan-box plan-session" aria-labelledby="plan-session-title">
      <small>
        {session.date} · {doneLines(session)} / {lines.length} dòng đã đọc
      </small>
      <h2 id="plan-session-title" tabIndex={-1}>
        Buổi đọc dòng {session.start}–{session.end}
      </h2>
      {session.completed && <p>Đã đọc xong ngày {session.completed}.</p>}
      <blockquote>{lines[0].text}</blockquote>
      <div className="plan-actions">
        <Link
          className="text-button"
          href={`/full?line=${next}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Đọc từ dòng {next} ↗
        </Link>
        <Link
          className="text-button"
          href={`/reading-room?from=${session.start}&to=${session.end}&at=${next}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Mở đoạn trong phòng đọc ↗
        </Link>
      </div>
      <div className="plan-fields">
        <form
          key={String(session.through)}
          onSubmit={e => {
            e.preventDefault()
            const through = String(new FormData(e.currentTarget).get('through'))
            change(p => recordProgress(p, session.start, through ? Number(through) : null, today))
            setMessage('Đã cập nhật vị trí đọc.')
          }}
        >
          <label>
            Dòng cuối đã đọc
            <select name="through" defaultValue={session.through ?? ''}>
              <option value="">Chưa đọc</option>
              {lines.map(line => (
                <option key={line.id} value={line.id}>
                  {line.id} · {line.text}
                </option>
              ))}
            </select>
          </label>
          <Button variant="outline">Lưu vị trí dừng</Button>
        </form>
        <div>
          <Button
            onClick={() => {
              change(p =>
                recordProgress(p, session.start, session.completed ? null : session.end, today)
              )
              setMessage('')
            }}
          >
            {session.completed ? 'Đánh dấu chưa đọc' : 'Hoàn thành buổi đọc'}
          </Button>
        </div>
      </div>
      <details>
        <summary>Ghi chú riêng cho buổi đọc</summary>
        <form
          onSubmit={e => {
            e.preventDefault()
            if (!noteDraft || noteConflict) return
            if (change(p => annotate(p, session.start, noteDraft.text, noteDraft.base))) {
              setNoteDraft(null)
              setMessage('Đã lưu ghi chú riêng.')
            } else {
              setMessage('Ghi chú đã thay đổi. Hãy đối chiếu với bản mới nhất trước khi lưu.')
            }
          }}
        >
          <label>
            Ghi chú buổi đọc
            <textarea
              rows={3}
              maxLength={limits.note}
              value={noteDraft?.text ?? session.note}
              onChange={e => {
                const text = e.target.value,
                  base = noteDraft?.base ?? session.note
                setNoteDraft(text === session.note ? null : { base, text })
                setMessage('')
              }}
            />
          </label>
          {noteConflict && (
            <div role="status" className="plan-preview">
              <p>Ghi chú đã đổi ở thẻ khác. Bản nháp của bạn vẫn ở ô trên.</p>
              <p>Ghi chú mới nhất · {session.note || '(trống)'}</p>
              <div className="plan-actions">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setNoteDraft(null)
                    setMessage('Đã mở ghi chú mới nhất.')
                  }}
                >
                  Dùng ghi chú mới nhất
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setNoteDraft({ base: session.note, text: noteDraft.text })
                    setMessage('Kiểm tra bản nháp trước khi lưu.')
                  }}
                >
                  Giữ bản nháp để sửa tiếp
                </Button>
              </div>
            </div>
          )}
          <Button variant="outline" disabled={!noteDraft || noteConflict}>
            Lưu ghi chú
          </Button>
        </form>
      </details>
      {!session.completed && (
        <details>
          <summary>Chuyển buổi sang ngày khác</summary>
          <form
            key={session.date}
            onSubmit={e => {
              e.preventDefault()
              const day = String(new FormData(e.currentTarget).get('day'))
              const saved = change(p => reschedule(p, session.start, day))
              setMessage(
                saved
                  ? 'Đã dời buổi đọc.'
                  : 'Chọn một ngày đọc khác còn trống, ngoài các ngày nghỉ.'
              )
            }}
          >
            <label>
              Ngày đọc thay thế
              <input type="date" name="day" required defaultValue={session.date} />
            </label>
            <Button variant="outline">Dời buổi đọc</Button>
          </form>
        </details>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  )
}
