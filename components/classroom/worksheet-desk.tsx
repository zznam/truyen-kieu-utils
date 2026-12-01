'use client'

import Link from 'next/link'
import { downloadText } from '@/components/download-text'
import { useRef, useState } from 'react'
import {
  defaultRecipe,
  eligiblePairs,
  generateWorksheet,
  reorderQuestion,
  sourceLabel,
  edition,
  worksheetText,
  type Worksheet,
} from '@/lib/classroom'
import { RecipeForm } from './recipe-form'

export function WorksheetDesk() {
  const [sheet, setSheet] = useState(
    () => generateWorksheet(defaultRecipe, eligiblePairs(defaultRecipe, []))!
  )
  const [answerKey, setAnswerKey] = useState(false)
  const [ruled, setRuled] = useState(true)
  const [editing, setEditing] = useState(false)
  const [question, setQuestion] = useState('')
  const [rubric, setRubric] = useState('')
  const [selected, setSelected] = useState('')
  const [notice, setNotice] = useState('')
  const title = useRef<HTMLHeadingElement>(null)
  const nextCustom = useRef(0)
  function replaceSheet(next: Worksheet) {
    setSheet(next)
    setAnswerKey(false)
    setSelected('')
    setEditing(false)
    setNotice(`Đã tạo phiếu gồm ${next.questions.length} bài.`)
    title.current?.focus()
  }
  function download() {
    downloadText(
      worksheetText(sheet, answerKey, ruled),
      answerKey ? 'huong-dan-cham-kieu.txt' : 'phieu-doc-kieu.txt',
      'text/plain;charset=utf-8'
    )
  }
  const sources = [...new Map(sheet.questions.map(q => [q.source[0].id, q.source])).values()]
  const active = sources.find(pair => String(pair[0].id) === selected) ?? sources[0]
  return (
    <div className="shell page-content classroom">
      <div className="page-heading classroom-controls">
        <h1>Phiếu học Kiều</h1>
        <p>
          Chọn ngữ liệu, soạn bài và in phiếu đọc cho lớp. Mã đề giúp tạo lại cùng bộ bài khi giữ
          nguyên các lựa chọn.
        </p>
        <Link className="text-link" href="/jigsaw">
          Tổ chức lớp ghép mảnh
        </Link>
      </div>
      <div className="classroom-layout">
        <RecipeForm onGenerate={replaceSheet} />
        <section className="classroom-preview" aria-label="Xem trước phiếu">
          <div className="classroom-toolbar classroom-controls">
            <div className="classroom-actions">
              <button
                type="button"
                className="button secondary"
                aria-pressed={!answerKey}
                onClick={() => setAnswerKey(false)}
              >
                Phiếu học sinh
              </button>
              <button
                type="button"
                className="button secondary"
                aria-pressed={answerKey}
                onClick={() => setAnswerKey(true)}
              >
                Hướng dẫn chấm
              </button>
            </div>
            <div className="classroom-actions">
              <button type="button" className="text-link" onClick={() => window.print()}>
                In bản đang xem
              </button>
              <button type="button" className="text-link" onClick={download}>
                Tải văn bản
              </button>
              <button
                type="button"
                className="text-link"
                aria-pressed={editing}
                onClick={() => setEditing(!editing)}
              >
                Biên tập phiếu
              </button>
            </div>
            <label className="classroom-check">
              <input type="checkbox" checked={ruled} onChange={e => setRuled(e.target.checked)} />{' '}
              Dòng kẻ cho học sinh
            </label>
          </div>
          <p className="sr-only" role="status">
            {notice}
          </p>
          <article className="classroom-paper">
            <header>
              <p>
                {answerKey ? 'Hướng dẫn chấm' : 'Phiếu học sinh'} · Mã đề {sheet.seed}
              </p>
              <h2 tabIndex={-1} ref={title}>
                {sheet.title}
              </h2>
              {!answerKey && <p>Họ tên: ___________________　 Lớp: __________</p>}
              {sheet.instruction && <p>{sheet.instruction}</p>}
            </header>
            <ol>
              {sheet.questions.map((q, index) => (
                <li key={q.id}>
                  <h3>{q.name}</h3>
                  <Link href={`/full?line=${q.source[0].id}`} target="_blank" rel="noreferrer">
                    {sourceLabel(q)}
                  </Link>
                  <p>{q.task}</p>
                  <blockquote>{q.stimulus}</blockquote>
                  {answerKey ? (
                    <div className="classroom-answer">
                      <strong>{q.open ? 'Tiêu chí' : 'Đáp án'}</strong>
                      <p>{q.answer}</p>
                      <div className="classroom-actions classroom-controls">
                        <Link
                          className="text-link"
                          target="_blank"
                          rel="noopener noreferrer"
                          href={
                            '/rubrics?from=' +
                            q.source[0].id +
                            '&to=' +
                            q.source[q.source.length - 1].id
                          }
                        >
                          Chấm bài theo tiêu chí ↗
                        </Link>
                        <Link
                          className="text-link"
                          target="_blank"
                          rel="noopener noreferrer"
                          href={`/cloze?from=${q.source[0].id}&to=${q.source[q.source.length - 1].id}`}
                        >
                          Soạn bài điền khuyết cho đoạn ↗
                        </Link>
                        <Link
                          className="text-link"
                          target="_blank"
                          rel="noopener noreferrer"
                          href={`/exit-tickets?from=${q.source[0].id}&to=${q.source[q.source.length - 1].id}`}
                        >
                          Soạn phiếu ra khỏi lớp ↗
                        </Link>
                        <Link
                          className="text-link"
                          target="_blank"
                          rel="noopener noreferrer"
                          href={`/peer-review?from=${q.source[0].id}&to=${q.source[q.source.length - 1].id}`}
                        >
                          Giao bài góp ý cho bạn đọc ↗
                        </Link>
                      </div>
                    </div>
                  ) : (
                    ruled && (
                      <div className={`writing-space ${q.open ? 'long' : ''}`} aria-hidden="true" />
                    )
                  )}
                  {editing && (
                    <div className="classroom-actions classroom-controls">
                      <button
                        type="button"
                        className="text-link"
                        disabled={index === 0}
                        onClick={() => setSheet(current => reorderQuestion(current, index, -1))}
                      >
                        Đưa lên
                      </button>
                      <button
                        type="button"
                        className="text-link"
                        disabled={index === sheet.questions.length - 1}
                        onClick={() => setSheet(current => reorderQuestion(current, index, 1))}
                      >
                        Đưa xuống
                      </button>
                      <button
                        type="button"
                        className="text-link"
                        disabled={sheet.questions.length === 1}
                        onClick={() =>
                          setSheet(current => ({
                            ...current,
                            questions: current.questions.filter(item => item.id !== q.id),
                          }))
                        }
                      >
                        Bỏ bài này
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ol>
            <p className="small">{edition}</p>
          </article>
          {editing && (
            <form
              className="classroom-form classroom-panel classroom-custom"
              onSubmit={e => {
                e.preventDefault()
                if (!question.trim() || !rubric.trim() || sheet.questions.length >= 24) return
                const item = {
                  id: 'custom-' + ++nextCustom.current,
                  name: 'Câu hỏi của giáo viên',
                  task: question.trim(),
                  stimulus: active.map(line => line.text).join('\n'),
                  answer: rubric.trim(),
                  open: true,
                  source: active,
                }
                setSheet(current => ({ ...current, questions: [...current.questions, item] }))
                setQuestion('')
                setRubric('')
                setNotice('Đã thêm câu hỏi cuối phiếu.')
              }}
            >
              <h3>Thêm câu hỏi của giáo viên</h3>
              <label>
                Đoạn dùng cho câu hỏi
                <select value={String(active[0].id)} onChange={e => setSelected(e.target.value)}>
                  {sources.map(pair => (
                    <option key={pair[0].id} value={pair[0].id}>
                      Dòng {pair[0].id} · {pair[0].text}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Nội dung câu hỏi
                <textarea
                  required
                  maxLength={600}
                  value={question}
                  onChange={e => setQuestion(e.target.value)}
                />
              </label>
              <label>
                Tiêu chí chấm
                <textarea
                  required
                  maxLength={600}
                  value={rubric}
                  onChange={e => setRubric(e.target.value)}
                />
              </label>
              <button
                type="submit"
                className="button primary"
                disabled={!question.trim() || !rubric.trim() || sheet.questions.length >= 24}
              >
                Thêm vào phiếu
              </button>
              <p className="small">
                Tối đa 24 bài sau biên tập. Tải văn bản để giữ phiên bản đã sửa.
              </p>
            </form>
          )}
        </section>
      </div>
    </div>
  )
}
