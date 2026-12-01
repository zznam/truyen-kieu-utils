import { useState } from 'react'
import Link from 'next/link'
import { excerpt } from '@/lib/reading-room'
import {
  addBeat,
  approaches,
  editScene,
  LIMIT,
  reviseBeat,
  removeBeat,
  shift,
  transferBeat,
  type Adaptation,
  type Beat,
  type EditProject,
  type Scene,
} from '@/lib/adaptation'
import { roleName, sceneName } from '@/lib/adaptation-edition'

export function SceneEditor({
  project,
  scene,
  edit,
  go,
}: {
  project: Adaptation
  scene: Scene
  edit: EditProject
  go: (scene: string, beat?: string) => void
}) {
  const lines = excerpt(project)
  const [selected, setSelected] = useState(lines[0].id)
  const [notice, setNotice] = useState('')
  function patch(field: 'title' | 'setting' | 'conflict', value: string) {
    edit(p => editScene(p, scene.id, s => ({ ...s, [field]: value })))
  }
  function beatPatch(id: string, change: Partial<Omit<Beat, 'id'>>) {
    edit(p => reviseBeat(p, scene.id, id, change))
  }
  return (
    <section className="adapt-panel">
      <h2>
        Cảnh {project.scenes.findIndex(s => s.id === scene.id) + 1} · {sceneName(scene)}
      </h2>
      <label>
        Nhan đề cảnh
        <input
          value={scene.title}
          maxLength={LIMIT.name}
          onChange={e => patch('title', e.target.value)}
        />
      </label>
      <label>
        Không gian và thời điểm
        <input
          value={scene.setting}
          maxLength={LIMIT.text}
          onChange={e => patch('setting', e.target.value)}
        />
      </label>
      <label>
        Xung đột trong cảnh
        <textarea
          value={scene.conflict}
          rows={2}
          maxLength={LIMIT.text}
          onChange={e => patch('conflict', e.target.value)}
        />
      </label>
      <h3>Các lớp diễn</h3>
      <form
        onSubmit={event => {
          event.preventDefault()
          const id = crypto.randomUUID()
          if (edit(p => addBeat(p, scene.id, id, selected))) go(scene.id, id)
        }}
      >
        <label>
          Câu thơ gợi lớp diễn
          <select value={selected} onChange={e => setSelected(Number(e.target.value))}>
            {lines.map(v => (
              <option key={v.id} value={v.id}>
                {v.id} · {v.text}
              </option>
            ))}
          </select>
        </label>
        <button className="button secondary" disabled={scene.beats.length >= LIMIT.beats}>
          Thêm lớp từ câu thơ
        </button>
      </form>
      <p role="status">{notice}</p>
      {scene.beats.map((b, i) => (
        <article
          id={'adapt-beat-' + b.id}
          tabIndex={-1}
          className="adapt-beat"
          key={b.id}
          aria-label={'Lớp diễn ' + (i + 1)}
        >
          <h3>Lớp {i + 1}</h3>
          <blockquote>
            {lines.find(v => v.id === b.line)?.text}
            <footer>
              <Link href={'/full?line=' + b.line}>Nguyễn Du, Truyện Kiều · dòng {b.line}</Link>
            </footer>
          </blockquote>
          <label>
            Vai nói
            <select
              value={b.role ?? ''}
              onChange={e => beatPatch(b.id, { role: e.target.value || null })}
            >
              <option value="">Chưa phân vai</option>
              {project.cast.map(r => (
                <option key={r.id} value={r.id}>
                  {roleName(project, r.id)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Lời thoại mới
            <textarea
              rows={3}
              maxLength={LIMIT.text}
              value={b.dialogue}
              onChange={e => beatPatch(b.id, { dialogue: e.target.value })}
            />
          </label>
          <label className="adapt-check">
            <input
              type="checkbox"
              checked={b.quote}
              onChange={e => beatPatch(b.id, { quote: e.target.checked })}
            />
            Đọc nguyên câu thơ trước lời thoại mới
          </label>
          <label>
            Chỉ dẫn sân khấu
            <input
              maxLength={LIMIT.text}
              value={b.direction}
              onChange={e => beatPatch(b.id, { direction: e.target.value })}
            />
          </label>
          <details>
            <summary>Lựa chọn chuyển thể và dòng nguồn</summary>
            <label>
              Đổi dòng làm căn cứ
              <select
                value={b.line}
                onChange={e => beatPatch(b.id, { line: Number(e.target.value) })}
              >
                {lines.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.id} · {v.text}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cách chuyển thể
              <select
                value={b.approach}
                onChange={e => beatPatch(b.id, { approach: e.target.value as Beat['approach'] })}
              >
                {Object.entries(approaches).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Lý do lựa chọn
              <textarea
                rows={2}
                value={b.reasoning}
                maxLength={LIMIT.text}
                onChange={e => beatPatch(b.id, { reasoning: e.target.value })}
              />
            </label>
          </details>
          <div className="adapt-actions">
            {([-1, 1] as const).map(by => (
              <button
                className="text-button"
                key={by}
                disabled={i + by < 0 || i + by >= scene.beats.length}
                onClick={() =>
                  edit(p =>
                    editScene(p, scene.id, s => ({ ...s, beats: shift(s.beats, b.id, by) }))
                  )
                }
              >
                {by < 0 ? 'Đưa lớp lên' : 'Đưa lớp xuống'}
              </button>
            ))}
            <button
              className="text-button"
              onClick={() => {
                if (window.confirm('Gỡ lớp diễn cùng lời thoại và ghi chú?'))
                  setNotice(
                    edit(p => removeBeat(p, scene.id, b))
                      ? ''
                      : 'Lớp diễn đã thay đổi ở thẻ khác. Hãy đọc lại trước khi gỡ.'
                  )
              }}
            >
              Gỡ lớp diễn
            </button>
          </div>
          {project.scenes.length > 1 && (
            <label>
              Chuyển lớp sang cảnh
              <select
                value=""
                onChange={e => {
                  const to = e.target.value
                  if (to) {
                    if (edit(p => transferBeat(p, scene.id, b.id, to))) go(to, b.id)
                    else setNotice('Cảnh đích đã thay đổi hoặc đã đủ lớp.')
                  }
                }}
              >
                <option value="">Chọn cảnh đích</option>
                {project.scenes
                  .filter(s => s.id !== scene.id)
                  .map(s => (
                    <option key={s.id} value={s.id} disabled={s.beats.length >= LIMIT.beats}>
                      {sceneName(s)}
                    </option>
                  ))}
              </select>
            </label>
          )}
        </article>
      ))}
    </section>
  )
}
