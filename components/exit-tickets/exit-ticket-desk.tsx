'use client'

import { useMemo, useRef, useState } from 'react'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { downloadText } from '@/components/download-text'
import { type ReadingRange } from '@/lib/reading-room'
import {
  acceptReturn,
  BACKUP_BYTES,
  intakeLabels,
  newProject,
  publish,
  restoreProject,
  RETURN_BYTES,
  MAX_RETURNS,
  type ExitProject,
  type IntakeReason,
  type Issue,
} from '@/lib/exit-ticket'
import { pupilHandout } from '@/lib/exit-ticket-handout'
import { DesignPanel } from './design-panel'
import { ResultsPanel } from './results-panel'

function freshId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), n =>
    n.toString(16).padStart(2, '0')
  ).join('')
}
export function ExitTicketEntry() {
  const range = useSuggestedExcerpt() ?? { start: 1, end: 6 }
  return <Desk key={range.start + '/' + range.end} range={range} />
}
function Desk({ range }: { range: ReadingRange }) {
  const [project, setProject] = useState(() => newProject(freshId(), range))
  const [selected, setSelected] = useState(0)
  const [generation, setGeneration] = useState(0)
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  const reading = useRef(false)
  const issue = project.issues[selected]
  const ticket = issue?.ticket
  const handout = useMemo(() => (ticket ? pupilHandout(ticket) : ''), [ticket])
  function replace(next: ExitProject) {
    setProject(next)
    setGeneration(v => v + 1)
    setSelected(Math.max(0, next.issues.length - 1))
    setPreview(false)
  }
  function editIssue(next: Issue) {
    setProject({ ...project, issues: project.issues.map(i => (i === issue ? next : i)) })
    setMessage('')
  }
  async function read(files: File[], mode: 'backup' | 'returns') {
    if (!files.length || reading.current) return
    if (mode === 'returns' && files.length > MAX_RETURNS) {
      setMessage('Chọn tối đa 60 tệp mỗi đợt.')
      return
    }
    reading.current = true
    setBusy(true)
    try {
      if (mode === 'backup') {
        const f = files[0]
        const restored = f.size <= BACKUP_BYTES ? restoreProject(JSON.parse(await f.text())) : null
        if (!restored) {
          setMessage('Bản sao không hợp lệ hoặc vượt 5 MiB.')
          return
        }
        if (window.confirm('Thay toàn bộ bàn giáo viên bằng bản sao này?')) {
          replace(restored)
          setMessage('Đã khôi phục phiếu và các lần phát.')
        }
        return
      }
      let next = project
      const counts = new Map<IntakeReason, number>()
      for (const file of files) {
        let reason: IntakeReason = 'unreadable'
        if (file.size <= RETURN_BYTES) {
          try {
            const result = acceptReturn(next, JSON.parse(await file.text()))
            next = result.project
            reason = result.reason
          } catch {
            /* The remaining files can still be accepted. */
          }
        }
        counts.set(reason, (counts.get(reason) ?? 0) + 1)
      }
      setProject(next)
      setMessage([...counts].map(([r, n]) => intakeLabels[r] + ' · ' + n).join(' / '))
    } catch {
      setMessage('Không thể đọc bản sao đã chọn.')
    } finally {
      reading.current = false
      setBusy(false)
    }
  }
  return (
    <fieldset className="exit-board" disabled={busy} aria-label="Bàn phiếu cuối giờ">
      <p className="exit-session">
        Bàn giáo viên giữ dữ liệu trong phiên này. Tải bản sao riêng trước khi đóng trang.
      </p>
      {message && (
        <p role="status" className="exit-message">
          {message}
        </p>
      )}
      <div className="exit-columns">
        <DesignPanel
          project={project}
          setDraft={draft => {
            setProject({ ...project, draft })
            setMessage('')
          }}
          issue={() => {
            const next = publish(project, freshId())
            if (next) {
              replace(next)
              setMessage('Đã tạo lần phát ' + next.issues.length + '.')
            }
          }}
        />
        <section className="exit-card">
          <h2>Giao và thu phiếu</h2>
          {issue ? (
            <>
              <label>
                Lần phát đang xem
                <select
                  value={selected}
                  onChange={e => {
                    setSelected(Number(e.target.value))
                    setPreview(false)
                    setMessage('')
                  }}
                >
                  {project.issues.map((s, i) => (
                    <option key={s.ticket.issueId} value={i}>
                      {s.ticket.revision}. {s.ticket.title} · {s.responses.length} phiếu
                    </option>
                  ))}
                </select>
              </label>
              <p>
                Dòng {issue.ticket.range.start}–{issue.ticket.range.end} ·{' '}
                {issue.ticket.prompts.length} câu hỏi ·{' '}
                {issue.open ? 'Đang nhận bài' : 'Đã khóa nhận bài'}
              </p>
              <button
                className="button primary"
                onClick={() =>
                  downloadText(
                    handout,
                    'phieu-hoc-sinh-lan-' + issue.ticket.revision + '.html',
                    'text/html;charset=utf-8'
                  )
                }
              >
                Tải phiếu HTML cho học sinh
              </button>
              <p>
                Giao tệp HTML để học sinh mở ngoại tuyến, làm bài và gửi lại tệp JSON. Mỗi lượt dành
                cho một người.
              </p>
              <button
                className="button secondary"
                aria-expanded={preview}
                onClick={() => setPreview(v => !v)}
              >
                {preview ? 'Đóng bản xem thử' : 'Thử vai học sinh'}
              </button>
              {preview && (
                <iframe
                  title="Bản thử phiếu học sinh"
                  sandbox="allow-scripts allow-downloads allow-forms"
                  srcDoc={handout}
                />
              )}
              <label className="exit-check">
                <input
                  type="checkbox"
                  checked={!issue.open}
                  onChange={e => editIssue({ ...issue, open: !e.target.checked })}
                />
                Khóa nhận bài của lần phát này
              </label>
              <label>
                Nhận tệp trả lời ẩn danh
                <input
                  type="file"
                  accept=".json"
                  multiple
                  onChange={e => {
                    void read(Array.from(e.target.files ?? []), 'returns')
                    e.target.value = ''
                  }}
                />
              </label>
              <p>Chọn tối đa 60 tệp JSON. Mỗi phiếu được xếp về lần phát đã giao.</p>
            </>
          ) : (
            <p>Phát bản đầu tiên để mở phiếu học sinh và thu phản hồi.</p>
          )}
        </section>
      </div>
      {issue && (
        <ResultsPanel
          key={generation + '/' + issue.ticket.issueId}
          issue={issue}
          update={editIssue}
        />
      )}
      <details className="exit-card">
        <summary>Bản sao riêng và phiếu mới</summary>
        <p>Bản sao giữ bản soạn, nội dung các lần phát, từng câu trả lời và kế hoạch dạy tiếp.</p>
        <button
          className="button secondary"
          onClick={() =>
            downloadText(
              JSON.stringify(project, null, 2),
              'ban-sao-phieu-cuoi-gio.json',
              'application/json'
            )
          }
        >
          Tải bản sao giáo viên
        </button>
        <label>
          Khôi phục bản sao giáo viên
          <input
            type="file"
            accept=".json"
            onChange={e => {
              void read(Array.from(e.target.files ?? []), 'backup')
              e.target.value = ''
            }}
          />
        </label>
        <button
          className="button secondary"
          onClick={() => {
            if (window.confirm('Mở phiếu mới và thay dữ liệu của phiên này?')) {
              replace(newProject(freshId(), range))
              setMessage('Đã mở một phiếu mới.')
            }
          }}
        >
          Mở phiếu mới
        </button>
      </details>
      {busy && <p role="status">Đang đọc tệp…</p>}
    </fieldset>
  )
}
