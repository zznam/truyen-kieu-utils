import { useMemo, useState } from 'react'
import { excerpt, type ReadingRange } from '@/lib/reading-room'
import { words } from '@/lib/kieu'
import { spellings } from '@/lib/lexicon-source'
import { ENTRY_LIMIT, type Entry } from '@/lib/lexicon'
export function LookupPanel({
  suggested,
  entries,
  open,
}: {
  suggested: ReadingRange | null
  entries: Entry[]
  open: (term: string) => void
}) {
  const [input, setInput] = useState('')
  const [query, setQuery] = useState('')
  const lines = suggested ? excerpt(suggested) : []
  const [chosen, setChosen] = useState(0)
  const line = lines.find(v => v.id === chosen) ?? lines[0]
  const results = useMemo(
    () => [...spellings(query)].sort(([a], [b]) => a.localeCompare(b, 'vi')),
    [query]
  )
  return (
    <section className="lex-panel">
      <h2>Tra mục từ</h2>
      {line && (
        <details open>
          <summary>
            Đoạn từ phòng đọc · dòng {lines[0].id}–{lines.at(-1)!.id}
          </summary>
          <label>
            Dòng để chọn tiếng
            <select value={line.id} onChange={e => setChosen(Number(e.target.value))}>
              {lines.map(v => (
                <option key={v.id} value={v.id}>
                  {v.id} · {v.text}
                </option>
              ))}
            </select>
          </label>
          <div className="lex-actions">
            {[...new Set(words(line.text))].map(w => (
              <button
                key={w}
                className="text-button"
                onClick={() => {
                  setInput(w)
                  setQuery(w)
                }}
              >
                {w}
              </button>
            ))}
          </div>
        </details>
      )}
      <form
        onSubmit={e => {
          e.preventDefault()
          setQuery(input.trim())
        }}
      >
        <label>
          Từ hoặc cụm từ
          <input
            maxLength={80}
            required
            placeholder="Ví dụ: tài, hồng nhan…"
            value={input}
            onChange={e => setInput(e.target.value)}
          />
        </label>
        <small>Gõ từ một đến bốn tiếng, có dấu hoặc không dấu.</small>
        <button className="button secondary" disabled={!input.trim()}>
          Tra trong bản Kiều
        </button>
      </form>
      {query && (
        <div aria-live="polite">
          <p>
            {results.length
              ? 'Chọn cách viết trong bản văn:'
              : 'Không tìm thấy cụm “' + query + '” trong bản văn.'}
          </p>
          <ul className="lex-list">
            {results.map(([term, hits]) => {
              const saved = entries.some(e => e.term === term)
              return (
                <li key={term} className="lex-actions">
                  <span>
                    <strong>{term}</strong> · {hits.length} lượt
                  </span>
                  <button
                    className="text-button"
                    disabled={!saved && entries.length >= ENTRY_LIMIT}
                    onClick={() => open(term)}
                  >
                    {saved ? 'Mở' : 'Lập mục'} “{term}”
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
