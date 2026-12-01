import { useState } from 'react'
import { excerpt } from '@/lib/reading-room'
import {
  aggregateReport,
  levels,
  levelLabels,
  promptTrends,
  type Issue,
  type Level,
} from '@/lib/exit-ticket'
import { downloadText } from '@/components/download-text'

export function ResultsPanel({ issue, update }: { issue: Issue; update: (issue: Issue) => void }) {
  const [prompt, setPrompt] = useState(0)
  const [level, setLevel] = useState<Level | 'any'>('any')
  const [questionsOnly, setQuestionsOnly] = useState(false)
  const { counts, total, citations } = promptTrends(issue, prompt)
  const lines = excerpt(issue.ticket.range)
  const visible = issue.responses.filter(
    r => (level === 'any' || r.answers[prompt].level === level) && (!questionsOnly || r.question)
  )
  return (
    <section className="exit-card">
      <h2>Đọc phản hồi ẩn danh</h2>
      <label>
        Câu hỏi đang phân tích
        <select value={prompt} onChange={e => setPrompt(Number(e.target.value))}>
          {issue.ticket.prompts.map((p, i) => (
            <option key={i} value={i}>
              {i + 1}. {p}
            </option>
          ))}
        </select>
      </label>
      <p>
        {total} phiếu trả lời cho lần phát {issue.ticket.revision}. Một lượt trả lời trên thiết bị
        tạo một mã ẩn danh.
      </p>
      <ul className="exit-counts" aria-label="Phân bố mức hiểu">
        {levels.map(l => (
          <li key={l}>
            <span>{levelLabels[l]}</span>
            <strong>
              {counts[l]} / {total}
            </strong>
          </li>
        ))}
      </ul>
      <details>
        <summary>Dòng được dùng làm dẫn chứng ({citations.length})</summary>
        {citations.length ? (
          <ol>
            {citations.map(([id, n]) => (
              <li key={id}>
                <a
                  href={'/full?line=' + id}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={'Dòng ' + id + ' (mở trong thẻ mới)'}
                >
                  Dòng {id}
                </a>{' '}
                · {n}/{total} phiếu · {lines.find(l => l.id === id)?.text}
              </li>
            ))}
          </ol>
        ) : (
          <p>Chưa có dẫn chứng.</p>
        )}
      </details>
      <button
        className="button secondary"
        onClick={() =>
          downloadText(aggregateReport(issue), 'tong-hop-cuoi-gio.txt', 'text/plain;charset=utf-8')
        }
      >
        Tải thống kê tổng hợp
      </button>
      <h3>Đọc từng phiếu</h3>
      <label>
        Lọc theo mức hiểu
        <select value={level} onChange={e => setLevel(e.target.value as typeof level)}>
          <option value="any">Mọi mức hiểu</option>
          {levels.map(l => (
            <option key={l} value={l}>
              {levelLabels[l]}
            </option>
          ))}
        </select>
      </label>
      <label className="exit-check">
        <input
          type="checkbox"
          checked={questionsOnly}
          onChange={e => setQuestionsOnly(e.target.checked)}
        />
        Chỉ xem phiếu có câu hỏi thêm
      </label>
      <p>
        Hiển thị {visible.length}/{total} phiếu.
      </p>
      {visible.map(r => {
        const a = r.answers[prompt]
        const n = issue.responses.indexOf(r) + 1
        return (
          <details key={r.submissionId}>
            <summary>
              Phiếu {n} · {levelLabels[a.level]}
            </summary>
            <p>
              <a
                href={'/full?line=' + a.line}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={'Dòng ' + a.line + ' (mở trong thẻ mới)'}
              >
                Dòng {a.line}
              </a>{' '}
              · {a.answer}
            </p>
            {r.question && <p>Điều muốn hỏi · {r.question}</p>}
            <button
              className="button secondary"
              onClick={() => {
                if (window.confirm('Xóa phiếu này khỏi thống kê của lần phát?'))
                  update({
                    ...issue,
                    responses: issue.responses.filter(x => x.submissionId !== r.submissionId),
                  })
              }}
            >
              Bỏ phiếu {n}
            </button>
          </details>
        )
      })}
      <h3>Kế hoạch cho buổi sau</h3>
      <label>
        Việc giáo viên sẽ làm
        <textarea
          maxLength={600}
          value={issue.followUp}
          onChange={e => update({ ...issue, followUp: e.target.value, followedUp: false })}
        />
      </label>
      <label className="exit-check">
        <input
          type="checkbox"
          disabled={!issue.followUp.trim()}
          checked={issue.followedUp}
          onChange={e => update({ ...issue, followedUp: e.target.checked })}
        />
        Đã thực hiện việc này
      </label>
    </section>
  )
}
