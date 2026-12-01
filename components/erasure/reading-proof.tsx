'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { downloadText } from '@/components/download-text'
import {
  comparison,
  poemText,
  readerFile,
  sourceRows,
  type Erasure,
  type Slot,
} from '@/lib/erasure'

export function ReadingProof({ project, slot }: { project: Erasure; slot: Slot }) {
  const [view, setView] = useState('poem')
  const v = project[slot],
    text = poemText(project, v)
  const words = comparison(project)
  const groups = {
    both: 'Cả hai bản',
    A: 'Chỉ bản A',
    B: 'Chỉ bản B',
    neither: 'Cả hai cùng lược',
  } as const
  const kept = new Set(v.kept)
  return (
    <section className="er-card">
      <h2>Bản đọc · {slot}</h2>
      <label>
        Chế độ đọc
        <select value={view} onChange={e => setView(e.target.value)}>
          <option value="poem">Bài thơ đã lược</option>
          <option value="mask">Vết lược trên bản gốc</option>
          <option value="compare">Đối chiếu hai bản</option>
        </select>
      </label>
      {view === 'poem' && <div className="er-poem">{text || 'Bản này chưa giữ tiếng nào.'}</div>}
      {view === 'mask' && (
        <div className="er-poem">
          {sourceRows(project.range).map(r => (
            <p key={r.line}>
              <small>{r.line} · </small>
              {r.words.map(w => (kept.has(w.id) ? w.text : '▰')).join(' ')}
            </p>
          ))}
        </div>
      )}
      {view === 'compare' && (
        <>
          <p>So theo vị trí tiếng trong cùng đoạn gốc.</p>
          {(['both', 'A', 'B', 'neither'] as const).map(g => (
            <details key={g}>
              <summary>
                {groups[g]} ({words.filter(w => w.group === g).length})
              </summary>
              <ul>
                {words
                  .filter(w => w.group === g)
                  .map(w => (
                    <li key={w.id}>
                      {w.text} · dòng {w.line}, tiếng {w.index + 1}
                    </li>
                  ))}
              </ul>
            </details>
          ))}
          <div className="er-columns">
            {(['A', 'B'] as const).map(k => (
              <div key={k}>
                <h3>Bản {k}</h3>
                <p className="er-poem">{poemText(project, project[k]) || 'Chưa giữ tiếng nào.'}</p>
              </div>
            ))}
          </div>
        </>
      )}
      <div className="er-actions">
        <Button
          disabled={!text}
          variant="outline"
          onClick={() => downloadText(text, 'tho-luoc-chu.txt', 'text/plain;charset=utf-8')}
        >
          Tải bài thơ TXT
        </Button>
        <Button disabled={!text} variant="outline" onClick={() => window.print()}>
          In bài thơ bản {slot}
        </Button>
        <Button
          disabled={!text}
          variant="outline"
          onClick={() =>
            downloadText(
              JSON.stringify(readerFile(project, slot), null, 2),
              'ban-doc-luoc-chu.json',
              'application/json'
            )
          }
        >
          Tải bản đọc JSON
        </Button>
      </div>
    </section>
  )
}
