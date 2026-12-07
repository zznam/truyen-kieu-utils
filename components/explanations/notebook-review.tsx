'use client'

import { useState } from 'react'
import { notebookItem, type Recall } from '@/lib/explanation-notebook'

export function NotebookReview({
  ids,
  grade,
  close,
}: {
  ids: string[]
  grade: (id: string, recall: Recall) => void
  close: () => void
}) {
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [remembered, setRemembered] = useState(0)
  const item = notebookItem(ids[index])

  function next(recall: Recall) {
    if (!item || !revealed) return
    grade(item.id, recall)
    if (recall === 'remembered') setRemembered(value => value + 1)
    setRevealed(false)
    setIndex(value => value + 1)
  }

  return (
    <section className="explanation-card" aria-labelledby="review-title">
      <h3 id="review-title">Lượt tự ôn</h3>
      {item ? (
        <>
          <p role="status">
            Thẻ {index + 1} / {ids.length}
          </p>
          <h4>{item.title}</h4>
          <blockquote className="explanation-prompt">{item.prompt}</blockquote>
          <p className="muted small">{item.credit}</p>
          <div aria-live="polite">{revealed && <p>{item.answer}</p>}</div>
          <div className="explanation-actions">
            {revealed ? (
              <>
                <button className="button primary" onClick={() => next('remembered')}>
                  Đã nhớ
                </button>
                <button className="button secondary" onClick={() => next('again')}>
                  Cần ôn lại
                </button>
              </>
            ) : (
              <button className="button primary" onClick={() => setRevealed(true)}>
                Hiện lời giải
              </button>
            )}
            <button className="text-button" onClick={close}>
              Kết thúc lượt ôn
            </button>
          </div>
        </>
      ) : (
        <>
          <p role="status">
            Đã ôn {ids.length} thẻ · nhớ {remembered} thẻ.
          </p>
          <button className="button secondary" onClick={close}>
            Về sổ tự ôn
          </button>
        </>
      )}
    </section>
  )
}
