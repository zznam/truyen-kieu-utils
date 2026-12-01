'use client'

import { useRef, useState } from 'react'
import { useLocalStore } from '@/hooks/use-local-store'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { downloadText } from '@/components/download-text'
import { sourceLine } from '@/lib/lexicon-source'
import {
  alphabetInitial,
  collect,
  addTerm,
  backupText,
  deleteTerm,
  editTerm,
  emptyLexicon,
  ENTRY_LIMIT,
  FILE_LIMIT,
  glossaryText,
  indexEntries,
  LEXICON_KEY,
  mergeTerms,
  parseLexicon,
  readBackup,
  type EditEntry,
  type IndexMode,
  type Lexicon,
} from '@/lib/lexicon'
import { LookupPanel } from './lookup-panel'
import { EvidencePanel } from './evidence-panel'
import { SensesPanel } from './senses-panel'

function BackupPanel({ book, merge }: { book: Lexicon; merge: (incoming: Lexicon) => boolean }) {
  const [incoming, setIncoming] = useState<Lexicon | null>(null)
  const [message, setMessage] = useState('')
  const request = useRef(0)
  const count =
    incoming?.entries.filter(e => !book.entries.some(x => x.term === e.term)).length ?? 0
  return (
    <details className="lex-panel">
      <summary>Sao lưu sổ tay</summary>
      <button
        className="button secondary"
        onClick={() => downloadText(backupText(book), 'so-tay-tu-kieu.json', 'application/json')}
      >
        Tải bản sao riêng
      </button>
      <label>
        Chọn bản sao để nhập
        <input
          type="file"
          accept="application/json,.json"
          onChange={async e => {
            const ticket = ++request.current
            const f = e.target.files?.[0]
            e.target.value = ''
            setIncoming(null)
            setMessage('')
            if (!f) return
            try {
              const next = f.size <= FILE_LIMIT ? readBackup(await f.text()) : null
              if (ticket !== request.current) return
              setIncoming(next)
              setMessage(next ? '' : 'Tệp quá lớn hoặc không phải bản sao sổ tay hợp lệ.')
            } catch {
              if (ticket === request.current) setMessage('Không đọc được tệp.')
            }
          }}
        />
      </label>
      {incoming && (
        <>
          <p>
            {count} mục mới · {incoming.entries.length - count} mục đã có. Giữ nguyên các mục đã có.
          </p>
          {count + book.entries.length > ENTRY_LIMIT && <p>Không đủ chỗ cho tất cả mục mới.</p>}
          <button
            className="button secondary"
            disabled={!count || count + book.entries.length > ENTRY_LIMIT}
            onClick={() => {
              const ok = merge(incoming)
              setMessage(
                ok ? 'Đã nhập các mục mới.' : 'Danh sách đã thay đổi. Kiểm tra số mục để nhập.'
              )
              if (ok) setIncoming(null)
            }}
          >
            Nhập các mục mới
          </button>
        </>
      )}
      <p role="status">{message}</p>
    </details>
  )
}

export function LexiconDesk() {
  const { state, update, ready, storageAvailable } = useLocalStore(
    LEXICON_KEY,
    emptyLexicon,
    parseLexicon
  )
  const suggested = useSuggestedExcerpt()
  const [current, setCurrent] = useState('')
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<IndexMode>('all')
  const [initial, setInitial] = useState('')
  const [reviewedOnly, setReviewedOnly] = useState(false)
  const [includeGlosses, setIncludeGlosses] = useState(false)
  const entry = state.entries.find(e => e.term === current) ?? state.entries[0]
  const indexed = indexEntries(state, query, mode, initial)
  const published = indexed.filter(e => !reviewedOnly || e.senses.some(s => s.reviewed))
  const edition = glossaryText(published, reviewedOnly, includeGlosses)
  const initials = [...new Set(state.entries.map(e => alphabetInitial(e.term)))].sort((a, b) =>
    a.localeCompare(b, 'vi')
  )
  const reviewCount = state.entries.filter(
    e => !e.senses.length || e.senses.some(s => !s.reviewed)
  ).length
  const edit: EditEntry = change =>
    entry ? update(book => editTerm(book, entry.term, change)) : false
  function openTerm(term: string) {
    if (!state.entries.some(e => e.term === term)) update(book => addTerm(book, term))
    setCurrent(term)
    requestAnimationFrame(() => document.getElementById('lex-active')?.focus())
  }
  return (
    <div className="shell page-content lex-shell">
      <div className="lex-screen">
        <header className="lex-header">
          <h1>Sổ tay từ Kiều</h1>
          <p>
            Chọn một chữ trong thơ Nguyễn Du, giữ những câu dùng chữ ấy và tự biên soạn từng nghĩa.
          </p>
        </header>
        {!ready ? (
          <p role="status">Đang mở sổ tay…</p>
        ) : (
          <>
            {!storageAvailable && (
              <p role="status">
                Chưa lưu được trên thiết bị. Bạn có thể tiếp tục trong phiên này và tải bản sao
                riêng.
              </p>
            )}
            <div className="lex-layout">
              <aside>
                <LookupPanel suggested={suggested} entries={state.entries} open={openTerm} />
                <section className="lex-panel">
                  <h2>Mục lục cá nhân</h2>
                  <small>
                    {state.entries.length}/{ENTRY_LIMIT} mục · {reviewCount} mục cần xét nghĩa
                  </small>
                  <label>
                    Tìm trong từ và lời giải
                    <input type="search" value={query} onChange={e => setQuery(e.target.value)} />
                  </label>
                  <div className="lex-filters">
                    <label>
                      Chữ đầu
                      <select value={initial} onChange={e => setInitial(e.target.value)}>
                        <option value="">Mọi chữ</option>
                        {initials.map(i => (
                          <option key={i} value={i}>
                            {i.toLocaleUpperCase('vi')}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Nhóm mục từ
                      <select value={mode} onChange={e => setMode(e.target.value as IndexMode)}>
                        <option value="all">Tất cả</option>
                        <option value="draft">Còn nghĩa cần xét</option>
                        <option value="basket">Còn ví dụ chưa xếp</option>
                        <option value="multiple">Có nhiều nghĩa</option>
                      </select>
                    </label>
                  </div>
                  <ul className="lex-list">
                    {indexed.map(e => (
                      <li key={e.term}>
                        <button
                          className="lex-index-link"
                          aria-current={entry?.term === e.term ? true : undefined}
                          onClick={() => openTerm(e.term)}
                        >
                          {e.term}{' '}
                          <small>
                            {e.senses.length} nghĩa · {e.citations.length} ví dụ
                          </small>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {!indexed.length && (
                    <small>
                      {state.entries.length
                        ? 'Không có mục từ khớp bộ lọc.'
                        : 'Chưa có mục từ. Hãy tra một chữ để bắt đầu.'}
                    </small>
                  )}
                </section>
                <details className="lex-panel">
                  <summary>Ấn bản theo mục lục</summary>
                  <label className="lex-check">
                    <input
                      type="checkbox"
                      checked={reviewedOnly}
                      onChange={e => setReviewedOnly(e.target.checked)}
                    />{' '}
                    Chỉ lấy nghĩa đã đối chứng
                  </label>
                  <label className="lex-check">
                    <input
                      type="checkbox"
                      checked={includeGlosses}
                      onChange={event => setIncludeGlosses(event.target.checked)}
                    />
                    Kèm lời giải riêng trong từng câu
                  </label>
                  <small>{published.length} mục theo bộ lọc hiện tại</small>
                  <div className="lex-actions">
                    <button
                      className="button secondary"
                      disabled={!published.length}
                      onClick={() => window.print()}
                    >
                      In bảng từ
                    </button>
                    <button
                      className="text-button"
                      disabled={!published.length}
                      onClick={() =>
                        downloadText(edition, 'bang-tu-kieu.txt', 'text/plain;charset=utf-8')
                      }
                    >
                      Tải bảng từ
                    </button>
                  </div>
                </details>
                <BackupPanel
                  book={state}
                  merge={incoming => update(book => mergeTerms(book, incoming))}
                />
              </aside>
              <div className="lex-workspace">
                {entry ? (
                  <div className="lex-workspace" key={entry.term}>
                    <div className="lex-title">
                      <h2 id="lex-active" tabIndex={-1}>
                        {entry.term}
                      </h2>
                      <small>
                        {entry.citations.filter(c => c.sense).length}/{entry.citations.length} ví dụ
                        đã xếp nghĩa
                      </small>
                    </div>
                    <SensesPanel entry={entry} edit={edit} />
                    <EvidencePanel entry={entry} edit={edit} />
                    <details className="lex-panel">
                      <summary>Dẫn sang mục từ khác</summary>
                      <label>
                        Thêm tham chiếu
                        <select
                          value=""
                          onChange={event => {
                            const other = event.target.value
                            if (other)
                              update(book =>
                                book.entries.some(e => e.term === other)
                                  ? editTerm(book, entry.term, e =>
                                      e.term === other || e.links.includes(other)
                                        ? e
                                        : { ...e, links: [...e.links, other] }
                                    )
                                  : book
                              )
                          }}
                        >
                          <option value="">Chọn mục trong sổ</option>
                          {state.entries
                            .filter(e => e.term !== entry.term && !entry.links.includes(e.term))
                            .map(e => (
                              <option key={e.term} value={e.term}>
                                {e.term}
                              </option>
                            ))}
                        </select>
                      </label>
                      {entry.links.map(link => (
                        <div key={link} className="lex-actions">
                          <button className="text-button" onClick={() => openTerm(link)}>
                            Xem mục “{link}”
                          </button>
                          <button
                            className="text-button"
                            onClick={() =>
                              edit(e => ({ ...e, links: e.links.filter(l => l !== link) }))
                            }
                          >
                            Gỡ liên kết “{link}”
                          </button>
                        </div>
                      ))}
                      <h4>Các mục dẫn tới đây</h4>
                      {state.entries.some(e => e.links.includes(entry.term)) ? (
                        state.entries
                          .filter(e => e.links.includes(entry.term))
                          .map(e => (
                            <button
                              className="text-button"
                              key={e.term}
                              onClick={() => openTerm(e.term)}
                            >
                              {e.term}
                            </button>
                          ))
                      ) : (
                        <small>Chưa có tham chiếu ngược.</small>
                      )}
                    </details>
                    <button
                      className="text-button lex-delete"
                      onClick={() => {
                        if (
                          window.confirm(
                            'Xóa mục “' + entry.term + '”, các nghĩa và dẫn chứng của mục này?'
                          )
                        )
                          update(book => deleteTerm(book, entry.term))
                      }}
                    >
                      Xóa mục “{entry.term}”
                    </button>
                  </div>
                ) : (
                  <section className="lex-panel lex-example">
                    <h2>Một chữ, nhiều cách dùng</h2>
                    <blockquote>{sourceLine(2)}</blockquote>
                    <small>Nguyễn Du, Truyện Kiều · dòng 2, bản văn trong ứng dụng</small>
                    <p>Bắt đầu với “tài” để tìm các câu thơ có cùng chữ.</p>
                    <button
                      className="button secondary"
                      onClick={() => {
                        update(book =>
                          editTerm(addTerm(book, 'tài'), 'tài', e =>
                            collect(e, { line: 2, first: 1 })
                          )
                        )
                        setCurrent('tài')
                      }}
                    >
                      Lập mục “tài” từ dòng 2
                    </button>
                  </section>
                )}
              </div>
            </div>
            <p className="lex-credit">
              Nguyễn Du · Truyện Kiều · bản văn trong ứng dụng. Lời giải nghĩa của bạn được giữ
              trong trình duyệt.
            </p>
          </>
        )}
      </div>
      <div className="lex-print">{edition}</div>
    </div>
  )
}
