import { useState } from 'react'
import Link from 'next/link'
import { excerpt, type ReadingRange } from '@/lib/reading-room'
import { anchoredText, sourceWords } from '@/lib/marginalia'
import {
  ENTRY_LIMIT,
  MAX_SYLLABLES,
  SIZE,
  fit,
  layoutError,
  numbered,
  populate,
  type Place,
  type Puzzle,
  type Word,
} from '@/lib/crossword-grid'
import { clueLabel, removeWord, same, saveWord, type Edit } from '@/lib/crossword'
import { Board } from './board'

function Capture({
  s,
  edit,
  suggested,
  select,
}: {
  s: Puzzle
  edit: Edit<Puzzle>
  suggested: ReadingRange | null
  select: (id: string) => void
}) {
  const [from, setFrom] = useState(String(suggested?.start ?? 1)),
    [to, setTo] = useState(String(suggested?.end ?? 2)),
    [line, setLine] = useState(suggested?.start ?? 1)
  const [a, setA] = useState(0),
    [b, setB] = useState(1),
    [clue, setClue] = useState(''),
    [msg, setMsg] = useState('')
  const rows = excerpt({ start: Number(from), end: Number(to) }),
    row = rows.find(v => v.id === line) ?? rows[0],
    tokens = sourceWords(row?.text ?? '')
  const first = Math.max(0, Math.min(a, tokens.length - 2)),
    last = Math.min(tokens.length - 1, Math.max(first + 1, Math.min(b, first + MAX_SYLLABLES - 1)))
  const anchor = { line: row?.id ?? 0, first, last }
  return (
    <section className="cross-card">
      <h2>Lấy đáp án từ câu thơ</h2>
      <div className="cross-fields">
        <label>
          Từ dòng
          <input inputMode="numeric" value={from} onChange={e => setFrom(e.target.value)} />
        </label>
        <label>
          Đến dòng
          <input inputMode="numeric" value={to} onChange={e => setTo(e.target.value)} />
        </label>
      </div>
      {row ? (
        <>
          <label>
            Dòng chọn đáp án
            <select
              value={row.id}
              onChange={e => {
                setLine(Number(e.target.value))
                setA(0)
                setB(1)
              }}
            >
              {rows.map(v => (
                <option key={v.id} value={v.id}>
                  {v.id} · {v.text}
                </option>
              ))}
            </select>
          </label>
          <div className="cross-fields">
            <label>
              Tiếng đầu
              <select value={first} onChange={e => setA(Number(e.target.value))}>
                {tokens.slice(0, -1).map((t, i) => (
                  <option key={i} value={i}>
                    {i + 1}. {t.text}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tiếng cuối
              <select value={last} onChange={e => setB(Number(e.target.value))}>
                {tokens.map((t, i) =>
                  i > first && i < first + MAX_SYLLABLES ? (
                    <option key={i} value={i}>
                      {i + 1}. {t.text}
                    </option>
                  ) : null
                )}
              </select>
            </label>
          </div>
          <blockquote>{anchoredText(anchor)}</blockquote>
        </>
      ) : (
        <p>Chọn một đoạn hợp lệ gồm tối đa 40 dòng.</p>
      )}
      <label>
        Gợi ý cho người giải
        <textarea rows={2} maxLength={240} value={clue} onChange={e => setClue(e.target.value)} />
      </label>
      <button
        className="button primary"
        disabled={!clue.trim() || !row || last <= first || s.entries.length >= ENTRY_LIMIT}
        onClick={() => {
          const id = crypto.randomUUID()
          if (edit(w => saveWord(w, null, { id, ...anchor, clue: clue.trim(), place: null }))) {
            setClue('')
            select(id)
            setMsg('Đã thêm đáp án vào kho.')
          } else setMsg('Không thêm được. Kiểm tra vị trí đã dùng hoặc sức chứa của kho.')
        }}
      >
        Thêm vào kho từ
      </button>
      <p role="status">{msg}</p>
    </section>
  )
}
function Arrange({ w, s, edit }: { w: Word; s: Puzzle; edit: Edit<Puzzle> }) {
  const [clue, setClue] = useState(w.clue),
    [row, setRow] = useState(String((w.place?.row ?? 6) + 1)),
    [col, setCol] = useState(String((w.place?.col ?? 4) + 1)),
    [dir, setDir] = useState<Place['dir']>(w.place?.dir ?? 'across'),
    [msg, setMsg] = useState('')
  function place(p: Place | null) {
    const next = { ...w, place: p }
    const error = layoutError(s.entries.map(v => (v.id === w.id ? next : v)))
    if (error) {
      setMsg(error)
      return
    }
    setMsg(
      edit(latest => saveWord(latest, w, next))
        ? 'Đã cập nhật vị trí.'
        : 'Từ hoặc bảng đã thay đổi. Hãy chọn lại.'
    )
  }
  return (
    <section className="cross-card">
      <h2>Đặt từ · {anchoredText(w)}</h2>
      <Link
        className="text-button"
        href={'/full?line=' + w.line}
        target="_blank"
        rel="noopener noreferrer"
      >
        Đọc dòng {w.line} trong thẻ mới ↗
      </Link>
      <label>
        Sửa gợi ý
        <textarea rows={2} maxLength={240} value={clue} onChange={e => setClue(e.target.value)} />
      </label>
      <button
        className="text-button"
        disabled={!clue.trim() || clue.trim() === w.clue}
        onClick={() =>
          setMsg(
            edit(latest => saveWord(latest, w, { ...w, clue: clue.trim() }))
              ? 'Đã lưu gợi ý.'
              : 'Từ đã thay đổi. Hãy chọn lại.'
          )
        }
      >
        Lưu gợi ý
      </button>
      <div className="cross-fields">
        <label>
          Hàng bắt đầu
          <input
            type="number"
            min={1}
            max={SIZE}
            value={row}
            onChange={e => setRow(e.target.value)}
          />
        </label>
        <label>
          Cột bắt đầu
          <input
            type="number"
            min={1}
            max={SIZE}
            value={col}
            onChange={e => setCol(e.target.value)}
          />
        </label>
        <label>
          Hướng đặt
          <select value={dir} onChange={e => setDir(e.target.value as Place['dir'])}>
            <option value="across">Ngang</option>
            <option value="down">Dọc</option>
          </select>
        </label>
      </div>
      <div className="cross-actions">
        <button
          className="button secondary"
          onClick={() => place({ row: Number(row) - 1, col: Number(col) - 1, dir })}
        >
          Đặt tại tọa độ
        </button>
        <button
          className="text-button"
          onClick={() => {
            const best = fit(s.entries, w)
            if (best) place(best)
            else setMsg('Chưa tìm thấy giao điểm hợp lệ. Thử đặt từ khác trước.')
          }}
        >
          Tìm chỗ giao tự động
        </button>
        {w.place && (
          <button className="text-button" onClick={() => place(null)}>
            Rút từ về kho
          </button>
        )}
        <button
          className="text-button"
          onClick={() => {
            if (
              window.confirm('Gỡ đáp án cùng gợi ý khỏi kho?') &&
              !edit(latest => removeWord(latest, w))
            )
              setMsg(
                'Không gỡ được. Kiểm tra việc tách bảng thành hai nhóm hoặc thay đổi từ thẻ khác.'
              )
          }}
        >
          Gỡ khỏi kho
        </button>
      </div>
      <p role="status">{msg}</p>
    </section>
  )
}
export function Author({
  s,
  edit,
  suggested,
  active,
  select,
}: {
  s: Puzzle
  edit: Edit<Puzzle>
  suggested: ReadingRange | null
  active: string
  select: (id: string) => void
}) {
  const [msg, setMsg] = useState(''),
    w = s.entries.find(v => v.id === active) ?? s.entries[0],
    placed = numbered(s.entries)
  return (
    <div className="cross-layout">
      <aside>
        <section className="cross-card">
          <h2>Bản soạn</h2>
          <label>
            Nhan đề công khai
            <input
              maxLength={90}
              value={s.title}
              onChange={e => edit(latest => ({ ...latest, title: e.target.value }))}
            />
          </label>
          <label>
            Ghi chú soạn bài riêng
            <textarea
              maxLength={1200}
              value={s.note}
              onChange={e => edit(latest => ({ ...latest, note: e.target.value }))}
            />
          </label>
        </section>
        <Capture s={s} edit={edit} suggested={suggested} select={select} />
      </aside>
      <div className="cross-work">
        <section className="cross-card">
          <h2>Bảng của người soạn</h2>
          <p>
            {placed.length}/{s.entries.length} từ đã đặt. Mỗi ô chứa một tiếng, cần khớp cả dấu ở
            giao điểm.
          </p>
          <Board entries={s.entries} active={w?.id ?? ''} onSelect={select} />
          <div className="cross-actions">
            <button
              className="button secondary"
              disabled={placed.length === s.entries.length}
              onClick={() => {
                const entries = populate(s.entries)
                if (entries === s.entries) {
                  setMsg('Không có từ mới nào vừa bảng. Những từ chưa đặt vẫn trong kho.')
                  return
                }
                setMsg(
                  edit(latest =>
                    same(latest.entries, s.entries) ? { ...latest, entries } : latest
                  )
                    ? 'Đã xếp những từ tìm được giao điểm.'
                    : 'Kho đã thay đổi. Hãy thử lại.'
                )
              }}
            >
              Xếp tiếp các từ trong kho
            </button>
            <button
              className="text-button"
              disabled={!placed.length}
              onClick={() => {
                if (window.confirm('Rút mọi từ khỏi bảng và giữ gợi ý trong kho?'))
                  setMsg(
                    edit(latest =>
                      same(latest.entries, s.entries)
                        ? { ...latest, entries: latest.entries.map(v => ({ ...v, place: null })) }
                        : latest
                    )
                      ? 'Đã rút các từ về kho.'
                      : 'Bảng đã thay đổi. Hãy đọc lại.'
                  )
              }}
            >
              Rút cả bảng về kho
            </button>
          </div>
          <p role="status">{msg}</p>
          <h3>
            Kho từ · {s.entries.length}/{ENTRY_LIMIT}
          </h3>
          <ul className="cross-list">
            {s.entries.map(e => (
              <li key={e.id}>
                <button
                  className="text-button"
                  aria-current={w?.id === e.id ? true : undefined}
                  onClick={() => select(e.id)}
                >
                  {anchoredText(e)} ·{' '}
                  {e.place ? clueLabel(placed.find(v => v.word.id === e.id)!.number, e) : 'chờ xếp'}{' '}
                  · dòng {e.line}
                </button>
              </li>
            ))}
          </ul>
        </section>
        {w && <Arrange key={JSON.stringify(w)} w={w} s={s} edit={edit} />}
      </div>
    </div>
  )
}
