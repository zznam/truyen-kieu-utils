'use client'
import { useState } from 'react'
import { useLocalStore } from '@/hooks/use-local-store'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import {
  CREATOR_KEY,
  emptyPlayer,
  emptyPuzzle,
  parsePlayer,
  parsePuzzle,
  PLAYER_KEY,
  same,
  startLesson,
} from '@/lib/crossword'
import { starterLesson } from '@/lib/crossword-starter'
import { Author } from './author'
import { Solve } from './solve'
import { Exchange } from './exchange'
export function CrosswordDesk() {
  const s = useLocalStore(CREATOR_KEY, emptyPuzzle, parsePuzzle),
    p = useLocalStore(PLAYER_KEY, emptyPlayer, parsePlayer)
  const suggested = useSuggestedExcerpt(),
    [tab, setTab] = useState<'author' | 'pupil'>('author'),
    [active, select] = useState(''),
    [notice, setNotice] = useState('')
  const resuming = same(p.state.lesson, starterLesson)
  function openExample() {
    setNotice('')
    if (resuming) {
      setTab('pupil')
      return
    }
    if (p.state.lesson && !window.confirm('Thay đề và lượt giải hiện tại bằng ô chữ mẫu?')) return
    if (p.update(latest => (same(latest, p.state) ? startLesson(starterLesson) : latest)))
      setTab('pupil')
    else setNotice('Lượt giải đã thay đổi ở thẻ khác. Hãy đọc lại trước khi mở đề mẫu.')
  }
  return (
    <div className="shell page-content cross-page">
      <header>
        <h1>Ô chữ Truyện Kiều</h1>
        <p>Chọn một cụm tiếng trong câu thơ, viết gợi ý rồi tìm chỗ để hai đáp án gặp nhau.</p>
      </header>
      {s.ready && p.ready ? (
        <>
          <div className="cross-tabs" aria-label="Chọn bàn làm việc">
            <button
              className={tab === 'author' ? 'button primary' : 'button secondary'}
              aria-pressed={tab === 'author'}
              onClick={() => setTab('author')}
            >
              Bàn soạn
            </button>
            <button
              className={tab === 'pupil' ? 'button primary' : 'button secondary'}
              aria-pressed={tab === 'pupil'}
              onClick={() => setTab('pupil')}
            >
              Bàn giải
            </button>
            <button className="text-button" onClick={openExample}>
              {resuming ? 'Tiếp tục ô chữ mẫu' : 'Giải ô chữ mẫu'}
            </button>
          </div>
          {notice && <p role="status">{notice}</p>}
          {(!s.storageAvailable || !p.storageAvailable) && (
            <p role="status">
              Chưa lưu được trên thiết bị. Bạn có thể làm tiếp trong phiên này và tải bản soạn
              riêng.
            </p>
          )}
          <div hidden={tab !== 'author'}>
            <Author
              s={s.state}
              edit={s.update}
              suggested={suggested}
              active={active}
              select={select}
            />
          </div>
          <div hidden={tab !== 'pupil'}>
            <Solve key={JSON.stringify(p.state.lesson)} p={p.state} edit={p.update} />
          </div>
          <Exchange
            key={tab}
            tab={tab}
            setTab={setTab}
            s={s.state}
            p={p.state}
            edit={s.update}
            play={p.update}
          />
        </>
      ) : (
        <p role="status">Đang mở bàn ô chữ…</p>
      )}
    </div>
  )
}
