import { useState } from 'react'
import { excerpt } from '@/lib/reading-room'
import {
  hasSourceTerm,
  setTerm,
  TERM_LIMIT,
  TERM_LENGTH,
  type EditProject,
  type TranslationProject,
} from '@/lib/translation'

export function GlossaryPanel({
  project,
  edit,
  jump,
}: {
  project: TranslationProject
  edit: EditProject
  jump: (id: number) => void
}) {
  const [source, setSource] = useState('')
  const [target, setTarget] = useState('')
  const [message, setMessage] = useState('')
  const lines = excerpt(project)
  return (
    <details className="tr-panel">
      <summary>
        Thuật ngữ của bản dịch ({project.terms.length}/{TERM_LIMIT})
      </summary>
      <p>
        Chọn một từ hoặc cụm từ có trong đoạn thơ. Lưu lại cùng cụm nguồn để đổi cách dịch ưu tiên.
      </p>
      <form
        className="tr-fields"
        onSubmit={e => {
          e.preventDefault()
          const saved = edit(current => setTerm(current, source, target))
          setMessage(
            saved
              ? 'Đã lưu cách dịch ưu tiên.'
              : 'Kiểm tra cụm nguồn trong đoạn thơ và sức chứa bảng thuật ngữ.'
          )
          if (saved) {
            setSource('')
            setTarget('')
          }
        }}
      >
        <label>
          Cụm từ tiếng Việt
          <input
            required
            maxLength={TERM_LENGTH}
            value={source}
            onChange={e => setSource(e.target.value)}
          />
        </label>
        <label>
          Cách dịch ưu tiên
          <input
            required
            maxLength={TERM_LENGTH}
            value={target}
            onChange={e => setTarget(e.target.value)}
          />
        </label>
        <button className="button secondary">Lưu thuật ngữ</button>
      </form>
      <p role="status">{message}</p>
      {project.terms.map(term => (
        <article className="tr-rule" key={term.source}>
          <h3>
            {term.source} · <span lang={project.language}>{term.target}</span>
          </h3>
          <div className="tr-actions">
            {lines
              .filter(line => hasSourceTerm(line.text, term.source))
              .map(line => (
                <button key={line.id} className="text-button" onClick={() => jump(line.id)}>
                  Tới dòng {line.id}
                </button>
              ))}
            <button
              className="text-button"
              onClick={() => {
                setSource(term.source)
                setTarget(term.target)
              }}
            >
              Sửa cách dịch {term.source}
            </button>
            <button
              className="text-button"
              onClick={() => {
                if (window.confirm(`Xóa thuật ngữ “${term.source}”?`))
                  edit(current => ({
                    ...current,
                    terms: current.terms.filter(item => item.source !== term.source),
                  }))
              }}
            >
              Xóa thuật ngữ {term.source}
            </button>
          </div>
        </article>
      ))}
    </details>
  )
}
