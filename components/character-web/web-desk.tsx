'use client'

import { useState } from 'react'
import { useLocalStore } from '@/hooks/use-local-store'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { emptyWeb, parseWeb, WEB_KEY, type Tie } from '@/lib/character-web'
import type { ReadingRange } from '@/lib/reading-room'
import { Backup } from './backup'
import { Explore } from './explore'
import { Figures } from './figures'
import { TieEditor } from './tie-editor'

export function WebDesk() {
  const { state: w, ready, storageAvailable, update } = useLocalStore(WEB_KEY, emptyWeb, parseWeb)
  const handoff = useSuggestedExcerpt()
  const [active, setActive] = useState(''),
    [draft, setDraft] = useState<{ base: Tie | null; range: ReadingRange | null; turn: number }>({
      base: null,
      range: null,
      turn: 0,
    }),
    [message, setMessage] = useState('')
  const focus = w.figures.find(f => f.id === active) ?? w.figures[0]
  function open(base: Tie | null, range: ReadingRange | null, moveFocus = true) {
    setDraft(d => ({ base, range, turn: d.turn + 1 }))
    setMessage('')
    if (moveFocus) requestAnimationFrame(() => document.getElementById('cw-editor')?.focus())
  }
  return (
    <div className="shell page-content cw-page">
      <header>
        <h1>Mạng nhân vật Kiều</h1>
        <p>
          Ai tác động đến ai? Lập hồ sơ từ câu thơ rồi lần theo những người nối hai nhân vật với
          nhau.
        </p>
      </header>
      {!ready ? (
        <p role="status">Đang mở mạng nhân vật…</p>
      ) : (
        <>
          {!storageAvailable && (
            <p role="status">
              Chưa lưu được trên thiết bị. Bạn có thể tiếp tục trong phiên này và tải bản sao riêng.
            </p>
          )}
          <div className="cw-layout">
            <aside>
              <Figures
                w={w}
                focus={focus}
                setFocus={setActive}
                edit={update}
                begin={line => open(null, { start: line, end: line })}
              />
            </aside>
            <div className="cw-work">
              <TieEditor
                key={draft.turn}
                w={w}
                edit={update}
                suggested={draft.range ?? handoff}
                focus={focus?.id ?? ''}
                base={draft.base}
                done={() => {
                  open(null, null, false)
                  setMessage('Đã lưu hồ sơ quan hệ.')
                }}
                cancel={() => open(null, null)}
              />
              <p className="cw-saved" role="status">
                {message}
              </p>
              <Explore
                w={w}
                edit={update}
                focus={focus}
                select={setActive}
                revise={t => open(t, null)}
              />
              <Backup w={w} edit={update} />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
