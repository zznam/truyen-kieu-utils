import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CircleDesk } from '@/components/reading-circle/circle-desk'
import './reading-circle.css'
export const metadata: Metadata = {
  title: 'Vòng đọc Kiều',
  description:
    'Điều phối buổi đọc Truyện Kiều trực tiếp, chia lượt thảo luận và giữ biên bản cho nhóm.',
}
export default function ReadingCirclePage() {
  return (
    <Suspense
      fallback={
        <p className="shell page-content" role="status">
          Đang mở buổi đọc…
        </p>
      }
    >
      <CircleDesk />
    </Suspense>
  )
}
