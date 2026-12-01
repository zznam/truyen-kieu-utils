'use client'

import { Fragment, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { excerpt, rangeKey } from '@/lib/reading-room'
import {
  blankKey,
  grade,
  hintFor,
  lineParts,
  questions,
  wordBank,
  type Activity,
  type Responses,
} from '@/lib/cloze'

export function ActivitySession({ activity }: { activity: Activity }) {
  const all = questions(activity)
  const [subset, setSubset] = useState<string[] | null>(null)
  const qs = subset ? all.filter(q => subset.includes(blankKey(q))) : all
  const targets = new Map(qs.map(q => [blankKey(q), q]))
  const [answers, setAnswers] = useState<Responses>({})
  const [hints, setHints] = useState<string[]>([])
  const [submitted, setSubmitted] = useState(false)
  const rows = grade(activity, qs, answers)
  const missed = rows.filter(r => r.result !== 'correct')
  function start(keys: string[] | null) {
    setSubset(keys)
    setAnswers({})
    setHints([])
    setSubmitted(false)
  }
  return (
    <section className="cz-panel cz-session">
      <h2>{activity.title}</h2>
      <p>{activity.instruction}</p>
      <p>
        {activity.matching === 'exact'
          ? 'Chấm đúng dấu tiếng Việt, không phân biệt hoa thường.'
          : 'Chấp nhận cách gõ có dấu hoặc không dấu.'}
      </p>
      {activity.bank && (
        <p className="cz-bank">
          <strong>Ngân hàng tiếng</strong>
          <br />
          {wordBank(qs).join(' · ')}
        </p>
      )}
      {activity.sections
        .filter(s => !subset || excerpt(s).some(l => qs.some(q => q.line === l.id)))
        .map(s => (
          <section key={rangeKey(s)} className="cz-poem">
            <h3>
              Dòng {s.start}–{s.end}
            </h3>
            {excerpt(s).map(l => (
              <p key={l.id}>
                {lineParts(l).map(p => {
                  const key = blankKey({ line: l.id, index: p.index }),
                    q = targets.get(key)
                  return (
                    <Fragment key={p.index}>
                      {p.prefix}
                      {q ? (
                        <label className="cz-answer">
                          <span>{q.number}</span>
                          <input
                            aria-label={'Đáp án ô ' + q.number}
                            maxLength={48}
                            autoComplete="off"
                            spellCheck={false}
                            readOnly={submitted}
                            value={answers[key] ?? ''}
                            onChange={e => setAnswers(old => ({ ...old, [key]: e.target.value }))}
                          />
                        </label>
                      ) : (
                        p.word
                      )}
                      {p.after}
                    </Fragment>
                  )
                })}
              </p>
            ))}
          </section>
        ))}
      <small>Nguyễn Du, Truyện Kiều · số dòng thuộc bản văn trong ứng dụng</small>
      {!submitted && activity.hints !== 'off' && (
        <div className="cz-actions">
          {qs.map(q => {
            const key = blankKey(q),
              hint = hintFor(q, activity)
            if (!hint) return null
            return hints.includes(key) ? (
              <p key={key}>
                Ô {q.number} · {hint}
              </p>
            ) : (
              <Button key={key} variant="outline" onClick={() => setHints(prev => [...prev, key])}>
                Gợi ý ô {q.number}
              </Button>
            )
          })}
        </div>
      )}
      {!submitted ? (
        <>
          <p>
            Đã điền {rows.filter(r => r.entered).length}/{qs.length} ô.
          </p>
          <Button onClick={() => setSubmitted(true)}>Chấm bài đã điền</Button>
        </>
      ) : (
        <section className="cz-review">
          <h3>Kết quả lượt làm</h3>
          <p>
            {qs.length - missed.length}/{qs.length} ô đúng ·{' '}
            {rows.filter(r => r.result === 'empty').length} ô bỏ trống · đã mở {hints.length} gợi ý
          </p>
          {missed.map(({ q, entered }) => (
            <article key={blankKey(q)}>
              <h4>
                Ô {q.number} · {entered ? 'Chưa đúng' : 'Bỏ trống'}
              </h4>
              {entered && <p>Bạn điền: {entered}</p>}
              <p>
                Nguyên tác: <strong>{q.answer}</strong>
              </p>
              <blockquote>{q.context}</blockquote>
              <Link className="text-link" href={'/full?line=' + q.line}>
                Đọc dòng {q.line} trong bản Kiều
              </Link>
            </article>
          ))}
          <div className="cz-actions">
            {missed.length > 0 && (
              <Button onClick={() => start(missed.map(r => blankKey(r.q)))}>
                Luyện lại các ô chưa đúng
              </Button>
            )}
            <Button variant="outline" onClick={() => start(null)}>
              Làm lại toàn bài
            </Button>
          </div>
        </section>
      )}
    </section>
  )
}
