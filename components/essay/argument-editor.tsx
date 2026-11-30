import { useState } from 'react'
import {
  type Argument,
  blockGaps,
  changeLink,
  citeRange,
  dropArgument,
  MAX_ARGUMENTS,
  MAX_PROSE,
  moveArgument,
  quoteWords,
  setArgumentField,
  reviewArgument,
  type ArgumentField,
  type Essay,
  type EditEssay,
  type EvidenceLink,
} from '@/lib/essay'
import { blockTitle } from '@/lib/essay-review'

export function ArgumentEditor({
  essay,
  block,
  edit,
  open,
  create,
}: {
  essay: Essay
  block: Argument
  edit: EditEssay
  open: (id: string) => void
  create: () => boolean
}) {
  const [queue, setQueue] = useState('all')
  const position = essay.blocks.indexOf(block)
  const gaps = blockGaps(block)
  const listed = essay.blocks.filter(
    b => queue === 'all' || (queue === 'tasks' ? !!b.task.trim() : !b.reviewed)
  )
  function field(key: ArgumentField, label: string, max = MAX_PROSE) {
    return (
      <label>
        {label}
        <textarea
          rows={2}
          maxLength={max}
          value={block[key]}
          onChange={e => edit(current => setArgumentField(current, block.id, key, e.target.value))}
        />
      </label>
    )
  }
  return (
    <>
      <section className="es-panel">
        <h2>Trật tự lập luận</h2>
        <div className="es-fields">
          <label>
            Lọc luận đoạn
            <select value={queue} onChange={e => setQueue(e.target.value)}>
              <option value="all">Tất cả</option>
              <option value="review">Chưa soát xong</option>
              <option value="tasks">Có việc cần sửa</option>
            </select>
          </label>
          <button
            className="button secondary"
            disabled={essay.blocks.length >= MAX_ARGUMENTS}
            onClick={() => {
              if (create()) setQueue('all')
            }}
          >
            Thêm luận đoạn
          </button>
        </div>
        <div className="es-actions">
          {listed.map(b => (
            <button
              className="button secondary"
              key={b.id}
              aria-pressed={b.id === block.id}
              onClick={() => open(b.id)}
            >
              {essay.blocks.indexOf(b) + 1}. {blockTitle(b)}
            </button>
          ))}
        </div>
        {!listed.length && <p>Không có luận đoạn phù hợp.</p>}
      </section>
      <section key={block.id} className="es-panel" id="es-editor" tabIndex={-1}>
        <h2>Luận đoạn {position + 1}</h2>
        <label>
          Nhãn trong dàn ý
          <input
            maxLength={100}
            value={block.label}
            onChange={e =>
              edit(current => setArgumentField(current, block.id, 'label', e.target.value))
            }
          />
        </label>
        {field('claim', 'Câu nêu luận điểm')}
        {field('reason', 'Lý giải luận điểm')}
        <details>
          <summary>Phản đề và hồi đáp</summary>
          {field('counter', 'Cách đọc đối lập')}
          {field('reply', 'Hồi đáp của bạn')}
        </details>
        {!!block.links.length && (
          <div className="es-group">
            <h3>Dẫn chứng trong luận đoạn</h3>
            {block.links.map(link => {
              const quote = essay.quotes.find(q => q.id === link.sourceId)!
              return (
                <article key={quote.id} className="es-item">
                  <h3>{citeRange(quote)}</h3>
                  <blockquote className="es-source">{quoteWords(quote)}</blockquote>
                  <label>
                    Vai trò của {citeRange(quote)}
                    <select
                      value={link.role}
                      onChange={e =>
                        edit(current =>
                          changeLink(current, block.id, quote.id, {
                            role: e.target.value as EvidenceLink['role'],
                          })
                        )
                      }
                    >
                      <option value="support">Căn cứ</option>
                      <option value="challenge">Đối chứng</option>
                    </select>
                  </label>
                  <label>
                    Phân tích {citeRange(quote)}
                    <textarea
                      rows={3}
                      maxLength={MAX_PROSE}
                      value={link.comment}
                      onChange={e =>
                        edit(current =>
                          changeLink(current, block.id, quote.id, { comment: e.target.value })
                        )
                      }
                    />
                  </label>
                  <button
                    className="text-button"
                    onClick={() => {
                      if (
                        !link.comment.trim() ||
                        window.confirm('Gỡ dẫn chứng và phần phân tích ở luận đoạn này?')
                      )
                        edit(current => changeLink(current, block.id, quote.id, null))
                    }}
                  >
                    Gỡ khỏi luận đoạn
                  </button>
                </article>
              )
            })}
          </div>
        )}
        {field('bridge', 'Câu chuyển sang luận đoạn sau')}
        <details>
          <summary>Biên tập luận đoạn</summary>
          {field('task', 'Việc cần sửa', 400)}
          <label className="es-check">
            <input
              type="checkbox"
              disabled={!!gaps.length}
              checked={block.reviewed}
              onChange={e => edit(current => reviewArgument(current, block, e.target.checked))}
            />{' '}
            Đã soát xong luận đoạn
          </label>
          {!!gaps.length && <p>Trước khi đánh dấu đã soát: {gaps.join(' · ')}.</p>}
          <div className="es-actions">
            <button
              className="button secondary"
              disabled={position === 0}
              onClick={() => edit(current => moveArgument(current, block.id, -1))}
            >
              Đưa đoạn lên
            </button>
            <button
              className="button secondary"
              disabled={position === essay.blocks.length - 1}
              onClick={() => edit(current => moveArgument(current, block.id, 1))}
            >
              Đưa đoạn xuống
            </button>
            <button
              className="text-button"
              disabled={essay.blocks.length === 1}
              onClick={() => {
                if (window.confirm('Xóa luận đoạn cùng phần phân tích? Dẫn chứng vẫn ở trong kho.'))
                  edit(current => dropArgument(current, block.id))
              }}
            >
              Xóa luận đoạn
            </button>
          </div>
        </details>
      </section>
    </>
  )
}
