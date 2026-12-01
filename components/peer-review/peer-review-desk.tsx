'use client'

import { useRef, useState } from 'react'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { downloadText } from '@/components/download-text'
import type { ReadingRange } from '@/lib/reading-room'
import {
  assign,
  BACKUP_BYTES,
  DEFAULT_PROMPT,
  eligibleWriters,
  intake,
  MAX_WRITERS,
  newRound,
  reasons,
  restoreRound,
  RETURN_BYTES,
  type Reason,
  type Round,
} from '@/lib/peer-review'
import { WritersPanel } from './writers-panel'
import { ReviewsPanel } from './reviews-panel'

function fresh() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b =>
    b.toString(16).padStart(2, '0')
  ).join('')
}
function start(range: ReadingRange, n: number, instruction: string) {
  if (!Number.isInteger(n) || n < 2 || n > MAX_WRITERS) return null
  return newRound(fresh(), Array.from({ length: n }, fresh), range, instruction)
}
function shuffled(seats: number[]) {
  const order = [...seats]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}
export function PeerReviewEntry() {
  const range = useSuggestedExcerpt() ?? { start: 1, end: 6 }
  return <Desk range={range} key={range.start + '/' + range.end} />
}
function Desk({ range }: { range: ReadingRange }) {
  const [project, setProject] = useState(() => start(range, 4, DEFAULT_PROMPT)!)
  const [writer, setWriter] = useState(1)
  const [count, setCount] = useState<1 | 2>(1)
  const [generation, setGeneration] = useState(0)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const reading = useRef(false)
  function edit(p: Round) {
    setProject(p)
    setStatus('')
  }
  function replace(p: Round) {
    edit(p)
    setWriter(1)
    setCount(1)
    setGeneration(n => n + 1)
  }
  function draw() {
    const ready = eligibleWriters(project)
    if (
      ready.length <= count ||
      !window.confirm(
        'Chốt ' + ready.length + ' bài tham gia và chia ' + count + ' lượt góp ý cho mỗi bài?'
      )
    )
      return
    const p = assign(
      project,
      shuffled(ready),
      count,
      Array.from({ length: ready.length * count }, fresh)
    )
    if (p) {
      edit(p)
      setStatus('Đã chia lượt đọc.')
    }
  }
  async function read(files: File[], backup: boolean) {
    if (!files.length || reading.current) return
    if (files.length > 48) {
      setStatus('Chọn tối đa 48 tệp trong một đợt.')
      return
    }
    reading.current = true
    setBusy(true)
    try {
      if (backup) {
        const f = files[0]
        const p = f.size <= BACKUP_BYTES ? restoreRound(JSON.parse(await f.text())) : null
        if (!p) {
          setStatus('Bản sao không hợp lệ hoặc vượt 600 KiB.')
          return
        }
        if (window.confirm('Thay vòng hiện tại bằng bản sao riêng đã chọn?')) {
          replace(p)
          setStatus('Đã khôi phục vòng góp ý.')
        }
        return
      }
      let p = project
      const counts = new Map<Reason, number>()
      for (const f of files) {
        let reason: Reason = 'unreadable'
        if (f.size <= RETURN_BYTES) {
          try {
            const outcome = intake(p, JSON.parse(await f.text()))
            p = outcome.project
            reason = outcome.reason
          } catch {
            /* Continue with independent files. */
          }
        }
        counts.set(reason, (counts.get(reason) ?? 0) + 1)
      }
      setProject(p)
      setStatus([...counts].map(([r, n]) => reasons[r] + ' · ' + n).join(' / '))
    } catch {
      setStatus('Không thể đọc bản sao đã chọn.')
    } finally {
      reading.current = false
      setBusy(false)
    }
  }
  return (
    <fieldset disabled={busy} className="pr-board" aria-label="Bàn giáo viên góp ý">
      <p className="pr-session">
        Bàn giáo viên giữ dữ liệu trong phiên này. Tải bản sao riêng trước khi rời trang.
      </p>
      {status && (
        <p className="pr-status" role="status">
          {status}
        </p>
      )}
      <details className="pr-card">
        <summary>Mở vòng với đề và số bút mới</summary>
        <form
          key={generation}
          onSubmit={e => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            const p = start(
              { start: Number(data.get('from')), end: Number(data.get('to')) },
              Number(data.get('size')),
              String(data.get('instruction'))
            )
            if (!p) {
              setStatus('Chọn 1–40 dòng hợp lệ, 2–24 bút và viết đề đọc.')
              return
            }
            if (window.confirm('Thay vòng hiện tại, cả bài và góp ý, bằng vòng mới?')) {
              replace(p)
              setStatus('Đã mở vòng mới.')
            }
          }}
        >
          <div className="pr-cols">
            {[
              ['from', 'Từ dòng', project.range.start],
              ['to', 'Đến dòng', project.range.end],
              ['size', 'Số bút ẩn danh', project.writers.length],
            ].map(([name, label, value]) => (
              <label key={name}>
                {label}
                <input type="number" required min="1" name={String(name)} defaultValue={value} />
              </label>
            ))}
          </div>
          <label>
            Đề cho vòng mới
            <textarea
              name="instruction"
              maxLength={240}
              required
              defaultValue={project.instruction}
            />
          </label>
          <button className="button secondary">Mở vòng mới</button>
        </form>
      </details>
      <div className="pr-columns">
        <WritersPanel
          project={project}
          update={edit}
          written={writer}
          select={setWriter}
          count={count}
          setCount={setCount}
          draw={draw}
        />
        <section className="pr-card">
          <h2>Nhận tệp học sinh</h2>
          <p>
            Phát riêng từng thẻ HTML cho đúng bút. Học sinh mở thẻ ngoại tuyến, làm bài rồi chuyển
            tệp JSON về cho giáo viên. Không ghi tên thật khi làm bài.
          </p>
          <label>
            Nhận bài viết hoặc góp ý
            <input
              type="file"
              accept=".json"
              multiple
              onChange={e => {
                void read(Array.from(e.target.files ?? []), false)
                e.target.value = ''
              }}
            />
          </label>
          <label>
            Ghi chú riêng khi điều phối
            <textarea
              maxLength={600}
              value={project.note}
              onChange={e => edit({ ...project, note: e.target.value })}
            />
          </label>
          <p>Ghi chú và bảng ghép bút chỉ được lưu trong bản sao giáo viên.</p>
        </section>
        {!!project.perWriter && (
          <ReviewsPanel key={generation} project={project} update={edit} fresh={fresh} />
        )}
      </div>
      <details className="pr-card">
        <summary>Bản sao riêng của vòng góp ý</summary>
        <p>Bản sao giữ đề, bài đang viết, lượt đã chia, góp ý chờ duyệt và ghi chú điều phối.</p>
        <button
          className="button secondary"
          onClick={() =>
            downloadText(
              JSON.stringify(project, null, 2),
              'ban-sao-vong-gop-y.json',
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
              void read(Array.from(e.target.files ?? []), true)
              e.target.value = ''
            }}
          />
        </label>
      </details>
      {busy && <p role="status">Đang đọc tệp…</p>}
    </fieldset>
  )
}
