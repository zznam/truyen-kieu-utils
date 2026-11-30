import Link from 'next/link'
import { useMemo, useState } from 'react'
import { analyzePoem, rhymeExamples } from '@/lib/workshop-analysis'
import type { Draft } from '@/lib/workshop'

export function PoemAnalysis({ draft }: { draft: Draft }) {
  const report = useMemo(() => analyzePoem(draft.body), [draft.body])
  const [issuesOnly, setIssuesOnly] = useState(false)
  const [requestedPage, setPage] = useState(0)
  const [lookup, setLookup] = useState('')
  const [lineKind, setLineKind] = useState<6 | 8>(8)
  const [showBeats, setShowBeats] = useState(false)
  const examples = useMemo(() => rhymeExamples(lookup, lineKind), [lookup, lineKind])
  const filtered = report.lines.filter(line => !issuesOnly || line.tokens.length !== line.expected)
  const pageCount = Math.ceil(filtered.length / 6)
  const page = Math.min(requestedPage, Math.max(0, pageCount - 1))
  const visible = filtered.slice(page * 6, page * 6 + 6)
  const offMeter = report.lines.filter(line => line.tokens.length !== line.expected).length

  return (
    <section className="workshop-panel" aria-label="Đọc nhịp và soát vần">
      <h2>Đọc nhịp và soát vần</h2>
      <p>
        {report.balancedPairs}/{draft.goal} cặp đủ 6–8 tiếng · {offMeter} dòng lệch số tiếng.
      </p>
      {report.lines.length > 0 && (
        <>
          <div className="workshop-actions">
            <label className="workshop-check">
              <input
                type="checkbox"
                checked={issuesOnly}
                onChange={event => {
                  setIssuesOnly(event.target.checked)
                  setPage(0)
                }}
              />{' '}
              Chỉ xem dòng lệch số tiếng
            </label>
            <label className="workshop-check">
              <input
                type="checkbox"
                checked={showBeats}
                onChange={event => setShowBeats(event.target.checked)}
              />{' '}
              Thử ngắt nhịp hai tiếng
            </label>
          </div>
          <div className="workshop-lines">
            {visible.map(line => {
              const link = report.rhymes[line.number - 2]
              const chunks = line.tokens
                .filter((_, index) => index % 2 === 0)
                .map((_, index) => line.tokens.slice(2 * index, 2 * index + 2).join(' '))
              const difference = line.tokens.length - line.expected
              const meter =
                difference === 0
                  ? 'đủ tiếng'
                  : difference < 0
                    ? `thiếu ${-difference} tiếng`
                    : `dư ${difference} tiếng`
              return (
                <article key={line.number} className="workshop-line">
                  <h3>
                    Dòng {line.number} · {line.tokens.length}/{line.expected} · {meter}
                  </h3>
                  <p className="workshop-verse">
                    {showBeats ? chunks.join(' / ') || line.text : line.text}
                  </p>
                  <details>
                    <summary>Dấu thanh ở vị trí chẵn</summary>
                    <p>
                      Mẫu tham khảo{' '}
                      {line.expected === 6
                        ? '2 bằng, 4 trắc, 6 bằng'
                        : '2 bằng, 4 trắc, 6 bằng, 8 bằng'}
                      .
                    </p>
                    <ul>
                      {line.tones.map(item => (
                        <li key={item.position}>
                          {item.position}. {item.token} — {item.tone}
                          {item.tone !== item.expectedTone && ` (khác mẫu ${item.expectedTone})`}
                        </li>
                      ))}
                    </ul>
                  </details>
                  {link && (
                    <p className="workshop-caption">
                      Vần dòng {link.from}–{link.to} · {link.left || '…'} / {link.right || '…'} ·{' '}
                      {link.matches === null
                        ? 'thiếu tiếng để so vần'
                        : link.matches
                          ? 'trùng vần chữ'
                          : 'khác vần chữ'}
                    </p>
                  )}
                </article>
              )
            })}
          </div>
          {!filtered.length && <p>Mọi dòng đều đủ số tiếng theo vị trí.</p>}
          {pageCount > 1 && (
            <div className="workshop-actions">
              <button
                className="button secondary"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                Trang dòng trước
              </button>
              <span>
                {page + 1}/{pageCount}
              </span>
              <button
                className="button secondary"
                disabled={page + 1 === pageCount}
                onClick={() => setPage(page + 1)}
              >
                Trang dòng sau
              </button>
            </div>
          )}
          <details>
            <summary>Những tiếng lặp lại</summary>
            {report.repeats.length ? (
              <p>
                {report.repeats
                  .slice(0, 12)
                  .map(([word, count]) => `${word} (×${count})`)
                  .join(' · ')}
              </p>
            ) : (
              <p>Mỗi tiếng chỉ xuất hiện một lần.</p>
            )}
          </details>
        </>
      )}
      <details className="workshop-lookup">
        <summary>Tìm tiếng cùng vần trong Kiều</summary>
        <div className="workshop-fields">
          <label>
            Tiếng cần tìm vần
            <input
              value={lookup}
              maxLength={60}
              onChange={event => setLookup(event.target.value)}
              placeholder="Ví dụ: hoa"
            />
          </label>
          <label>
            Vị trí trong câu gốc
            <select
              value={lineKind}
              onChange={event => setLineKind(event.target.value === '6' ? 6 : 8)}
            >
              <option value="8">Tiếng thứ sáu của câu bát</option>
              <option value="6">Tiếng cuối câu lục</option>
            </select>
          </label>
        </div>
        {lookup.trim() &&
          (examples.length ? (
            <ul>
              {examples.map(example => (
                <li key={example.id}>
                  <strong>{example.word}</strong> — {example.text}{' '}
                  <Link className="text-link" href={`/full?line=${example.id}`}>
                    Dòng {example.id}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>Chưa tìm thấy tiếng khác cùng vần. Hãy thử một tiếng khác.</p>
          ))}
        <p className="workshop-caption">
          Nguyễn Du, Truyện Kiều · số dòng theo bản văn trong ứng dụng. Vần được đối chiếu theo mặt
          chữ.
        </p>
      </details>
    </section>
  )
}
