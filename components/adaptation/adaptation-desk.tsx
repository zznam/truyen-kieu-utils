'use client'

import { useState } from 'react'
import { downloadText } from '@/components/download-text'
import { useLocalStore } from '@/hooks/use-local-store'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { excerpt } from '@/lib/reading-room'
import {
  ADAPTATION_KEY,
  addProject,
  addScene,
  editProject,
  emptyAdaptations,
  LIMIT,
  newAdaptation,
  parseAdaptations,
  removeProject,
  removeEmptyScene,
  shift,
  type Adaptation,
  type EditProject,
} from '@/lib/adaptation'
import { actorSheet, roleName, sceneName, scriptEdition } from '@/lib/adaptation-edition'
import { SceneEditor } from './scene-editor'
import { BackupPanel, CastPanel, ReviewPanel } from './project-panels'

function ProjectForm({ full, add }: { full: boolean; add: (p: Adaptation) => boolean }) {
  const suggested = useSuggestedExcerpt()
  const [from, setFrom] = useState(String(suggested?.start ?? 1))
  const [to, setTo] = useState(String(suggested?.end ?? 2))
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const range = { start: Number(from), end: Number(to) }
  const lines = excerpt(range)
  return (
    <section className="adapt-panel">
      <h2>Dựng từ đoạn thơ</h2>
      <form
        onSubmit={event => {
          event.preventDefault()
          const project = newAdaptation(crypto.randomUUID(), title, range)
          if (project && add(project)) {
            setTitle('')
            setMessage('')
          } else setMessage('Không lập được dự án. Kiểm tra nhan đề, số dòng và sức chứa của sổ.')
        }}
      >
        <label>
          Nhan đề kịch bản mới
          <input
            required
            maxLength={LIMIT.name}
            value={title}
            onChange={e => setTitle(e.target.value)}
          />
        </label>
        <div className="adapt-pair">
          <label>
            Từ dòng
            <input
              required
              inputMode="numeric"
              value={from}
              onChange={e => setFrom(e.target.value)}
            />
          </label>
          <label>
            Đến dòng
            <input required inputMode="numeric" value={to} onChange={e => setTo(e.target.value)} />
          </label>
        </div>
        {lines.length ? (
          <blockquote>
            {lines[0].text}
            {lines.length > 1 && (
              <>
                <br />
                {lines.at(-1)!.text}
              </>
            )}
            <footer>Nguyễn Du · {lines.length} dòng đã chọn</footer>
          </blockquote>
        ) : (
          <small>Chọn từ 1 đến 40 dòng liền nhau theo thứ tự bản văn.</small>
        )}
        <button className="button primary" disabled={full || !title.trim() || !lines.length}>
          Lập kịch bản
        </button>
      </form>
      <p role="status">{message}</p>
    </section>
  )
}

function Workspace({ p, edit }: { p: Adaptation; edit: EditProject }) {
  const [sceneId, setSceneId] = useState(p.scenes[0].id)
  const [sceneTitle, setSceneTitle] = useState('')
  const [performer, setPerformer] = useState('')
  const [sceneNotice, setSceneNotice] = useState('')
  const scene = p.scenes.find(s => s.id === sceneId) ?? p.scenes[0]
  const sceneIndex = p.scenes.indexOf(scene)
  const actor = p.cast.find(r => r.id === performer)
  const output = actor ? actorSheet(p, actor.id) : scriptEdition(p)
  function go(to: string, beat?: string) {
    setSceneId(to)
    requestAnimationFrame(() =>
      document.getElementById(beat ? 'adapt-beat-' + beat : 'adapt-current-scene')?.focus()
    )
  }
  return (
    <div className="adapt-desk">
      <section className="adapt-panel">
        <h2>{p.title.trim() || 'Kịch bản chưa đặt tên'}</h2>
        <div className="adapt-pair">
          <label>
            Nhan đề kịch bản
            <input
              maxLength={LIMIT.name}
              value={p.title}
              onChange={e => edit(latest => ({ ...latest, title: e.target.value }))}
            />
          </label>
          <label>
            Người chuyển thể
            <input
              maxLength={LIMIT.name}
              value={p.author}
              onChange={e => edit(latest => ({ ...latest, author: e.target.value }))}
            />
          </label>
        </div>
        <small>
          Nguồn · Nguyễn Du, Truyện Kiều, dòng {p.start}–{p.end}, bản văn trong ứng dụng
        </small>
      </section>
      <CastPanel p={p} edit={edit} />
      <section className="adapt-panel">
        <h2>Phân cảnh</h2>
        <label>
          Cảnh đang biên tập
          <select value={scene.id} onChange={e => go(e.target.value)}>
            {p.scenes.map((s, i) => (
              <option key={s.id} value={s.id}>
                {i + 1} · {sceneName(s)}
              </option>
            ))}
          </select>
        </label>
        <div className="adapt-actions">
          {([-1, 1] as const).map(by => (
            <button
              key={by}
              className="text-button"
              disabled={sceneIndex + by < 0 || sceneIndex + by >= p.scenes.length}
              onClick={() =>
                edit(latest => ({ ...latest, scenes: shift(latest.scenes, scene.id, by) }))
              }
            >
              {by < 0 ? 'Đưa cảnh lên' : 'Đưa cảnh xuống'}
            </button>
          ))}
          <button
            className="text-button"
            disabled={p.scenes.length < 2 || !!scene.beats.length}
            onClick={() =>
              setSceneNotice(
                edit(latest => removeEmptyScene(latest, scene))
                  ? ''
                  : 'Cảnh đã thay đổi. Hãy kiểm tra trước khi gỡ.'
              )
            }
          >
            Gỡ cảnh trống
          </button>
        </div>
        <p role="status">{sceneNotice}</p>
        <form
          onSubmit={event => {
            event.preventDefault()
            const id = crypto.randomUUID()
            if (edit(latest => addScene(latest, id, sceneTitle))) {
              setSceneTitle('')
              go(id)
            }
          }}
        >
          <label>
            Tên cảnh mới
            <input
              value={sceneTitle}
              maxLength={LIMIT.name}
              required
              onChange={e => setSceneTitle(e.target.value)}
            />
          </label>
          <button
            className="button secondary"
            disabled={!sceneTitle.trim() || p.scenes.length >= LIMIT.scenes}
          >
            Thêm cảnh
          </button>
        </form>
      </section>
      <div id="adapt-current-scene" tabIndex={-1}>
        <SceneEditor key={scene.id} project={p} scene={scene} edit={edit} go={go} />
      </div>
      <ReviewPanel p={p} go={go} />
      <section className="adapt-panel">
        <h2>Bản diễn</h2>
        <label>
          Phạm vi bản diễn
          <select value={actor?.id ?? ''} onChange={e => setPerformer(e.target.value)}>
            <option value="">Toàn bộ kịch bản</option>
            {p.cast.map(r => (
              <option key={r.id} value={r.id}>
                Phiếu vai · {roleName(p, r.id)}
              </option>
            ))}
          </select>
        </label>
        <pre className="adapt-preview">{output}</pre>
        <div className="adapt-actions">
          <button className="button secondary" onClick={() => window.print()}>
            In bản diễn đang xem
          </button>
          <button
            className="text-button"
            onClick={() =>
              downloadText(
                output,
                actor ? 'phieu-vai-kieu.txt' : 'kich-ban-kieu.txt',
                'text/plain;charset=utf-8'
              )
            }
          >
            Tải bản diễn đang xem
          </button>
        </div>
      </section>
      <div className="adapt-print">{output}</div>
    </div>
  )
}

export function AdaptationDesk() {
  const { ready, state, update, storageAvailable } = useLocalStore(
    ADAPTATION_KEY,
    emptyAdaptations,
    parseAdaptations
  )
  const [active, setActive] = useState('')
  const [notice, setNotice] = useState('')
  const p = state.projects.find(item => item.id === active) ?? state.projects[0] ?? null
  const full = state.projects.length >= LIMIT.projects
  function add(next: Adaptation) {
    const saved = update(shelf => addProject(shelf, next))
    if (saved) setActive(next.id)
    return saved
  }
  const edit: EditProject = recipe => !!p && update(shelf => editProject(shelf, p.id, recipe))
  return (
    <div className="shell page-content adapt-page">
      <header className="adapt-heading">
        <h1>Xưởng chuyển thể Kiều</h1>
        <p>
          Dựng một đoạn thơ thành cảnh diễn bằng lời thoại, hành động và lựa chọn của người viết
          kịch.
        </p>
      </header>
      {!ready ? (
        <p role="status">Đang mở xưởng…</p>
      ) : (
        <>
          {!storageAvailable && (
            <p role="status">
              Chưa lưu được vào thiết bị. Bạn có thể viết trong phiên này và tải bản sao dự án.
            </p>
          )}
          <div className="adapt-layout">
            <aside>
              <ProjectForm full={full} add={add} />
              <section className="adapt-panel">
                <h2>Sổ kịch bản</h2>
                <p role="status">{notice}</p>
                <small>
                  {state.projects.length}/{LIMIT.projects} dự án
                </small>
                {p && (
                  <>
                    <label>
                      Dự án đang mở
                      <select value={p.id} onChange={e => setActive(e.target.value)}>
                        {state.projects.map(item => (
                          <option key={item.id} value={item.id}>
                            {item.title || 'Kịch bản chưa đặt tên'}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="text-button"
                      onClick={() => {
                        if (window.confirm('Xóa dự án cùng các cảnh, nhân vật và lời thoại?'))
                          setNotice(
                            update(s => removeProject(s, p))
                              ? ''
                              : 'Dự án đã thay đổi ở thẻ khác. Hãy kiểm tra lại trước khi xóa.'
                          )
                      }}
                    >
                      Xóa dự án đang mở
                    </button>
                  </>
                )}
              </section>
              <BackupPanel p={p} full={full} add={add} />
            </aside>
            {p ? (
              <Workspace key={p.id} p={p} edit={edit} />
            ) : (
              <section className="adapt-panel adapt-start">
                <h2>Chưa có kịch bản</h2>
                <p>
                  Đặt nhan đề và chọn đoạn thơ để mở cảnh đầu. Bạn cũng có thể nhập bản sao từ sổ
                  kịch bản.
                </p>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  )
}
