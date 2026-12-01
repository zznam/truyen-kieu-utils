import { excerpt } from '@/lib/reading-room'
import {
  draftDesign,
  MAX_ISSUES,
  publishableDesign,
  starters,
  type Draft,
  type ExitProject,
} from '@/lib/exit-ticket'

export function DesignPanel({
  project,
  setDraft,
  issue,
}: {
  project: ExitProject
  setDraft: (draft: Draft) => void
  issue: () => void
}) {
  const { draft } = project
  const lines = excerpt({ start: Number(draft.from), end: Number(draft.to) })
  function edit(patch: Partial<Draft>) {
    setDraft({ ...draft, ...patch })
  }
  function moveUp(i: number) {
    const prompts = [...draft.prompts]
    ;[prompts[i - 1], prompts[i]] = [prompts[i], prompts[i - 1]]
    edit({ prompts })
  }
  return (
    <section className="exit-card">
      <h2>Soạn phiếu cuối giờ</h2>
      <label>
        Nhan đề phiếu
        <input maxLength={80} value={draft.title} onChange={e => edit({ title: e.target.value })} />
      </label>
      <div className="exit-pair">
        {(['from', 'to'] as const).map(k => (
          <label key={k}>
            {k === 'from' ? 'Từ dòng' : 'Đến dòng'}
            <input
              inputMode="numeric"
              maxLength={6}
              value={draft[k]}
              onChange={e => edit({ [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <details>
        <summary>Xem nguyên văn đoạn giao</summary>
        <blockquote>
          {lines.map(l => (
            <p key={l.id}>
              <small>{l.id}</small> {l.text}
            </p>
          ))}
        </blockquote>
        {lines.length > 0 && <p>Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng.</p>}
      </details>
      {draft.prompts.map((p, i) => (
        <div className="exit-prompt" key={i}>
          <label>
            Câu hỏi {i + 1}
            <textarea
              maxLength={180}
              value={p}
              onChange={e =>
                edit({ prompts: draft.prompts.map((old, j) => (j === i ? e.target.value : old)) })
              }
            />
          </label>
          <div className="exit-row">
            <button
              type="button"
              className="button secondary"
              disabled={!i}
              onClick={() => moveUp(i)}
            >
              Đưa câu {i + 1} lên
            </button>
            <button
              type="button"
              className="button secondary"
              disabled={draft.prompts.length === 1}
              onClick={() => edit({ prompts: draft.prompts.filter((_, j) => i !== j) })}
            >
              Bỏ câu {i + 1}
            </button>
          </div>
        </div>
      ))}
      {draft.prompts.length < 3 && (
        <label>
          Thêm gợi ý câu hỏi
          <select
            value=""
            onChange={e => {
              if (e.target.value)
                edit({
                  prompts: [
                    ...draft.prompts,
                    e.target.value === 'empty' ? '' : starters[Number(e.target.value)],
                  ],
                })
            }}
          >
            <option value="">Chọn để thêm một câu</option>
            <option value="empty">Tự viết câu hỏi</option>
            {starters.map((s, i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </select>
        </label>
      )}
      <p className="muted">
        {project.issues.length >= MAX_ISSUES
          ? 'Đã dùng đủ tám lần phát. Hãy sao lưu rồi mở phiếu mới.'
          : !draftDesign(draft)
            ? 'Điền nhan đề, 1–3 câu hỏi và một đoạn có 1–40 dòng hợp lệ.'
            : !publishableDesign(project)
              ? 'Bản soạn trùng lần phát gần nhất.'
              : 'Khi phát, nội dung được giữ cố định để đối chiếu phiếu trả.'}
      </p>
      <button
        type="button"
        className="button primary"
        disabled={!publishableDesign(project)}
        onClick={issue}
      >
        Phát bản này
      </button>
    </section>
  )
}
