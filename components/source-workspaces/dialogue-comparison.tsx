'use client'

import Link from 'next/link'
import { useState } from 'react'
import { downloadText } from '@/components/download-text'
import {
  compareDialogue,
  dialogueComparisonText,
  type DialogueProject,
} from '@/lib/dialogue-annotation'

export function DialogueComparison({
  project,
  alternatives,
}: {
  project: DialogueProject
  alternatives: DialogueProject[]
}) {
  const [id, setId] = useState('')
  const [differencesOnly, setDifferencesOnly] = useState(true)
  const alternate = alternatives.find(item => item.id === id)
  const rows = alternate ? compareDialogue(project, alternate) : []
  const differences = rows.filter(row => row.different)
  const visible = differencesOnly ? differences : rows
  if (!alternatives.length) return null

  return (
    <section className="source-panel source-stack" aria-labelledby="compare-dialogues">
      <h2 id="compare-dialogues">Đối chiếu hai cách gán lời</h2>
      <label>
        Bản dùng để so
        <select value={alternate?.id ?? ''} onChange={event => setId(event.target.value)}>
          <option value="">Chọn một bản cùng đoạn thơ</option>
          {alternatives.map(item => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </label>
      {alternate && (
        <>
          <p role="status">
            {differences.length} dòng khác nhau về vai nói trong {rows.length} dòng.
          </p>
          <label className="source-check">
            <input
              type="checkbox"
              checked={differencesOnly}
              onChange={event => setDifferencesOnly(event.target.checked)}
            />
            Chỉ hiện dòng khác
          </label>
          <button
            type="button"
            className="button secondary"
            disabled={!differences.length}
            onClick={() =>
              downloadText(
                dialogueComparisonText(project, alternate),
                'doi-chieu-vai-noi-kieu.txt',
                'text/plain;charset=utf-8'
              )
            }
          >
            Tải các dòng khác nhau
          </button>
          <ul className="source-list">
            {visible.map(row => (
              <li key={row.id} className="source-record">
                <Link className="text-link" href={`/full?line=${row.id}`}>
                  Dòng {row.id}
                </Link>
                <p>{row.text}</p>
                <dl className="source-diff">
                  <dt>{project.title}</dt>
                  <dd>{row.a ?? 'Chưa gán'}</dd>
                  <dt>{alternate.title}</dt>
                  <dd>{row.b ?? 'Chưa gán'}</dd>
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
