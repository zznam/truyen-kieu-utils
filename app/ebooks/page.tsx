import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EbookDesk } from '@/components/ebooks/ebook-desk'

export const metadata: Metadata = {
  title: 'Ấn bản đọc ngoại tuyến',
  description: 'Đóng tập câu Kiều thành sách EPUB hoặc trang đọc độc lập.',
}
export default function EbooksPage() {
  return (
    <div className="shell page-content ebook-page">
      <header className="page-heading">
        <h1>Ấn bản đọc ngoại tuyến</h1>
        <p>Chọn phần thơ, xem thử các chương rồi tải sách cho máy đọc hoặc trình duyệt.</p>
      </header>
      <Suspense fallback={<p role="status">Đang mở bàn đóng sách…</p>}>
        <EbookDesk />
      </Suspense>
    </div>
  )
}
