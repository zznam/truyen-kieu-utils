import { useRef, useState } from 'react'
import { downloadText } from '@/components/download-text'
import {
  addRole,
  backupProject,
  LIMIT,
  readProjectFile,
  retireRole,
  type Adaptation,
  type EditProject,
} from '@/lib/adaptation'
import { adaptationLog, dramaturgy, roleName, sourceCoverage } from '@/lib/adaptation-edition'

export function CastPanel({ p, edit }: { p: Adaptation; edit: EditProject }) {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  return (
    <section className="adapt-panel">
      <h2>Nhân vật</h2>
      <form
        onSubmit={event => {
          event.preventDefault()
          const id = crypto.randomUUID()
          if (edit(latest => addRole(latest, id, name))) {
            setName('')
            setMessage('')
          } else setMessage('Tên vai đã có hoặc danh sách đã đầy.')
        }}
      >
        <label>
          Tên vai mới
          <input
            required
            value={name}
            maxLength={LIMIT.name}
            onChange={e => setName(e.target.value)}
          />
        </label>
        <button className="button secondary" disabled={!name.trim() || p.cast.length >= LIMIT.cast}>
          Thêm vai
        </button>
      </form>
      <p role="status">{message}</p>
      {p.cast.map(r => (
        <details key={r.id}>
          <summary>{roleName(p, r.id)}</summary>
          <label>
            Tên nhân vật
            <input
              value={r.name}
              maxLength={LIMIT.name}
              onChange={e =>
                edit(p => ({
                  ...p,
                  cast: p.cast.map(c => (c.id === r.id ? { ...c, name: e.target.value } : c)),
                }))
              }
            />
          </label>
          <label>
            Điều nhân vật muốn
            <textarea
              value={r.objective}
              maxLength={LIMIT.text}
              rows={2}
              onChange={e =>
                edit(p => ({
                  ...p,
                  cast: p.cast.map(c => (c.id === r.id ? { ...c, objective: e.target.value } : c)),
                }))
              }
            />
          </label>
          <button
            className="text-button"
            onClick={() => {
              if (window.confirm('Bỏ vai này? Lời thoại của vai sẽ chờ phân lại.'))
                setMessage(
                  edit(latest => retireRole(latest, p, r.id))
                    ? ''
                    : 'Vai hoặc lớp diễn đã thay đổi ở thẻ khác. Hãy kiểm tra trước khi bỏ vai.'
                )
            }}
          >
            Bỏ vai khỏi đoàn
          </button>
        </details>
      ))}
    </section>
  )
}

export function ReviewPanel({
  p,
  go,
}: {
  p: Adaptation
  go: (scene: string, beat?: string) => void
}) {
  const checks = dramaturgy(p)
  const covered = sourceCoverage(p)
  const decisions = adaptationLog(p)
  return (
    <section className="adapt-panel">
      <h2>Bàn biên tập</h2>
      <details>
        <summary>Soát kịch bản · {checks.length} mục cần xem</summary>
        {checks.length === 0 && <p>Các mục kiểm tra hiện đã đủ.</p>}
        <ul>
          {checks.map((issue, i) => (
            <li key={i}>
              {issue.scene ? (
                <button className="text-button" onClick={() => go(issue.scene!, issue.beat)}>
                  {issue.text} · cảnh {p.scenes.findIndex(s => s.id === issue.scene) + 1}
                  {issue.beat
                    ? ' · lớp ' +
                      (p.scenes
                        .find(s => s.id === issue.scene)!
                        .beats.findIndex(b => b.id === issue.beat) +
                        1)
                    : ''}
                </button>
              ) : (
                issue.text
              )}
            </li>
          ))}
        </ul>
      </details>
      <details>
        <summary>
          Đối chiếu đoạn nguồn · {covered.filter(v => v.count).length}/{covered.length} dòng đã dùng
        </summary>
        <ol className="adapt-source">
          {covered.map(v => (
            <li key={v.id}>
              <span>
                {v.id} · {v.text}
              </span>
              <small>{v.count ? v.count + ' lớp diễn' : 'Chưa khai thác'}</small>
            </li>
          ))}
        </ol>
      </details>
      <details>
        <summary>Nhật ký lựa chọn · {decisions.length}</summary>
        {decisions.length === 0 ? (
          <p>Ghi lựa chọn chuyển thể trong một lớp diễn để mở nhật ký.</p>
        ) : (
          decisions.map(d => (
            <div key={d.beat}>
              <button className="text-button" onClick={() => go(d.scene, d.beat)}>
                Cảnh {d.sceneNumber} · lớp {d.beatNumber} · dòng {d.line}
              </button>
              <p>
                {d.approach} · {d.reason || 'Chưa ghi lý do'}
              </p>
            </div>
          ))
        )}
      </details>
    </section>
  )
}

export function BackupPanel({
  p,
  full,
  add,
}: {
  p: Adaptation | null
  full: boolean
  add: (p: Adaptation) => boolean
}) {
  const [incoming, setIncoming] = useState<Adaptation | null>(null)
  const [message, setMessage] = useState('')
  const ticket = useRef(0)
  return (
    <details className="adapt-panel">
      <summary>Bản sao biên tập</summary>
      {p && (
        <button
          className="button secondary"
          onClick={() => downloadText(backupProject(p), 'chuyen-the-kieu.json', 'application/json')}
        >
          Tải dự án kèm ghi chú
        </button>
      )}
      <label>
        Đọc bản sao dự án
        <input
          type="file"
          accept=".json,application/json"
          onChange={async event => {
            const current = ++ticket.current
            const file = event.target.files?.[0]
            event.target.value = ''
            setIncoming(null)
            setMessage('')
            if (!file) return
            try {
              const next =
                file.size <= LIMIT.fileBytes
                  ? readProjectFile(await file.text(), crypto.randomUUID())
                  : null
              if (current !== ticket.current) return
              setIncoming(next)
              if (!next) setMessage('Tệp quá lớn hoặc có dữ liệu dự án không hợp lệ.')
            } catch {
              if (current === ticket.current) setMessage('Không đọc được bản sao.')
            }
          }}
        />
      </label>
      {incoming && (
        <>
          <p>
            {incoming.title || 'Bản chưa đặt tên'} · {incoming.scenes.length} cảnh ·{' '}
            {incoming.cast.length} vai
          </p>
          <button
            className="button secondary"
            disabled={full}
            onClick={() => {
              if (add(incoming)) {
                setIncoming(null)
                setMessage('Đã nhập thành một dự án riêng.')
              }
            }}
          >
            Nhập thành dự án mới
          </button>
        </>
      )}
      <p role="status">{message}</p>
    </details>
  )
}
