'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { excerpt, rangeKey, type ReadingRange } from '@/lib/reading-room'
import {
  appendSection,
  blankKey,
  CLOZE_LIMITS,
  editActivityText,
  editBlankClue,
  lineParts,
  moveSectionUp,
  questions,
  removeSection,
  selectBlank,
  type Activity,
} from '@/lib/cloze'

export type EditActivity = (recipe: (a: Activity) => Activity) => boolean
export function Author({
  activity,
  edit,
  suggested,
  teacherNote,
  setNote,
  notify,
}: {
  activity: Activity
  edit: EditActivity
  suggested: ReadingRange | null
  teacherNote: string
  setNote: (v: string) => boolean
  notify: (msg: string) => void
}) {
  const [from, setFrom] = useState(String(suggested?.start ?? 1))
  const [to, setTo] = useState(String(suggested?.end ?? 2))
  const [sectionId, setSectionId] = useState('')
  const range = { start: Number(from), end: Number(to) }
  const selected = activity.sections.find(s => rangeKey(s) === sectionId) ?? activity.sections[0]
  const qs = questions(activity)
  const selectedByWord = new Map(qs.map(q => [blankKey(q), q]))
  const preview = /^\d+$/.test(from) && /^\d+$/.test(to) ? excerpt(range) : []
  function reportEdit(saved: boolean) {
    notify(saved ? '' : 'Nội dung này đã đổi ở thẻ khác. Hãy kiểm tra bản mới trước khi sửa tiếp.')
  }
  function changeText(field: 'title' | 'instruction', value: string) {
    reportEdit(edit(latest => editActivityText(latest, field, activity[field], value)))
  }
  function add() {
    if (!edit(a => appendSection(a, range)))
      return notify(
        'Không thêm được đoạn: hãy chọn đoạn không trùng và kiểm tra giới hạn sáu đoạn.'
      )
    setSectionId(rangeKey(range))
    notify('Đã thêm đoạn. Chọn từng tiếng muốn che.')
  }
  function drop() {
    if (!selected) return
    const ids = new Set(excerpt(selected).map(l => l.id))
    const displayed = activity.blanks.filter(b => ids.has(b.line))
    if (
      window.confirm('Bỏ đoạn này cùng các ô khuyết và gợi ý trong đoạn?') &&
      !edit(a => removeSection(a, selected, displayed))
    )
      notify('Đoạn đã thay đổi ở thẻ khác. Hãy kiểm tra lại trước khi bỏ.')
  }
  return (
    <div className="cz-layout">
      <aside className="cz-stack">
        <section className="cz-panel">
          <h2>Thiết lập bài tập</h2>
          <label>
            Nhan đề bài tập
            <input
              maxLength={100}
              value={activity.title}
              onChange={e => changeText('title', e.target.value)}
            />
          </label>
          <label>
            Yêu cầu cho người học
            <textarea
              rows={2}
              maxLength={480}
              value={activity.instruction}
              onChange={e => changeText('instruction', e.target.value)}
            />
          </label>
          <label>
            Quy tắc so đáp án
            <select
              value={activity.matching}
              onChange={e =>
                edit(a => ({ ...a, matching: e.target.value as Activity['matching'] }))
              }
            >
              <option value="exact">Giữ nguyên dấu tiếng Việt</option>
              <option value="loose">Chấp nhận cách gõ không dấu</option>
            </select>
          </label>
          <label>
            Gợi ý khi làm bài
            <select
              value={activity.hints}
              onChange={e => edit(a => ({ ...a, hints: e.target.value as Activity['hints'] }))}
            >
              <option value="off">Tắt gợi ý</option>
              <option value="initial">Chữ cái đầu</option>
              <option value="clue">Gợi ý do người soạn viết</option>
            </select>
          </label>
          <label className="cz-check">
            <input
              type="checkbox"
              checked={activity.bank}
              onChange={e => edit(a => ({ ...a, bank: e.target.checked }))}
            />
            Kèm ngân hàng tiếng
          </label>
          <label>
            Ghi chú riêng của người soạn
            <textarea
              rows={2}
              maxLength={700}
              value={teacherNote}
              onChange={e => reportEdit(setNote(e.target.value))}
            />
          </label>
        </section>
        <section className="cz-panel">
          <h2>Chọn đoạn thơ</h2>
          <div className="cz-fields">
            <label>
              Dòng bắt đầu
              <input
                inputMode="numeric"
                maxLength={5}
                value={from}
                onChange={e => setFrom(e.target.value)}
              />
            </label>
            <label>
              Dòng kết thúc
              <input
                inputMode="numeric"
                maxLength={5}
                value={to}
                onChange={e => setTo(e.target.value)}
              />
            </label>
          </div>
          {suggested && (
            <Button
              variant="outline"
              onClick={() => {
                setFrom(String(suggested.start))
                setTo(String(suggested.end))
              }}
            >
              Dùng dòng {suggested.start}–{suggested.end} từ phòng đọc
            </Button>
          )}
          {preview.length ? (
            <div className="cz-excerpt">
              {preview.map(l => (
                <p key={l.id}>{l.text}</p>
              ))}
            </div>
          ) : (
            <p>Chọn từ 1 đến 40 dòng liên tiếp theo bản văn.</p>
          )}
          <Button
            disabled={!preview.length || activity.sections.length >= CLOZE_LIMITS.sections}
            onClick={add}
          >
            Thêm đoạn vào bài
          </Button>
        </section>
      </aside>
      <section className="cz-panel">
        <h2>Đánh dấu tiếng khuyết</h2>
        <p>
          {activity.sections.length}/{CLOZE_LIMITS.sections} đoạn · {qs.length}/
          {CLOZE_LIMITS.blanks} ô khuyết
        </p>
        {selected ? (
          <>
            <label>
              Đoạn đang soạn
              <select value={rangeKey(selected)} onChange={e => setSectionId(e.target.value)}>
                {activity.sections.map((s, i) => (
                  <option key={rangeKey(s)} value={rangeKey(s)}>
                    {i + 1}. Dòng {s.start}–{s.end}
                  </option>
                ))}
              </select>
            </label>
            <div className="cz-actions">
              <Button
                variant="outline"
                disabled={rangeKey(activity.sections[0]) === rangeKey(selected)}
                onClick={() => edit(a => moveSectionUp(a, selected))}
              >
                Đưa đoạn lên trước
              </Button>
              <Button variant="ghost" onClick={drop}>
                Bỏ đoạn
              </Button>
              <Link
                href={'/reading-room?from=' + selected.start + '&to=' + selected.end}
                className="text-link"
              >
                Đọc đoạn trong ngữ cảnh
              </Link>
              <Link
                className="text-link"
                target="_blank"
                rel="noopener noreferrer"
                href={`/crosswords?from=${selected.start}&to=${selected.end}`}
              >
                Soạn ô chữ từ đoạn này ↗
              </Link>
            </div>
            <p>Chọn một tiếng để tạo ô khuyết. Chọn lại để giữ tiếng ấy trong đề.</p>
            {excerpt(selected).map(line => (
              <div className="cz-poem-line" key={line.id}>
                <small>Dòng {line.id}</small>
                <p>
                  {lineParts(line).map(p => {
                    const q = selectedByWord.get(blankKey({ line: line.id, index: p.index }))
                    return (
                      <span key={p.index}>
                        {p.prefix}
                        <button
                          className="cz-word"
                          aria-label={p.word + ', tiếng ' + (p.index + 1) + ', dòng ' + line.id}
                          aria-pressed={!!q}
                          disabled={!q && qs.length >= CLOZE_LIMITS.blanks}
                          onClick={() => {
                            if (!edit(a => selectBlank(a, line.id, p.index, !q, q?.clue)))
                              notify('Ô khuyết đã đổi. Hãy kiểm tra lựa chọn hiện tại.')
                          }}
                        >
                          {p.word}
                        </button>
                        {p.after}
                      </span>
                    )
                  })}
                </p>
              </div>
            ))}
            <small>Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng</small>
            {activity.hints === 'clue' &&
              qs
                .filter(q => excerpt(selected).some(l => l.id === q.line))
                .map(q => (
                  <label key={blankKey(q)}>
                    Gợi ý ô {q.number} · {q.answer}
                    <input
                      maxLength={120}
                      value={q.clue}
                      onChange={e => {
                        const value = e.target.value
                        reportEdit(edit(latest => editBlankClue(latest, q, value)))
                      }}
                    />
                  </label>
                ))}
          </>
        ) : (
          <p>Thêm đoạn thơ đầu tiên, rồi chọn trực tiếp những tiếng muốn để trống.</p>
        )}
      </section>
    </div>
  )
}
