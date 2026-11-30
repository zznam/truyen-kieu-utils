'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { topics } from '@/lib/kieu'
import { useLibrary } from '@/components/library-provider'
import {
  activityNames,
  defaultRecipe,
  eligiblePairs,
  firstLine,
  generateWorksheet,
  lastLine,
  type Activity,
  type Worksheet,
  type WorksheetRecipe,
} from '@/lib/classroom'

const presets: { name: string; kinds: Activity[] }[] = [
  { name: 'Luyện thuộc', kinds: ['cloze', 'continuation', 'order', 'accents'] },
  { name: 'Đọc gần', kinds: ['rhyme', 'rhythm', 'diction', 'evidence'] },
  { name: 'Tập viết', kinds: ['paraphrase', 'evidence', 'respond'] },
]

export function RecipeForm({ onGenerate }: { onGenerate: (sheet: Worksheet) => void }) {
  const { library, ready } = useLibrary()
  const [recipe, setRecipe] = useState(defaultRecipe)
  const [start, setStart] = useState(String(firstLine))
  const [end, setEnd] = useState(String(lastLine))
  const [count, setCount] = useState(String(defaultRecipe.count))
  const [error, setError] = useState('')
  function set<K extends keyof WorksheetRecipe>(key: K, value: WorksheetRecipe[K]) {
    setRecipe(previous => ({ ...previous, [key]: value }))
  }
  const { topic, savedOnly, keyword } = recipe
  const pool = useMemo(
    () =>
      eligiblePairs(
        {
          ...defaultRecipe,
          topic,
          savedOnly,
          keyword,
          range: [Number(start), Number(end)],
        },
        library.saved
      ),
    [topic, savedOnly, keyword, start, end, library.saved]
  )
  function generate(event: FormEvent) {
    event.preventDefault()
    const next = generateWorksheet({ ...recipe, count: Number(count) }, pool)
    if (!next) {
      setError('Hãy chọn ít nhất một dạng bài và một phạm vi có cặp lục bát.')
      return
    }
    setError('')
    onGenerate(next)
  }
  return (
    <form className="classroom-form classroom-panel" onSubmit={generate}>
      <h2>Soạn phiếu</h2>
      <label>
        Tiêu đề phiếu
        <input maxLength={100} value={recipe.title} onChange={e => set('title', e.target.value)} />
      </label>
      <details open>
        <summary>Chọn ngữ liệu</summary>
        <div className="classroom-fields">
          <label>
            Chủ đề
            <select value={topic} onChange={e => set('topic', e.target.value)}>
              {topics.map(t => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Từ hoặc cụm từ
            <input
              type="search"
              value={keyword}
              maxLength={100}
              onChange={e => set('keyword', e.target.value)}
            />
          </label>
          <div className="classroom-row">
            <label>
              Từ dòng
              <input
                type="number"
                min={firstLine}
                max={lastLine}
                required
                value={start}
                onChange={e => setStart(e.target.value)}
              />
            </label>
            <label>
              Đến dòng
              <input
                type="number"
                min={Number(start) || firstLine}
                max={lastLine}
                required
                value={end}
                onChange={e => setEnd(e.target.value)}
              />
            </label>
          </div>
          <label className="classroom-check">
            <input
              type="checkbox"
              checked={savedOnly}
              onChange={e => set('savedOnly', e.target.checked)}
            />{' '}
            Chỉ lấy từ dấu trang của tôi
          </label>
          <p className="small" role="status">
            {pool.length} cặp lục bát phù hợp.
          </p>
        </div>
      </details>
      <fieldset>
        <legend>Dạng bài</legend>
        <div className="classroom-actions">
          {presets.map(preset => (
            <button
              type="button"
              className="button secondary small"
              key={preset.name}
              onClick={() => set('kinds', preset.kinds)}
            >
              {preset.name}
            </button>
          ))}
        </div>
        <div className="classroom-kinds">
          {(Object.keys(activityNames) as Activity[]).map(kind => (
            <label key={kind} className="classroom-check">
              <input
                type="checkbox"
                checked={recipe.kinds.includes(kind)}
                onChange={e =>
                  set(
                    'kinds',
                    e.target.checked
                      ? [...recipe.kinds, kind]
                      : recipe.kinds.filter(k => k !== kind)
                  )
                }
              />{' '}
              {activityNames[kind]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="classroom-row">
        <label>
          Số bài tối đa
          <input
            type="number"
            min={1}
            max={16}
            required
            value={count}
            onChange={e => setCount(e.target.value)}
          />
        </label>
        <label>
          Mã đề
          <input maxLength={40} value={recipe.seed} onChange={e => set('seed', e.target.value)} />
        </label>
      </div>
      <label className="classroom-check">
        <input
          type="checkbox"
          checked={recipe.sourceOrder}
          onChange={e => set('sourceOrder', e.target.checked)}
        />{' '}
        Xếp theo thứ tự bản văn
      </label>
      <label>
        Lời dặn chung
        <textarea
          maxLength={600}
          rows={2}
          value={recipe.instruction}
          onChange={e => set('instruction', e.target.value)}
        />
      </label>
      <p className="small">
        Mỗi cặp chỉ xuất hiện một lần. Các dạng bài lần lượt được dùng theo thứ tự đã chọn.
      </p>
      {error && <p role="alert">{error}</p>}
      <button className="button primary" type="submit" disabled={!ready}>
        Tạo phiếu từ lựa chọn
      </button>
    </form>
  )
}
