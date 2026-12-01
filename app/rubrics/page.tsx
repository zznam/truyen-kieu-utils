import type { Metadata } from 'next'
import { Suspense } from 'react'
import { RubricDeskPage } from '@/components/rubrics/rubric-desk'
import './rubrics.css'

export const metadata: Metadata = {
  title: 'Bảng tiêu chí đọc Kiều',
  description:
    'Chấm mẫu bài đọc bằng tiêu chí có trọng số, đối chiếu hai lượt chấm và gửi phản hồi.',
}
export default function RubricsPage() {
  return (
    <Suspense
      fallback={
        <div className="shell page-content" role="status">
          Đang mở bảng tiêu chí…
        </div>
      }
    >
      <RubricDeskPage />
    </Suspense>
  )
}
