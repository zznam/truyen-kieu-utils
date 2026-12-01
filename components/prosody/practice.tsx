import Link from 'next/link'
import { useState } from 'react'
import type { Scan } from '@/lib/prosody'
import { buildDrill, type Drill, type Question } from '@/lib/prosody-practice'

export function ProsodyPractice({ results }: { results: Scan[] }) {
  const [kind, setKind] = useState<Drill>('tone')
  const [questions, setQuestions] = useState<Question[]>([])
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const current = questions[index]
  const picked = answers[index]
  const running = Boolean(current)
  function begin() {
    const next = buildDrill(results, kind, String(Math.random()))
    setQuestions(next)
    setAnswers([])
    setIndex(0)
    setMessage(next.length ? '' : 'Không có dòng phù hợp cho dạng bài này. Hãy đổi điều kiện tra.')
  }
  return (
    <section className="prosody-card">
      <h2>Nhận diện thanh và vần</h2>
      {!running && (
        <>
          <label>
            Dạng bài
            <select value={kind} onChange={e => setKind(e.target.value as Drill)}>
              <option value="tone">Gọi tên thanh</option>
              <option value="family">Phân nhóm bằng trắc</option>
              <option value="rhyme">Tìm vị trí nối vần</option>
            </select>
          </label>
          <p>Chọn tối đa 5 câu hỏi từ {results.length} dòng trong mục Tra mẫu thanh.</p>
          <div>
            <button className="button primary" onClick={begin}>
              Bắt đầu lượt mới
            </button>
          </div>
        </>
      )}
      {message && <p role="status">{message}</p>}
      {current && (
        <>
          <p>
            Câu {index + 1}/{questions.length} · Dòng {current.id}
          </p>
          <blockquote className="prosody-poem">{current.context}</blockquote>
          <h3>{current.prompt}</h3>
          <div className="prosody-row">
            {current.options.map(option => (
              <button
                disabled={picked !== undefined}
                className="button secondary"
                key={option}
                onClick={() => setAnswers([...answers, option])}
              >
                {option}
              </button>
            ))}
          </div>
          {picked !== undefined && (
            <div role="status">
              <p>
                {picked === current.answer ? 'Đúng.' : `Đáp án là “${current.answer}”.`}{' '}
                {current.reason}
              </p>
              <button className="button primary" onClick={() => setIndex(index + 1)}>
                {index + 1 === questions.length ? 'Xem kết quả' : 'Câu tiếp'}
              </button>
            </div>
          )}
          <div>
            <button
              className="button secondary"
              onClick={() => {
                setQuestions([])
                setAnswers([])
                setIndex(0)
                setMessage('Đã dừng lượt tập.')
              }}
            >
              Dừng lượt tập
            </button>
          </div>
        </>
      )}
      {!current && questions.length > 0 && (
        <>
          <h3>
            Kết quả · {questions.filter((q, i) => q.answer === answers[i]).length}/
            {questions.length}
          </h3>
          <ol>
            {questions.map((q, i) => (
              <li key={i}>
                <Link href={`/full?line=${q.id}`}>Dòng {q.id}</Link> · Bạn chọn “{answers[i]}”.{' '}
                {q.reason}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  )
}
