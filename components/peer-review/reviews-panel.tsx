import { useState } from 'react'
import { downloadText } from '@/components/download-text'
import {
  eligibleWriters,
  reissue,
  release,
  replacements,
  reviewerBrief,
  type Assignment,
  type Round,
} from '@/lib/peer-review'
import { studentForm } from '@/lib/peer-review-form'
import { pen } from './writers-panel'

type Filter = 'all' | 'waiting' | 'held' | 'approved'
function state(a: Assignment) {
  return a.approved ? 'approved' : a.feedback ? 'held' : 'waiting'
}
const names = {
  all: 'Mọi lượt',
  waiting: 'Chưa có góp ý',
  held: 'Chờ giáo viên duyệt',
  approved: 'Đã duyệt',
}
export function ReviewsPanel({
  project,
  update,
  fresh,
}: {
  project: Round
  update: (p: Round) => void
  fresh: () => string
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const [chosen, setChosen] = useState('')
  const [replacement, setReplacement] = useState(0)
  const writers = eligibleWriters(project)
  const [person, setPerson] = useState(writers[0])
  const filtered = project.assignments.filter(a => filter === 'all' || state(a) === filter)
  const a = filtered.find(a => a.token === chosen) ?? filtered[0]
  const candidates = a ? replacements(project, a) : []
  const nextReviewer =
    candidates.find(r => r.reviewer === replacement)?.reviewer ?? candidates[0]?.reviewer
  const paper = release(project, person)
  function replace(next: number) {
    if (
      !a ||
      !window.confirm(
        'Thu hồi thẻ hiện tại và phát mã mới cho lượt này? Góp ý cũ của lượt này sẽ được bỏ.'
      )
    )
      return
    const id = fresh()
    const p = reissue(project, a.token, next, id)
    if (p) {
      update(p)
      setFilter('all')
      setChosen(id)
      setReplacement(0)
    }
  }
  return (
    <>
      <section className="pr-card">
        <h2>Điều phối lượt góp ý</h2>
        <p>
          {project.assignments.filter(a => a.feedback).length}/{project.assignments.length} lượt đã
          nộp · {project.assignments.filter(a => a.approved).length} lượt đã duyệt.
        </p>
        <label>
          Lọc trạng thái lượt đọc
          <select
            value={filter}
            onChange={e => {
              setFilter(e.target.value as Filter)
              setReplacement(0)
            }}
          >
            {(Object.keys(names) as Filter[]).map(k => (
              <option key={k} value={k}>
                {names[k]}
              </option>
            ))}
          </select>
        </label>
        {a ? (
          <>
            <label>
              Lượt đọc đang xử lý
              <select
                value={a.token}
                onChange={e => {
                  setChosen(e.target.value)
                  setReplacement(0)
                }}
              >
                {filtered.map(x => (
                  <option value={x.token} key={x.token}>
                    {pen(x.reviewer)} đọc bài của {pen(x.author)} · {names[state(x)]}
                  </option>
                ))}
              </select>
            </label>
            <p>
              Giao thẻ này riêng cho {pen(a.reviewer)}. Trên thẻ chỉ có đề, văn bản nguồn và bài cần
              đọc.
            </p>
            <button
              className="button primary"
              onClick={() =>
                downloadText(
                  studentForm(reviewerBrief(project, a)),
                  'phieu-gop-y.html',
                  'text/html;charset=utf-8'
                )
              }
            >
              Tải thẻ góp ý ẩn danh
            </button>
            {a.feedback ? (
              <div className="pr-inset">
                <h3>Góp ý đã nộp</h3>
                <p>
                  Dòng {a.feedback.line} · {a.feedback.strength}
                </p>
                <p>Gợi ý sửa · {a.feedback.suggestion}</p>
                {a.feedback.question && <p>Câu hỏi · {a.feedback.question}</p>}
                <label className="pr-check">
                  <input
                    type="checkbox"
                    checked={a.approved}
                    onChange={e =>
                      update({
                        ...project,
                        assignments: project.assignments.map(x =>
                          x === a ? { ...x, approved: e.target.checked } : x
                        ),
                      })
                    }
                  />
                  Duyệt cho người viết nhận
                </label>
                <button className="button secondary" onClick={() => replace(a.reviewer)}>
                  Yêu cầu viết lại góp ý
                </button>
              </div>
            ) : (
              <details>
                <summary>Chuyển lượt còn thiếu</summary>
                {nextReviewer ? (
                  <>
                    <label>
                      Bút thay người đọc
                      <select
                        value={nextReviewer}
                        onChange={e => setReplacement(Number(e.target.value))}
                      >
                        {candidates.map(r => (
                          <option key={r.reviewer} value={r.reviewer}>
                            {pen(r.reviewer)} · đang nhận {r.load} lượt
                          </option>
                        ))}
                      </select>
                    </label>
                    <p>
                      Ưu tiên bút đang nhận ít bài nhất. Việc chuyển một lượt sẽ thay đổi số lượt
                      đọc của hai bút.
                    </p>
                    <button className="button secondary" onClick={() => replace(nextReviewer)}>
                      Thu hồi và chuyển lượt
                    </button>
                  </>
                ) : (
                  <p>Không còn bút thay thế phù hợp cho bài này.</p>
                )}
              </details>
            )}
          </>
        ) : (
          <p>Không có lượt nào ở trạng thái này.</p>
        )}
      </section>
      <section className="pr-card">
        <h2>Trả góp ý cho người viết</h2>
        <label>
          Bút nhận góp ý
          <select value={person} onChange={e => setPerson(Number(e.target.value))}>
            {writers.map(n => {
              const assigned = project.assignments.filter(a => a.author === n)
              return (
                <option key={n} value={n}>
                  {pen(n)} · {assigned.filter(a => a.approved).length}/{assigned.length} đã duyệt
                </option>
              )
            })}
          </select>
        </label>
        {paper ? (
          <>
            <pre className="pr-paper">{paper}</pre>
            <button
              className="button secondary"
              onClick={() =>
                downloadText(paper, 'gop-y-cho-nguoi-viet.txt', 'text/plain;charset=utf-8')
              }
            >
              Tải góp ý đã duyệt cho {pen(person)}
            </button>
          </>
        ) : (
          <p>Chưa có góp ý được duyệt để trả cho bút này.</p>
        )}
      </section>
    </>
  )
}
