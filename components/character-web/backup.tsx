import { useRef, useState } from 'react'
import { downloadText } from '@/components/download-text'
import {
  readWebBackup,
  WEB_BYTES,
  webBackup,
  type CharacterWeb,
  type EditWeb,
} from '@/lib/character-web'
export function Backup({ w, edit }: { w: CharacterWeb; edit: EditWeb }) {
  const [incoming, setIncoming] = useState<{ base: string; value: CharacterWeb } | null>(null),
    [notice, setNotice] = useState('')
  const ticket = useRef(0)
  return (
    <details className="cw-card">
      <summary>Sao lưu mạng riêng</summary>
      <p>Bản JSON giữ tên chính, tên gọi khác, ghi chú riêng và mọi hồ sơ dẫn chứng.</p>
      <button
        className="button secondary"
        onClick={() => downloadText(webBackup(w), 'mang-nhan-vat-rieng.json', 'application/json')}
      >
        Tải bản sao riêng
      </button>
      <label>
        Đọc bản sao mạng nhân vật
        <input
          type="file"
          accept=".json,application/json"
          onChange={async e => {
            const turn = ++ticket.current,
              file = e.target.files?.[0],
              base = webBackup(w)
            e.target.value = ''
            setIncoming(null)
            setNotice('')
            if (!file) return
            try {
              const value = file.size <= WEB_BYTES ? readWebBackup(await file.text()) : null
              if (turn !== ticket.current) return
              if (value) setIncoming({ base, value })
              else setNotice('Tệp quá lớn hoặc dữ liệu mạng không hợp lệ.')
            } catch {
              if (turn === ticket.current) setNotice('Không đọc được tệp.')
            }
          }}
        />
      </label>
      {incoming && (
        <>
          <p>
            Bản sao có {incoming.value.figures.length} nhân vật và {incoming.value.ties.length} quan
            hệ.
          </p>
          <button
            className="button secondary"
            onClick={() => {
              const saved = edit(latest =>
                webBackup(latest) === incoming.base ? incoming.value : latest
              )
              setNotice(
                saved
                  ? 'Đã thay mạng bằng bản sao.'
                  : 'Mạng đã thay đổi từ khi chọn tệp. Hãy đọc lại bản sao.'
              )
              setIncoming(null)
            }}
          >
            Thay toàn bộ mạng bằng bản sao này
          </button>
        </>
      )}
      <p role="status">{notice}</p>
    </details>
  )
}
