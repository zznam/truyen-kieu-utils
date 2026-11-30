'use client'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { evidenceMatches, NOTE_LIMIT, SHELF_LIMIT, type EvidenceShelf } from '@/lib/research-shelf'

type Props = {
  shelf: EvidenceShelf
  filter: string
  onFilter: (value: string) => void
  onNote: (id: number, text: string) => void
  onRemove: (id: number) => void
  onExport: () => void
}
export function EvidencePanel({ shelf, filter, onFilter, onNote, onRemove, onExport }: Props) {
  const matches = evidenceMatches(shelf, filter)
  return (
    <div className="research-section">
      <h2>Sổ dẫn chứng</h2>
      <p>
        {shelf.items.length} / {SHELF_LIMIT} dòng đã ghim trên trình duyệt này.
      </p>
      {shelf.items.length > 0 ? (
        <>
          <div className="research-tools">
            <label>
              Lọc theo dòng, lời thơ hoặc ghi chú
              <input value={filter} onChange={e => onFilter(e.target.value)} maxLength={100} />
            </label>
            <Button variant="outline" onClick={onExport}>
              Xuất toàn bộ sổ TXT
            </Button>
          </div>
          {!matches.length && <p>Không có dẫn chứng phù hợp.</p>}
          {matches.map(({ verse, note }) => (
            <article className="research-hit" key={verse.id}>
              <Link href={'/full?line=' + verse.id}>Dòng {verse.id}</Link>
              <p className="research-verse">{verse.text}</p>
              <label>
                Ghi chú dòng {verse.id}
                <textarea
                  value={note}
                  maxLength={NOTE_LIMIT}
                  onChange={e => onNote(verse.id, e.target.value)}
                  rows={2}
                />
              </label>
              <Button
                variant="outline"
                onClick={() => {
                  if (!note || window.confirm('Bỏ ghim dòng này và xóa ghi chú đi kèm?'))
                    onRemove(verse.id)
                }}
              >
                Bỏ ghim dòng {verse.id}
              </Button>
            </article>
          ))}
        </>
      ) : (
        <p>Chọn “Ghim dòng” ở kết quả tra cứu để giữ lời thơ và viết ghi chú.</p>
      )}
    </div>
  )
}
