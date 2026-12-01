import { useState } from 'react'
import { downloadText } from '@/components/download-text'
import { citeRange, type Essay } from '@/lib/essay'
import {
  argumentOutline,
  blockTitle,
  essayReview,
  manuscript,
  proseLength,
} from '@/lib/essay-review'

export function ReviewPanel({ essay, open }: { essay: Essay; open: (id: string) => void }) {
  const [notes, setNotes] = useState<'end' | 'inline'>('end')
  const [format, setFormat] = useState<'paper' | 'outline'>('paper')
  const [message, setMessage] = useState('')
  const issues = essayReview(essay)
  const length = proseLength(essay)
  const text = format === 'paper' ? manuscript(essay, notes) : argumentOutline(essay)
  function go(id: string) {
    requestAnimationFrame(() => {
      const target = document.getElementById(id)
      target?.focus()
      target?.scrollIntoView({ block: 'center' })
    })
  }
  return (
    <>
      <details className="es-panel">
        <summary>Soát lập luận và dẫn chứng ({issues.length})</summary>
        <p>
          {essay.blocks.filter(b => b.reviewed).length}/{essay.blocks.length} luận đoạn đã soát ·{' '}
          {length.authored} tiếng tự viết · {length.quoted} tiếng trích dẫn.
        </p>
        {essay.goal > 0 && (
          <p>
            {length.authored >= essay.goal
              ? `Đã đạt mục tiêu ${essay.goal} tiếng tự viết.`
              : `Còn ${essay.goal - length.authored} tiếng tự viết để đạt mục tiêu.`}
          </p>
        )}
        <ul className="es-issues">
          {issues.map(issue => {
            const section = essay.blocks.find(b => b.id === issue.section)
            const source = essay.quotes.find(q => q.id === issue.source)
            if (section)
              return (
                <li key={section.id + issue.text}>
                  <button
                    className="text-button"
                    onClick={() => {
                      open(section.id)
                      go('es-editor')
                    }}
                  >
                    {blockTitle(section)} · {issue.text}
                  </button>
                </li>
              )
            if (source)
              return (
                <li key={source.id + issue.text}>
                  {citeRange(source)} · {issue.text}
                </li>
              )
            return <li key={issue.text}>{issue.text}</li>
          })}
        </ul>
        {!issues.length && <p>Đã đủ các thành phần trong bảng soát cấu trúc.</p>}
      </details>
      <details className="es-panel">
        <summary>Bản đọc và xuất bài</summary>
        <div className="es-fields">
          <label>
            Bản cần xem
            <select value={format} onChange={e => setFormat(e.target.value as typeof format)}>
              <option value="paper">Bài văn hoàn chỉnh</option>
              <option value="outline">Dàn ý biên tập</option>
            </select>
          </label>
          {format === 'paper' && (
            <label>
              Cách dẫn nguồn
              <select value={notes} onChange={e => setNotes(e.target.value as typeof notes)}>
                <option value="end">Chú thích cuối bài</option>
                <option value="inline">Số dòng ngay sau câu trích</option>
              </select>
            </label>
          )}
        </div>
        <pre className="es-preview">{text}</pre>
        <div className="es-actions">
          <button
            className="button secondary"
            onClick={() =>
              downloadText(
                text,
                format === 'paper' ? 'bai-lap-luan.txt' : 'dan-y.txt',
                'text/plain;charset=utf-8'
              )
            }
          >
            Tải {format === 'paper' ? 'bài văn' : 'dàn ý'} TXT
          </button>
          <button
            className="text-button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text)
                setMessage('Đã chép bản đang xem.')
              } catch {
                setMessage('Không chép được. Bạn có thể tải tệp TXT.')
              }
            }}
          >
            Chép bản đang xem
          </button>
        </div>
        <p role="status">{message}</p>
      </details>
    </>
  )
}
