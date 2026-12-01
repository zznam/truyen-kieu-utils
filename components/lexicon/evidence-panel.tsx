import { useMemo, useState } from 'react'
import Link from 'next/link'
import { collect, changeCitation, CITATION_LIMIT, type EditEntry, type Entry } from '@/lib/lexicon'
import { displayOccurrence, positionKey, spellings, type Location } from '@/lib/lexicon-source'

function Quote({ term, position }: { term: string; position: Location }) {
  const words = displayOccurrence(term, position)
  return (
    <blockquote>
      {words.before}
      <mark>{words.term}</mark>
      {words.after}
    </blockquote>
  )
}

export function EvidencePanel({ entry, edit }: { entry: Entry; edit: EditEntry }) {
  const hits = useMemo(() => spellings(entry.term).get(entry.term) ?? [], [entry.term])
  const [page, setPage] = useState(0)
  const keys = new Set(entry.citations.map(positionKey))
  return (
    <section className="lex-panel">
      <h3>Rổ dẫn chứng</h3>
      <details open>
        <summary>Tìm trong bản văn · {hits.length} lượt dùng</summary>
        <ol className="lex-list">
          {hits.slice(page * 5, page * 5 + 5).map(hit => (
            <li key={positionKey(hit)}>
              <Quote term={entry.term} position={hit} />
              <div className="lex-actions">
                <small>
                  Dòng {hit.line} · tiếng {hit.first + 1}
                </small>
                <button
                  className="text-button"
                  disabled={keys.has(positionKey(hit)) || keys.size >= CITATION_LIMIT}
                  onClick={() => edit(e => collect(e, hit))}
                >
                  {keys.has(positionKey(hit)) ? 'Đã giữ' : 'Giữ ví dụ'}
                  <span className="sr-only">
                    {' '}
                    dòng {hit.line}, tiếng {hit.first + 1}
                  </span>
                </button>
              </div>
            </li>
          ))}
        </ol>
        {hits.length > 5 && (
          <div className="lex-actions">
            <button className="text-button" disabled={page === 0} onClick={() => setPage(page - 1)}>
              Trang trước
            </button>
            <span>
              {page + 1} / {Math.ceil(hits.length / 5)}
            </span>
            <button
              className="text-button"
              disabled={(page + 1) * 5 >= hits.length}
              onClick={() => setPage(page + 1)}
            >
              Trang sau
            </button>
          </div>
        )}
      </details>
      <p>
        {entry.citations.length}/{CITATION_LIMIT} ví dụ đã giữ ·{' '}
        {entry.citations.filter(c => !c.sense).length} chưa xếp nghĩa
      </p>
      {entry.citations.map(c => {
        const key = positionKey(c)
        return (
          <article
            className="lex-rule"
            key={key}
            aria-label={'Dẫn chứng dòng ' + c.line + ', tiếng ' + (c.first + 1)}
          >
            <Link className="text-button" href={'/full?line=' + c.line}>
              Nguyên tác · dòng {c.line}, tiếng {c.first + 1}
            </Link>
            <Quote term={entry.term} position={c} />
            <label>
              Xếp vào nghĩa
              <select
                value={c.sense}
                onChange={event => edit(e => changeCitation(e, key, { sense: event.target.value }))}
              >
                <option value="">Chưa xếp nghĩa</option>
                {entry.senses.map((s, i) => (
                  <option key={s.id} value={s.id}>
                    Nghĩa {i + 1} · {s.definition.slice(0, 60)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cách hiểu trong câu
              <input
                maxLength={240}
                value={c.gloss}
                onChange={event => edit(e => changeCitation(e, key, { gloss: event.target.value }))}
              />
            </label>
            <button
              className="text-button"
              onClick={() => {
                if (window.confirm('Bỏ ví dụ này cùng lời giải trong câu?'))
                  edit(e => changeCitation(e, key, null))
              }}
            >
              Bỏ ví dụ
            </button>
          </article>
        )
      })}
    </section>
  )
}
