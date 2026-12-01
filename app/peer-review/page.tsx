import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PeerReviewEntry } from '@/components/peer-review/peer-review-desk'
import './peer-review.css'
export const metadata: Metadata = {
  title: 'Góp ý bài đọc ẩn danh',
  description:
    'Ghép bút viết và người đọc, nhận góp ý có dẫn chứng và trả bài riêng cho từng người.',
}
export default function PeerReviewPage() {
  return (
    <div className="shell page-content peer-review">
      <header className="page-heading">
        <h1>Góp ý bài đọc ẩn danh</h1>
        <p>Chia bài đọc Kiều cho bạn góp ý, duyệt từng phản hồi rồi trả riêng cho người viết.</p>
      </header>
      <Suspense fallback={<p role="status">Đang mở vòng góp ý…</p>}>
        <PeerReviewEntry />
      </Suspense>
    </div>
  )
}
