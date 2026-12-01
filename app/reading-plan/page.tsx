import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ReadingPlanner } from '@/components/reading-plan/reading-planner'
import './reading-plan.css'
export const metadata: Metadata = {
  title: 'Lịch đọc Kiều',
  description: 'Chia đoạn Truyện Kiều thành lịch đọc theo ngày và ghi lại tiến độ của riêng bạn.',
}
export default function ReadingPlanPage() {
  return (
    <Suspense
      fallback={
        <p className="shell page-content" role="status">
          Đang mở lịch đọc…
        </p>
      }
    >
      <ReadingPlanner />
    </Suspense>
  )
}
