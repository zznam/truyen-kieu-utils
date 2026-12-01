import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ExitTicketEntry } from '@/components/exit-tickets/exit-ticket-desk'
import './exit-tickets.css'
export const metadata: Metadata = {
  title: 'Phiếu ra khỏi lớp',
  description: 'Giao một đoạn Kiều cuối giờ, nhận dẫn chứng ẩn danh và chuẩn bị cho buổi học sau.',
}
export default function ExitTicketsPage() {
  return (
    <div className="shell page-content exit-page">
      <header className="page-heading">
        <h1>Phiếu ra khỏi lớp</h1>
        <p>
          Giao một đoạn Kiều cuối giờ, đọc dẫn chứng ẩn danh và xem lớp còn muốn tìm hiểu điều gì.
        </p>
      </header>
      <Suspense fallback={<p role="status">Đang mở bàn phiếu…</p>}>
        <ExitTicketEntry />
      </Suspense>
    </div>
  )
}
