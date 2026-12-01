'use client'

import { useState } from 'react'
import Link from 'next/link'
import { excerpt } from '@/lib/reading-room'
import { Button } from '@/components/ui/button'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { downloadText } from '@/components/download-text'
import {
  appendExcerpt,
  CUE_LIMIT,
  cueText,
  moveCue,
  source,
  syllables,
  type Cue,
  type CueSheet,
} from '@/lib/recitation'

type Props = {
  sheet: CueSheet
  change: (fn: (sheet: CueSheet) => CueSheet) => void
  ready: boolean
}
export function CueEditor({ sheet, change, ready }: Props) {
  const suggestion = useSuggestedExcerpt()
  const [from, setFrom] = useState(() => (suggestion ? String(suggestion.start) : ''))
  const [to, setTo] = useState(() => (suggestion ? String(suggestion.end) : ''))
  const [notice, setNotice] = useState('')
  const captionRange = { start: Number(from), end: Number(to || from) }
  function edit(id: number, patch: Partial<Omit<Cue, 'id'>>) {
    change(previous => ({
      ...previous,
      cues: previous.cues.map(c => (c.id === id ? { ...c, ...patch } : c)),
    }))
  }
  function add() {
    const start = Number(from)
    const end = to ? Number(to) : start
    const result = appendExcerpt(sheet, start, end)
    setNotice(result.error || 'Đã thêm đoạn vào kịch bản.')
    if (!result.error) change(previous => appendExcerpt(previous, start, end).sheet)
  }
  return (
    <fieldset disabled={!ready} className="rec-sheet rec-card">
      <legend>Kịch bản diễn đọc</legend>
      <label>
        Tên buổi tập
        <input
          maxLength={80}
          value={sheet.title}
          onChange={e => {
            const title = e.target.value
            change(previous => ({ ...previous, title }))
          }}
        />
      </label>
      <form
        className="rec-inline"
        onSubmit={e => {
          e.preventDefault()
          add()
        }}
      >
        <label>
          Từ dòng
          <input
            type="number"
            min="1"
            required
            value={from}
            onChange={e => setFrom(e.target.value)}
          />
        </label>
        <label>
          Đến dòng
          <input
            type="number"
            min="1"
            placeholder="Cùng dòng"
            value={to}
            onChange={e => setTo(e.target.value)}
          />
        </label>
        <Button type="submit">Thêm đoạn</Button>
      </form>
      {excerpt(captionRange).length > 0 && (
        <Link
          className="text-link"
          href={`/captions?from=${captionRange.start}&to=${captionRange.end}`}
        >
          Soạn phụ đề cho đoạn đã chọn
        </Link>
      )}
      <p role="status">{notice}</p>
      <div className="rec-inline">
        <span>
          {sheet.cues.length} / {CUE_LIMIT} dòng
        </span>
        <Button
          variant="outline"
          disabled={sheet.cues.length < 2}
          onClick={() =>
            change(previous => ({
              ...previous,
              cues: previous.cues.map((cue, i) => ({ ...cue, voice: i % 2 ? 'b' : 'a' })),
            }))
          }
        >
          Chia vai xen kẽ A/B
        </Button>
        <Button
          variant="outline"
          disabled={!sheet.cues.length}
          onClick={() =>
            downloadText(cueText(sheet), 'kieu-kich-ban.txt', 'text/plain;charset=utf-8')
          }
        >
          Xuất kịch bản TXT
        </Button>
      </div>
      <ol className="rec-cues">
        {sheet.cues.map((cue, i) => (
          <li key={cue.id}>
            <details>
              <summary>
                Dòng {cue.id} · Giọng {cue.voice.toUpperCase()}
                {cue.hard ? ' · Khó' : ''}
                <span>{source(cue.id).text}</span>
              </summary>
              <div className="rec-grid">
                <label>
                  Giọng đọc dòng {cue.id}
                  <select
                    value={cue.voice}
                    onChange={e => edit(cue.id, { voice: e.target.value as Cue['voice'] })}
                  >
                    <option value="a">Giọng A</option>
                    <option value="b">Giọng B</option>
                  </select>
                </label>
                <label>
                  Lấy hơi dòng {cue.id}
                  <select
                    value={cue.breath}
                    onChange={e => edit(cue.id, { breath: Number(e.target.value) })}
                  >
                    <option value="0">Không đánh dấu</option>
                    {Array.from({ length: syllables(cue.id) - 1 }, (_, n) => (
                      <option key={n + 1} value={n + 1}>
                        Sau tiếng {n + 1}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Ngân cuối dòng {cue.id}
                  <select
                    value={cue.hold}
                    onChange={e => edit(cue.id, { hold: Number(e.target.value) })}
                  >
                    {[0, 1, 2, 3, 4, 5].map(n => (
                      <option key={n} value={n}>
                        {n} giây
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Chỉ dẫn dòng {cue.id}
                  <input
                    maxLength={160}
                    value={cue.note}
                    onChange={e => edit(cue.id, { note: e.target.value })}
                    placeholder="Ví dụ: hạ giọng"
                  />
                </label>
              </div>
              <label className="rec-check">
                <input
                  type="checkbox"
                  checked={cue.hard}
                  onChange={e => edit(cue.id, { hard: e.target.checked })}
                />
                Đánh dấu dòng {cue.id} khó
              </label>
              <div className="rec-inline">
                <Button
                  variant="outline"
                  disabled={i === 0}
                  onClick={() => change(s => moveCue(s, cue.id, -1))}
                >
                  Đưa lên
                </Button>
                <Button
                  variant="outline"
                  disabled={i === sheet.cues.length - 1}
                  onClick={() => change(s => moveCue(s, cue.id, 1))}
                >
                  Đưa xuống
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (cue.note && !window.confirm('Bỏ dòng và chỉ dẫn này khỏi kịch bản?')) return
                    change(s => ({ ...s, cues: s.cues.filter(c => c.id !== cue.id) }))
                  }}
                >
                  Bỏ dòng {cue.id}
                </Button>
              </div>
            </details>
          </li>
        ))}
      </ol>
    </fieldset>
  )
}
