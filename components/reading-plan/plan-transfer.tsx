'use client'

import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { downloadText } from '@/components/download-text'
import {
  limits,
  planFile,
  readPlanFile,
  PLAN_FILE_BYTES,
  doneLines,
  type Plan,
} from '@/lib/reading-plan'

function ExportPlan({ plan }: { plan: Plan }) {
  const [notes, setNotes] = useState(false)
  return (
    <>
      <p>
        Tệp gồm lịch “{plan.title}” và tiến độ đã lưu. Chỉ thêm ghi chú riêng khi bạn muốn giữ bản
        sao cá nhân.
      </p>
      <label className="plan-check">
        <input type="checkbox" checked={notes} onChange={event => setNotes(event.target.checked)} />
        Kèm ghi chú riêng đã lưu
      </label>
      <Button
        variant="outline"
        onClick={() => {
          downloadText(
            planFile(plan, notes),
            notes ? 'lich-doc-rieng.json' : 'lich-doc.json',
            'application/json'
          )
          setNotes(false)
        }}
      >
        Tải lịch có thể chỉnh sửa
      </Button>
    </>
  )
}

export function PlanTransfer({
  plan,
  full,
  add,
}: {
  plan?: Plan
  full: boolean
  add: (plan: Plan) => string | null
}) {
  const [preview, setPreview] = useState<Plan | null>(null)
  const [message, setMessage] = useState('')
  const request = useRef(0)
  async function inspect(file: File) {
    const id = ++request.current
    setPreview(null)
    setMessage('Đang kiểm tra lịch…')
    let incoming: Plan | null = null
    try {
      if (file.size <= PLAN_FILE_BYTES) incoming = readPlanFile(await file.text())
    } catch {
      // Read errors leave the current shelf untouched.
    }
    if (id !== request.current) return
    setPreview(incoming)
    setMessage(incoming ? '' : 'Không đọc được lịch. Hãy chọn tệp JSON đúng ấn bản, tối đa 2 MiB.')
  }

  return (
    <details className="plan-box">
      <summary>Chuyển một lịch đọc</summary>
      {plan && <ExportPlan key={plan.id} plan={plan} />}
      <label>
        Mở tệp lịch đọc (.json)
        <input
          type="file"
          accept=".json,application/json"
          onChange={event => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void inspect(file)
          }}
        />
      </label>
      <p role="status">{message}</p>
      {preview && (
        <div className="plan-preview">
          <h2>{preview.title}</h2>
          <p>
            Dòng {preview.sessions[0].start}–{preview.sessions.at(-1)!.end} ·{' '}
            {preview.sessions.length} buổi · Đã đọc{' '}
            {preview.sessions.reduce((sum, session) => sum + doneLines(session), 0)} dòng ·{' '}
            {preview.sessions.filter(s => s.note).length} ghi chú riêng
          </p>
          <p>Lịch được thêm thành bản mới. Các lịch hiện có được giữ nguyên.</p>
          {full && <p>Đã đủ {limits.plans} lịch. Hãy dành chỗ trước khi thêm.</p>}
          <div className="plan-actions">
            <Button
              disabled={full}
              onClick={() => {
                const title = add(preview)
                if (title) setPreview(null)
                setMessage(
                  title
                    ? `Đã thêm “${title}”. Chọn lịch trong mục Lịch đang mở để đọc.`
                    : 'Chưa thể thêm lịch. Hãy kiểm tra lại danh sách lịch.'
                )
              }}
            >
              Thêm một bản mới
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setPreview(null)
                setMessage('')
              }}
            >
              Hủy nhập lịch
            </Button>
          </div>
        </div>
      )}
    </details>
  )
}
