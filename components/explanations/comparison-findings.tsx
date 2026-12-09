'use client'

import { useState } from 'react'
import {
  addFinding,
  auditComparison,
  comparisonSource,
  editFinding,
  evidenceRoles,
  findingStates,
  linkFinding,
  MAX_FINDINGS,
  NOTE_LIMIT,
  type ComparisonDossier,
  type ComparisonFinding,
  type EditDossier,
} from '@/lib/explanation-comparison'

export function ComparisonFindings({
  dossier,
  edit,
}: {
  dossier: ComparisonDossier
  edit: EditDossier
}) {
  const audit = auditComparison(dossier)

  return (
    <section className="explanation-stack" aria-labelledby="comparison-findings">
      <h3 id="comparison-findings">Nhận định và dẫn chứng</h3>
      <div className="explanation-card" aria-labelledby="comparison-audit">
        <h4 id="comparison-audit">Rà soát hồ sơ</h4>
        <ul className="comparison-audit">
          <li>{audit.blank} nhận định chưa viết</li>
          <li>{audit.uncited} nhận định chưa dẫn nguồn</li>
          <li>{audit.unused} dẫn chứng chưa được dùng</li>
          <li>{audit.unaligned} chú thích chưa khớp dòng</li>
        </ul>
      </div>
      <div>
        <button
          className="button primary"
          disabled={dossier.findings.length >= MAX_FINDINGS}
          onClick={() => {
            const id = crypto.randomUUID()
            edit(current => addFinding(current, id))
          }}
        >
          Thêm nhận định
        </button>
      </div>
      {dossier.findings.map((finding, index) => (
        <FindingCard
          key={finding.id}
          finding={finding}
          number={index + 1}
          dossier={dossier}
          edit={edit}
        />
      ))}
    </section>
  )
}

function FindingCard({
  finding,
  number,
  dossier,
  edit,
}: {
  finding: ComparisonFinding
  number: number
  dossier: ComparisonDossier
  edit: EditDossier
}) {
  const [removing, setRemoving] = useState(false)
  const id = `comparison-finding-${finding.id}`
  return (
    <article className="explanation-card explanation-stack" aria-labelledby={id}>
      <h4 id={id}>Nhận định {number}</h4>
      <div className="explanation-filters">
        <label>
          Nội dung nhận định
          <textarea
            maxLength={NOTE_LIMIT}
            rows={3}
            value={finding.text}
            onChange={event => {
              const text = event.target.value
              edit(dossier => editFinding(dossier, finding.id, item => ({ ...item, text })))
            }}
          />
        </label>
        <label>
          Mức độ kiểm chứng
          <select
            value={finding.state}
            onChange={event => {
              const state = event.target.value as ComparisonFinding['state']
              edit(dossier => editFinding(dossier, finding.id, item => ({ ...item, state })))
            }}
          >
            {Object.entries(findingStates).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="comparison-citations">
        <legend>Dẫn chứng cho nhận định {number}</legend>
        {dossier.evidence.length ? (
          dossier.evidence.map(({ source, role }) => (
            <label key={source}>
              <input
                type="checkbox"
                checked={finding.sources.includes(source)}
                onChange={event => {
                  const linked = event.target.checked
                  edit(dossier => linkFinding(dossier, finding.id, source, linked))
                }}
              />{' '}
              {comparisonSource(source)?.title} · {evidenceRoles[role]}
            </label>
          ))
        ) : (
          <p className="muted small">Ghim dẫn chứng từ bảng nguồn để liên kết với nhận định.</p>
        )}
      </fieldset>
      <div className="explanation-actions">
        {removing ? (
          <>
            <button
              className="button secondary"
              onClick={() =>
                edit(dossier => ({
                  ...dossier,
                  findings: dossier.findings.filter(item => item.id !== finding.id),
                }))
              }
            >
              Xác nhận xóa nhận định
            </button>
            <button className="text-button" onClick={() => setRemoving(false)}>
              Hủy
            </button>
          </>
        ) : (
          <button className="text-button" onClick={() => setRemoving(true)}>
            Xóa nhận định
          </button>
        )}
      </div>
    </article>
  )
}
