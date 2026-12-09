'use client'

import { useState } from 'react'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { useLocalStore } from '@/hooks/use-local-store'
import {
  DIALOGUE_KEY,
  MAX_DIALOGUES,
  emptyDialogue,
  parseDialogue,
  projectMatches,
  saveDialogue,
  sameDialogueRange,
} from '@/lib/dialogue-annotation'
import { DialogueComparison } from './dialogue-comparison'
import { DialogueEditor } from './dialogue-editor'
import { RangeFields, readRange } from './shared'

export function DialogueDesk() {
  const suggested = useSuggestedExcerpt()
  return (
    <DialogueLibrary
      key={`${suggested?.start}:${suggested?.end}`}
      initialStart={String(suggested?.start ?? 1)}
      initialEnd={String(suggested?.end ?? 8)}
    />
  )
}

function DialogueLibrary({
  initialStart,
  initialEnd,
}: {
  initialStart: string
  initialEnd: string
}) {
  const { state, ready, update, storageAvailable } = useLocalStore(
    DIALOGUE_KEY,
    emptyDialogue,
    parseDialogue
  )
  const [active, setActive] = useState('')
  const [title, setTitle] = useState('')
  const [start, setStart] = useState(initialStart)
  const [end, setEnd] = useState(initialEnd)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const project = state.projects.find(item => item.id === active)
  const visible = state.projects.filter(item => projectMatches(item, query))
  if (!ready) return <p role="status">Đang mở sổ lời thoại…</p>

  function create() {
    const range = readRange(start, end)
    if (!title.trim() || !range) {
      setStatus('Nhập tên và chọn đoạn nguyên văn dài tối đa 40 dòng.')
      return
    }
    const next = { id: crypto.randomUUID(), title, range, cast: [], turns: [] }
    if (update(book => saveDialogue(book, next))) {
      setActive(next.id)
      setTitle('')
      setStatus('Đã tạo bản gán lời.')
    } else setStatus('Không thể tạo bản mới. Hãy kiểm tra giới hạn của sổ.')
  }

  return (
    <>
      {!storageAvailable && (
        <p role="alert">
          Bộ nhớ trình duyệt đang gặp lỗi. Hãy tải bản gán lời trước khi đóng trang.
        </p>
      )}
      <div className="source-grid source-columns source-dialogue-header">
        <section className="source-panel">
          <h2>Mở đoạn mới</h2>
          <form
            className="source-stack"
            onSubmit={event => {
              event.preventDefault()
              create()
            }}
          >
            <label>
              Tên bản gán lời
              <input
                required
                value={title}
                maxLength={100}
                onChange={event => setTitle(event.target.value)}
              />
            </label>
            <RangeFields
              start={start}
              end={end}
              change={(from, to) => {
                setStart(from)
                setEnd(to)
              }}
            />
            <button
              className="button primary"
              type="submit"
              disabled={state.projects.length >= MAX_DIALOGUES}
            >
              Tạo bản gán lời
            </button>
          </form>
        </section>
        <section className="source-panel">
          <h2>Bản đã lưu</h2>
          <label>
            Tìm theo tên đoạn hoặc vai
            <input type="search" value={query} onChange={event => setQuery(event.target.value)} />
          </label>
          <ul className="source-list">
            {visible.map(item => (
              <li key={item.id}>
                <button
                  type="button"
                  className="text-button"
                  aria-pressed={item.id === active}
                  onClick={() => {
                    setActive(item.id)
                    setStatus('')
                  }}
                >
                  {item.title}
                </button>
              </li>
            ))}
          </ul>
          {!visible.length && <p>Chưa có bản phù hợp.</p>}
        </section>
      </div>
      <p role="status">{status}</p>
      {project && (
        <section className="source-stack" aria-labelledby="active-dialogue">
          <header className="source-panel">
            <h2 id="active-dialogue">{project.title}</h2>
            <form
              className="source-stack"
              key={project.id + project.title}
              onSubmit={event => {
                event.preventDefault()
                const name = new FormData(event.currentTarget).get('rename')?.toString().trim()
                if (
                  name &&
                  update(book => {
                    const current = book.projects.find(item => item.id === project.id)
                    return current ? saveDialogue(book, { ...current, title: name }) : book
                  })
                )
                  setStatus('Đã đổi tên.')
              }}
            >
              <label>
                Đổi tên bản đang mở
                <input name="rename" required maxLength={100} defaultValue={project.title} />
              </label>
              <div className="source-actions">
                <button className="button secondary" type="submit">
                  Lưu tên
                </button>
                <button
                  className="button secondary"
                  type="button"
                  disabled={state.projects.length >= MAX_DIALOGUES}
                  onClick={() => {
                    const id = crypto.randomUUID()
                    if (
                      update(book => {
                        const current = book.projects.find(item => item.id === project.id)
                        return current
                          ? saveDialogue(book, {
                              ...current,
                              id,
                              title: `Bản khác · ${current.title.slice(0, 88)}`,
                            })
                          : book
                      })
                    ) {
                      setActive(id)
                      setStatus('Đã tạo một cách gán lời riêng để đối chiếu.')
                    }
                  }}
                >
                  Nhân bản cách đọc
                </button>
                <button
                  className="text-button"
                  type="button"
                  onClick={() => {
                    if (!window.confirm(`Xóa bản gán lời “${project.title}”?`)) return
                    update(book => ({
                      ...book,
                      projects: book.projects.filter(item => item.id !== project.id),
                    }))
                    setActive('')
                    setStatus('Đã xóa bản gán lời.')
                  }}
                >
                  Xóa bản
                </button>
              </div>
            </form>
          </header>
          <DialogueEditor
            key={project.id}
            project={project}
            change={recipe =>
              update(book => {
                const current = book.projects.find(item => item.id === project.id)
                if (!current) return book
                const next = recipe(current)
                return next === current ? book : saveDialogue(book, next)
              })
            }
          />
          <DialogueComparison
            key={`compare:${project.id}`}
            project={project}
            alternatives={state.projects.filter(
              item => item.id !== project.id && sameDialogueRange(project, item)
            )}
          />
        </section>
      )}
    </>
  )
}
