'use client'

import Link from 'next/link'
import { notesForLine } from '@/lib/kieu-notes'

export default function PassageNotes({ lines }: { lines: number[] }) {
  const notes = lines.flatMap(line => notesForLine(line))
  return (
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
  )
}
