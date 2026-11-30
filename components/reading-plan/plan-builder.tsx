'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { shiftDay } from '@/lib/gamification'
import {
  firstLine,
  lastLine,
  previewPlan,
  dayLabels,
  dayIsValid,
  limits,
  mondayFirst,
  type Recipe,
} from '@/lib/reading-plan'
import type { ReadingRange } from '@/lib/reading-room'

export function PlanBuilder({
  today,
  range,
  create,
}: {
  today: string
  range: ReadingRange | null
  create: (recipe: Recipe) => boolean
}) {
  const [recipe, setRecipe] = useState<Recipe>(() => ({
    title: 'Lịch đọc của tôi',
    start: range?.start ?? firstLine,
    end: range?.end ?? 40,
    firstDay: today,
    weekdays: [1, 2, 3, 4, 5],
    daysOff: [],
    method: 'pace',
    perDay: 8,
    finish: shiftDay(today, 30),
  }))
  const [rest, setRest] = useState('')
  const [feedback, setFeedback] = useState('')
  const preview = useMemo(() => previewPlan(recipe), [recipe])
  function set<K extends keyof Recipe>(key: K, value: Recipe[K]) {
    setRecipe(current => ({ ...current, [key]: value }))
    setFeedback('')
  }
  return (
    <section className="plan-box">
      <h2>Lập lịch mới</h2>
      <form
        className="plan-form"
        onSubmit={event => {
          event.preventDefault()
          if (!create(recipe))
            setFeedback('Chưa thể lưu lịch. Hãy kiểm tra giới hạn và phần xem trước.')
        }}
      >
        <label>
          Tên lịch đọc
          <input
            required
            maxLength={limits.title}
            value={recipe.title}
            onChange={e => set('title', e.target.value)}
          />
        </label>
        <div className="plan-fields">
          <label>
            Từ dòng
            <input
              type="number"
              min={firstLine}
              max={lastLine}
              required
              value={recipe.start || ''}
              onChange={e => set('start', Number(e.target.value))}
            />
          </label>
          <label>
            Đến dòng
            <input
              type="number"
              min={firstLine}
              max={lastLine}
              required
              value={recipe.end || ''}
              onChange={e => set('end', Number(e.target.value))}
            />
          </label>
          <Button
            type="button"
            variant="outline"
            onClick={() => setRecipe(current => ({ ...current, start: firstLine, end: lastLine }))}
          >
            Chọn toàn bộ bản văn
          </Button>
        </div>
        <label>
          Ngày bắt đầu
          <input
            type="date"
            value={recipe.firstDay}
            required
            onChange={e => set('firstDay', e.target.value)}
          />
        </label>
        <fieldset>
          <legend>Các thứ dành cho việc đọc</legend>
          <div className="plan-actions">
            {mondayFirst.map(d => (
              <label key={d} className="plan-check">
                <input
                  type="checkbox"
                  checked={recipe.weekdays.includes(d)}
                  onChange={e =>
                    set(
                      'weekdays',
                      e.target.checked
                        ? [...recipe.weekdays, d]
                        : recipe.weekdays.filter(n => n !== d)
                    )
                  }
                />
                {dayLabels[d]}
              </label>
            ))}
          </div>
        </fieldset>
        <details>
          <summary>Ngày nghỉ riêng ({recipe.daysOff.length})</summary>
          <div className="plan-fields">
            <label>
              Ngày muốn nghỉ
              <input type="date" value={rest} onChange={e => setRest(e.target.value)} />
            </label>
            <Button
              type="button"
              variant="outline"
              disabled={
                !dayIsValid(rest) ||
                recipe.daysOff.includes(rest) ||
                recipe.daysOff.length >= limits.daysOff
              }
              onClick={() => {
                set('daysOff', [...recipe.daysOff, rest].sort())
                setRest('')
              }}
            >
              Thêm ngày nghỉ
            </Button>
          </div>
          <ul>
            {recipe.daysOff.map(day => (
              <li key={day}>
                {day}{' '}
                <button
                  type="button"
                  className="text-button"
                  aria-label={'Bỏ ngày nghỉ ' + day}
                  onClick={() =>
                    set(
                      'daysOff',
                      recipe.daysOff.filter(d => d !== day)
                    )
                  }
                >
                  Bỏ
                </button>
              </li>
            ))}
          </ul>
        </details>
        <div className="plan-fields">
          <label>
            Cách chia buổi
            <select
              value={recipe.method}
              onChange={e => set('method', e.target.value as Recipe['method'])}
            >
              <option value="pace">Theo số dòng mỗi buổi</option>
              <option value="finish">Chia đều đến hạn đọc</option>
            </select>
          </label>
          {recipe.method === 'pace' ? (
            <label>
              Số dòng mỗi buổi
              <input
                type="number"
                min="1"
                max={limits.lines}
                value={recipe.perDay || ''}
                required
                onChange={e => set('perDay', Number(e.target.value))}
              />
            </label>
          ) : (
            <label>
              Hạn đọc xong
              <input
                type="date"
                required
                min={recipe.firstDay}
                value={recipe.finish}
                onChange={e => set('finish', e.target.value)}
              />
            </label>
          )}
        </div>
        <div className="plan-preview" role="status">
          {preview.error || (
            <>
              <b>{preview.sessions.length} buổi</b> · {preview.sessions[0].date} →{' '}
              {preview.sessions.at(-1)!.date}
              <ul>
                {preview.sessions.slice(0, 3).map(s => (
                  <li key={s.start}>
                    {s.date} · Dòng {s.start}–{s.end}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <Button disabled={Boolean(preview.error)}>Tạo lịch đọc</Button>
        {feedback && <p role="alert">{feedback}</p>}
      </form>
    </section>
  )
}
