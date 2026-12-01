'use client'

import { useState } from 'react'
import { LibraryBig } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { useLocalStore } from '@/hooks/use-local-store'
import { downloadText } from '@/components/download-text'
import {
  BACKUP_BYTES,
  BIBLIOGRAPHY_KEY,
  MAX_SOURCES,
  addSource,
  editRecord,
  emptyBibliography,
  findSources,
  makeRecord,
  mergeBackup,
  mergeMetadata,
  parseBibliography,
  sourceKinds,
  stages,
  type Metadata,
  type ShelfFilter,
  type Source,
} from '@/lib/bibliography'
import { referenceLine, risLibrary } from '@/lib/bibliography-export'
import type { SlipDraft } from './evidence-cards'
import { RisImport } from './ris-import'
import { CatalogForm } from './catalog-form'
import { SourceRecord } from './source-record'

type Form = { heading: string; sourceId?: string; initial?: Metadata }
export function SourceDesk() {
  const { state, ready, storageAvailable, update } = useLocalStore(
    BIBLIOGRAPHY_KEY,
    emptyBibliography,
    parseBibliography
  )
  const suggested = useSuggestedExcerpt()
  const [active, setActive] = useState('')
  const [form, setForm] = useState<Form | null>(null)
  const [formDirty, setFormDirty] = useState(false)
  const [drafts, setDrafts] = useState<Map<string, SlipDraft>>(() => new Map())
  const initialSlip = {
    locator: '',
    quotation: '',
    start: suggested ? String(suggested.start) : '',
    end: suggested ? String(suggested.end) : '',
  }
  function closeForm() {
    setForm(null)
    setFormDirty(false)
  }
  function leaveForm() {
    if (formDirty && !window.confirm('Rời biểu mẫu và bỏ thay đổi chưa lưu?')) return false
    closeForm()
    return true
  }
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<Metadata['kind'] | 'all'>('all')
  const [filter, setFilter] = useState<ShelfFilter>('all')
  const [message, notify] = useState('')
  const source = state.sources.find(s => s.id === active) ?? state.sources[0]
  const matches = findSources(state.sources, query, kind, filter)
  function save(meta: Metadata) {
    if (!form) return
    const id = form.sourceId ?? crypto.randomUUID()
    const changed = update(s => {
      if (!form.sourceId) return addSource(s, makeRecord(id, meta))
      // Keep newer catalog edits made while this form was open in another tab.
      return editRecord(s, id, old => {
        const merged = form.initial && mergeMetadata(form.initial, meta, old.meta)
        return merged ? { ...old, meta: merged } : old
      })
    })
    if (!changed)
      return notify(
        'Chưa lưu được. Có thể tủ đã đầy hoặc thông tin đã đổi ở thẻ khác. Hãy hủy biểu mẫu và mở lại.'
      )
    setActive(id)
    closeForm()
    setQuery('')
    setFilter('all')
    setKind('all')
    notify('Đã lưu thông tin nguồn.')
  }
  async function importFile(file?: File) {
    if (!file) return
    try {
      if (file.size > BACKUP_BYTES) throw new Error()
      const incoming = parseBibliography(JSON.parse(await file.text()))
      if (!incoming) throw new Error()
      const changed = update(s => mergeBackup(s, incoming))
      notify(
        changed
          ? 'Đã ghép các nguồn mới vào tủ sách.'
          : 'Chưa thêm nguồn: các mã đã có trong tủ hoặc vượt giới hạn 60 nguồn.'
      )
    } catch {
      notify('Tệp sao lưu không hợp lệ.')
    }
  }
  function remove(record: Source) {
    if (
      !window.confirm(
        'Xóa nguồn “' + record.meta.title + '” cùng các phiếu trích và ghi chú của nguồn?'
      )
    )
      return
    update(s => ({ ...s, sources: s.sources.filter(r => r.id !== record.id) }))
    notify('Đã xóa nguồn.')
  }
  return (
    <div className="shell page-content bs-desk">
      <header className="bs-heading">
        <LibraryBig aria-hidden="true" size={36} />
        <div>
          <h1>Tủ sách tham khảo</h1>
          <p>Lập thư mục, ghi căn cứ đánh giá và đối chiếu lời trích với bản Kiều đang đọc.</p>
        </div>
      </header>
      {ready && !storageAvailable && (
        <p role="alert">
          Bộ nhớ trình duyệt không khả dụng. Hãy tải bản sao để giữ các nguồn trong phiên này.
        </p>
      )}
      {suggested && (
        <p className="bs-suggestion">
          Đã chọn dòng {suggested.start}–{suggested.end} từ phòng đọc. Mở hoặc tạo một nguồn để lập
          phiếu trích.
        </p>
      )}
      <p role="status" className="bs-notice">
        {message}
      </p>
      <div className="bs-layout">
        <aside className="bs-stack">
          <section className="bs-panel">
            <h2>Thư mục của tôi</h2>
            <Button
              disabled={!ready || state.sources.length >= MAX_SOURCES}
              onClick={() => {
                if (leaveForm()) setForm({ heading: 'Thêm nguồn tham khảo' })
              }}
            >
              Thêm nguồn tham khảo
            </Button>
            <label>
              Tìm trong tủ sách
              <input type="search" value={query} onChange={e => setQuery(e.target.value)} />
            </label>
            <label>
              Lọc loại nguồn
              <select value={kind} onChange={e => setKind(e.target.value as typeof kind)}>
                <option value="all">Mọi loại tài liệu</option>
                {Object.entries(sourceKinds).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Chọn nhóm nguồn
              <select value={filter} onChange={e => setFilter(e.target.value as ShelfFilter)}>
                <option value="all">Toàn bộ tủ sách</option>
                {Object.entries(stages).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
                <option value="verify">Cần kiểm chứng</option>
                <option value="incomplete">Thiếu thông tin thư mục</option>
                <option value="cited">Có phiếu trích</option>
              </select>
            </label>
            <p>
              {matches.length} trong {state.sources.length} nguồn
            </p>
            {matches.map(s => (
              <button
                key={s.id}
                className="bs-result"
                aria-pressed={source?.id === s.id && !form}
                onClick={() => {
                  if (!leaveForm()) return
                  setActive(s.id)
                  notify('')
                }}
              >
                <strong>{s.meta.title}</strong>
                <small>
                  {[s.meta.author, s.meta.edition, s.meta.year, stages[s.status]]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              </button>
            ))}
            {!!state.sources.length && !matches.length && <p>Không có nguồn phù hợp với bộ lọc.</p>}
          </section>
          <RisImport sources={state.sources} ready={ready} update={update} />
          <section className="bs-panel">
            <h2>Xuất tủ sách</h2>
            <p>Xuất thông tin thư mục của {matches.length} nguồn đang lọc.</p>
            <Button
              disabled={!matches.length}
              variant="outline"
              onClick={() =>
                downloadText(
                  matches.map(referenceLine).join('\n\n'),
                  'thu-muc.txt',
                  'text/plain;charset=utf-8'
                )
              }
            >
              Tải thư mục TXT
            </Button>
            <Button
              disabled={!matches.length}
              variant="outline"
              onClick={() =>
                downloadText(
                  risLibrary(matches),
                  'thu-muc.ris',
                  'application/x-research-info-systems'
                )
              }
            >
              Tải thư mục RIS
            </Button>
            <details>
              <summary>Sao lưu và khôi phục</summary>
              <p>
                Bản JSON chứa toàn bộ nguồn, phiếu trích và ghi chú riêng. Khi nhập, các nguồn đã có
                cùng mã được giữ nguyên.
              </p>
              <Button
                disabled={!ready}
                variant="outline"
                onClick={() =>
                  downloadText(
                    JSON.stringify(state, null, 2),
                    'tu-sach-kieu.json',
                    'application/json'
                  )
                }
              >
                Tải bản sao JSON
              </Button>
              <label>
                Ghép bản sao JSON
                <input
                  disabled={!ready}
                  type="file"
                  accept=".json,application/json"
                  onChange={e => {
                    const f = e.currentTarget.files?.[0]
                    e.currentTarget.value = ''
                    void importFile(f)
                  }}
                />
              </label>
            </details>
          </section>
        </aside>
        <div className="bs-stack">
          {form ? (
            <CatalogForm
              key={form.heading + (form.sourceId ?? '') + (form.initial?.title ?? '')}
              heading={form.heading}
              initial={form.initial}
              submit={save}
              cancel={closeForm}
              markDirty={() => setFormDirty(true)}
            />
          ) : source ? (
            <SourceRecord
              key={source.id}
              source={source}
              others={state.sources.filter(s => s.id !== source.id)}
              edit={recipe => update(s => editRecord(s, source.id, recipe))}
              editMeta={() =>
                setForm({
                  heading: 'Sửa thông tin thư mục',
                  initial: source.meta,
                  sourceId: source.id,
                })
              }
              newEdition={() =>
                setForm({
                  heading: 'Lập ấn bản khác',
                  initial: { ...source.meta, edition: '', year: '', url: '' },
                })
              }
              remove={() => remove(source)}
              notify={notify}
              draft={drafts.get(source.id) ?? initialSlip}
              changeDraft={changes =>
                setDrafts(previous =>
                  new Map(previous).set(source.id, {
                    ...(previous.get(source.id) ?? initialSlip),
                    ...changes,
                  })
                )
              }
            />
          ) : (
            <section className="bs-panel">
              <h2>{ready ? 'Chưa có nguồn tham khảo' : 'Đang mở tủ sách…'}</h2>
              {ready && (
                <p>Thêm cuốn sách, bài tạp chí hoặc trang mạng đầu tiên để ghi phiếu trích.</p>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
