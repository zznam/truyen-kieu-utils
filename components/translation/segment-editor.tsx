import Link from 'next/link'
import { useState } from 'react'
import { excerptContext, excerpt } from '@/lib/reading-room'
import {
  editSegment,
  reviewRendering,
  hasSourceTerm,
  missingTerms,
  styleNames,
  TARGET_LIMIT,
  type EditProject,
  type Segment,
  type Style,
  type TranslationProject,
} from '@/lib/translation'
import { sourceCredit } from '@/lib/translation-edition'

export function SegmentEditor({
  project,
  line,
  projects,
  edit,
}: {
  project: TranslationProject
  line: number
  projects: TranslationProject[]
  edit: EditProject
}) {
  const [reference, setReference] = useState('')
  const [reviewMessage, setReviewMessage] = useState('')
  const source = excerpt(project).find(verse => verse.id === line)!
  const context = excerptContext({ start: line, end: line }, 1)
  const segment = project.segments.find(item => item.line === line)!
  const options = projects.filter(
    item => item.id !== project.id && item.segments.some(entry => entry.line === line)
  )
  const referenceProject = options.find(item => item.id === reference) ?? options[0]
  const referenceLine = referenceProject?.segments.find(item => item.line === line)
  const referenceText = referenceLine?.[referenceLine.chosen].trim() ?? ''
  const terms = project.terms.filter(term => hasSourceTerm(source.text, term.source))
  const missing = missingTerms(project, segment, source.text)
  const change = (patch: Partial<Omit<Segment, 'line'>>) =>
    edit(current => editSegment(current, line, patch))
  function seed(style: Style, from: Style) {
    edit(current => {
      const entry = current.segments.find(row => row.line === line)
      return entry && !entry[style].trim() && entry[from].trim()
        ? editSegment(current, line, { [style]: entry[from] })
        : current
    })
  }
  return (
    <section className="tr-panel" aria-label="Bàn đối dịch">
      <h2>Dòng {line}</h2>
      <blockquote className="tr-source">{source.text}</blockquote>
      <p className="tr-caption">
        {sourceCredit} ·{' '}
        <Link className="text-link" href={`/full?line=${line}`}>
          Đọc nguồn dòng {line}
        </Link>
      </p>
      <details>
        <summary>Ngữ cảnh trước và sau</summary>
        {[...context.before, source, ...context.after].map(verse => (
          <p key={verse.id}>
            <strong>{verse.id}</strong> · {verse.text}
          </p>
        ))}
      </details>
      <div className="tr-variants">
        {(['literal', 'poetic'] as const).map(style => {
          const other = style === 'literal' ? 'poetic' : 'literal'
          return (
            <div key={style}>
              <label>
                {styleNames[style]}
                <textarea
                  lang={project.language}
                  maxLength={TARGET_LIMIT}
                  rows={4}
                  value={segment[style]}
                  onChange={e => change({ [style]: e.target.value })}
                />
              </label>
              <button
                className="text-button"
                disabled={!!segment[style].trim() || !segment[other].trim()}
                onClick={() => seed(style, other)}
              >
                Lấy lời từ bản {styleNames[other].toLocaleLowerCase('vi')}
              </button>
            </div>
          )
        })}
      </div>
      <div className="tr-fields">
        <label>
          Bản dùng cho dòng này
          <select
            value={segment.chosen}
            onChange={e => change({ chosen: e.target.value as Style })}
          >
            <option value="literal">Sát nghĩa</option>
            <option value="poetic">Chuyển thơ</option>
          </select>
        </label>
        <label className="tr-check">
          <input
            type="checkbox"
            checked={segment.approved}
            disabled={!segment[segment.chosen].trim()}
            onChange={e => {
              const approved = e.target.checked
              const changed = edit(current => reviewRendering(current, segment, approved))
              setReviewMessage(changed ? '' : 'Bản dịch đã thay đổi. Hãy đọc lại trước khi duyệt.')
            }}
          />{' '}
          Đã duyệt bản dùng
        </label>
        <label className="tr-check">
          <input
            type="checkbox"
            checked={segment.flagged}
            onChange={e => change({ flagged: e.target.checked })}
          />{' '}
          Cần bàn lại
        </label>
      </div>
      {reviewMessage && <p role="status">{reviewMessage}</p>}
      {terms.length > 0 && (
        <div className="tr-note">
          <h3>Thuật ngữ ở dòng {line}</h3>
          <p>{terms.map(term => `${term.source} → ${term.target}`).join(' · ')}</p>
          {!!missing.length && (
            <p>Cần so với bản dùng: {missing.map(term => term.target).join(', ')}.</p>
          )}
        </div>
      )}
      <details>
        <summary>Chú giải của người dịch</summary>
        <label>
          Quyết định dịch hoặc câu hỏi riêng
          <textarea
            maxLength={800}
            rows={2}
            value={segment.note}
            onChange={e => change({ note: e.target.value })}
          />
        </label>
      </details>
      <details>
        <summary>Đối chiếu dự án khác</summary>
        {referenceProject ? (
          <>
            <label>
              Dự án đối chiếu
              <select value={referenceProject.id} onChange={e => setReference(e.target.value)}>
                {options.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {item.language}
                  </option>
                ))}
              </select>
            </label>
            <p lang={referenceProject.language}>
              {referenceText || 'Dòng này chưa có bản dùng trong dự án đối chiếu.'}
            </p>
            {referenceProject.language === project.language && (
              <button
                className="button secondary"
                disabled={!referenceText || !!segment[segment.chosen].trim()}
                onClick={() =>
                  edit(current => {
                    const entry = current.segments.find(item => item.line === line)
                    return entry && !entry[entry.chosen].trim()
                      ? editSegment(current, line, { [entry.chosen]: referenceText })
                      : current
                  })
                }
              >
                Dùng lại bản dịch ở dòng trống
              </button>
            )}
          </>
        ) : (
          <p>Thêm dự án thứ hai có cùng dòng nguồn để đối chiếu.</p>
        )}
      </details>
    </section>
  )
}
