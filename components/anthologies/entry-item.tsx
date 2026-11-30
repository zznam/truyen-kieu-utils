'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  anthologyPassage,
  MAX_ENTRIES,
  MAX_TITLE,
  MAX_NOTE,
  MAX_TAG,
  editEntry,
  removeEntry,
  shiftEntry,
  sourceRange,
  type Anthology,
  type AnthologyEntry,
  type BookChange,
} from '@/lib/anthologies'

export function EntryItem({
  entry,
  book,
  books,
  change,
  copyTo,
}: {
  entry: AnthologyEntry
  book: Anthology
  books: Anthology[]
  change: (recipe: BookChange) => boolean
  copyTo: (source: number, target: string) => void
}) {
  const [editing, setEditing] = useState<AnthologyEntry | null>(null)
  const [transferring, setTransferring] = useState(false)
  const targets = books.filter(
    other =>
      other.id !== book.id &&
      other.entries.length < MAX_ENTRIES &&
      !other.entries.some(item => item.source === entry.source)
  )
  const index = book.entries.findIndex(item => item.source === entry.source)
  const passage = anthologyPassage(entry.source)
  return (
    <article aria-label={`Đoạn dòng ${entry.source}`} className="anth-entry">
      <div className="anth-entry-top">
        <Link className="text-button" href={`/full?line=${entry.source}`}>
          Dòng {sourceRange(entry.source)} ↗
        </Link>
        <button
          className="icon-button"
          aria-label={`Đánh dấu nổi bật dòng ${entry.source}`}
          aria-pressed={entry.starred}
          onClick={() =>
            change(current => {
              const latest = current.entries.find(item => item.source === entry.source)
              return latest
                ? editEntry(current, entry.source, { starred: !latest.starred })
                : current
            })
          }
        >
          <Star size={19} fill={entry.starred ? 'currentColor' : 'none'} />
        </button>
      </div>
      {entry.title && <h4>{entry.title}</h4>}
      <blockquote>
        {passage.map(line => (
          <p key={line.id}>{line.text}</p>
        ))}
      </blockquote>
      {entry.tag && <span className="anth-tag">{entry.tag}</span>}
      {entry.note && <p className="anth-note">{entry.note}</p>}
      <div className="anth-actions">
        <Button
          size="sm"
          variant="outline"
          aria-expanded={Boolean(editing)}
          onClick={() => setEditing(editing ? null : entry)}
        >
          {editing ? 'Đóng chú giải' : 'Biên tập đoạn'}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={index === 0}
          onClick={() => change(current => shiftEntry(current, entry.source, -1))}
        >
          Lên trên
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={index === book.entries.length - 1}
          onClick={() => change(current => shiftEntry(current, entry.source, 1))}
        >
          Xuống dưới
        </Button>
      </div>
      {editing && (
        <form
          onSubmit={event => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            // Commit only the fields this editor changed so a different tab can
            // update another field on the same passage without losing its work.
            const patch: Partial<Pick<AnthologyEntry, 'title' | 'note' | 'tag'>> = {}
            for (const field of ['title', 'note', 'tag'] as const) {
              const value = String(data.get(field)).trim()
              if (value !== editing[field]) patch[field] = value
            }
            change(current => editEntry(current, entry.source, patch))
            setEditing(null)
          }}
        >
          <label>
            Nhan đề đoạn
            <input name="title" maxLength={MAX_TITLE} defaultValue={editing.title} />
          </label>
          <label>
            Nhãn chủ đề
            <input name="tag" maxLength={MAX_TAG} defaultValue={editing.tag} />
          </label>
          <label>
            Ghi chú riêng
            <textarea name="note" rows={3} maxLength={MAX_NOTE} defaultValue={editing.note} />
          </label>
          <div className="anth-actions">
            <Button>Lưu chú giải</Button>
          </div>
        </form>
      )}
      {!editing && (
        <div className="anth-actions">
          <Button
            type="button"
            variant="outline"
            disabled={!targets.length}
            aria-expanded={transferring}
            onClick={() => setTransferring(!transferring)}
          >
            Chép sang tuyển tập
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              if (window.confirm('Bỏ đoạn thơ này cùng chú giải khỏi tuyển tập?'))
                change(current => removeEntry(current, entry.source))
            }}
          >
            Bỏ đoạn
          </Button>
        </div>
      )}
      {!editing && transferring && targets.length > 0 && (
        <div className="anth-actions" aria-label="Chọn tuyển tập để chép đoạn">
          {targets.map(target => (
            <Button
              key={target.id}
              variant="outline"
              onClick={() => {
                copyTo(entry.source, target.id)
                setTransferring(false)
              }}
            >
              Chép vào {target.title}
            </Button>
          ))}
        </div>
      )}
    </article>
  )
}
