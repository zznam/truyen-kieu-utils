import { useState } from 'react'
import { excerpt, MAX_EXCERPT_LINES, type ReadingRange } from '@/lib/reading-room'
import { makeProject, type TranslationProject } from '@/lib/translation'

export function ProjectForm({
  suggested,
  empty,
  full,
  onAdd,
  setMessage,
}: {
  suggested: ReadingRange | null
  empty: boolean
  full: boolean
  onAdd: (project: TranslationProject) => boolean
  setMessage: (message: string) => void
}) {
  const [name, setName] = useState('')
  const [language, setLanguage] = useState('en')
  const [start, setStart] = useState(String(suggested?.start ?? 1))
  const [end, setEnd] = useState(String(suggested?.end ?? 2))
  const preview = excerpt({ start: Number(start), end: Number(end) })
  return (
    <details open={!!suggested || empty || undefined}>
      <summary>Lập dự án từ đoạn thơ</summary>
      <form
        className="tr-form"
        onSubmit={e => {
          e.preventDefault()
          const candidate = makeProject(
            crypto.randomUUID(),
            name,
            language,
            Number(start),
            Number(end)
          )
          if (!candidate) {
            setMessage('Kiểm tra tên, mã ngôn ngữ đích và hai số dòng theo bản văn.')
            return
          }
          if (onAdd(candidate)) setName('')
        }}
      >
        <label>
          Tên dự án mới
          <input required maxLength={100} value={name} onChange={e => setName(e.target.value)} />
        </label>
        <label>
          Mã ngôn ngữ đích
          <input
            required
            maxLength={40}
            list="tr-languages"
            value={language}
            onChange={e => setLanguage(e.target.value)}
          />
        </label>
        <datalist id="tr-languages">
          {['en', 'fr', 'ja', 'de', 'zh-Hans', 'ko', 'es', 'ru'].map(code => (
            <option key={code} value={code} />
          ))}
        </datalist>
        <div className="tr-fields">
          <label>
            Dòng đầu
            <input
              type="number"
              required
              min="1"
              value={start}
              onChange={e => setStart(e.target.value)}
            />
          </label>
          <label>
            Dòng cuối
            <input
              type="number"
              required
              min="1"
              value={end}
              onChange={e => setEnd(e.target.value)}
            />
          </label>
        </div>
        {preview.length > 0 ? (
          <p className="tr-caption">
            {preview.length} dòng · {preview[0].text}
            {preview.length > 1 && ` … ${preview.at(-1)?.text}`}
          </p>
        ) : (
          <p>Chọn đoạn hợp lệ dài tối đa {MAX_EXCERPT_LINES} dòng theo bản văn.</p>
        )}
        <button className="button primary" disabled={full || !preview.length}>
          Mở dự án mới
        </button>
      </form>
    </details>
  )
}
