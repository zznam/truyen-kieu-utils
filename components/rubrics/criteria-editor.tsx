'use client'

import { Button } from '@/components/ui/button'
import {
  makeCriterion,
  removeConfirmedCriterion,
  RUBRIC_LIMITS,
  SCORE_LEVELS,
  type Criterion,
  type EditDesk,
  type RubricDesk,
} from '@/lib/rubric'

export function CriteriaEditor({
  desk,
  edit,
  notify,
}: {
  desk: RubricDesk
  edit: EditDesk
  notify: (message: string) => void
}) {
  function change(id: string, recipe: (c: Criterion) => Criterion) {
    edit(d => ({ ...d, criteria: d.criteria.map(c => (c.id === id ? recipe(c) : c)) }))
  }
  return (
    <section className="rb-panel">
      <h2>Thiết kế tiêu chí</h2>
      <label>
        Tên bảng tiêu chí
        <input
          maxLength={100}
          value={desk.title}
          onChange={e => edit(d => ({ ...d, title: e.target.value }))}
        />
      </label>
      <p>Thay đổi áp dụng cho các mẫu tạo sau lần sửa này.</p>
      {desk.criteria.map((c, i) => (
        <details key={c.id}>
          <summary>
            {i + 1}. {c.label || 'Tiêu chí chưa đặt tên'} · trọng số {c.weight}
          </summary>
          <label>
            Tên tiêu chí {i + 1}
            <input
              maxLength={100}
              value={c.label}
              onChange={e => change(c.id, old => ({ ...old, label: e.target.value }))}
            />
          </label>
          <label>
            Trọng số {i + 1}
            <select
              value={c.weight}
              onChange={e => change(c.id, old => ({ ...old, weight: Number(e.target.value) }))}
            >
              {Array.from({ length: 10 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
          {SCORE_LEVELS.map(level => (
            <label key={level}>
              Mô tả mức {level}
              <input
                maxLength={140}
                value={c.levels[level]}
                onChange={e =>
                  change(c.id, old => {
                    const levels: Criterion['levels'] = [...old.levels]
                    levels[level] = e.target.value
                    return { ...old, levels }
                  })
                }
              />
            </label>
          ))}
          <div className="rb-actions">
            <Button
              variant="outline"
              disabled={!i}
              onClick={() =>
                edit(d => {
                  const pos = d.criteria.findIndex(x => x.id === c.id)
                  if (pos < 1) return d
                  const items = [...d.criteria]
                  ;[items[pos - 1], items[pos]] = [items[pos], items[pos - 1]]
                  return { ...d, criteria: items }
                })
              }
            >
              Đưa lên trước
            </Button>
            <Button
              variant="ghost"
              disabled={desk.criteria.length === 1}
              onClick={() => {
                if (!window.confirm('Bỏ tiêu chí này khỏi bảng thiết kế?')) return
                if (!edit(d => removeConfirmedCriterion(d, c)))
                  notify('Chưa bỏ tiêu chí. Hãy kiểm tra nội dung mới và số tiêu chí còn lại.')
              }}
            >
              Bỏ tiêu chí
            </Button>
          </div>
        </details>
      ))}
      <Button
        variant="outline"
        disabled={desk.criteria.length >= RUBRIC_LIMITS.criteria}
        onClick={() => {
          const id = crypto.randomUUID()
          edit(d => ({ ...d, criteria: [...d.criteria, makeCriterion(id)] }))
        }}
      >
        Thêm tiêu chí
      </Button>
    </section>
  )
}
