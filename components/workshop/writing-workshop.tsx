'use client'

import { downloadText } from '@/components/download-text'

import { useRef, useState } from 'react'
import { BookOpen, Feather, Plus, Star } from 'lucide-react'
import { useLocalStore } from '@/hooks/use-local-store'
import {
  addDraft,
  blankDraft,
  checkpoint,
  draftName,
  exportPoem,
  forkDraft,
  initialWorkshop,
  MAX_BODY,
  MAX_DRAFTS,
  MAX_NOTE,
  MAX_TITLE,
  parseWorkshop,
  portfolio,
  removeDraft,
  updateDraft,
  WORKSHOP_KEY,
  type DraftChange,
  type PortfolioFilter,
  type PortfolioSort,
} from '@/lib/workshop'
import { PoemAnalysis } from './poem-analysis'
import { DraftHistory } from './draft-history'

const prompts = [
  'Nhớ lại một âm thanh đã lâu bạn chưa nghe. Mở câu lục bằng âm thanh ấy.',
  'Viết về một người đang chờ dưới mái hiên. Dùng một đồ vật để gợi thời gian.',
  'Chọn một mùi hương ở quê nhà. Để câu bát đưa người đọc tới một mùa khác.',
  'Cho dòng sông kể lại một cuộc chia tay, chỉ qua những gì nó nhìn thấy.',
  'Viết lời nhắn cho mình của mười năm trước. Kết câu bát bằng một hình ảnh.',
  'Miêu tả buổi sớm bằng hai giác quan khác nhau. Để màu sắc xuất hiện sau cùng.',
]

export function WritingWorkshop() {
  const { state, ready, storageAvailable, update } = useLocalStore(
    WORKSHOP_KEY,
    initialWorkshop,
    parseWorkshop
  )
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<PortfolioFilter>('all')
  const [sort, setSort] = useState<PortfolioSort>('recent')
  const [focus, setFocus] = useState(false)
  const [promptIndex, setPromptIndex] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const importInput = useRef<HTMLInputElement>(null)
  const titleInput = useRef<HTMLInputElement>(null)
  const draft = state.drafts.find(item => item.id === state.activeId)
  const atCapacity = state.drafts.length >= MAX_DRAFTS
  const visible = portfolio(state.drafts, query, filter, sort)

  function focusTitle() {
    requestAnimationFrame(() => titleInput.current?.focus())
  }
  function create() {
    const newDraft = blankDraft(crypto.randomUUID(), Date.now())
    if (update(book => addDraft(book, newDraft))) {
      setQuery('')
      setFilter('all')
      focusTitle()
    }
  }
  function edit(change: DraftChange) {
    if (!draft) return false
    const now = Date.now()
    return update(book => updateDraft(book, draft.id, change, now))
  }
  function makeCopy(versionId?: string) {
    if (!draft) return
    const id = crypto.randomUUID()
    const now = Date.now()
    if (update(book => forkDraft(book, draft.id, id, now, versionId))) {
      setQuery('')
      setFilter('all')
      setMessage('Đã mở bản viết riêng.')
      focusTitle()
    }
  }
  async function restore(file?: File) {
    if (!file) return
    if (file.size > 8 * 1024 * 1024) {
      setMessage('Tệp sao lưu vượt quá 8 MB.')
      return
    }
    try {
      const restored = parseWorkshop(JSON.parse(await file.text()))
      if (!restored) {
        setMessage('Tệp không đúng định dạng sổ viết.')
        return
      }
      if (
        !window.confirm(
          `Thay toàn bộ sổ viết trên thiết bị bằng ${restored.drafts.length} bài trong tệp này?`
        )
      )
        return
      update(() => restored)
      setQuery('')
      setFilter('all')
      setFocus(false)
      setMessage(`Đã khôi phục ${restored.drafts.length} bài.`)
    } catch {
      setMessage('Không đọc được tệp sao lưu.')
    }
  }

  return (
    <div className={`shell page-content workshop${focus ? ' workshop-focus' : ''}`}>
      <header className="workshop-heading">
        <Feather size={30} aria-hidden="true" />
        <div>
          <h1>Sổ viết lục bát</h1>
          <p>
            Viết thơ của riêng bạn. Đọc lại từng nhịp, thử vần và giữ những lần sửa trong cùng một
            cuốn sổ.
          </p>
        </div>
      </header>
      {!ready ? (
        <p role="status">Đang mở sổ viết…</p>
      ) : (
        <>
          {!storageAvailable && (
            <p className="workshop-warning" role="alert">
              Bộ nhớ trình duyệt chưa dùng được. Hãy tải bản sao lưu trước khi rời trang.
            </p>
          )}
          <div className="workshop-layout">
            <aside className="workshop-library" aria-label="Tủ bản thảo">
              <div className="workshop-panel">
                <h2>Tủ bản thảo</h2>
                <button className="button primary" onClick={create} disabled={atCapacity}>
                  <Plus size={16} /> Viết bài mới
                </button>
                <label>
                  Tìm trong sổ
                  <input
                    type="search"
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                    placeholder="Tên, lời thơ hoặc ghi chú"
                  />
                </label>
                <div className="workshop-fields">
                  <label>
                    Hiển thị
                    <select
                      value={filter}
                      onChange={event => setFilter(event.target.value as PortfolioFilter)}
                    >
                      <option value="all">Mọi bài</option>
                      <option value="writing">Đang viết</option>
                      <option value="finished">Hoàn tất</option>
                      <option value="favorites">Yêu thích</option>
                    </select>
                  </label>
                  <label>
                    Sắp xếp
                    <select
                      value={sort}
                      onChange={event => setSort(event.target.value as PortfolioSort)}
                    >
                      <option value="recent">Mới sửa</option>
                      <option value="title">Tên bài</option>
                    </select>
                  </label>
                </div>
                <p className="workshop-caption">
                  {visible.length} bài đang hiện · Sức chứa {state.drafts.length}/{MAX_DRAFTS}
                </p>
                <ul className="workshop-drafts">
                  {visible.map(item => (
                    <li key={item.id}>
                      <button
                        aria-pressed={draft?.id === item.id}
                        onClick={() => {
                          update(book =>
                            book.drafts.some(existing => existing.id === item.id)
                              ? { ...book, activeId: item.id }
                              : book
                          )
                          setMessage('')
                          focusTitle()
                        }}
                      >
                        <span>{draftName(item)}</span>
                        <small>
                          {item.favorite && '★ · '}
                          {item.finished ? 'Hoàn tất' : 'Đang viết'}
                        </small>
                      </button>
                    </li>
                  ))}
                </ul>
                {!visible.length && (
                  <p>
                    {state.drafts.length ? 'Không có bài phù hợp.' : 'Mở bài mới để bắt đầu viết.'}
                  </p>
                )}
              </div>
              <details className="workshop-panel">
                <summary>Sao lưu cả sổ</summary>
                <p>Bản sao gồm lời thơ, ghi chú riêng và các lần sửa.</p>
                <button
                  className="button secondary"
                  onClick={() =>
                    downloadText(JSON.stringify(state), 'so-viet-luc-bat.json', 'application/json')
                  }
                >
                  Tải sổ JSON
                </button>
                <button className="text-button" onClick={() => importInput.current?.click()}>
                  Khôi phục sổ từ tệp
                </button>
                <input
                  hidden
                  type="file"
                  ref={importInput}
                  accept="application/json,.json"
                  aria-label="Tệp sao lưu sổ viết"
                  onChange={event => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    void restore(file)
                  }}
                />
              </details>
            </aside>
            {draft ? (
              <div className="workshop-main">
                <section className="workshop-panel workshop-editor">
                  <div className="workshop-row">
                    <h2>Bàn viết</h2>
                    <button
                      className="text-button"
                      aria-pressed={focus}
                      onClick={() => setFocus(!focus)}
                    >
                      {focus ? 'Rời chế độ tập trung' : 'Viết tập trung'}
                    </button>
                  </div>
                  <label>
                    Tên bài
                    <input
                      ref={titleInput}
                      maxLength={MAX_TITLE}
                      value={draft.title}
                      onChange={event =>
                        edit(current => ({ ...current, title: event.target.value }))
                      }
                      placeholder="Bài chưa đặt tên"
                    />
                  </label>
                  <label>
                    Lời thơ
                    <textarea
                      className="workshop-paper"
                      rows={8}
                      maxLength={MAX_BODY}
                      value={draft.body}
                      onChange={event =>
                        edit(current => ({ ...current, body: event.target.value }))
                      }
                      placeholder={'Viết câu lục đầu tiên…\nRồi nối tiếp bằng câu bát.'}
                    />
                  </label>
                  <p className="workshop-caption">
                    {draft.body.length.toLocaleString('vi-VN')}/{MAX_BODY.toLocaleString('vi-VN')}{' '}
                    ký tự · {storageAvailable ? 'Tự lưu trên thiết bị' : 'Đang giữ trong phiên này'}
                  </p>
                  <div className="workshop-extras">
                    <details>
                      <summary>Ý viết và ghi chú</summary>
                      <div className="workshop-actions">
                        <button
                          className="button secondary"
                          onClick={() =>
                            setPromptIndex(index =>
                              index === null ? 0 : (index + 1) % prompts.length
                            )
                          }
                        >
                          {promptIndex === null ? 'Gợi một ý viết' : 'Gợi ý khác'}
                        </button>
                      </div>
                      {promptIndex !== null && (
                        <p className="workshop-prompt">{prompts[promptIndex]}</p>
                      )}
                      <label>
                        Ghi chú riêng
                        <textarea
                          maxLength={MAX_NOTE}
                          rows={3}
                          value={draft.note}
                          onChange={event =>
                            edit(current => ({ ...current, note: event.target.value }))
                          }
                        />
                      </label>
                    </details>
                    <div className="workshop-fields">
                      <label>
                        Mục tiêu cặp lục bát
                        <select
                          value={draft.goal}
                          onChange={event =>
                            edit(current => ({ ...current, goal: Number(event.target.value) }))
                          }
                        >
                          {Array.from({ length: 20 }, (_, index) => (
                            <option key={index} value={index + 1}>
                              {index + 1} cặp
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="workshop-check">
                        <input
                          type="checkbox"
                          checked={draft.finished}
                          onChange={event =>
                            edit(current => ({ ...current, finished: event.target.checked }))
                          }
                        />{' '}
                        Đã hoàn tất
                      </label>
                      <button
                        className="button secondary"
                        aria-pressed={draft.favorite}
                        onClick={() =>
                          edit(current => ({ ...current, favorite: !current.favorite }))
                        }
                      >
                        <Star size={16} fill={draft.favorite ? 'currentColor' : 'none'} /> Yêu thích
                        bài
                      </button>
                    </div>
                  </div>
                </section>
                <div className="workshop-extras">
                  <PoemAnalysis key={draft.id} draft={draft} />
                  <DraftHistory
                    key={`history-${draft.id}`}
                    draft={draft}
                    atCapacity={atCapacity}
                    onSave={label => {
                      const id = crypto.randomUUID()
                      const now = Date.now()
                      return edit(current => checkpoint(current, id, label, now))
                    }}
                    onFork={makeCopy}
                    onDelete={id =>
                      edit(current => ({
                        ...current,
                        versions: current.versions.filter(item => item.id !== id),
                      }))
                    }
                  />
                  <details className="workshop-panel">
                    <summary>Đọc bản sạch và xuất bài</summary>
                    <article className="workshop-preview">
                      <BookOpen size={20} />
                      <h2>{draftName(draft)}</h2>
                      <p className="workshop-verse">{draft.body || 'Chưa có lời thơ.'}</p>
                    </article>
                    <div className="workshop-actions">
                      <button
                        className="button secondary"
                        disabled={!draft.body.trim()}
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(exportPoem(draft))
                            setMessage('Đã chép tên bài và lời thơ.')
                          } catch {
                            setMessage('Không chép được. Bạn có thể tải bài TXT.')
                          }
                        }}
                      >
                        Chép bài thơ
                      </button>
                      <button
                        className="button secondary"
                        disabled={!draft.body.trim()}
                        onClick={() =>
                          downloadText(exportPoem(draft), 'bai-tho.txt', 'text/plain;charset=utf-8')
                        }
                      >
                        Tải bài TXT
                      </button>
                      <button
                        className="button secondary"
                        disabled={atCapacity}
                        onClick={() => makeCopy()}
                      >
                        Nhân bản để viết khác
                      </button>
                      <button
                        className="text-button"
                        onClick={() => {
                          if (window.confirm(`Xóa bài “${draftName(draft)}” cùng các lần sửa?`)) {
                            update(book => removeDraft(book, draft.id))
                            setMessage('Đã xóa bài khỏi sổ.')
                          }
                        }}
                      >
                        Xóa bài khỏi sổ
                      </button>
                    </div>
                  </details>
                </div>
              </div>
            ) : (
              <section className="workshop-panel">
                <h2>Sổ viết còn trống</h2>
                <p>Chọn “Viết bài mới” hoặc khôi phục một sổ đã lưu.</p>
              </section>
            )}
          </div>
          <p className="workshop-status" role="status">
            {message}
          </p>
        </>
      )}
    </div>
  )
}
