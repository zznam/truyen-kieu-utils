import { useRef, useState } from 'react'
import { downloadText } from '@/components/download-text'
import {
  backup,
  emptyTimeline,
  FILE_BYTES,
  readBackup,
  type Edit,
  type Timeline,
} from '@/lib/narrative-time'
import { publicTimeline } from '@/lib/narrative-time-order'

export function Editions({ w, edit }: { w: Timeline; edit: Edit }) {
  const [names, setNames] = useState(false)
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState<{ before: string; value: Timeline } | null>(null)
  const ticket = useRef(0)
  const edition = publicTimeline(w, names)
  return (
    <>
      <section className="ntime-card">
        <h2>Bản thời gian để chia sẻ</h2>
        <p>
          Bản này gồm dẫn chứng, nhãn thủ pháp, các nhận định và thứ tự suy ra. Lời giải thích riêng
          được giữ trong sổ.
        </p>
        <label className="ntime-check">
          <input type="checkbox" checked={names} onChange={e => setNames(e.target.checked)} />
          Kèm tên sự kiện do tôi viết
        </label>
        <details>
          <summary>Xem bản công khai</summary>
          <pre>{edition}</pre>
        </details>
        <div className="ntime-actions">
          <button
            className="button secondary"
            disabled={!w.events.length}
            onClick={() => window.print()}
          >
            In hai trật tự
          </button>
          <button
            className="text-button"
            disabled={!w.events.length}
            onClick={() =>
              downloadText(edition, 'hai-trat-tu-kieu.txt', 'text/plain;charset=utf-8')
            }
          >
            Tải trục công khai
          </button>
        </div>
      </section>
      <details className="ntime-card">
        <summary>Bản sao trục riêng</summary>
        <button
          className="button secondary"
          onClick={() => downloadText(backup(w), 'thoi-gian-tu-su-kieu.json', 'application/json')}
        >
          Tải trục kèm lý giải riêng
        </button>
        <label>
          Đọc bản sao trục thời gian
          <input
            type="file"
            accept=".json,application/json"
            onChange={async e => {
              const turn = ++ticket.current,
                file = e.target.files?.[0]
              e.target.value = ''
              setPending(null)
              setNotice('')
              if (!file) return
              const before = backup(w)
              try {
                const value = file.size <= FILE_BYTES ? readBackup(await file.text()) : null
                if (turn !== ticket.current) return
                if (value) setPending({ before, value })
                else setNotice('Tệp quá lớn hoặc dữ liệu trục không hợp lệ.')
              } catch {
                if (turn === ticket.current) setNotice('Không đọc được bản sao.')
              }
            }}
          />
        </label>
        {pending && (
          <>
            <p>
              {pending.value.title || 'Trục chưa đặt tên'} · {pending.value.events.length} sự kiện ·{' '}
              {pending.value.claims.length} nhận định
            </p>
            <button
              className="button secondary"
              onClick={() => {
                const saved = edit(latest =>
                  backup(latest) === pending.before ? pending.value : latest
                )
                setNotice(
                  saved
                    ? 'Đã thay trục bằng bản sao.'
                    : 'Trục đã đổi từ khi chọn tệp. Hãy đọc lại bản sao trước khi thay.'
                )
                setPending(null)
              }}
            >
              Thay trục hiện tại bằng bản sao này
            </button>
          </>
        )}
        <button
          className="text-button"
          onClick={() => {
            if (window.confirm('Xóa toàn bộ trục cùng các sự kiện và nhận định?')) {
              setNotice(
                edit(latest => (backup(latest) === backup(w) ? emptyTimeline() : latest))
                  ? 'Đã xóa trục.'
                  : 'Trục đã đổi ở thẻ khác. Hãy đọc lại.'
              )
              setPending(null)
            }
          }}
        >
          Xóa trục và bắt đầu lại
        </button>
        <p role="status">{notice}</p>
      </details>
      <pre className="ntime-print">{edition}</pre>
    </>
  )
}
