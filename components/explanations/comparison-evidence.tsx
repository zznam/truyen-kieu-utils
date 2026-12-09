'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  compareWording,
  comparisonSource,
  editEvidence,
  evidenceRoles,
  moveSource,
  NOTE_LIMIT,
  unpinSource,
  type ComparisonDossier,
  type ComparisonEvidence,
  type ComparisonSource,
  type EditDossier,
} from '@/lib/explanation-comparison'
import { SourceText } from './comparison-sources'

export function ComparisonEvidencePanel({
  dossier,
  edit,
}: {
  dossier: ComparisonDossier
  edit: EditDossier
}) {
  const entries = dossier.evidence.flatMap((item, index) => {
    const source = comparisonSource(item.source)
    return source ? [{ item, source, index }] : []
  })
  return (
    <section className="explanation-stack" aria-labelledby="comparison-evidence">
      <h3 id="comparison-evidence">Dẫn chứng đã ghim</h3>
      {entries.length ? (
        <>
          <WordingComparison sources={entries.map(entry => entry.source)} />
          <ol className="comparison-evidence-list">
            {entries.map(({ item, source, index }) => (
              <EvidenceCard
                key={item.source}
                item={item}
                source={source}
                index={index}
                dossier={dossier}
                edit={edit}
              />
            ))}
          </ol>
        </>
      ) : (
        <p>Ghim nguyên văn, lời diễn nghĩa, từ khó hoặc chú thích từ bảng nguồn.</p>
      )}
    </section>
  )
}

function EvidenceCard({
  item,
  source,
  index,
  dossier,
  edit,
}: {
  item: ComparisonEvidence
  source: ComparisonSource
  index: number
  dossier: ComparisonDossier
  edit: EditDossier
}) {
  const [removing, setRemoving] = useState(false)
  const linked = dossier.findings.filter(finding => finding.sources.includes(source.id)).length
  return (
    <li className="explanation-card explanation-stack">
      <div>
        <h4>{source.title}</h4>
        <SourceText source={source} />
        <Link className="text-button" href={source.href}>
          Mở nguồn
        </Link>
      </div>
      <div className="explanation-filters">
        <label>
          Vai trò dẫn chứng
          <select
            value={item.role}
            onChange={event => {
              const role = event.target.value as ComparisonEvidence['role']
              edit(current => editEvidence(current, source.id, { role }))
            }}
          >
            {Object.entries(evidenceRoles).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ghi chú riêng
          <textarea
            rows={2}
            maxLength={NOTE_LIMIT}
            value={item.note}
            onChange={event => {
              const note = event.target.value
              edit(current => editEvidence(current, source.id, { note }))
            }}
          />
        </label>
      </div>
      <div className="explanation-actions">
        <button
          className="text-button"
          aria-label={`Đưa ${source.title} lên`}
          disabled={index === 0}
          onClick={() => edit(current => moveSource(current, source.id, -1))}
        >
          Lên
        </button>
        <button
          className="text-button"
          aria-label={`Đưa ${source.title} xuống`}
          disabled={index + 1 === dossier.evidence.length}
          onClick={() => edit(current => moveSource(current, source.id, 1))}
        >
          Xuống
        </button>
        {!removing && (
          <button className="text-button" onClick={() => setRemoving(true)}>
            Bỏ ghim
          </button>
        )}
      </div>
      {removing && (
        <div className="explanation-actions">
          <p role="status">
            Bỏ dẫn chứng này khỏi hồ sơ{linked ? ` và ${linked} nhận định liên quan` : ''}?
          </p>
          <button
            className="button secondary"
            onClick={() => edit(current => unpinSource(current, source.id))}
          >
            Xác nhận bỏ ghim
          </button>
          <button className="text-button" onClick={() => setRemoving(false)}>
            Hủy
          </button>
        </div>
      )}
    </li>
  )
}

function WordingComparison({ sources }: { sources: ComparisonSource[] }) {
  const [leftId, setLeftId] = useState('')
  const [rightId, setRightId] = useState('')
  const [keepMarks, setKeepMarks] = useState(true)
  const left = sources.find(source => source.id === leftId) ?? sources[0]
  const rightChoices = sources.filter(source => source.id !== left.id)
  const right = rightChoices.find(source => source.id === rightId) ?? rightChoices[0]
  if (!right) return <p>Ghim thêm một dẫn chứng để so sánh hai nguồn.</p>
  const comparison = compareWording(left, right, keepMarks)

  return (
    <section className="explanation-card explanation-stack" aria-labelledby="comparison-pair">
      <h4 id="comparison-pair">So sánh hai dẫn chứng</h4>
      <div className="explanation-filters">
        <label>
          Nguồn bên trái
          <select value={left.id} onChange={event => setLeftId(event.target.value)}>
            {sources.map(source => (
              <option value={source.id} key={source.id}>
                {source.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nguồn bên phải
          <select value={right.id} onChange={event => setRightId(event.target.value)}>
            {rightChoices.map(source => (
              <option value={source.id} key={source.id}>
                {source.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="comparison-columns">
        {[left, right].map(source => (
          <article key={source.id}>
            <h5>{source.title}</h5>
            <SourceText source={source} />
          </article>
        ))}
      </div>
      <details>
        <summary>Đối chiếu từ ngữ</summary>
        <p className="muted small">
          Đếm mỗi cách viết một lần. Với chú thích 1911, đối chiếu câu thơ được chú giải.
        </p>
        <label>
          <input
            type="checkbox"
            checked={keepMarks}
            onChange={event => setKeepMarks(event.target.checked)}
          />{' '}
          Giữ dấu tiếng Việt
        </label>
        <dl className="comparison-columns">
          {[
            { label: 'Có ở cả hai', words: comparison.shared },
            { label: 'Chỉ ở nguồn trái', words: comparison.leftOnly },
            { label: 'Chỉ ở nguồn phải', words: comparison.rightOnly },
          ].map(({ label, words }) => (
            <div className="comparison-source" key={label}>
              <dt>
                {label} ({words.length})
              </dt>
              <dd>{words.length ? words.join(', ') : '—'}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  )
}
