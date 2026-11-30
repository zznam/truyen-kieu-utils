import { useState } from 'react'
import { MAX_VERSIONS, type Draft } from '@/lib/workshop'
import { changedLines } from '@/lib/workshop-analysis'

export function DraftHistory({
  draft,
  atCapacity,
  onSave,
  onFork,
  onDelete,
}: {
  draft: Draft
  atCapacity: boolean
  onSave: (label: string) => boolean
  onFork: (id: string) => void
  onDelete: (id: string) => void
}) {
  const [name, setName] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const selected = draft.versions.find(item => item.id === selectedId) ?? draft.versions[0]
  const differences = selected ? changedLines(selected.body, draft.body) : []
  return (
    <details className="workshop-panel">
      <summary>
        Các lần sửa ({draft.versions.length}/{MAX_VERSIONS})
      </summary>
      <p>Giữ lại lời thơ ở từng lần sửa để đối chiếu hoặc viết tiếp thành một bài riêng.</p>
      <form
        className="workshop-fields"
        onSubmit={event => {
          event.preventDefault()
          if (onSave(name)) {
            setName('')
            setSelectedId('')
          }
        }}
      >
        <label>
          Tên lần sửa
          <input
            value={name}
            maxLength={60}
            onChange={event => setName(event.target.value)}
            placeholder="Ví dụ: trước khi sửa đoạn kết"
          />
        </label>
        <button
          className="button secondary"
          disabled={!name.trim() || !draft.body.trim() || draft.versions.length >= MAX_VERSIONS}
        >
          Ghi lại lời thơ
        </button>
      </form>
      {selected && (
        <>
          <label>
            Đối chiếu với lần sửa
            <select value={selected.id} onChange={event => setSelectedId(event.target.value)}>
              {draft.versions.map(item => (
                <option key={item.id} value={item.id}>
                  {item.label} · {new Date(item.savedAt).toLocaleString('vi-VN')}
                </option>
              ))}
            </select>
          </label>
          <p>
            {differences.length
              ? `${differences.length} dòng khác theo vị trí.`
              : 'Lời thơ trùng với lần sửa này.'}
          </p>
          {differences.length > 0 && (
            <div className="workshop-diff">
              {differences.map(line => (
                <article key={line.number}>
                  <h3>Dòng {line.number}</h3>
                  <p>
                    <strong>Đã lưu</strong> {line.before ?? '—'}
                  </p>
                  <p>
                    <strong>Hiện tại</strong> {line.after ?? '—'}
                  </p>
                </article>
              ))}
            </div>
          )}
          <div className="workshop-actions">
            <button
              className="button secondary"
              disabled={atCapacity}
              onClick={() => onFork(selected.id)}
            >
              Viết tiếp từ lần sửa này
            </button>
            <button
              className="text-button"
              onClick={() => {
                if (window.confirm(`Xóa lần sửa “${selected.label}”?`)) onDelete(selected.id)
              }}
            >
              Xóa lần sửa
            </button>
          </div>
        </>
      )}
    </details>
  )
}
