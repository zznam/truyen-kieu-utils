'use client'

import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { MAX_SOURCES, sourceKinds, type Bibliography, type Source } from '@/lib/bibliography'
import {
  importRis,
  MAX_RIS_BYTES,
  readRis,
  risChoices,
  type RisRow,
} from '@/lib/bibliography-import'

type Props = {
  sources: Source[]
  ready: boolean
  update: (recipe: (previous: Bibliography) => Bibliography) => boolean
}
export function RisImport({ sources, ready, update }: Props) {
  const [text, setText] = useState('')
  const [rows, setRows] = useState<RisRow[]>([])
  const [selected, setSelected] = useState<number[]>([])
  const [message, setMessage] = useState('')
  const ticket = useRef(0)
  function change(value: string) {
    ++ticket.current
    setText(value)
    setRows([])
    setSelected([])
    setMessage('')
  }
  function preview(result: ReturnType<typeof readRis>) {
    setRows(result.rows)
    const blocked = risChoices(result.rows, sources)
    setSelected(result.rows.filter((_, i) => !blocked[i]).map(row => row.line))
    setMessage(result.notice)
  }
  async function load(file: File | undefined) {
    if (!file) return
    const token = ++ticket.current
    if (file.size > MAX_RIS_BYTES) {
      setMessage('Tệp RIS vượt quá 256 KiB.')
      return
    }
    try {
      const value = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
      if (token !== ticket.current) return
      const result = readRis(value)
      if (text.trim() && !result.rows.some(row => row.meta)) {
        setMessage(
          (result.notice || 'Tệp mới không có mục RIS hợp lệ.') +
            ' Đã giữ văn bản và lựa chọn hiện tại. Muốn sửa tệp mới, xóa văn bản hiện tại rồi chọn lại tệp.'
        )
        return
      }
      setText(value)
      preview(result)
    } catch {
      if (token === ticket.current) setMessage('Không đọc được tệp văn bản UTF-8.')
    }
  }
  const blocked = risChoices(rows, sources)
  const chosen = rows.filter((row, i) => selected.includes(row.line) && !blocked[i])
  const remaining = MAX_SOURCES - sources.length
  function insert() {
    const items = chosen.flatMap(row =>
      row.meta ? [{ id: crypto.randomUUID(), meta: row.meta }] : []
    )
    let count = 0
    const changed = update(current => {
      const next = importRis(current, items)
      count = next.sources.length - current.sources.length
      return next
    })
    setMessage(
      changed
        ? 'Đã thêm ' + count + ' nguồn vào tủ sách.'
        : 'Tủ sách đã thay đổi. Kiểm tra lại các mục và số chỗ còn lại.'
    )
    if (changed) setSelected([])
  }
  return (
    <section className="bs-panel">
      <details>
        <summary>Nhập thư mục RIS</summary>
        <p>
          Chọn tệp UTF-8 hoặc dán thư mục. Trong ô tác giả, dùng dấu chấm phẩy và một khoảng trắng
          để phân cách các tác giả.
        </p>
        <label>
          Đọc tệp RIS
          <input
            type="file"
            accept=".ris,.txt,text/plain,application/x-research-info-systems"
            onChange={e => {
              void load(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </label>
        <label>
          Văn bản RIS
          <textarea
            rows={5}
            value={text}
            onChange={e => change(e.target.value)}
            spellCheck={false}
          />
        </label>
        <Button
          variant="outline"
          disabled={!ready || !text.trim()}
          onClick={() => preview(readRis(text))}
        >
          Xem trước thư mục
        </Button>
        {rows.length > 0 && (
          <>
            <p>
              {rows.length} mục · còn {remaining} chỗ trong tủ. Chọn mục để nhập.
            </p>
            <div className="bs-actions">
              <Button
                variant="outline"
                onClick={() => setSelected(rows.filter((_, i) => !blocked[i]).map(row => row.line))}
              >
                Chọn mọi nguồn mới
              </Button>
              <Button variant="outline" onClick={() => setSelected([])}>
                Bỏ chọn hết
              </Button>
            </div>
            <ol className="bs-ris-rows">
              {rows.map((row, i) => (
                <li key={row.line}>
                  <label>
                    <input
                      type="checkbox"
                      disabled={!!blocked[i]}
                      checked={!blocked[i] && selected.includes(row.line)}
                      onChange={e =>
                        setSelected(
                          e.target.checked
                            ? [...selected, row.line]
                            : selected.filter(n => n !== row.line)
                        )
                      }
                    />
                    <span>
                      {row.title || 'Mục chưa có nhan đề'} <small>· dòng {row.line}</small>
                    </span>
                  </label>
                  {blocked[i] && <p>{blocked[i]}</p>}
                  {row.meta && (
                    <p>
                      {[
                        sourceKinds[row.meta.kind],
                        row.meta.author,
                        row.meta.year,
                        row.meta.venue,
                        row.meta.edition,
                        row.meta.url,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                  {row.ignored.length > 0 && (
                    <small>Trường không đưa vào tủ: {row.ignored.join(', ')}</small>
                  )}
                </li>
              ))}
            </ol>
            {chosen.length > remaining && <p>Giảm số mục đã chọn để vừa {remaining} chỗ trống.</p>}
            <Button
              disabled={!ready || !chosen.length || chosen.length > remaining}
              onClick={insert}
            >
              Thêm nguồn đã chọn ({chosen.length})
            </Button>
          </>
        )}
        <p role="status">{message}</p>
      </details>
    </section>
  )
}
