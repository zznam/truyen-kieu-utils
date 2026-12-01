'use client'

import { useEffect, useRef, useState } from 'react'
import { Scissors } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { downloadText } from '@/components/download-text'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { useLocalStore } from '@/hooks/use-local-store'
import { excerpt, type ReadingRange } from '@/lib/reading-room'
import {
  ERASURE_KEY,
  ERASURE_LIMITS,
  changeVariant,
  editableFile,
  emptyShelf,
  newErasure,
  poemText,
  readEditable,
  readPoem,
  readShelf,
  removeEntry,
  storeProject,
  travel,
  workspace,
  type Erasure,
  type ErasureEntry,
  type ReaderFile,
  type Slot,
  type Variant,
} from '@/lib/erasure'
import { CuttingTable } from './cutting-table'
import { ReadingProof } from './reading-proof'

export function ErasureDesk() {
  const suggested = useSuggestedExcerpt()
  const initial = suggested ?? { start: 1, end: 2 }
  return <Studio initial={initial} suggested={suggested} />
}
function Studio({ initial, suggested }: { initial: ReadingRange; suggested: ReadingRange | null }) {
  const [work, setWork] = useState(() => workspace(newErasure(initial)))
  const [origin, setOrigin] = useState(() => newErasure(initial))
  const [savedId, setSavedId] = useState('')
  const [slot, setSlot] = useState<Slot>('A')
  const [from, setFrom] = useState(String(initial.start)),
    [to, setTo] = useState(String(initial.end))
  const [reader, setReader] = useState<ReaderFile | null>(null)
  const [message, notify] = useState('')
  const ticket = useRef(0)
  const { state, update, ready, storageAvailable } = useLocalStore(
    ERASURE_KEY,
    emptyShelf,
    readShelf
  )
  const p = work.project,
    dirty = JSON.stringify(p) !== JSON.stringify(origin)
  const active = state.entries.find(e => e.id === savedId)
  const stale = !!savedId && (!active || JSON.stringify(active.project) !== JSON.stringify(origin))
  const range = { start: Number(from), end: Number(to) },
    lines = excerpt(range)
  const other = slot === 'A' ? 'B' : 'A'
  useEffect(
    () => () => {
      ticket.current++
    },
    []
  )
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  function canReplace() {
    return !dirty || window.confirm('Thay phần chỉnh sửa chưa lưu của bài đang mở?')
  }
  function openProject(project: Erasure, id = '') {
    if (!canReplace()) return
    ticket.current++
    setWork(workspace(project))
    setOrigin(project)
    setSavedId(id)
    setSlot('A')
    setFrom(String(project.range.start))
    setTo(String(project.range.end))
    notify('')
  }
  function changed(fn: (previous: typeof work) => typeof work) {
    ticket.current++
    notify('')
    setWork(fn)
  }
  function save(copy = false) {
    const id = copy || !savedId ? crypto.randomUUID() : savedId
    if (!update(s => storeProject(s, id, p, copy || !savedId ? null : origin))) {
      notify('Chưa lưu được. Kiểm tra số bản trong sổ hoặc mở lại bản đã đổi.')
      return
    }
    setSavedId(id)
    setOrigin(p)
    notify('Đã lưu bài vào sổ riêng.')
  }
  async function load(file: File | undefined, publicFile: boolean) {
    if (!file) return
    const token = ++ticket.current
    try {
      if (file.size > ERASURE_LIMITS.fileBytes) throw new Error()
      const raw = JSON.parse(await file.text())
      if (ticket.current !== token) return
      if (publicFile) {
        const view = readPoem(raw)
        if (!view) throw new Error()
        setReader(view)
        notify('')
      } else {
        const next = readEditable(raw)
        if (!next) throw new Error()
        openProject(next)
      }
    } catch {
      if (token === ticket.current) notify('Không đọc được tệp cho bản Kiều này.')
    }
  }
  function fileInput(file: HTMLInputElement, readOnly: boolean) {
    const f = file.files?.[0]
    file.value = ''
    void load(f, readOnly)
  }
  function deleteEntry(e: ErasureEntry) {
    if (!window.confirm('Xóa bản đã lưu trong sổ riêng?')) return
    if (!update(s => removeEntry(s, e))) {
      notify('Bản trong sổ đã đổi. Hãy xem lại trước khi xóa.')
      return
    }
    if (e.id === savedId) setSavedId('')
    notify('Đã xóa bản trong sổ.')
  }
  const printed = reader ? poemText(reader, reader.variant) : poemText(p, p[slot])
  return (
    <div className="shell page-content er-desk">
      <div className="er-screen">
        <header className="er-heading">
          <Scissors size={36} aria-hidden="true" />
          <div>
            <h1>Xưởng thơ lược chữ Kiều</h1>
            <p>
              Giữ lại những tiếng đã có trong đoạn thơ để tạo một bài mới theo thứ tự nguyên tác.
            </p>
          </div>
        </header>
        <p role="status">{message}</p>
        {!storageAvailable && (
          <p role="alert">Bộ nhớ trình duyệt không khả dụng. Tải dự án riêng để giữ cả hai bản.</p>
        )}
        {reader ? (
          <section className="er-card">
            <h2>Bản đọc nhận được</h2>
            <div className="er-poem">{printed}</div>
            <div className="er-actions">
              <Button onClick={() => setReader(null)}>Trở về bàn lược chữ</Button>
              <Button variant="outline" onClick={() => window.print()}>
                In bản đọc
              </Button>
            </div>
          </section>
        ) : (
          <>
            <div className="er-layout">
              <aside className="er-stack">
                <section className="er-card">
                  <h2>Đoạn nguồn</h2>
                  <div className="er-fields">
                    <label>
                      Dòng đầu
                      <input
                        inputMode="numeric"
                        maxLength={5}
                        value={from}
                        onChange={e => setFrom(e.target.value)}
                      />
                    </label>
                    <label>
                      Dòng cuối
                      <input
                        inputMode="numeric"
                        maxLength={5}
                        value={to}
                        onChange={e => setTo(e.target.value)}
                      />
                    </label>
                  </div>
                  <Button
                    variant="outline"
                    disabled={!/^\d+$/.test(from) || !/^\d+$/.test(to) || !lines.length}
                    onClick={() => openProject(newErasure(range))}
                  >
                    Bắt đầu bài từ đoạn này
                  </Button>
                  {suggested &&
                    (suggested.start !== p.range.start || suggested.end !== p.range.end) && (
                      <Button variant="outline" onClick={() => openProject(newErasure(suggested))}>
                        Dùng đoạn gợi ý {suggested.start}–{suggested.end}
                      </Button>
                    )}
                  <small>
                    Đang lược dòng {p.range.start}–{p.range.end} trong bản văn của ứng dụng.
                  </small>
                </section>
                <section className="er-card">
                  <h2>Thông tin bài thơ</h2>
                  <label>
                    Nhan đề
                    <input
                      maxLength={100}
                      value={p.title}
                      onChange={e => {
                        const title = e.target.value
                        changed(w => ({ ...w, project: { ...w.project, title } }))
                      }}
                    />
                  </label>
                  <label>
                    Người lược chữ
                    <input
                      maxLength={100}
                      value={p.byline}
                      onChange={e => {
                        const byline = e.target.value
                        changed(w => ({ ...w, project: { ...w.project, byline } }))
                      }}
                    />
                  </label>
                  <label>
                    Ghi chú riêng
                    <textarea
                      rows={3}
                      maxLength={1200}
                      value={p.note}
                      onChange={e => {
                        const note = e.target.value
                        changed(w => ({ ...w, project: { ...w.project, note } }))
                      }}
                    />
                  </label>
                </section>
                <section className="er-card">
                  <h2>Sổ bản thảo</h2>
                  <p>
                    {dirty
                      ? 'Có thay đổi chưa lưu.'
                      : savedId
                        ? 'Đang mở một bản đã lưu.'
                        : 'Bản làm việc trong phiên này.'}
                  </p>
                  {stale && (
                    <p role="alert">
                      Bản trong sổ đã đổi ở thẻ khác. Mở lại hoặc lưu riêng thành bản khác.
                    </p>
                  )}
                  <div className="er-actions">
                    <Button
                      disabled={
                        !ready ||
                        stale ||
                        (!savedId && state.entries.length >= ERASURE_LIMITS.projects)
                      }
                      onClick={() => save()}
                    >
                      Lưu vào sổ
                    </Button>
                    {savedId && (
                      <Button
                        variant="outline"
                        disabled={!ready || state.entries.length >= ERASURE_LIMITS.projects}
                        onClick={() => save(true)}
                      >
                        Lưu thành bản khác
                      </Button>
                    )}
                  </div>
                  {state.entries.map(e => (
                    <div className="er-saved" key={e.id}>
                      <strong>{e.project.title || 'Bài chưa đặt tên'}</strong>
                      <small>
                        Dòng {e.project.range.start}–{e.project.range.end}
                      </small>
                      <div className="er-actions">
                        <Button variant="outline" onClick={() => openProject(e.project, e.id)}>
                          Mở bản đã lưu
                        </Button>
                        <Button variant="ghost" onClick={() => deleteEntry(e)}>
                          Xóa bản đã lưu
                        </Button>
                      </div>
                    </div>
                  ))}
                  <details>
                    <summary>Trao đổi tệp</summary>
                    <Button
                      variant="outline"
                      onClick={() =>
                        downloadText(
                          JSON.stringify(editableFile(p), null, 2),
                          'du-an-luoc-chu.json',
                          'application/json'
                        )
                      }
                    >
                      Tải dự án riêng (cả ghi chú)
                    </Button>
                    <label>
                      Khôi phục dự án riêng
                      <input
                        type="file"
                        accept=".json,application/json"
                        onChange={e => fileInput(e.currentTarget, false)}
                      />
                    </label>
                    <label>
                      Mở tệp bản đọc
                      <input
                        type="file"
                        accept=".json,application/json"
                        onChange={e => fileInput(e.currentTarget, true)}
                      />
                    </label>
                  </details>
                </section>
              </aside>
              <div className="er-stack">
                <section className="er-card">
                  <h2>Hai phương án</h2>
                  <label>
                    Phương án đang sửa
                    <select value={slot} onChange={e => setSlot(e.target.value as Slot)}>
                      <option value="A">Bản A</option>
                      <option value="B">Bản B</option>
                    </select>
                  </label>
                  <div className="er-actions">
                    <Button
                      variant="outline"
                      disabled={!work.histories[slot].past.length}
                      onClick={() => changed(w => travel(w, slot, 'undo'))}
                    >
                      Hoàn tác bản {slot}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={!work.histories[slot].future.length}
                      onClick={() => changed(w => travel(w, slot, 'redo'))}
                    >
                      Làm lại bản {slot}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        if (
                          window.confirm(
                            'Thay bản ' +
                              other +
                              ' bằng lựa chọn và cách xuống dòng của bản ' +
                              slot +
                              '?'
                          )
                        ) {
                          changed(w => changeVariant(w, other, w.project[slot]))
                          setSlot(other)
                        }
                      }}
                    >
                      Sao bản {slot} sang {other}
                    </Button>
                  </div>
                </section>
                <CuttingTable
                  key={slot + ':' + p.range.start + ':' + p.range.end}
                  project={p}
                  slot={slot}
                  edit={(recipe: (v: Variant) => Variant) =>
                    changed(w => changeVariant(w, slot, recipe(w.project[slot])))
                  }
                />
                <ReadingProof project={p} slot={slot} />
              </div>
            </div>
          </>
        )}
      </div>
      <div className="er-print">{printed}</div>
    </div>
  )
}
