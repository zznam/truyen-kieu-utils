import { Suspense } from 'react'
import type { Metadata } from 'next'
import { RecitationDesk } from '@/components/recitation/recitation-desk'
import './recitation.css'

export const metadata: Metadata = {
  title: 'Sân tập ngâm Kiều',
  description: 'Chia vai, đánh dấu lấy hơi và tập diễn đọc Truyện Kiều theo nhịp riêng.',
}
export default function RecitationPage() {
  return (
    <Suspense
      fallback={
        <div className="shell page-content" role="status">
          Đang mở sân tập…
        </div>
      }
    >
      <RecitationDesk />
    </Suspense>
  )
}
