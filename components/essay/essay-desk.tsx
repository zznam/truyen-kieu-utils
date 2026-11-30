'use client'

import { useEffect, useState } from 'react'
import { BookMarked } from 'lucide-react'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { useLocalStore } from '@/hooks/use-local-store'
import { downloadText } from '@/components/download-text'
import type { ReadingRange } from '@/lib/reading-room'
import {
  addArgument,
  addEssay,
  editEssay,
  essayFile,
  ESSAY_FILE_BYTES,
  ESSAY_KEY,
  initialEssays,
  MAX_ESSAYS,
  MAX_PROSE,
  newEssay,
  outlines,
  parseEssays,
  readEssay,
  removeEssay,
  type EditEssay,
  type Essay,
  type Outline,
} from '@/lib/essay'
import { essayTitle } from '@/lib/essay-review'
import { EvidenceBank } from './evidence-bank'
import { ArgumentEditor } from './argument-editor'
import { ReviewPanel } from './review-panel'

function WritingFrame({ essay, edit }: { essay: Essay; edit: EditEssay }) {
  return (
    <section className="es-panel">
      <h2>Câu hỏi và luận đề</h2>
      <div className="es-fields">
        <label>
          Nhan đề bài viết
          <input
            maxLength={100}
            value={essay.title}
            onChange={e => edit(current => ({ ...current, title: e.target.value }))}
          />
        </label>
        <label>
          Người viết
          <input
            maxLength={100}
            value={essay.author}
            onChange={e => edit(current => ({ ...current, author: e.target.value }))}
          />
        </label>
      </div>
      <label>
        Câu hỏi nghị luận
        <textarea
          rows={2}
          maxLength={600}
          value={essay.question}
          onChange={e => edit(current => ({ ...current, question: e.target.value }))}
        />
      </label>
      <label>
        Luận đề của bài
        <textarea
          rows={2}
          maxLength={MAX_PROSE}
          value={essay.thesis}
          onChange={e => edit(current => ({ ...current, thesis: e.target.value }))}
        />
      </label>
      <details>
        <summary>Mở bài, kết luận và mục tiêu độ dài</summary>
        <label>
          Lời dẫn mở bài
          <textarea
            rows={3}
            maxLength={MAX_PROSE}
            value={essay.intro}
            onChange={e => edit(current => ({ ...current, intro: e.target.value }))}
          />
        </label>
        <label>
          Kết luận
          <textarea
            rows={3}
            maxLength={MAX_PROSE}
            value={essay.closing}
            onChange={e => edit(current => ({ ...current, closing: e.target.value }))}
          />
        </label>
        <label>
          Mục tiêu tiếng tự viết
          <select
            value={essay.goal}
            onChange={e => edit(current => ({ ...current, goal: Number(e.target.value) }))}
          >
            {Array.from(new Set([0, 200, 400, 600, 1000, 1500, essay.goal]))
              .sort((a, b) => a - b)
              .map(goal => (
                <option key={goal} value={goal}>
                  {goal ? `${goal} tiếng` : 'Chưa đặt mục tiêu'}
                </option>
              ))}
          </select>
        </label>
      </details>
    </section>
  )
}

function EssayWorkspace({
  essay,
  edit,
  suggested,
}: {
  essay: Essay
  edit: EditEssay
  suggested: ReadingRange | null
}) {
  const [openId, setOpenId] = useState(essay.active)
  const block =
    essay.blocks.find(item => item.id === openId) ??
    essay.blocks.find(item => item.id === essay.active)!
  useEffect(() => setOpenId(block.id), [block.id])

  function open(id: string) {
    const found = edit(current =>
      current.blocks.some(item => item.id === id) ? { ...current, active: id } : current
    )
    if (found) setOpenId(id)
  }
  function createArgument() {
    const id = crypto.randomUUID()
    const added = edit(current => addArgument(current, id))
    if (added) setOpenId(id)
    return added
  }
  return (
    <div className="es-main">
      <WritingFrame essay={essay} edit={edit} />
      <ArgumentEditor essay={essay} block={block} edit={edit} open={open} create={createArgument} />
      <div id="es-bank" className="es-group">
        <EvidenceBank essay={essay} block={block} edit={edit} suggested={suggested} />
      </div>
      <div id="es-review" className="es-group">
        <ReviewPanel essay={essay} open={open} />
      </div>
    </div>
  )
}

export function EssayDesk() {
  const suggested = useSuggestedExcerpt()
  const { state, ready, storageAvailable, update } = useLocalStore(
    ESSAY_KEY,
    initialEssays,
    parseEssays
  )
  const [title, setTitle] = useState('')
  const [outline, setOutline] = useState<Outline>('close')
  const [message, setMessage] = useState('')
  const [opened, setOpened] = useState<string | null>(null)
  const essay =
    state.essays.find(e => e.id === opened) ?? state.essays.find(e => e.id === state.active)
  const selectedId = essay?.id ?? null
  useEffect(() => {
    if (ready) setOpened(selectedId)
  }, [ready, selectedId])
  const full = state.essays.length >= MAX_ESSAYS
  const edit: EditEssay = recipe => !!essay && update(shelf => editEssay(shelf, essay.id, recipe))
  async function recover(file?: File) {
    if (!file) return
    if (file.size > ESSAY_FILE_BYTES) {
      setMessage('Tệp vượt quá giới hạn 2 MB.')
      return
    }
    try {
      const imported = readEssay(JSON.parse(await file.text()), crypto.randomUUID())
      if (!imported) {
        setMessage('Tệp bài viết không hợp lệ.')
        return
      }
      const changed = update(shelf => addEssay(shelf, imported))
      if (changed) setOpened(imported.id)
      setMessage(changed ? 'Đã mở một bản riêng từ tệp.' : 'Sổ bài viết đã đầy.')
    } catch {
      setMessage('Không đọc được tệp bài viết.')
    }
  }
  return (
    <div className="shell page-content es-desk">
      <header className="es-heading">
        <BookMarked size={30} aria-hidden="true" />
        <div>
          <h1>Bàn lập luận Kiều</h1>
          <p>Dựng một bài nghị luận từ luận đề, những cách đọc đối lập và câu thơ làm căn cứ.</p>
        </div>
      </header>
      {!ready ? (
        <p role="status">Đang mở sổ bài viết…</p>
      ) : (
        <>
          {!storageAvailable && (
            <p className="es-note" role="alert">
              Bộ nhớ trình duyệt chưa dùng được. Hãy tải tệp bài viết trước khi rời trang.
            </p>
          )}
          <div className="es-layout">
            <aside className="es-sidebar">
              <section className="es-panel">
                <h2>Sổ bài viết</h2>
                {essay && (
                  <label>
                    Bài đang mở
                    <select
                      value={essay.id}
                      onChange={e => {
                        const id = e.target.value
                        const changed = update(shelf =>
                          shelf.essays.some(item => item.id === id)
                            ? { ...shelf, active: id }
                            : shelf
                        )
                        if (changed) setOpened(id)
                      }}
                    >
                      {state.essays.map(item => (
                        <option key={item.id} value={item.id}>
                          {essayTitle(item)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <small>
                  {state.essays.length}/{MAX_ESSAYS} bài trên thiết bị
                </small>
                <details open={!essay || undefined}>
                  <summary>Lập dàn ý mới</summary>
                  <form
                    className="es-group"
                    onSubmit={e => {
                      e.preventDefault()
                      if (!title.trim()) return
                      const candidate = newEssay(crypto.randomUUID(), title, outline)
                      if (update(shelf => addEssay(shelf, candidate))) {
                        setTitle('')
                        setOpened(candidate.id)
                      }
                    }}
                  >
                    <label>
                      Tên bài mới
                      <input
                        maxLength={100}
                        required
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                      />
                    </label>
                    <label>
                      Khung lập luận
                      <select value={outline} onChange={e => setOutline(e.target.value as Outline)}>
                        {Object.entries(outlines).map(([id, item]) => (
                          <option key={id} value={id}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button className="button primary" disabled={full || !title.trim()}>
                      Tạo bài theo dàn ý
                    </button>
                  </form>
                </details>
              </section>
              {essay && (
                <nav className="es-panel" aria-label="Trong bài viết">
                  <a className="text-link" href="#es-editor">
                    Tới luận đoạn đang viết
                  </a>
                  <a className="text-link" href="#es-bank">
                    Tới kho dẫn chứng
                  </a>
                  <a className="text-link" href="#es-review">
                    Tới phần soát bài
                  </a>
                </nav>
              )}
              <details className="es-panel">
                <summary>Tệp bài viết</summary>
                <p>Giữ lời văn, việc cần sửa, dàn ý và các trích dẫn trong cùng một tệp.</p>
                {essay && (
                  <button
                    className="button secondary"
                    onClick={() =>
                      downloadText(essayFile(essay), 'bai-lap-luan.json', 'application/json')
                    }
                  >
                    Tải bài JSON
                  </button>
                )}
                <label>
                  Nhập bài từ JSON
                  <input
                    type="file"
                    disabled={full}
                    accept="application/json,.json"
                    onChange={e => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      void recover(file)
                    }}
                  />
                </label>
                {essay && (
                  <button
                    className="text-button"
                    onClick={() => {
                      if (window.confirm(`Xóa bài “${essayTitle(essay)}” cùng dàn ý và dẫn chứng?`))
                        update(shelf => removeEssay(shelf, essay.id))
                    }}
                  >
                    Xóa bài đang mở
                  </button>
                )}
              </details>
              <p role="status">{message}</p>
            </aside>
            {essay ? (
              <EssayWorkspace key={essay.id} essay={essay} edit={edit} suggested={suggested} />
            ) : (
              <div className="es-panel">
                <h2>Chưa có bài viết</h2>
                <p>Lập dàn ý mới hoặc mở tệp bài viết đã lưu.</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
