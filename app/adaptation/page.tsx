import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AdaptationDesk } from '@/components/adaptation/adaptation-desk'
import './adaptation.css'

export const metadata: Metadata = {
  title: 'Xưởng chuyển thể Kiều',
  description: 'Chuyển một đoạn Truyện Kiều thành kịch bản mới theo cảnh, lớp diễn và nhân vật.',
}
export default function AdaptationPage() {
  return (
    <Suspense
      fallback={
        <p className="shell page-content" role="status">
          Đang mở xưởng chuyển thể…
        </p>
      }
    >
      <AdaptationDesk />
    </Suspense>
  )
}
