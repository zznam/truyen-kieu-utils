'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { excerpt, type ReadingRange } from '@/lib/reading-room'
import { passageText } from '@/lib/kieu'
import {
  changeMark,
  reviewNames,
  scoreFor,
  scoreSummary,
  SCORE_LEVELS,
  type Criterion,
  type Mark,
  type Review,
  type Sample,
  type EditSample,
} from '@/lib/rubric'

function Evidence({
  mark,
  suggested,
  apply,
}: {
  mark: Mark
  suggested: ReadingRange | null
  apply: (r: ReadingRange | null) => void
}) {
  const initial = mark.range ?? suggested
  const [start, setStart] = useState(initial ? String(initial.start) : '')
  const [end, setEnd] = useState(initial ? String(initial.end) : '')
  const range = { start: Number(start), end: Number(end) }
  const lines = excerpt(range)
  return (
    <details>
      <summary>Đối chiếu bản Kiều</summary>
      {mark.range && (
        <p>
          Dẫn chứng đã gắn:{' '}
          <Link
            className="text-link"
            href={'/reading-room?from=' + mark.range.start + '&to=' + mark.range.end}
          >
            Dòng {mark.range.start}–{mark.range.end}
          </Link>
        </p>
      )}
      <div className="rb-fields">
        <label>
          Dòng đầu dẫn chứng
          <input
            inputMode="numeric"
            maxLength={5}
            value={start}
            onChange={e => setStart(e.target.value)}
          />
        </label>
        <label>
          Dòng cuối dẫn chứng
          <input
            inputMode="numeric"
            maxLength={5}
            value={end}
            onChange={e => setEnd(e.target.value)}
          />
        </label>
      </div>
      {lines.length ? (
        <blockquote>{passageText(lines)}</blockquote>
      ) : (
        <p>Chọn từ 1 đến 40 dòng liên tiếp.</p>
      )}
      <div className="rb-actions">
        <Button disabled={!lines.length} variant="outline" onClick={() => apply(range)}>
          Gắn dẫn chứng
        </Button>
        {mark.range && (
          <Button variant="ghost" onClick={() => apply(null)}>
            Bỏ liên kết dẫn chứng
          </Button>
        )}
      </div>
    </details>
  )
}
function LevelPicker({
  criterion,
  mark,
  review,
  apply,
}: {
  criterion: Criterion
  mark: Mark
  review: Review
  apply: (score: number | null) => void
}) {
  if (review === 'agreed') {
    if (mark.a === null || mark.b === null) return <p>Chờ cả hai lượt chấm để điều hòa.</p>
    if (mark.a === mark.b)
      return (
        <p>
          Hai lượt cùng mức {mark.a} — {criterion.levels[mark.a]}.
        </p>
      )
  }
  return (
    <label>
      {review === 'agreed' ? 'Mức thống nhất' : 'Chọn mức cho ' + reviewNames[review]} ·{' '}
      {criterion.label}
      <select
        value={scoreFor(mark, review) ?? ''}
        onChange={e => apply(e.target.value === '' ? null : Number(e.target.value))}
      >
        <option value="">Chưa chấm</option>
        {SCORE_LEVELS.map(n => (
          <option key={n} value={n}>
            {n} — {criterion.levels[n]}
          </option>
        ))}
      </select>
    </label>
  )
}
export function SampleEditor({
  sample,
  edit,
  suggested,
  review,
  setReview,
}: {
  sample: Sample
  edit: EditSample
  suggested: ReadingRange | null
  review: Review
  setReview: (v: Review) => void
}) {
  const summary = scoreSummary(sample, review)
  const differences = sample.marks.filter(m => m.a !== null && m.b !== null && m.a !== m.b)
  const [onlyDifferences, setOnlyDifferences] = useState(false)
  function mark(id: string, recipe: (m: Mark) => Mark) {
    edit(s => changeMark(s, id, recipe))
  }
  const scoringStarted = sample.marks.some(m => m.a !== null || m.b !== null)
  return (
    <section className="rb-panel">
      <h2>Mẫu {sample.code}</h2>
      <p>
        {sample.assignment} · {sample.criteria.length} tiêu chí đã chốt
      </p>
      <label>
        Trích bài làm ẩn danh
        <textarea
          maxLength={2400}
          rows={3}
          readOnly={scoringStarted}
          value={sample.work}
          onChange={e =>
            edit(s =>
              s.marks.some(m => m.a !== null || m.b !== null) ? s : { ...s, work: e.target.value }
            )
          }
        />
      </label>
      {scoringStarted && (
        <small>Bài làm được giữ nguyên khi có điểm. Tạo mẫu khác cho bản sửa.</small>
      )}
      <label>
        Phiên đánh giá
        <select value={review} onChange={e => setReview(e.target.value as Review)}>
          {Object.entries(reviewNames).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <p className="rb-summary">
        {summary.rated}/{summary.total} tiêu chí đã chấm ·{' '}
        {summary.percent === null
          ? 'Chưa có điểm tổng'
          : summary.earned + '/' + summary.maximum + ' điểm có trọng số (' + summary.percent + '%)'}
      </p>
      {review === 'agreed' && (
        <>
          <p>{differences.length} tiêu chí lệch mức giữa hai lượt.</p>
          <label className="rb-check">
            <input
              type="checkbox"
              checked={onlyDifferences}
              onChange={e => setOnlyDifferences(e.target.checked)}
            />
            Chỉ hiện tiêu chí lệch mức
          </label>
        </>
      )}
      {sample.criteria.map(c => {
        const m = sample.marks.find(m => m.id === c.id)!
        if (review === 'agreed' && onlyDifferences && !differences.includes(m)) return null
        return (
          <article className="rb-item" key={c.id}>
            <h3>{c.label}</h3>
            <small>Trọng số {c.weight}</small>
            {review === 'agreed' && (
              <p>
                Lượt A: {m.a ?? 'chưa chấm'} · Lượt B: {m.b ?? 'chưa chấm'}
              </p>
            )}
            <LevelPicker
              criterion={c}
              mark={m}
              review={review}
              apply={v =>
                mark(c.id, old =>
                  review === 'agreed' && (old.a !== m.a || old.b !== m.b)
                    ? old
                    : { ...old, [review]: v }
                )
              }
            />
            <label>
              Nhận xét cho người học · {c.label}
              <textarea
                rows={2}
                maxLength={600}
                value={m.comment}
                onChange={e => mark(c.id, old => ({ ...old, comment: e.target.value }))}
              />
            </label>
            <Evidence
              mark={m}
              suggested={suggested}
              apply={range => mark(c.id, old => ({ ...old, range }))}
            />
          </article>
        )
      })}
      <label>
        Bước tiếp theo cho người học
        <textarea
          rows={2}
          maxLength={800}
          value={sample.response}
          onChange={e => edit(s => ({ ...s, response: e.target.value }))}
        />
      </label>
      <label>
        Ghi chú riêng của giáo viên
        <textarea
          rows={2}
          maxLength={800}
          value={sample.privateNote}
          onChange={e => edit(s => ({ ...s, privateNote: e.target.value }))}
        />
      </label>
    </section>
  )
}
