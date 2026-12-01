'use client'

import { useRef, useState } from 'react'
import { useLocalStore } from '@/hooks/use-local-store'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { getPassage } from '@/lib/kieu'
import { excerpt, type ReadingRange } from '@/lib/reading-room'
import {
  addMark,
  categories,
  emptyNotebook,
  markedCoverage,
  markKey,
  MARK_LIMIT,
  MARGIN_KEY,
  mergeLayer,
  packLayer,
  parseNotebook,
  readLayer,
  reviseMark,
  sourceWords,
  type Anchor,
  type Layer,
  type Mark,
} from '@/lib/marginalia'
import { downloadText } from '@/components/download-text'
import { AnnotationEditor } from './annotation-editor'
import { MarkIndex } from './mark-index'

export function MarginaliaDesk() {
  const suggested = useSuggestedExcerpt()
  const { state, ready, storageAvailable, update } = useLocalStore(
    MARGIN_KEY,
    emptyNotebook,
    parseNotebook
  )
  const [range, setRange] = useState<ReadingRange>(suggested ?? { start: 1, end: 8 })
  const [from, setFrom] = useState(String(range.start))
  const [to, setTo] = useState(String(range.end))
  const [lineId, setLineId] = useState(range.start)
  const [layer, setLayer] = useState<Layer>('A')
  const [initial, setInitial] = useState<Mark | Anchor | null>(null)
  // Event handlers consult the current draft before switching line, layer or excerpt.
  const dirty = useRef(false)
  const [revision, setRevision] = useState(0)
  const [message, setMessage] = useState('')
  const [incoming, setIncoming] = useState<Mark[] | null>(null)
  const [overlay, setOverlay] = useState(true)
  const lines = excerpt(range)
  const line = lines.find(l => l.id === lineId) ?? lines[0]
  const ids = lines.map(l => l.id)
  const scoped = state.marks.filter(m => ids.includes(m.line) && m.layer === layer)
  const coverage = markedCoverage(lines, scoped)
  const unmarked = lines.filter(l => !scoped.some(m => m.line === l.id))
  const candidate = { start: Number(from), end: Number(to) }
  function mayLeaveDraft() {
    return !dirty.current || window.confirm('Bỏ thay đổi chưa lưu trong chú giải đang viết?')
  }
  function selectLine(id: number) {
    if (id === line.id || !mayLeaveDraft()) return
    setLineId(id)
    resetEditor(null)
  }
  function resetEditor(anchor: Anchor | Mark | null) {
    dirty.current = false
    setInitial(anchor)
    setRevision(n => n + 1)
  }
  function openRange(r: ReadingRange) {
    setRange(r)
    setFrom(String(r.start))
    setTo(String(r.end))
    setLineId(r.start)
    resetEditor(null)
    setMessage('')
  }
  function openAnchor(a: Anchor | Mark) {
    if (!mayLeaveDraft()) return
    if (!ids.includes(a.line)) {
      const pair = getPassage(a.line)
      if (!pair.length) return
      openRange({ start: pair[0].id, end: pair[pair.length - 1].id })
    }
    if ('layer' in a) setLayer(a.layer)
    setLineId(a.line)
    resetEditor(a)
    document.getElementById('margin-editor')?.scrollIntoView({ block: 'start' })
  }
  function modify(original: Mark, next: Mark | null) {
    const editing = initial && 'layer' in initial && markKey(initial) === markKey(original)
    if (editing && !mayLeaveDraft()) return
    const success = update(book => reviseMark(book, original, next))
    if (!success) setMessage('Ghi chú đã thay đổi. Hãy mở lại bản hiện tại.')
    else if (editing) resetEditor(null)
  }
  const fresh = incoming ? mergeLayer(state, incoming, layer).marks.length - state.marks.length : 0
  return (
    <div className="shell page-content margin-desk">
      <header className="page-heading">
        <h1>Sổ chú giải Kiều</h1>
        <p>Ghi cách đọc bên từng cụm thơ, rồi đặt hai lớp chú giải cạnh nhau.</p>
      </header>
      {ready && !storageAvailable && (
        <p role="status">Sổ hiện được giữ trong phiên này. Bạn có thể tải từng lớp để lưu lại.</p>
      )}
      <div className="margin-layout">
        <aside className="margin-side">
          <section className="margin-panel">
            <h2>Đoạn đang đọc</h2>
            <form
              onSubmit={e => {
                e.preventDefault()
                if (
                  (candidate.start !== range.start || candidate.end !== range.end) &&
                  excerpt(candidate).length &&
                  mayLeaveDraft()
                )
                  openRange(candidate)
              }}
            >
              <div className="margin-fields">
                <label>
                  Từ dòng
                  <input
                    type="number"
                    min="1"
                    required
                    value={from}
                    onChange={e => setFrom(e.target.value)}
                  />
                </label>
                <label>
                  Đến dòng
                  <input
                    type="number"
                    min="1"
                    required
                    value={to}
                    onChange={e => setTo(e.target.value)}
                  />
                </label>
              </div>
              <button className="button secondary" disabled={!excerpt(candidate).length}>
                Mở đoạn thơ
              </button>
            </form>
            {!excerpt(candidate).length && <p>Chọn từ 1 đến 40 dòng liên tiếp của bản văn.</p>}
            <label>
              Lớp đang viết
              <select
                value={layer}
                onChange={e => {
                  if (!mayLeaveDraft()) return
                  setLayer(e.target.value as Layer)
                  resetEditor(null)
                }}
              >
                <option value="A">Lớp A</option>
                <option value="B">Lớp B</option>
              </select>
            </label>
            <p>
              {coverage.covered}/{coverage.all} tiếng có chú giải · {lines.length - unmarked.length}
              /{lines.length} dòng đã ghi ở lớp {layer}.
            </p>
            <button
              className="text-button"
              disabled={!unmarked.length}
              onClick={() => {
                const next = unmarked.find(l => l.id > line.id) ?? unmarked[0]
                selectLine(next.id)
              }}
            >
              Tới dòng chưa chú giải
            </button>
          </section>
          <section className="margin-panel">
            <h2>Trao đổi một lớp</h2>
            <p>Tệp gồm mọi chú giải và lời ghi của lớp đã chọn trong toàn bộ sổ.</p>
            <button
              className="button secondary"
              disabled={!state.marks.some(m => m.layer === layer)}
              onClick={() =>
                downloadText(
                  packLayer(state.marks, layer),
                  'chu-giai-' + layer + '.json',
                  'application/json'
                )
              }
            >
              Tải lớp {layer}
            </button>
            <label>
              Đọc tệp chú giải
              <input
                type="file"
                accept=".json,application/json"
                onChange={async e => {
                  const file = e.currentTarget.files?.[0]
                  e.currentTarget.value = ''
                  setIncoming(null)
                  if (!file) return
                  try {
                    const imported = file.size <= 5_000_000 ? readLayer(await file.text()) : null
                    setIncoming(imported)
                    setMessage(imported ? '' : 'Tệp không hợp lệ hoặc không khớp bản văn.')
                  } catch {
                    setMessage('Chưa thể đọc tệp.')
                  }
                }}
              />
            </label>
            {incoming && (
              <div>
                <p>
                  {incoming.length} ghi chú trong tệp · có thể thêm {fresh} vào lớp {layer}. Sổ giữ
                  tối đa {MARK_LIMIT} ghi chú. Ghi chú trùng được giữ nguyên.
                </p>
                <div className="margin-row">
                  <button
                    className="text-button"
                    disabled={!fresh}
                    onClick={() => {
                      const changed = update(book => mergeLayer(book, incoming, layer))
                      setMessage(
                        changed
                          ? 'Đã nhập chú giải.'
                          : 'Không có đủ chỗ hoặc các ghi chú đã có trong sổ.'
                      )
                      setIncoming(null)
                    }}
                  >
                    Nhập vào lớp {layer}
                  </button>
                  <button className="text-button" onClick={() => setIncoming(null)}>
                    Bỏ tệp
                  </button>
                </div>
              </div>
            )}
          </section>
        </aside>
        <div className="margin-main">
          <section className="margin-panel">
            <h2>
              Bản văn · dòng {range.start}–{range.end}
            </h2>
            <label className="margin-check">
              <input
                type="checkbox"
                checked={overlay}
                onChange={e => setOverlay(e.target.checked)}
              />
              Tô các tiếng đã chú giải ở lớp {layer}
            </label>
            <div className="margin-lines">
              {lines.map(l => {
                const tokens = sourceWords(l.text)
                const row = scoped.filter(m => m.line === l.id)
                return (
                  <button
                    key={l.id}
                    aria-pressed={line.id === l.id}
                    onClick={() => selectLine(l.id)}
                  >
                    <small>{l.id}</small>
                    <span>
                      {tokens.map((t, i) => {
                        const labels = overlay
                          ? row
                              .filter(m => m.first <= i && i <= m.last)
                              .map(m => categories[m.category])
                          : []
                        return (
                          <span key={i}>
                            {l.text.slice(i ? tokens[i - 1].end : 0, t.offset)}
                            {labels.length ? (
                              <mark title={labels.join(' · ')}>{t.text}</mark>
                            ) : (
                              t.text
                            )}
                          </span>
                        )
                      })}
                      {l.text.slice(tokens.at(-1)?.end ?? 0)}
                    </span>
                  </button>
                )
              })}
            </div>
            <small>Nguyễn Du, Truyện Kiều · số dòng của bản văn trong ứng dụng.</small>
          </section>
          <div id="margin-editor">
            <AnnotationEditor
              key={revision}
              line={line}
              marks={state.marks}
              layer={layer}
              initial={initial}
              onDirty={value => {
                dirty.current = value
              }}
              onSave={(m, original) =>
                update(book => (original ? reviseMark(book, original, m) : addMark(book, m)))
              }
              onCancel={() => resetEditor(null)}
              onJump={openAnchor}
            />
          </div>
          <MarkIndex
            marks={state.marks}
            lineIds={ids}
            layer={layer}
            onOpen={openAnchor}
            onReview={m => modify(m, { ...m, reviewed: !m.reviewed })}
            onRemove={m => modify(m, null)}
          />
        </div>
      </div>
      <p role="status" className="margin-status">
        {message}
      </p>
    </div>
  )
}
