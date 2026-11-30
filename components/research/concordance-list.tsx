'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { concordanceRows, type ConcordanceOrder, type ResearchHit } from '@/lib/research'
import { useMemo } from 'react'

type Props = {
  hits: ResearchHit[]
  group: 'a' | 'b'
  order: ConcordanceOrder
  page: number
  compare: boolean
  setGroup: (group: 'a' | 'b') => void
  setOrder: (order: ConcordanceOrder) => void
  setPage: (n: number) => void
}
const PER_PAGE = 12

export function ConcordanceList({
  hits,
  group,
  order,
  page,
  compare,
  setGroup,
  setOrder,
  setPage,
}: Props) {
  const selected = compare ? group : 'a'
  const rows = useMemo(() => concordanceRows(hits, selected, order), [hits, selected, order])
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE))
  return (
    <section className="research-section">
      <h2>Tra theo lượt xuất hiện</h2>
      <p>Mỗi hàng giữ cụm khớp ở giữa hai phần của dòng thơ.</p>
      <div className="research-tools">
        {compare && (
          <label>
            Cụm trong bảng
            <select value={selected} onChange={e => setGroup(e.target.value as 'a' | 'b')}>
              <option value="a">Cụm A</option>
              <option value="b">Cụm B</option>
            </select>
          </label>
        )}
        <label>
          Chọn thứ tự bảng
          <select value={order} onChange={e => setOrder(e.target.value as ConcordanceOrder)}>
            <option value="source">Theo bản văn</option>
            <option value="left">Theo tiếng liền trước</option>
            <option value="right">Theo tiếng liền sau</option>
          </select>
        </label>
      </div>
      <p>{rows.length} lượt khớp.</p>
      <ol className="research-kwic">
        {rows.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((row, i) => (
          <li key={i}>
            <Link href={'/full?line=' + row.id}>Dòng {row.id}</Link>
            <p>
              <span>{row.left}</span>
              <strong>{row.match}</strong>
              <span>{row.right}</span>
            </p>
          </li>
        ))}
      </ol>
      {pages > 1 && (
        <div className="research-actions">
          <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
            Trang trước
          </Button>
          <span aria-live="polite">
            {page} / {pages}
          </span>
          <Button variant="outline" disabled={page === pages} onClick={() => setPage(page + 1)}>
            Trang sau
          </Button>
        </div>
      )}
    </section>
  )
}
