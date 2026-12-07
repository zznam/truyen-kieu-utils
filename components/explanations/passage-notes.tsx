'use client'

import Link from 'next/link'
import { explanationsForLines } from '@/lib/kieu-explanations'
import { notesForLine } from '@/lib/kieu-notes'

export default function PassageNotes({ lines }: { lines: number[] }) {
  const notes = lines.flatMap(line => notesForLine(line))
  const entries = explanationsForLines(lines)
  return (
    <>
      {entries.map(entry => (
        <details key={entry.first}>
          <summary>
            Diễn nghĩa hiện đại · dòng {entry.first}–{entry.last}
          </summary>
          <p>{entry.plain}</p>
          <ul>
            {entry.terms
              .filter(term => lines.includes(term.line))
              .map(term => (
                <li key={term.id}>
                  <strong>{term.phrase}</strong> · {term.meaning}
                </li>
              ))}
          </ul>
          <Link className="text-button" href={`/explanations?entry=${entry.first}`}>
            Xem toàn bộ đoạn diễn nghĩa
          </Link>
        </details>
      ))}
      <details>
        <summary>Chú giải bản 1911 {notes.length > 0 && `(${notes.length})`}</summary>
        {notes.length ? (
          <ul>
            {notes.map(note => (
              <li key={note.number}>
                <Link className="text-button" href={`/explanations?note=${note.number}`}>
                  Dòng {note.line} · chú thích {note.number}
                </Link>
                <p>{note.note}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p>Chưa có chú thích trùng câu theo bản 1911.</p>
        )}
      </details>
    </>
  )
}
