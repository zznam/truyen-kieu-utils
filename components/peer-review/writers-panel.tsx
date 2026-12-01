import { downloadText } from '@/components/download-text'
import { excerpt } from '@/lib/reading-room'
import { eligibleWriters, readingOf, writerBrief, type Round, type Writer } from '@/lib/peer-review'
import { studentForm } from '@/lib/peer-review-form'

export function pen(n: number) {
  return 'Bút ' + String(n).padStart(2, '0')
}
export function WritersPanel({
  project,
  written,
  select,
  update,
  count,
  setCount,
  draw,
}: {
  project: Round
  written: number
  select: (n: number) => void
  update: (p: Round) => void
  count: 1 | 2
  setCount: (n: 1 | 2) => void
  draw: () => void
}) {
  const w = project.writers[written - 1]
  const lines = excerpt(project.range)
  const eligible = eligibleWriters(project)
  function edit(patch: Partial<Writer>) {
    update({
      ...project,
      writers: project.writers.map((v, i) => (i + 1 === written ? { ...v, ...patch } : v)),
    })
  }
  return (
    <section className="pr-card">
      <h2>Bút viết và bài đọc</h2>
      <p>{project.instruction}</p>
      <details>
        <summary>
          Đoạn thơ · dòng {project.range.start}–{project.range.end}
        </summary>
        <blockquote>
          {lines.map(l => (
            <p key={l.id}>
              <small>{l.id}</small> {l.text}
            </p>
          ))}
        </blockquote>
        <p>Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng.</p>
      </details>
      <label>
        Bút đang xem
        <select value={written} onChange={e => select(Number(e.target.value))}>
          {project.writers.map((w, i) => (
            <option key={w.token} value={i + 1}>
              {pen(i + 1)} · {!w.active ? 'tạm rút' : readingOf(w) ? 'đủ bài' : 'thiếu bài'}
            </option>
          ))}
        </select>
      </label>
      {!project.perWriter && (
        <>
          <label className="pr-check">
            <input
              type="checkbox"
              checked={w.active}
              onChange={e => edit({ active: e.target.checked })}
            />
            Bút tham gia vòng này
          </label>
          <button
            className="button secondary"
            disabled={!w.active}
            onClick={() =>
              downloadText(
                studentForm(writerBrief(project, written)),
                'phieu-viet.html',
                'text/html;charset=utf-8'
              )
            }
          >
            Tải thẻ viết cho {pen(written)}
          </button>
        </>
      )}
      <fieldset className="pr-fields" disabled={!!project.perWriter}>
        <legend>Bài của {pen(written)}</legend>
        <label>
          Dòng bài viết dẫn
          <select
            value={w.line ?? ''}
            onChange={e => edit({ line: e.target.value ? Number(e.target.value) : null })}
          >
            <option value="">Chọn dòng thơ</option>
            {lines.map(l => (
              <option key={l.id}>{l.id}</option>
            ))}
          </select>
        </label>
        <label>
          Bài đọc ngắn
          <textarea value={w.body} maxLength={500} onChange={e => edit({ body: e.target.value })} />
        </label>
        <button
          className="button secondary"
          disabled={!w.body && w.line === null}
          onClick={() => {
            if (window.confirm('Xóa bài đang giữ của bút này để nhận bản khác?'))
              edit({ body: '', line: null })
          }}
        >
          Xóa bài của bút
        </button>
      </fieldset>
      <p>
        {eligible.length}/{project.writers.length} bút có bài và tham gia.{' '}
        {project.perWriter
          ? 'Các bài được giữ cố định sau khi chia.'
          : 'Chỉ những bút này được ghép để đọc bài của nhau.'}
      </p>
      {!project.perWriter && (
        <>
          <label>
            Số người góp ý cho mỗi bài
            <select value={count} onChange={e => setCount(Number(e.target.value) as 1 | 2)}>
              <option value="1">1 người</option>
              <option value="2">2 người</option>
            </select>
          </label>
          {eligible.length <= count && <p>Cần ít nhất {count + 1} bút đủ bài cho lựa chọn này.</p>}
          <button className="button primary" disabled={eligible.length <= count} onClick={draw}>
            Chốt bài và chia lượt đọc
          </button>
        </>
      )}
    </section>
  )
}
