'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import {
  occurrences,
  retainedStats,
  selectWords,
  sourceRows,
  toggleBreak,
  type Erasure,
  type Slot,
  type Variant,
} from '@/lib/erasure'

export function CuttingTable({
  project,
  slot,
  edit,
}: {
  project: Erasure
  slot: Slot
  edit: (f: (v: Variant) => Variant) => void
}) {
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<'words' | 'breaks'>('words')
  const rows = sourceRows(project.range),
    v = project[slot],
    keep = new Set(v.kept),
    breaks = new Set(v.breaks)
  const ids = occurrences(project.range, query),
    found = new Set(ids)
  const stats = retainedStats(project.range, v)
  return (
    <section className="er-card">
      <h2>Bàn lược chữ · bản {slot}</h2>
      <p>
        {stats.count}/{stats.total} tiếng được giữ ({stats.percent}%).
      </p>
      <div className="er-fields">
        <label>
          Cách xuống dòng
          <select
            value={v.layout}
            onChange={e => {
              const layout = e.target.value as Variant['layout']
              edit(old => ({ ...old, layout }))
              setMode('words')
            }}
          >
            <option value="source">Theo dòng nguyên tác</option>
            <option value="flow">Một dòng liên tục</option>
            <option value="manual">Theo dấu ngắt tự chọn</option>
          </select>
        </label>
        {v.layout === 'manual' && (
          <label>
            Thao tác trên tiếng
            <select value={mode} onChange={e => setMode(e.target.value as typeof mode)}>
              <option value="words">Giữ hoặc lược tiếng</option>
              <option value="breaks">Ngắt dòng sau tiếng</option>
            </select>
          </label>
        )}
      </div>
      <details>
        <summary>Tìm các lần xuất hiện của một tiếng</summary>
        <label>
          Tiếng cần tìm
          <input maxLength={60} value={query} onChange={e => setQuery(e.target.value)} />
        </label>
        <p>{ids.length} vị trí khớp dấu tiếng Việt.</p>
        <div className="er-actions">
          <Button
            variant="outline"
            disabled={!ids.length}
            onClick={() => edit(old => selectWords(old, ids, 'keep'))}
          >
            Giữ mọi lần xuất hiện
          </Button>
          <Button
            variant="outline"
            disabled={!ids.length}
            onClick={() => edit(old => selectWords(old, ids, 'erase'))}
          >
            Lược mọi lần xuất hiện
          </Button>
        </div>
      </details>
      <p>
        {v.layout === 'manual' && mode === 'breaks'
          ? 'Chọn một tiếng đang giữ để đặt hoặc bỏ dấu ngắt sau tiếng ấy.'
          : 'Tiếng có nền đậm sẽ còn trong bài. Chọn một tiếng để giữ hoặc lược tại đúng vị trí.'}
      </p>
      {rows.map((r, i) => (
        <section className="er-line" key={r.line}>
          <div className="er-actions">
            <h3>Dòng {r.line}</h3>
            <small>
              {stats.retained[i].count}/{r.words.length} tiếng
            </small>
            <Button
              variant="ghost"
              onClick={() =>
                edit(old =>
                  selectWords(
                    old,
                    r.words.map(w => w.id),
                    'keep'
                  )
                )
              }
              aria-label={'Giữ cả dòng ' + r.line}
            >
              Giữ cả dòng
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                edit(old =>
                  selectWords(
                    old,
                    r.words.map(w => w.id),
                    'erase'
                  )
                )
              }
              aria-label={'Lược cả dòng ' + r.line}
            >
              Lược cả dòng
            </Button>
          </div>
          <div className="er-tokens">
            {r.words.map((w, n) => {
              const held = keep.has(w.id)
              const marking = v.layout === 'manual' && mode === 'breaks'
              return (
                <span key={w.id}>
                  {n === 0 ? r.text.slice(0, w.offset) : ''}
                  <button
                    type="button"
                    className={
                      'er-word' + (held ? ' er-held' : '') + (found.has(w.id) ? ' er-match' : '')
                    }
                    aria-label={w.text + ', tiếng ' + (n + 1) + ', dòng ' + r.line}
                    aria-pressed={marking ? breaks.has(w.id) : held}
                    disabled={marking && !held}
                    onClick={() =>
                      edit(old =>
                        marking
                          ? toggleBreak(old, w.id)
                          : selectWords(old, [w.id], held ? 'erase' : 'keep')
                      )
                    }
                  >
                    {w.text}
                    {v.layout === 'manual' && breaks.has(w.id) ? ' ↵' : ''}
                  </button>
                  {r.text.slice(w.end, r.words[n + 1]?.offset ?? r.text.length)}
                </span>
              )
            })}
          </div>
        </section>
      ))}
      <Link
        className="text-link"
        prefetch={false}
        target="_blank"
        rel="noreferrer"
        href={'/reading-room?from=' + project.range.start + '&to=' + project.range.end}
      >
        Đọc toàn đoạn trong phòng đọc (thẻ mới)
      </Link>
    </section>
  )
}
