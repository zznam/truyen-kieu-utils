import Link from 'next/link'
import { useState } from 'react'
import { getPassage, normalize, searchVerses } from '@/lib/kieu'
import { excerpt, MAX_EXCERPT_LINES, type ReadingRange } from '@/lib/reading-room'
import { emptyShelf, parseShelf, SHELF_KEY } from '@/lib/research-shelf'
import { useLocalStore } from '@/hooks/use-local-store'
import {
  attachQuote,
  citeRange,
  discardQuote,
  keepQuote,
  MAX_LINKS,
  MAX_QUOTES,
  quoteWords,
  type Argument,
  type Essay,
  type EditEssay,
  type EvidenceLink,
} from '@/lib/essay'
import { editionCredit, usesOf } from '@/lib/essay-review'

function QuoteForm({
  initial,
  essay,
  edit,
}: {
  initial: ReadingRange | null
  essay: Essay
  edit: EditEssay
}) {
  const [from, setFrom] = useState(String(initial?.start ?? 1))
  const [to, setTo] = useState(String(initial?.end ?? 2))
  const [fragment, setFragment] = useState('')
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')
  const shelf = useLocalStore(SHELF_KEY, emptyShelf, parseShelf)
  const hits = search.trim() ? searchVerses(search).slice(0, 8) : []
  const range = { start: Number(from), end: Number(to) }
  const source = excerpt(range)
  const text = source.map(v => v.text).join('\n')
  const fragmentValid = text.includes(fragment.normalize('NFC').trim())
  function setRange(id: number, wholePair: boolean) {
    const pair = wholePair ? getPassage(id) : []
    setFrom(String(pair[0]?.id ?? id))
    setTo(String(pair.at(-1)?.id ?? id))
    setFragment('')
    setMessage('')
  }
  return (
    <details className="es-panel" open={initial ? true : undefined}>
      <summary>Chọn dẫn chứng từ bản Kiều</summary>
      <details>
        <summary>Tìm câu theo từ hoặc số dòng</summary>
        <label>
          Từ cần tra trong nguyên tác
          <input
            type="search"
            maxLength={100}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </label>
        {search.trim() && (
          <div className="es-hits">
            {hits.map(hit => (
              <button key={hit.id} className="text-button" onClick={() => setRange(hit.id, true)}>
                Dòng {hit.id} · {hit.text}
              </button>
            ))}
            {!hits.length && <p>Không tìm thấy dòng phù hợp.</p>}
          </div>
        )}
      </details>
      {shelf.state.items.length > 0 && (
        <label>
          Lấy dòng đã ghim ở bàn tra cứu
          <select value="" onChange={e => setRange(Number(e.target.value), false)}>
            <option value="">Chọn dòng đã ghim</option>
            {shelf.state.items.map(item => (
              <option key={item.id} value={item.id}>
                Dòng {item.id}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="es-fields">
        <label>
          Dòng trích đầu
          <input type="number" min={1} value={from} onChange={e => setFrom(e.target.value)} />
        </label>
        <label>
          Dòng trích cuối
          <input type="number" min={1} value={to} onChange={e => setTo(e.target.value)} />
        </label>
      </div>
      {source.length ? (
        <>
          <blockquote className="es-source">{text}</blockquote>
          <small>{editionCredit}</small>
        </>
      ) : (
        <p>Chọn đoạn có từ 1 đến {MAX_EXCERPT_LINES} dòng theo bản văn.</p>
      )}
      <label>
        Chỉ trích cụm nguyên văn
        <textarea
          rows={2}
          maxLength={500}
          value={fragment}
          onChange={e => setFragment(e.target.value)}
          placeholder="Để trống để giữ trọn đoạn"
        />
      </label>
      {source.length > 0 && !fragmentValid && (
        <p>Cụm trích cần khớp nguyên văn, kể cả dấu và dấu câu.</p>
      )}
      <button
        className="button secondary"
        disabled={!source.length || !fragmentValid || essay.quotes.length >= MAX_QUOTES}
        onClick={() => {
          const id = crypto.randomUUID()
          const ok = edit(current => keepQuote(current, id, range, fragment))
          setMessage(ok ? 'Đã giữ dẫn chứng trong bài.' : 'Dẫn chứng đã có hoặc kho đã đầy.')
        }}
      >
        Giữ dẫn chứng
      </button>
      <p role="status">{message}</p>
    </details>
  )
}

export function EvidenceBank({
  essay,
  block,
  edit,
  suggested,
}: {
  essay: Essay
  edit: EditEssay
  suggested: ReadingRange | null
  block: Argument
}) {
  const [query, setQuery] = useState('')
  const [unused, setUnused] = useState(false)
  const [role, setRole] = useState<EvidenceLink['role']>('support')
  const term = normalize(query.trim())
  const quotes = essay.quotes.filter(
    q =>
      (!unused || !usesOf(essay, q.id).length) &&
      (!term ||
        normalize(quoteWords(q)).includes(term) ||
        excerpt(q).some(v => String(v.id) === term))
  )
  return (
    <>
      <QuoteForm
        key={suggested ? `${suggested.start}-${suggested.end}` : 'plain'}
        initial={suggested}
        essay={essay}
        edit={edit}
      />
      <section className="es-panel">
        <h2>Kho dẫn chứng</h2>
        <p>
          {essay.quotes.length}/{MAX_QUOTES} đoạn trong bài.
        </p>
        {!!essay.quotes.length && (
          <>
            <div className="es-fields">
              <label>
                Tìm trong kho
                <input
                  type="search"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  maxLength={100}
                />
              </label>
              <label className="es-check">
                <input
                  type="checkbox"
                  checked={unused}
                  onChange={e => setUnused(e.target.checked)}
                />{' '}
                Chỉ hiện đoạn chưa dùng
              </label>
            </div>
            <label>
              Vai trò khi gắn vào luận đoạn
              <select value={role} onChange={e => setRole(e.target.value as EvidenceLink['role'])}>
                <option value="support">Căn cứ cho luận điểm</option>
                <option value="challenge">Đối chứng cho phản đề</option>
              </select>
            </label>
          </>
        )}
        {quotes.map(q => {
          const uses = usesOf(essay, q.id)
          const attached = block.links.some(link => link.sourceId === q.id)
          return (
            <article key={q.id} id={`es-quote-${q.id}`} tabIndex={-1} className="es-item">
              <h3>{citeRange(q)}</h3>
              <blockquote className="es-source">{quoteWords(q)}</blockquote>
              <small>
                {editionCredit} ·{' '}
                <Link className="text-link" href={`/reading-room?from=${q.start}&to=${q.end}`}>
                  Mở đoạn nguồn
                </Link>
              </small>
              <div className="es-actions">
                <button
                  className="button secondary"
                  disabled={attached || block.links.length >= MAX_LINKS}
                  onClick={() => edit(current => attachQuote(current, block.id, q.id, role))}
                >
                  {attached ? 'Đã gắn vào luận đoạn' : `Gắn ${citeRange(q)} vào luận đoạn`}
                </button>
                {!uses.length && (
                  <button
                    className="text-button"
                    onClick={() => edit(current => discardQuote(current, q.id))}
                  >
                    Bỏ dẫn chứng khỏi kho
                  </button>
                )}
              </div>
            </article>
          )
        })}
        {!quotes.length && (
          <p>
            {essay.quotes.length
              ? 'Không có đoạn phù hợp.'
              : 'Chọn dòng thơ để giữ dẫn chứng đầu tiên.'}
          </p>
        )}
      </section>
    </>
  )
}
