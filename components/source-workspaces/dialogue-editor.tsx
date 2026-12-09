'use client'

import Link from 'next/link'
import { useState } from 'react'
import { downloadText } from '@/components/download-text'
import { citationLocator, sourceRangeHref } from '@/lib/citation-ledger'
import {
  castName,
  dialogueConfidence,
  dialogueKinds,
  dialogueSummary,
  dialogueText,
  dialogueTimeline,
  MAX_SPEAKERS,
  type DialogueProject,
  type DialogueTurn,
} from '@/lib/dialogue-annotation'
import type { ReadingRange } from '@/lib/reading-room'
import { RangeFields, readRange, SourceLines } from './shared'

type Change = (recipe: (project: DialogueProject) => DialogueProject) => boolean

function CastEditor({ project, change }: { project: DialogueProject; change: Change }) {
  const [name, setName] = useState('')
  const [editing, setEditing] = useState('')
  const [message, setMessage] = useState('')

  function submit() {
    if (!name.trim()) return
    const member = { id: editing || crypto.randomUUID(), name: name.trim() }
    const saved = change(current => ({
      ...current,
      cast: editing
        ? current.cast.map(item => (item.id === editing ? member : item))
        : [...current.cast, member],
    }))
    if (!saved) {
      setMessage('Tên vai phải khác nhau. Mỗi đoạn có tối đa 16 vai.')
      return
    }
    setEditing('')
    setName('')
    setMessage('')
  }

  return (
    <section className="source-panel">
      <h2>Vai đọc</h2>
      <form
        className="source-stack"
        onSubmit={event => {
          event.preventDefault()
          submit()
        }}
      >
        <label>
          {editing ? 'Sửa tên vai' : 'Tên vai mới'}
          <input
            required
            value={name}
            maxLength={60}
            onChange={event => setName(event.target.value)}
          />
        </label>
        <div className="source-actions">
          <button
            className="button secondary"
            type="submit"
            disabled={!editing && project.cast.length >= MAX_SPEAKERS}
          >
            {editing ? 'Lưu tên vai' : 'Thêm vai'}
          </button>
          {editing && (
            <button
              className="text-button"
              type="button"
              onClick={() => {
                setEditing('')
                setName('')
                setMessage('')
              }}
            >
              Hủy sửa tên
            </button>
          )}
        </div>
      </form>
      {message && <p role="alert">{message}</p>}
      <ul className="source-list">
        {project.cast.map(member => {
          const inUse = project.turns.some(turn =>
            [turn.speaker, turn.listener, turn.alternative].includes(member.id)
          )
          return (
            <li key={member.id} className="source-record">
              <strong>{member.name}</strong>
              <div className="source-actions">
                <button
                  type="button"
                  className="text-button"
                  aria-label={`Đổi tên ${member.name}`}
                  onClick={() => {
                    setEditing(member.id)
                    setName(member.name)
                    setMessage('')
                  }}
                >
                  Đổi tên
                </button>
                <button
                  type="button"
                  className="text-button"
                  aria-label={`Bỏ vai ${member.name}`}
                  disabled={inUse}
                  onClick={() =>
                    change(current => ({
                      ...current,
                      cast: current.cast.filter(item => item.id !== member.id),
                    }))
                  }
                >
                  Bỏ vai
                </button>
                {inUse && <small>Đang gán cho một lượt lời</small>}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function TurnEditor({
  project,
  change,
  entry,
  suggested,
  onDone,
}: {
  project: DialogueProject
  change: Change
  entry: DialogueTurn | null
  suggested: ReadingRange | null
  onDone: () => void
}) {
  const range = entry?.range ?? suggested ?? project.range
  const [original] = useState(entry)
  const [start, setStart] = useState(String(range.start))
  const [end, setEnd] = useState(String(range.end))
  const [speaker, setSpeaker] = useState(entry?.speaker ?? '')
  const [listener, setListener] = useState(entry?.listener ?? '')
  const [alternative, setAlternative] = useState(entry?.alternative ?? '')
  const [kind, setKind] = useState<DialogueTurn['kind']>(entry?.kind ?? 'Lời thoại')
  const [confidence, setConfidence] = useState<DialogueTurn['confidence']>(
    entry?.confidence ?? 'Có khả năng'
  )
  const [note, setNote] = useState(entry?.note ?? '')
  const [message, setMessage] = useState('')

  function submit() {
    const selected = readRange(start, end)
    if (!selected || !speaker) {
      setMessage('Chọn hai dòng nguyên văn và xác định vai nói.')
      return
    }
    const turn: DialogueTurn = {
      id: entry?.id ?? crypto.randomUUID(),
      range: selected,
      speaker,
      listener: listener || null,
      alternative: confidence === 'Chắc chắn' ? null : alternative || null,
      kind,
      confidence,
      note,
    }
    const saved = change(current => {
      if (
        original &&
        JSON.stringify(current.turns.find(item => item.id === original.id)) !==
          JSON.stringify(original)
      )
        return current
      return {
        ...current,
        turns: original
          ? current.turns.map(item => (item.id === original.id ? turn : item))
          : [...current.turns, turn],
      }
    })
    if (saved) onDone()
    else
      setMessage(
        'Lượt lời phải nằm trong đoạn và dùng các dòng riêng. Nếu vừa sửa ở tab khác, hãy mở lại lượt lời.'
      )
  }

  const selected = readRange(start, end)
  return (
    <section className="source-panel">
      <h2 id="dialogue-turn-editor">{entry ? 'Sửa lượt lời' : 'Gán lượt lời'}</h2>
      {!project.cast.length ? (
        <p>Thêm ít nhất một vai trước khi gán lượt.</p>
      ) : (
        <form
          className="source-stack"
          onSubmit={event => {
            event.preventDefault()
            submit()
          }}
        >
          <RangeFields
            start={start}
            end={end}
            change={(from, to) => {
              setStart(from)
              setEnd(to)
            }}
          />
          {selected && (
            <details className="source-details">
              <summary>Xem nguyên văn lượt lời</summary>
              <SourceLines range={selected} />
            </details>
          )}
          <div className="source-grid source-grid-two">
            <label>
              Vai nói
              <select
                required
                value={speaker}
                onChange={event => {
                  const value = event.target.value
                  setSpeaker(value)
                  if (value === listener) setListener('')
                  if (value === alternative) setAlternative('')
                }}
              >
                <option value="">Chọn vai</option>
                {project.cast.map(member => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Vai nghe
              <select value={listener} onChange={event => setListener(event.target.value)}>
                <option value="">Chưa chỉ định</option>
                {project.cast
                  .filter(member => member.id !== speaker)
                  .map(member => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          <div className="source-grid source-grid-two">
            <label>
              Loại lượt lời
              <select
                value={kind}
                onChange={event => setKind(event.target.value as DialogueTurn['kind'])}
              >
                {dialogueKinds.map(value => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              Mức chắc chắn
              <select
                value={confidence}
                onChange={event => setConfidence(event.target.value as DialogueTurn['confidence'])}
              >
                {dialogueConfidence.map(value => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
          </div>
          {confidence !== 'Chắc chắn' && (
            <label>
              Vai nói theo cách đọc khác
              <select value={alternative} onChange={event => setAlternative(event.target.value)}>
                <option value="">Chưa chỉ định</option>
                {project.cast
                  .filter(member => member.id !== speaker)
                  .map(member => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <label>
            Lý do gán lời (ghi chú riêng)
            <textarea
              rows={3}
              maxLength={900}
              value={note}
              onChange={event => setNote(event.target.value)}
            />
          </label>
          <div className="source-actions">
            <button className="button primary" type="submit">
              Lưu lượt lời
            </button>
            {(entry || suggested) && (
              <button className="button secondary" type="button" onClick={onDone}>
                Hủy gán
              </button>
            )}
          </div>
          {message && <p role="alert">{message}</p>}
        </form>
      )}
    </section>
  )
}

export function DialogueEditor({ project, change }: { project: DialogueProject; change: Change }) {
  const [editing, setEditing] = useState('')
  const [suggested, setSuggested] = useState<ReadingRange | null>(null)
  const [formVersion, setFormVersion] = useState(0)
  const [filter, setFilter] = useState('all')
  const [speaker, setSpeaker] = useState('')
  const currentSpeaker = project.cast.some(member => member.id === speaker) ? speaker : ''
  const summary = dialogueSummary(project)
  const timeline = dialogueTimeline(project).filter(({ turn }) => {
    if (filter === 'missing') return !turn
    if (filter === 'uncertain' && (!turn || turn.confidence === 'Chắc chắn')) return false
    return !currentSpeaker || turn?.speaker === currentSpeaker || turn?.listener === currentSpeaker
  })

  function openTurn(id: string, range: ReadingRange | null) {
    setEditing(id)
    setSuggested(range)
    setFormVersion(version => version + 1)
    if (id || range)
      document.getElementById('dialogue-turn-editor')?.scrollIntoView({ block: 'start' })
  }

  return (
    <div className="source-stack">
      <div className="source-grid source-columns">
        <CastEditor project={project} change={change} />
        <TurnEditor
          key={formVersion}
          entry={project.turns.find(turn => turn.id === editing) ?? null}
          project={project}
          change={change}
          suggested={suggested}
          onDone={() => openTurn('', null)}
        />
      </div>
      <section className="source-panel">
        <h2>Trình tự lời trong đoạn</h2>
        <p>
          Dòng {citationLocator([project.range])} · {summary.uncovered} dòng chưa gán ·{' '}
          {summary.uncertain} lượt cần soát
        </p>
        <div className="source-actions">
          <Link className="text-link" href={sourceRangeHref('/reading-room', project.range)}>
            Mở trong Phòng đọc
          </Link>
          <Link className="text-link" href={sourceRangeHref('/citations', project.range)}>
            Lập trích dẫn cho cả đoạn
          </Link>
        </div>
        {!!summary.cast.length && (
          <ul className="source-list">
            {summary.cast.map(member => (
              <li key={member.id}>
                <strong>{member.name}</strong> · {member.turns} lượt nói · {member.lines} dòng ·{' '}
                {member.addressed} lượt nghe
              </li>
            ))}
          </ul>
        )}
        <div className="source-grid source-grid-two">
          <label>
            Hiện lượt lời
            <select value={filter} onChange={event => setFilter(event.target.value)}>
              <option value="all">Toàn đoạn</option>
              <option value="uncertain">Lượt cần soát</option>
              <option value="missing">Dòng chưa gán</option>
            </select>
          </label>
          <label>
            Lọc theo vai nói hoặc nghe
            <select
              value={currentSpeaker}
              disabled={filter === 'missing'}
              onChange={event => setSpeaker(event.target.value)}
            >
              <option value="">Mọi vai</option>
              {project.cast.map(member => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="source-actions">
          <button
            type="button"
            className="button secondary"
            onClick={() =>
              downloadText(dialogueText(project), 'loi-thoai-kieu.txt', 'text/plain;charset=utf-8')
            }
          >
            Tải bản gán lời
          </button>
          <button
            type="button"
            className="button secondary"
            disabled={
              !currentSpeaker ||
              !project.turns.some(
                turn => turn.speaker === currentSpeaker || turn.listener === currentSpeaker
              )
            }
            onClick={() =>
              downloadText(
                dialogueText(project, currentSpeaker),
                'vai-doc-kieu.txt',
                'text/plain;charset=utf-8'
              )
            }
          >
            Tải lời theo vai
          </button>
        </div>
        <ol className="source-list">
          {timeline.map(({ turn, range }) => (
            <li key={range.start} className="source-record">
              <strong>{turn ? castName(project, turn.speaker) : 'Chưa gán lời'}</strong>
              {turn?.listener && <span> nói với {castName(project, turn.listener)}</span>}
              {turn && (
                <p className="source-muted">
                  {turn.kind} · {turn.confidence}
                  {turn.alternative
                    ? ` · Cách gán khác: ${castName(project, turn.alternative)}`
                    : ''}
                </p>
              )}
              <SourceLines range={range} />
              {turn?.note && <p className="source-note">{turn.note}</p>}
              <div className="source-actions">
                <button
                  type="button"
                  className="text-button"
                  onClick={() => openTurn(turn?.id ?? '', turn ? null : range)}
                >
                  {turn ? 'Sửa lượt' : 'Gán dòng này'}
                </button>
                {turn && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      if (!window.confirm('Bỏ gán lượt lời này?')) return
                      if (
                        change(current => ({
                          ...current,
                          turns: current.turns.filter(item => item.id !== turn.id),
                        })) &&
                        editing === turn.id
                      )
                        openTurn('', null)
                    }}
                  >
                    Bỏ gán
                  </button>
                )}
                <Link className="text-link" href={sourceRangeHref('/citations', range)}>
                  Trích dẫn
                </Link>
              </div>
            </li>
          ))}
        </ol>
        {!timeline.length && <p>Không có lượt lời phù hợp.</p>}
      </section>
    </div>
  )
}
