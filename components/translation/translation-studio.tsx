'use client'

import { useEffect, useState } from 'react'
import { Languages } from 'lucide-react'
import { useLocalStore } from '@/hooks/use-local-store'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { downloadText } from '@/components/download-text'
import { excerpt } from '@/lib/reading-room'
import {
  addProject,
  applyAlignment,
  batchAlignment,
  editProject,
  filterNames,
  findSegments,
  initialTranslations,
  nextUnapproved,
  parseTranslations,
  projectStats,
  PROJECT_LIMIT,
  readProject,
  removeProject,
  shareProject,
  TRANSLATION_FILE_LIMIT,
  TRANSLATION_KEY,
  type EditProject,
  type SegmentFilter,
  type Style,
  type TranslationProject,
} from '@/lib/translation'
import { EditionPanel } from './edition-panel'
import { GlossaryPanel } from './glossary-panel'
import { SegmentEditor } from './segment-editor'
import { ProjectForm } from './project-form'

function ProjectDesk({
  project,
  projects,
  edit,
}: {
  project: TranslationProject
  projects: TranslationProject[]
  edit: EditProject
}) {
  const [cursor, setCursor] = useState(project.cursor)
  const [filter, setFilter] = useState<SegmentFilter>('all')
  const [query, setQuery] = useState('')
  const [style, setStyle] = useState<Style>('literal')
  const [paste, setPaste] = useState('')
  const [message, setMessage] = useState('')
  const visible = findSegments(project, filter, query)
  const stats = projectStats(project)
  const count = project.segments.length
  const pending = nextUnapproved(project, cursor)
  const additions = batchAlignment(project, style, paste)
  const lines = excerpt(project)
  function jump(id: number) {
    setCursor(id)
    edit(current =>
      current.segments.some(row => row.line === id) ? { ...current, cursor: id } : current
    )
  }
  return (
    <div className="tr-main">
      <section className="tr-panel">
        <h2>
          {project.name} <small>vi → {project.language}</small>
        </h2>
        <label>
          Tên người dịch
          <input
            maxLength={100}
            value={project.translator}
            onChange={e => edit(current => ({ ...current, translator: e.target.value }))}
            placeholder="Ghi tên hoặc bút danh trên ấn bản"
          />
        </label>
        <p>
          {stats.literal}/{count} sát nghĩa · {stats.poetic}/{count} chuyển thơ · {stats.approved}/
          {count} đã duyệt.
        </p>
        <div className="tr-fields">
          <label>
            Lọc dòng
            <select value={filter} onChange={e => setFilter(e.target.value as SegmentFilter)}>
              {Object.entries(filterNames).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tìm trong nguyên tác và bản dịch
            <input
              type="search"
              value={query}
              maxLength={100}
              onChange={e => setQuery(e.target.value)}
            />
          </label>
        </div>
        <div className="tr-queue" aria-label="Các dòng đối dịch">
          {visible.map(row => (
            <button
              className="button secondary"
              key={row.line}
              aria-pressed={row.line === cursor}
              onClick={() => jump(row.line)}
            >
              Dòng {row.line}
              {row.approved ? ' ✓' : ''}
              {row.flagged ? ' ⚑' : ''}
            </button>
          ))}
        </div>
        {!visible.length && <p>Không có dòng phù hợp.</p>}
        <button
          className="text-button"
          disabled={pending === undefined || pending === cursor}
          onClick={() => pending !== undefined && jump(pending)}
        >
          Tới dòng chưa duyệt tiếp theo
        </button>
      </section>
      <SegmentEditor key={cursor} line={cursor} project={project} projects={projects} edit={edit} />
      <GlossaryPanel project={project} edit={edit} jump={jump} />
      <details className="tr-panel">
        <summary>Căn bản dịch nhiều dòng</summary>
        <p>
          Dán {count} dòng theo thứ tự bản nguồn, từ dòng {project.start} đến dòng {project.end}. Để
          dòng trống khi muốn bỏ qua. Lời dịch đã viết sẽ được giữ lại.
        </p>
        <label>
          Kiểu bản cần điền
          <select value={style} onChange={e => setStyle(e.target.value as Style)}>
            <option value="literal">Sát nghĩa</option>
            <option value="poetic">Chuyển thơ</option>
          </select>
        </label>
        <label>
          Lời dịch theo thứ tự nguồn
          <textarea
            rows={5}
            maxLength={count * 1501}
            value={paste}
            onChange={e => {
              setPaste(e.target.value)
              setMessage('')
            }}
          />
        </label>
        {paste &&
          (additions ? (
            <div className="tr-preview">
              <p>Sẽ điền {additions.length} dòng còn trống.</p>
              {additions.map(row => (
                <p key={row.line}>
                  <strong>{row.line}</strong> · {lines.find(verse => verse.id === row.line)?.text} →{' '}
                  {row.text}
                </p>
              ))}
            </div>
          ) : (
            <p>Kiểm tra số dòng và giới hạn 1.500 ký tự mỗi dòng.</p>
          ))}
        <button
          className="button secondary"
          disabled={!additions?.length}
          onClick={() => {
            if (edit(current => applyAlignment(current, style, paste))) {
              setPaste('')
              setMessage('Đã điền các dòng trống.')
            }
          }}
        >
          Điền phần đã căn
        </button>
        <p role="status">{message}</p>
      </details>
      <EditionPanel project={project} />
    </div>
  )
}

export function TranslationStudio() {
  const suggested = useSuggestedExcerpt()
  const { state, ready, storageAvailable, update } = useLocalStore(
    TRANSLATION_KEY,
    initialTranslations,
    parseTranslations
  )
  const [message, setMessage] = useState('')
  const [opened, setOpened] = useState<string | null>(null)
  // Remember navigation for future visits while keeping each open editor on its own project.
  const project =
    state.projects.find(item => item.id === opened) ??
    state.projects.find(item => item.id === state.activeId)
  const selectedId = ready ? (project?.id ?? null) : null
  useEffect(() => setOpened(selectedId), [selectedId])
  const full = state.projects.length >= PROJECT_LIMIT
  function add(candidate: TranslationProject) {
    const ok = update(book => addProject(book, candidate))
    if (ok) setOpened(candidate.id)
    setMessage(ok ? 'Đã mở dự án dịch.' : 'Không thêm được dự án. Hãy kiểm tra sức chứa.')
    return ok
  }
  async function importFile(file?: File) {
    if (!file) return
    if (file.size > TRANSLATION_FILE_LIMIT) {
      setMessage('Tệp vượt quá giới hạn 2 MB.')
      return
    }
    try {
      const candidate = readProject(JSON.parse(await file.text()), crypto.randomUUID())
      if (!candidate) {
        setMessage('Tệp dự án không hợp lệ.')
        return
      }
      add(candidate)
    } catch {
      setMessage('Không đọc được tệp dự án.')
    }
  }
  return (
    <div className="shell page-content tr-studio">
      <header className="tr-heading">
        <Languages size={32} aria-hidden="true" />
        <div>
          <h1>Xưởng đối dịch Kiều</h1>
          <p>
            Đặt lời dịch của bạn bên từng dòng nguyên tác, ghi lại cách dùng từ và biên tập một ấn
            bản song ngữ.
          </p>
        </div>
      </header>
      {!ready ? (
        <p role="status">Đang mở dự án dịch…</p>
      ) : (
        <>
          {!storageAvailable && (
            <p role="alert" className="tr-note">
              Bộ nhớ trình duyệt chưa dùng được. Tải tệp dự án trước khi rời trang để giữ bản dịch.
            </p>
          )}
          <div className="tr-layout">
            <aside className="tr-side">
              <section className="tr-panel">
                <h2>Dự án dịch</h2>
                {project && (
                  <label>
                    Mở dự án
                    <select
                      value={project.id}
                      onChange={e => {
                        const id = e.target.value
                        setOpened(id)
                        update(book =>
                          book.projects.some(item => item.id === id)
                            ? { ...book, activeId: id }
                            : book
                        )
                      }}
                    >
                      {state.projects.map(item => (
                        <option key={item.id} value={item.id}>
                          {item.name} · {item.language} · {item.start}–{item.end}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <small>
                  {state.projects.length}/{PROJECT_LIMIT} dự án trên thiết bị
                </small>
                <ProjectForm
                  key={suggested ? `${suggested.start}-${suggested.end}` : 'default'}
                  suggested={suggested}
                  empty={!project}
                  full={full}
                  onAdd={add}
                  setMessage={setMessage}
                />
              </section>
              <details className="tr-panel">
                <summary>Tệp trao đổi dự án</summary>
                <p>
                  Tệp JSON giữ cả hai bản, thuật ngữ và ghi chú riêng. Tệp nhập sẽ mở thành một dự
                  án riêng.
                </p>
                {project && (
                  <button
                    className="button secondary"
                    onClick={() =>
                      downloadText(shareProject(project), 'du-an-dich.json', 'application/json')
                    }
                  >
                    Tải dự án JSON
                  </button>
                )}
                <label>
                  Nhập dự án JSON
                  <input
                    type="file"
                    accept="application/json,.json"
                    disabled={full}
                    onChange={e => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      void importFile(file)
                    }}
                  />
                </label>
                {project && (
                  <button
                    className="text-button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Xóa dự án dịch “${project.name}” cùng ghi chú và thuật ngữ?`
                        )
                      ) {
                        update(book => removeProject(book, project.id))
                        setMessage('Đã xóa dự án.')
                      }
                    }}
                  >
                    Xóa dự án đang mở
                  </button>
                )}
              </details>
              <p role="status">{message}</p>
            </aside>
            {project ? (
              <ProjectDesk
                key={project.id}
                project={project}
                projects={state.projects}
                edit={change => update(book => editProject(book, project.id, change))}
              />
            ) : (
              <section className="tr-panel">
                <h2>Chưa có bản dịch</h2>
                <p>Lập dự án từ đoạn thơ hoặc mở tệp JSON đã lưu.</p>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  )
}
