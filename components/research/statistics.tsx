'use client'
import { useMemo, useState } from 'react'
import { type CorpusResult, type ResearchQuery, vocabularyProfile } from '@/lib/research'

type Props = {
  result: CorpusResult
  query: ResearchQuery
  zoom: (from: number, to: number) => void
}
export function Statistics({ result, query, zoom }: Props) {
  const [group, setGroup] = useState<'a' | 'b'>('a')
  const [kind, setKind] = useState<'before' | 'after' | 'forms'>('before')
  const selectedGroup = query.b.trim() ? group : 'a'
  const ranks = useMemo(
    () => vocabularyProfile(result.hits, selectedGroup, kind),
    [result.hits, selectedGroup, kind]
  )
  const { totals } = result
  const showB = !!query.b.trim()
  function summary(label: string, count: number, lines: number) {
    const rate = totals.eligible
      ? ((1000 * lines) / totals.eligible).toLocaleString('vi', { maximumFractionDigits: 1 })
      : '0'
    return (
      <div>
        <h3>{label}</h3>
        <strong>{lines} dòng</strong>
        <p>{count} lượt xuất hiện</p>
        <p>{rate} dòng khớp trên 1.000 dòng xét</p>
      </div>
    )
  }
  return (
    <div className="research-section">
      <h2>Phân bố trong bản văn</h2>
      <p>{totals.eligible} dòng đủ điều kiện về phạm vi, độ dài và cụm loại trừ.</p>
      <div className="research-metrics">
        {summary('A · ' + query.a, totals.aHits, totals.aLines)}
        {showB && summary('B · ' + query.b, totals.bHits, totals.bLines)}
      </div>
      {showB && <p>{totals.both} dòng có cả hai cụm.</p>}
      <table className="research-distribution">
        <caption>Số dòng khớp theo đoạn. Chọn một đoạn để thu hẹp tra cứu.</caption>
        <thead>
          <tr>
            <th scope="col">Đoạn</th>
            <th scope="col">Đã xét</th>
            <th scope="col">A</th>
            {showB && (
              <>
                <th scope="col">B</th>
                <th scope="col">Cả hai</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {result.bins.map(bin => (
            <tr key={bin.from}>
              <th scope="row">
                <button type="button" onClick={() => zoom(bin.from, bin.to)}>
                  {bin.from}–{bin.to}
                </button>
              </th>
              <td>{bin.eligible}</td>
              <td>{bin.a}</td>
              {showB && (
                <>
                  <td>{bin.b}</td>
                  <td>{bin.both}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Tiếng trong các kết quả</h2>
      <div className="research-tools">
        {showB && (
          <label>
            Thống kê quanh
            <select value={selectedGroup} onChange={e => setGroup(e.target.value as 'a' | 'b')}>
              <option value="a">Cụm A</option>
              <option value="b">Cụm B</option>
            </select>
          </label>
        )}
        <label>
          Bảng tần số
          <select value={kind} onChange={e => setKind(e.target.value as typeof kind)}>
            <option value="before">Tiếng liền trước</option>
            <option value="after">Tiếng liền sau</option>
            <option value="forms">Các dạng chữ khớp</option>
          </select>
        </label>
      </div>
      {ranks.length ? (
        <ol className="research-ranks">
          {ranks.map(([term, n]) => (
            <li key={term}>
              <span>{term}</span>
              <strong>{n} lượt</strong>
            </li>
          ))}
        </ol>
      ) : (
        <p>Không có tiếng để thống kê trong các dòng đã chọn.</p>
      )}
    </div>
  )
}
