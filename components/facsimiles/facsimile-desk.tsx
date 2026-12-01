'use client'

import { useEffect, useRef, useState } from 'react'
import { ScanLine } from 'lucide-react'
import { downloadText } from '@/components/download-text'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { excerpt, type ReadingRange } from '@/lib/reading-room'
import {
  FILE_BYTES,
  MAX_REGIONS,
  emptyPage,
  formBox,
  formFrom,
  formRange,
  moveRegion,
  placedRegion,
  publicManifest,
  readWorkingFile,
  reopenManifest,
  sameImage,
  sameForm,
  validBox,
  workingFile,
  type Box,
  type PageDraft,
  type Region,
  type RegionForm,
  type Turn,
} from '@/lib/facsimile'
import { openLocalImage } from './local-image'
import { PageImage } from './page-image'
import { ReadingOrder } from './reading-order'
import { RegionEditor } from './region-editor'

const defaultRange = { start: 1, end: 2 }
export function FacsimileDesk() {
  const suggested = useSuggestedExcerpt()
  const [project, setProject] = useState(emptyPage)
  const [form, setForm] = useState(() => formFrom(suggested ?? defaultRange))
  const [baseRange, setBaseRange] = useState<ReadingRange>(suggested ?? defaultRange)
  const [selected, setSelected] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [message, notify] = useState('')
  const [busy, setBusy] = useState(false)
  const reading = useRef(false)
  const imageRef = useRef('')
  const mounted = useRef(false)
  const [history, setHistory] = useState<Region[][]>([])
  const [backedUp, setBackedUp] = useState(false)
  const region = project.regions.find(r => r.id === selected)
  const original = formFrom(baseRange, region)
  const pending = !sameForm(form, original)
  const hasWork = !!(
    project.image ||
    project.page ||
    project.edition ||
    project.collection ||
    project.note ||
    pending
  )
  const source = formRange(form),
    box = formBox(form)
  const valid =
    validBox(box) &&
    !!excerpt(source).length &&
    (!!selected || project.regions.length < MAX_REGIONS)
  const manifest = publicManifest(project)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      if (imageRef.current) URL.revokeObjectURL(imageRef.current)
    }
  }, [])
  useEffect(() => {
    if (!hasWork || backedUp) return
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasWork, backedUp])
  function changed() {
    setBackedUp(false)
    notify('')
  }
  function provenance(
    patch: Partial<Pick<PageDraft, 'note' | 'edition' | 'page' | 'collection' | 'turn'>>
  ) {
    changed()
    setProject(s => ({ ...s, ...patch }))
  }
  function update(patch: Partial<RegionForm>) {
    changed()
    setForm(s => ({ ...s, ...patch }))
  }
  function replaceImage(url: string) {
    if (imageRef.current) URL.revokeObjectURL(imageRef.current)
    imageRef.current = url
    setImageUrl(url)
  }
  function mayReplaceForm() {
    return !pending || window.confirm('Thay các thay đổi chưa ghi của vùng đang soạn?')
  }
  function select(next?: Region) {
    if (next?.id === selected || !mayReplaceForm()) return
    const range = next?.range ?? suggested ?? defaultRange
    setSelected(next?.id ?? '')
    setBaseRange(range)
    setForm(formFrom(range, next))
    notify('')
  }
  function record(next: Region[]) {
    if (next === project.regions) return
    changed()
    setHistory(h => [...h, project.regions].slice(-20))
    setProject(s => ({ ...s, regions: next }))
  }
  function save() {
    if (!valid || !imageUrl) return
    const item = {
      id: selected || crypto.randomUUID(),
      label: form.label,
      range: source,
      box,
      note: form.note,
    }
    const next = placedRegion(project.regions, item)
    if (next === project.regions) return
    record(next)
    setSelected(item.id)
    setBaseRange(source)
    setForm(formFrom(source, item))
    notify('Đã ghi vùng đối chiếu.')
  }
  function undo() {
    const previous = history.at(-1)
    if (!previous || !mayReplaceForm()) return
    setHistory(h => h.slice(0, -1))
    setProject(s => ({ ...s, regions: previous }))
    changed()
    const active = previous.find(r => r.id === selected)
    setSelected(active?.id ?? '')
    setForm(formFrom(baseRange, active))
  }
  function remove() {
    if (!region || !window.confirm('Xóa vùng này cùng ghi chú và thay đổi chưa ghi của vùng?'))
      return
    record(project.regions.filter(r => r.id !== selected))
    setSelected('')
    setForm(formFrom(baseRange))
  }
  function mayReplacePage() {
    return !hasWork || window.confirm('Thay trang và phần đang soạn trong phiên này?')
  }
  function replaceProject(
    next: PageDraft,
    id: string,
    fields: RegionForm,
    initialRange: ReadingRange
  ) {
    if (!sameImage(project.image, next.image)) replaceImage('')
    setProject(next)
    setSelected(id)
    setForm(fields)
    setBaseRange(initialRange)
    setHistory([])
    changed()
  }
  async function read(file: File | undefined, kind: 'image' | 'private' | 'public') {
    if (!file || reading.current) return
    reading.current = true
    setBusy(true)
    try {
      if (kind === 'image') {
        const { ref, blob } = await openLocalImage(file)
        if (!mounted.current) return
        if (project.image && !sameImage(project.image, ref)) {
          notify('Ảnh này khác trang đã ghi. Chọn đúng tệp gốc hoặc bắt đầu trang mới.')
          return
        }
        replaceImage(URL.createObjectURL(blob))
        setProject(s => ({ ...s, image: ref }))
        if (!project.image) changed()
        notify('Đã mở đúng ảnh trên thiết bị.')
        return
      }
      if (file.size > FILE_BYTES) throw Error('size')
      const raw = JSON.parse(await file.text())
      if (!mounted.current) return
      if (kind === 'private') {
        const draft = readWorkingFile(raw)
        if (!draft) throw Error('file')
        if (!mayReplacePage()) return
        replaceProject(draft.project, draft.selected, draft.form, draft.baseRange)
        setBackedUp(true)
      } else {
        const imported = reopenManifest(raw)
        if (!imported) throw Error('file')
        if (!mayReplacePage()) return
        const first = imported.regions[0]
        replaceProject(imported, first.id, formFrom(first.range, first), first.range)
        setBackedUp(true)
      }
      notify('Đã mở bản đối chiếu. Nếu chưa thấy ảnh, chọn lại đúng tệp ảnh gốc.')
    } catch {
      if (mounted.current)
        notify(
          kind === 'image'
            ? 'Không mở được ảnh. Chọn PNG/JPEG, tối đa 12 MiB, 8.192 px mỗi chiều và 16 triệu điểm ảnh.'
            : 'Tệp không hợp lệ cho bản Kiều này hoặc vượt 512 KiB.'
        )
    } finally {
      reading.current = false
      if (mounted.current) setBusy(false)
    }
  }
  function fileInput(input: HTMLInputElement, kind: 'image' | 'private' | 'public') {
    const f = input.files?.[0]
    input.value = ''
    void read(f, kind)
  }
  function drawn(b: Box) {
    update({
      x: String(b.x / 100),
      y: String(b.y / 100),
      w: String(b.w / 100),
      h: String(b.h / 100),
    })
    notify('Đã điền khung. Kiểm tra đoạn nguồn rồi ghi vùng.')
  }
  return (
    <div className="shell page-content fa-desk">
      <header className="fa-head">
        <ScanLine aria-hidden="true" />
        <div>
          <h1>Bàn đối chiếu ảnh bản Kiều</h1>
          <p>Đặt khung lên ảnh trang sách rồi nối từng khung với các dòng của Nguyễn Du.</p>
        </div>
      </header>
      <p role="status" aria-live="polite">
        {busy ? 'Đang đọc tệp trên thiết bị…' : message}
      </p>
      <fieldset className="fa-layout" disabled={busy} inert={busy}>
        <div className="fa-stack">
          <section className="fa-card">
            <h2>Trang sách và xuất xứ</h2>
            <label>
              {project.image ? 'Chọn lại đúng ảnh gốc' : 'Chọn ảnh trang sách'}
              <input
                type="file"
                accept="image/png,image/jpeg"
                onChange={e => fileInput(e.currentTarget, 'image')}
              />
            </label>
            <p>
              Ảnh PNG/JPEG được đọc trên thiết bị. Tệp đối chiếu lưu dấu nhận diện ảnh để mở lại,
              không kèm ảnh hay tên tệp.
            </p>
            {project.image && (
              <p>
                Ảnh gốc: {project.image.width} × {project.image.height} px ·{' '}
                {imageUrl ? 'đã mở' : 'chờ chọn lại ảnh'}.
              </p>
            )}
            <label>
              Tên ấn bản
              <input
                maxLength={120}
                value={project.edition}
                onChange={e => provenance({ edition: e.target.value })}
              />
            </label>
            <label>
              Số hoặc ký hiệu trang
              <input
                maxLength={80}
                value={project.page}
                onChange={e => provenance({ page: e.target.value })}
              />
            </label>
            <label>
              Nơi lưu hoặc nguồn ảnh (công khai)
              <input
                maxLength={200}
                value={project.collection}
                onChange={e => provenance({ collection: e.target.value })}
              />
            </label>
            <label>
              Ghi chú riêng của trang
              <textarea
                maxLength={1500}
                value={project.note}
                onChange={e => provenance({ note: e.target.value })}
              />
            </label>
          </section>
          <RegionEditor
            form={form}
            update={update}
            selected={!!selected}
            valid={valid}
            suggested={suggested}
            save={save}
            reset={() => select()}
            hasImage={!!imageUrl}
            changed={pending}
          />
        </div>
        <div className="fa-stack">
          {imageUrl && project.image ? (
            <PageImage
              image={project.image}
              url={imageUrl}
              turn={project.turn}
              regions={project.regions}
              selected={selected}
              pending={box}
              onBox={drawn}
              onSelect={select}
              rotate={() => provenance({ turn: ((project.turn + 90) % 360) as Turn })}
            />
          ) : (
            <section className="fa-card fa-empty">
              <ScanLine size={36} aria-hidden="true" />
              <h2>{project.image ? 'Gắn lại ảnh trang sách' : 'Chưa mở ảnh trang sách'}</h2>
              <p>
                {project.image
                  ? 'Đã có dữ liệu đối chiếu. Chọn lại ảnh có cùng nội dung tệp để đặt các khung lên đúng trang.'
                  : 'Chọn một ảnh chụp hoặc bản quét để bắt đầu.'}
              </p>
            </section>
          )}
          <ReadingOrder
            regions={project.regions}
            id={selected}
            select={select}
            move={d => record(moveRegion(project.regions, selected, d))}
            remove={remove}
          />
          <button className="button secondary" disabled={!history.length} onClick={undo}>
            Hoàn tác thao tác vùng
          </button>
          <section className="fa-card">
            <h2>Trao đổi và lưu bản</h2>
            <p>
              Tải bản soạn riêng trước khi rời trang. Bản soạn giữ cả ghi chú và vùng đang nhập.
            </p>
            <div className="fa-tools">
              <button
                className="button primary"
                onClick={() => {
                  downloadText(
                    JSON.stringify(workingFile(project, selected, form, baseRange), null, 2),
                    'ban-soan-anh-kieu.json',
                    'application/json'
                  )
                  setBackedUp(true)
                }}
              >
                Tải bản soạn riêng
              </button>
              <button
                className="button secondary"
                disabled={!manifest || pending}
                onClick={() =>
                  manifest &&
                  downloadText(
                    JSON.stringify(manifest, null, 2),
                    'doi-chieu-anh-kieu.json',
                    'application/json'
                  )
                }
              >
                Tải đối chiếu công khai
              </button>
            </div>
            <small>
              Để xuất công khai, điền tên ấn bản, ký hiệu trang và ghi ít nhất một vùng. Ghi xong
              các thay đổi của vùng trước khi xuất.
            </small>
            <label>
              Khôi phục bản soạn riêng
              <input
                type="file"
                accept=".json,application/json"
                onChange={e => fileInput(e.currentTarget, 'private')}
              />
            </label>
            <label>
              Mở đối chiếu công khai
              <input
                type="file"
                accept=".json,application/json"
                onChange={e => fileInput(e.currentTarget, 'public')}
              />
            </label>
            <button
              className="button secondary"
              onClick={() => {
                if (mayReplacePage())
                  replaceProject(
                    emptyPage(),
                    '',
                    formFrom(suggested ?? defaultRange),
                    suggested ?? defaultRange
                  )
              }}
            >
              Bắt đầu trang mới
            </button>
          </section>
        </div>
      </fieldset>
    </div>
  )
}
