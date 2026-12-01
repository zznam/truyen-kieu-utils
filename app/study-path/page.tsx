import type { Metadata } from 'next'
import { Suspense } from 'react'
import { StudyPathDesk } from '@/components/study-path/study-path-desk'
import './study-path.css'

export const metadata: Metadata = { title: 'Lộ trình đọc một đoạn Kiều' }
export default function StudyPathPage() {
  return (
    <Suspense
      fallback={
        <p className="shell page-content" role="status">
          Đang mở lộ trình…
        </p>
      }
    >
      <StudyPathDesk />
    </Suspense>
  )
}
