import { useState } from 'react'
import Link from 'next/link'
import {
  assessment,
  clueLabel,
  enterCell,
  same,
  startLesson,
  type Edit,
  type Player,
} from '@/lib/crossword'
import { cellKey, canonical, maskedSource, numbered, positions } from '@/lib/crossword-grid'
import { Board } from './board'
export function Solve({ p, edit }: { p: Player; edit: Edit<Player> }) {
  const [active, setActive] = useState(''),
    [msg, setMsg] = useState(''),
    [hint, setHint] = useState('')
  const lesson = p.lesson
  if (!lesson)
    return (
      <section className="cross-card">
        <h2>Bàn giải</h2>
        <p>Mở tệp đề học sinh bên dưới hoặc chuyển bản đã xếp từ bàn soạn sang giải thử.</p>
      </section>
    )
  const entries = numbered(lesson.entries),
    i = Math.max(
      0,
      entries.findIndex(({ word }) => word.id === active)
    ),
    { word, number } = entries[i],
    cells = positions(word)
  function choose(id: string) {
    setActive(id)
    setMsg('')
    setHint('')
  }
  function neighbors(step: number) {
    choose(entries[(i + step + entries.length) % entries.length].word.id)
  }
  function mismatch() {
    return cells.find(c => canonical(p.fills[cellKey(c.row, c.col)] ?? '') !== canonical(c.text))
  }
  const total = Object.keys(p.fills).filter(k => p.fills[k].trim()).length
  return (
    <section className="cross-card">
      <h2>{lesson.title}</h2>
      <p>
        {total} ô đã điền · {p.revealed.length} ô đã dùng mở tiếng.
      </p>
      <Board entries={lesson.entries} fills={p.fills} active={word.id} onSelect={choose} />
      <label>
        Chọn gợi ý
        <select value={word.id} onChange={e => choose(e.target.value)}>
          {entries.map(({ word: w, number: n }) => (
            <option key={w.id} value={w.id}>
              {clueLabel(n, w)} · {w.clue}
            </option>
          ))}
        </select>
      </label>
      <h3>
        {clueLabel(number, word)} · {word.clue}
      </h3>
      <div className="cross-inputs">
        {cells.map((c, j) => {
          const key = cellKey(c.row, c.col)
          return (
            <label key={key}>
              Tiếng {j + 1}
              <input
                maxLength={36}
                autoComplete="off"
                spellCheck={false}
                value={p.fills[key] ?? ''}
                onChange={e => {
                  const text = e.target.value
                  setMsg('')
                  edit(latest => enterCell(latest, p, key, text))
                }}
              />
            </label>
          )
        })}
      </div>
      <div className="cross-actions">
        <button className="text-button" onClick={() => neighbors(-1)}>
          Gợi ý trước
        </button>
        <button className="text-button" onClick={() => neighbors(1)}>
          Gợi ý sau
        </button>
        <button
          className="text-button"
          onClick={() => {
            const next = [...entries.slice(i + 1), ...entries.slice(0, i + 1)].find(
              ({ word: w }) => {
                const a = assessment(w, p)
                return a.filled < a.total
              }
            )
            if (next) choose(next.word.id)
            else setMsg('Mọi từ đều đã được điền.')
          }}
        >
          Tìm từ còn ô trống
        </button>
      </div>
      <div className="cross-actions">
        <button
          className="button secondary"
          onClick={() => {
            const a = assessment(word, p)
            setMsg(a.correct + '/' + a.total + ' tiếng đúng trong từ này.')
          }}
        >
          Kiểm tra từ này
        </button>
        <button
          className="text-button"
          onClick={() => {
            const n = entries.filter(({ word: w }) => {
              const a = assessment(w, p)
              return a.correct === a.total
            }).length
            setMsg(
              n === entries.length
                ? 'Đã giải đúng toàn bộ ô chữ.'
                : n + '/' + entries.length + ' từ đã đúng hoàn toàn.'
            )
          }}
        >
          Kiểm tra toàn bảng
        </button>
      </div>
      <div className="cross-actions">
        <button className="text-button" onClick={() => setHint(hint === word.id ? '' : word.id)}>
          {hint === word.id ? 'Ẩn ngữ cảnh' : 'Xem câu thơ khuyết đáp án'}
        </button>
        <button
          className="text-button"
          onClick={() => {
            const c = mismatch()
            if (!c) {
              setMsg('Mọi tiếng của từ này đã đúng.')
              return
            }
            const ok = edit(latest => enterCell(latest, p, cellKey(c.row, c.col), c.text, true))
            setMsg(
              ok ? 'Đã mở một tiếng. Ô giao cũng được cập nhật.' : 'Bài giải đã đổi. Hãy thử lại.'
            )
          }}
        >
          Mở một tiếng chưa đúng
        </button>
      </div>
      {hint === word.id && (
        <blockquote>
          {maskedSource(word)}
          <small>Nguyễn Du · dòng {word.line}</small>
        </blockquote>
      )}
      <Link href={'/full?line=' + word.line} target="_blank" rel="noopener noreferrer">
        Đọc nguyên câu {word.line} trong thẻ mới ↗
      </Link>
      <p role="status">{msg}</p>
      <button
        className="text-button"
        disabled={!Object.keys(p.fills).length && !p.revealed.length}
        onClick={() => {
          if (window.confirm('Xóa các tiếng đã điền và lịch sử mở tiếng để giải lại?')) {
            const done = edit(latest => (same(latest, p) ? startLesson(lesson) : latest))
            setMsg(done ? 'Đã bắt đầu lượt mới.' : 'Bài giải đã thay đổi. Hãy đọc lại.')
            setHint('')
          }
        }}
      >
        Giải lại từ đầu
      </button>
    </section>
  )
}
