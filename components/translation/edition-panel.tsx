import { useState } from 'react'
import { downloadText } from '@/components/download-text'
import {
  editionRows,
  editionText,
  sourceCredit,
  translationMemory,
  translatorCredit,
} from '@/lib/translation-edition'
import type { TranslationProject } from '@/lib/translation'

export function EditionPanel({ project }: { project: TranslationProject }) {
  const [approvedOnly, setApprovedOnly] = useState(false)
  const [parallel, setParallel] = useState(true)
  const rows = editionRows(project, approvedOnly)
  return (
    <details className="tr-panel">
      <summary>Ấn bản và bộ nhớ dịch</summary>
      <div className="tr-actions">
        <label className="tr-check">
          <input
            type="checkbox"
            checked={approvedOnly}
            onChange={e => setApprovedOnly(e.target.checked)}
          />{' '}
          Chỉ xuất dòng đã duyệt
        </label>
        <label className="tr-check">
          <input type="checkbox" checked={parallel} onChange={e => setParallel(e.target.checked)} />{' '}
          In kèm nguyên tác trong TXT
        </label>
      </div>
      <p>
        {rows.length}/{project.segments.length} dòng có bản dùng trong ấn bản này.
      </p>
      <div className="tr-preview">
        <h3>{project.name}</h3>
        <p>{translatorCredit(project)}</p>
        <small>{sourceCredit}</small>
        {rows.map(row => (
          <article key={row.line}>
            <strong>Dòng {row.line}</strong>
            {parallel && <p lang="vi">{row.source}</p>}
            <p lang={project.language}>{row.target}</p>
          </article>
        ))}
      </div>
      <div className="tr-actions">
        <button
          className="button secondary"
          disabled={!rows.length}
          onClick={() =>
            downloadText(
              editionText(project, approvedOnly, parallel),
              'ban-dich.txt',
              'text/plain;charset=utf-8'
            )
          }
        >
          Tải ấn bản TXT
        </button>
        <button
          className="button secondary"
          disabled={!rows.length}
          onClick={() =>
            downloadText(
              translationMemory(project, approvedOnly),
              'bo-nho-dich.tmx',
              'application/xml;charset=utf-8'
            )
          }
        >
          Tải bộ nhớ dịch TMX
        </button>
      </div>
    </details>
  )
}
