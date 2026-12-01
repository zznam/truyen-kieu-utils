'use client'

import { useState } from 'react'
import { ListChecks } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useLocalStore } from '@/hooks/use-local-store'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { downloadText } from '@/components/download-text'
import type { ReadingRange } from '@/lib/reading-room'
import {
  addDesk,
  addSample,
  changeDesk,
  changeSample,
  initialRubrics,
  loadRubricCopy,
  newDesk,
  parseRubrics,
  removeConfirmedDesk,
  removeConfirmedSample,
  RUBRIC_KEY,
  RUBRIC_LIMITS,
  type EditDesk,
  type Review,
  type RubricDesk,
} from '@/lib/rubric'
import { blankSheet, feedbackSheet } from '@/lib/rubric-report'
import { CriteriaEditor } from './criteria-editor'
import { SampleEditor } from './sample-editor'

function Assessment({
  desk,
  edit,
  suggested,
  notify,
}: {
  desk: RubricDesk
  edit: EditDesk
  suggested: ReadingRange | null
  notify: (m: string) => void
}) {
  const [sampleId, setSampleId] = useState('')
  const [code, setCode] = useState('')
  const [review, setReview] = useState<Review>('a')
  const [edition, setEdition] = useState<'blank' | 'report'>('blank')
  const sample = desk.samples.find(s => s.id === sampleId) ?? desk.samples[0]
  const isReport = edition === 'report' && !!sample
  const paper = isReport ? feedbackSheet(sample, review) : blankSheet(desk.title, desk.criteria)
  function register() {
    const id = crypto.randomUUID()
    if (!edit(d => addSample(d, id, code)))
      return notify(
        'Mã cần khác các mẫu đã có. Điền đủ tên tiêu chí và mô tả bốn mức trước khi tạo mẫu.'
      )
    setSampleId(id)
    setCode('')
    setReview('a')
    notify('Đã chốt bộ tiêu chí cho mẫu mới.')
  }
  return (
    <>
      <div className="rb-layout rb-controls">
        <aside className="rb-stack">
          <CriteriaEditor desk={desk} edit={edit} notify={notify} />
          <section className="rb-panel">
            <h2>Mẫu bài làm</h2>
            <label>
              Mã mẫu mới
              <input
                maxLength={80}
                placeholder="Ví dụ: M03"
                value={code}
                onChange={e => setCode(e.target.value)}
              />
            </label>
            <Button
              disabled={!code.trim() || desk.samples.length >= RUBRIC_LIMITS.samples}
              onClick={register}
            >
              Tạo mẫu ẩn danh
            </Button>
            {sample && (
              <>
                <label>
                  Mẫu đang chấm
                  <select
                    value={sample.id}
                    onChange={e => {
                      setSampleId(e.target.value)
                      setReview('a')
                    }}
                  >
                    {desk.samples.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.code}
                      </option>
                    ))}
                  </select>
                </label>
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (!window.confirm('Xóa mẫu ' + sample.code + ' cùng hai lượt chấm?')) return
                    if (!edit(d => removeConfirmedSample(d, sample)))
                      notify('Mẫu đã thay đổi. Hãy kiểm tra bản mới trước khi xóa.')
                  }}
                >
                  Xóa mẫu này
                </Button>
              </>
            )}
          </section>
        </aside>
        {sample ? (
          <SampleEditor
            key={sample.id}
            sample={sample}
            edit={recipe => edit(d => changeSample(d, sample.id, recipe))}
            suggested={suggested}
            review={review}
            setReview={setReview}
          />
        ) : (
          <section className="rb-panel">
            <h2>Chưa có mẫu để chấm</h2>
            <p>
              Chỉnh tiêu chí rồi đặt một mã mẫu để bắt đầu. Bạn có thể dùng bài viết trên giấy khi
              chấm.
            </p>
          </section>
        )}
      </div>
      <section className="rb-panel rb-exports rb-controls">
        <h2>Bản gửi và bản in</h2>
        <label>
          Nội dung xuất
          <select
            value={isReport ? 'report' : 'blank'}
            onChange={e => setEdition(e.target.value as typeof edition)}
          >
            <option value="blank">Bảng tiêu chí trống</option>
            {sample && <option value="report">Phiếu phản hồi · {sample.code}</option>}
          </select>
        </label>
        <div className="rb-actions">
          <Button
            variant="outline"
            onClick={() =>
              downloadText(
                paper,
                isReport ? 'phieu-phan-hoi.txt' : 'bang-tieu-chi.txt',
                'text/plain;charset=utf-8'
              )
            }
          >
            Tải bản đang xem
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            In bản đang xem
          </Button>
        </div>
      </section>
      <div className="rb-paper" aria-label="Bản xem trước">
        {paper}
      </div>
    </>
  )
}
export function RubricDeskPage() {
  const { state, ready, storageAvailable, update } = useLocalStore(
    RUBRIC_KEY,
    initialRubrics,
    parseRubrics
  )
  const [selected, setSelected] = useState('first')
  const [title, setTitle] = useState('')
  const [message, notify] = useState('')
  const suggested = useSuggestedExcerpt()
  const desk = state.desks.find(d => d.id === selected) ?? state.desks[0]
  function append(candidate: RubricDesk) {
    const added = update(s => addDesk(s, candidate))
    if (added) {
      setSelected(candidate.id)
      setTitle('')
    }
    notify(added ? 'Đã mở bảng mới.' : 'Tủ bảng đã đầy hoặc tệp chưa hợp lệ.')
  }
  async function importFile(file?: File) {
    if (!file) return
    try {
      if (file.size > RUBRIC_LIMITS.fileBytes) throw new Error()
      const d = loadRubricCopy(JSON.parse(await file.text()), crypto.randomUUID())
      if (!d) throw new Error()
      append(d)
    } catch {
      notify('Tệp bảng tiêu chí không hợp lệ.')
    }
  }
  return (
    <div className="shell page-content rb-desk">
      <header className="rb-heading rb-controls">
        <ListChecks aria-hidden="true" size={36} />
        <div>
          <h1>Bảng tiêu chí đọc Kiều</h1>
          <p>Thiết kế thang đánh giá, chấm bài ẩn danh và đối chiếu hai lượt đọc.</p>
        </div>
      </header>
      {!storageAvailable && (
        <p role="alert" className="rb-controls">
          Bộ nhớ trình duyệt không khả dụng. Hãy tải bản JSON để giữ các lượt chấm.
        </p>
      )}
      {suggested && (
        <p className="rb-notice rb-controls">
          Dòng {suggested.start}–{suggested.end} từ phòng đọc đang chờ trong mục đối chiếu của mỗi
          tiêu chí.
        </p>
      )}
      <p role="status" className="rb-controls">
        {message}
      </p>
      {ready ? (
        <>
          <section className="rb-panel rb-controls rb-library">
            <label>
              Bảng đang mở
              <select value={desk.id} onChange={e => setSelected(e.target.value)}>
                {state.desks.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.title || 'Bảng chưa có tên'}
                  </option>
                ))}
              </select>
            </label>
            <details>
              <summary>Quản lý bảng và bản sao</summary>
              <label>
                Tên bảng mới
                <input maxLength={100} value={title} onChange={e => setTitle(e.target.value)} />
              </label>
              <div className="rb-actions">
                <Button
                  disabled={!title.trim() || state.desks.length >= RUBRIC_LIMITS.desks}
                  variant="outline"
                  onClick={() => append(newDesk(crypto.randomUUID(), title.trim()))}
                >
                  Tạo bảng mới
                </Button>
                <Button
                  variant="outline"
                  disabled={!title.trim() || state.desks.length >= RUBRIC_LIMITS.desks}
                  onClick={() =>
                    append({ ...desk, id: crypto.randomUUID(), title: title.trim(), samples: [] })
                  }
                >
                  Sao tiêu chí sang bảng mới
                </Button>
              </div>
              <p>
                Tệp JSON chứa bài làm, cả hai lượt chấm và ghi chú riêng. Khi nhập, ứng dụng tạo một
                bản độc lập.
              </p>
              <Button
                variant="outline"
                onClick={() =>
                  downloadText(
                    JSON.stringify({ format: 'kieu-reading-rubric-v1', desk }, null, 2),
                    'bang-cham-kieu.json',
                    'application/json'
                  )
                }
              >
                Tải bảng riêng JSON
              </Button>
              <label>
                Nhập bảng riêng JSON
                <input
                  type="file"
                  accept=".json,application/json"
                  disabled={state.desks.length >= RUBRIC_LIMITS.desks}
                  onChange={e => {
                    const f = e.currentTarget.files?.[0]
                    e.currentTarget.value = ''
                    void importFile(f)
                  }}
                />
              </label>
              <Button
                variant="ghost"
                disabled={state.desks.length < 2}
                onClick={() => {
                  if (!window.confirm('Xóa bảng đang mở cùng toàn bộ mẫu và lượt chấm?')) return
                  if (!update(s => removeConfirmedDesk(s, desk)))
                    notify('Chưa xóa bảng. Hãy kiểm tra dữ liệu mới và số bảng còn lại.')
                }}
              >
                Xóa bảng đang mở
              </Button>
            </details>
          </section>
          <Assessment
            key={desk.id}
            desk={desk}
            edit={recipe => update(s => changeDesk(s, desk.id, recipe))}
            notify={notify}
            suggested={suggested}
          />
        </>
      ) : (
        <p>Đang mở bảng tiêu chí…</p>
      )}
    </div>
  )
}
