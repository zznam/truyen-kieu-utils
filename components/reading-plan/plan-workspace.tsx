'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { downloadText } from '@/components/download-text'
import { agendaText, calendarFile } from '@/lib/reading-plan-export'
import {
  dayIsValid,
  doneLines,
  limits,
  listSessions,
  planStats,
  rangeLength,
  rebuildFrom,
  type Plan,
  type PlanChange,
  type Filter,
} from '@/lib/reading-plan'
import { PlanCalendar } from './plan-calendar'
import { SessionDetail } from './session-detail'

const filters: Record<Filter, string> = {
  all: 'Tất cả các buổi',
  today: 'Hôm nay',
  overdue: 'Quá hạn chưa xong',
  upcoming: 'Sắp tới',
  partial: 'Đang đọc dở',
  done: 'Đã hoàn thành',
}
const PAGE = 10
function Recovery({ plan, today, change }: { plan: Plan; today: string; change: PlanChange }) {
  const [from, setFrom] = useState(today),
    [message, setMessage] = useState('')
  const preview = useMemo(() => rebuildFrom(plan, from), [plan, from])
  const changed = preview.sessions.filter((s, i) => s.date !== plan.sessions[i].date)
  const last = [...preview.sessions].sort((a, b) => a.date.localeCompare(b.date)).at(-1)!
  return (
    <details className="plan-box">
      <summary>Xếp lại lịch chưa đọc xong</summary>
      <p>
        Các buổi còn lại sẽ theo thứ tự bản văn, bắt đầu từ ngày bạn chọn. Buổi đã xong giữ nguyên
        ngày.
      </p>
      <label>
        Xếp lại từ ngày
        <input
          type="date"
          value={from}
          onChange={e => {
            setFrom(e.target.value)
            setMessage('')
          }}
        />
      </label>
      <p>
        {changed.length} buổi đổi ngày · Buổi cuối {last.date}
      </p>
      {!!changed.length && (
        <ul>
          {changed.slice(0, 3).map(s => (
            <li key={s.start}>
              Dòng {s.start}–{s.end} · {s.date}
            </li>
          ))}
        </ul>
      )}
      <Button
        variant="outline"
        disabled={!dayIsValid(from) || !changed.length}
        onClick={() => {
          if (window.confirm('Áp dụng ngày mới cho các buổi còn lại?')) {
            const saved = change(current => rebuildFrom(current, from))
            setMessage(saved ? 'Đã cập nhật lịch đọc.' : 'Lịch đã thay đổi.')
          }
        }}
      >
        Áp dụng lịch mới
      </Button>
      {message && <p role="status">{message}</p>}
    </details>
  )
}
export function PlanWorkspace({
  plan,
  today,
  change,
  remove,
}: {
  plan: Plan
  today: string
  change: PlanChange
  remove: () => void
}) {
  const [view, setView] = useState<'list' | 'month'>('list')
  const [filter, setFilter] = useState<Filter>('all'),
    [line, setLine] = useState(''),
    [page, setPage] = useState(0)
  const [pending, setPending] = useState(false)
  const stats = planStats(plan, today)
  const [chosen, setChosen] = useState(() => stats.current?.start ?? plan.sessions[0].start)
  const results = listSessions(plan, filter, today, line)
  const index = Math.min(page, Math.max(0, Math.ceil(results.length / PAGE) - 1))
  const selected = plan.sessions.find(s => s.start === chosen) ?? stats.current ?? plan.sessions[0]
  function open(start: number) {
    setChosen(start)
    requestAnimationFrame(() => document.getElementById('plan-session-title')?.focus())
  }
  return (
    <>
      <section className="plan-box">
        <h2>{plan.title}</h2>
        <p>
          {stats.read}/{stats.total} dòng · {stats.completed}/{plan.sessions.length} buổi đã xong
        </p>
        <progress aria-label="Tiến độ theo dòng" value={stats.read} max={stats.total} />
        <p>{stats.backlog} dòng còn lại từ các buổi quá hạn.</p>
        {stats.current && (
          <Button variant="outline" onClick={() => open(stats.current!.start)}>
            Mở buổi chưa xong gần nhất
          </Button>
        )}
      </section>
      <div className="plan-actions" aria-label="Dạng lịch">
        <Button variant="outline" aria-pressed={view === 'list'} onClick={() => setView('list')}>
          Danh sách buổi đọc
        </Button>
        <Button variant="outline" aria-pressed={view === 'month'} onClick={() => setView('month')}>
          Lịch theo tháng
        </Button>
      </div>
      <div hidden={view !== 'list'}>
        <section className="plan-box">
          <h2>Chương trình đọc</h2>
          <div className="plan-fields">
            <label>
              Hiển thị buổi đọc
              <select
                value={filter}
                onChange={e => {
                  setFilter(e.target.value as Filter)
                  setPage(0)
                }}
              >
                {Object.entries(filters).map(([v, name]) => (
                  <option value={v} key={v}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tìm buổi chứa dòng
              <input
                type="search"
                inputMode="numeric"
                value={line}
                onChange={e => {
                  setLine(e.target.value)
                  setPage(0)
                }}
              />
            </label>
          </div>
          <small role="status">{results.length} buổi phù hợp</small>
          <ol className="plan-list">
            {results.slice(index * PAGE, (index + 1) * PAGE).map(s => (
              <li key={s.start}>
                <button aria-pressed={selected.start === s.start} onClick={() => open(s.start)}>
                  <b>
                    {s.date} · Dòng {s.start}–{s.end}
                  </b>
                  <small>
                    {s.completed
                      ? 'Đã xong'
                      : s.date < today
                        ? 'Quá hạn'
                        : s.date === today
                          ? 'Hôm nay'
                          : 'Đã lên lịch'}{' '}
                    · {doneLines(s)}/{rangeLength(s.start, s.end)} dòng
                  </small>
                </button>
              </li>
            ))}
          </ol>
          {results.length > PAGE && (
            <div className="plan-actions">
              <Button variant="outline" disabled={!index} onClick={() => setPage(index - 1)}>
                Trang trước
              </Button>
              <span>
                {index + 1}/{Math.ceil(results.length / PAGE)}
              </span>
              <Button
                variant="outline"
                disabled={(index + 1) * PAGE >= results.length}
                onClick={() => setPage(index + 1)}
              >
                Trang sau
              </Button>
            </div>
          )}
        </section>
      </div>
      <div hidden={view !== 'month'}>
        <PlanCalendar plan={plan} today={today} open={open} />
      </div>
      <SessionDetail key={selected.start} session={selected} today={today} change={change} />
      <Recovery plan={plan} today={today} change={change} />
      <details className="plan-box">
        <summary>Xuất lịch đọc</summary>
        <p>
          Tệp lịch tạo sự kiện cả ngày. Bản xuất gồm ngày và dẫn nguồn. Ghi chú riêng ở lại trong
          trình duyệt.
        </p>
        <label className="plan-check">
          <input type="checkbox" checked={pending} onChange={e => setPending(e.target.checked)} />
          Chỉ xuất sự kiện chưa hoàn thành
        </label>
        <div className="plan-actions">
          <Button
            variant="outline"
            disabled={pending && stats.completed === plan.sessions.length}
            onClick={() =>
              downloadText(
                calendarFile(plan, pending, new Date(), location.origin),
                'lich-doc-kieu.ics',
                'text/calendar;charset=utf-8'
              )
            }
          >
            Tải lịch iCalendar
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              downloadText(agendaText(plan), 'chuong-trinh-doc.txt', 'text/plain;charset=utf-8')
            }
          >
            Tải chương trình văn bản
          </Button>
        </div>
      </details>
      <details className="plan-box">
        <summary>Quản lý lịch đọc</summary>
        <form
          key={plan.title}
          onSubmit={e => {
            e.preventDefault()
            const title = String(new FormData(e.currentTarget).get('title')).trim()
            if (title) change(p => ({ ...p, title }))
          }}
        >
          <label>
            Tên mới cho lịch
            <input name="title" maxLength={limits.title} required defaultValue={plan.title} />
          </label>
          <Button variant="outline">Đổi tên lịch</Button>
        </form>
        <Button variant="ghost" onClick={remove}>
          Xóa lịch đọc
        </Button>
      </details>
    </>
  )
}
