import { useState } from 'react'
import { validateSettings, type Settings } from '@/lib/word-patterns'

export function PatternSettings({
  initial,
  apply,
}: {
  initial: Settings
  apply: (next: Settings) => void
}) {
  const [size, setSize] = useState(initial.size)
  const [hole, setHole] = useState(initial.hole)
  const [contrast, setContrast] = useState(false)
  const [error, setError] = useState('')
  return (
    <form
      className="patterns-card"
      onSubmit={e => {
        e.preventDefault()
        const fields = new FormData(e.currentTarget)
        function readRange(side: string) {
          return {
            start: Number(fields.get('start' + side)),
            end: Number(fields.get('end' + side)),
          }
        }
        const next = { a: readRange('A'), b: contrast ? readRange('B') : null, size, hole }
        const issue = validateSettings(next)
        setError(issue)
        if (!issue) apply(next)
      }}
    >
      <h2>Chọn ngữ liệu</h2>
      <div className="patterns-fields">
        <label>
          Đoạn A từ dòng
          <input type="number" name="startA" required defaultValue={initial.a.start} />
        </label>
        <label>
          Đoạn A đến dòng
          <input type="number" name="endA" required defaultValue={initial.a.end} />
        </label>
        <label>
          Độ dài cụm
          <select
            value={size}
            onChange={e => {
              const n = Number(e.target.value)
              setSize(n)
              if (hole >= n) setHole(0)
            }}
          >
            {[2, 3, 4, 5].map(n => (
              <option value={n} key={n}>
                {n} tiếng
              </option>
            ))}
          </select>
        </label>
        <label>
          Kiểu mẫu
          <select value={hole} onChange={e => setHole(Number(e.target.value))}>
            <option value="0">Cụm cố định</option>
            {Array.from({ length: size - 2 }, (_, index) => (
              <option key={index} value={index + 2}>
                Thay tiếng thứ {index + 2} bằng □
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="patterns-note">
        Mẫu giữ nguyên dấu tiếng Việt. Với cụm dài từ ba tiếng, ô □ gom những cụm chỉ khác nhau ở
        một vị trí giữa.
      </p>
      <label className="patterns-check">
        <input type="checkbox" checked={contrast} onChange={e => setContrast(e.target.checked)} />
        So với đoạn B
      </label>
      <div className="patterns-fields" hidden={!contrast}>
        <label>
          Đoạn B từ dòng
          <input
            type="number"
            name="startB"
            required={contrast}
            disabled={!contrast}
            defaultValue="1"
          />
        </label>
        <label>
          Đoạn B đến dòng
          <input
            type="number"
            name="endB"
            required={contrast}
            disabled={!contrast}
            defaultValue="40"
          />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      <div>
        <button className="button primary">Lập danh mục</button>
      </div>
    </form>
  )
}
